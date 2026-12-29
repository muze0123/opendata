package com.metritag.opendata.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metritag.opendata.security.RequestIdentity;
import com.metritag.opendata.shared.DomainException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/opendata/v1/ai")
public class AiModelController {
    public record Settings(@Pattern(regexp = "anthropic|openai") @NotNull String format,
                           @Size(max = 2048) @NotNull String baseUrl,
                           @Size(max = 200) @NotNull String modelName,
                           @Pattern(regexp = "low|medium|high|xhigh|max") @NotNull String effort,
                           @Min(1) @Max(128000) int maxOutputTokens,
                           @Min(1) @Max(600) int timeoutSeconds,
                           boolean internal, boolean enabled) {}
    public record Update(@NotNull @Valid Settings settings, @Size(max = 2048) String apiKey, boolean egressConfirmed) {}
    public record Configuration(Settings settings, boolean hasApiKey, String confirmedBy, Instant confirmedAt) {}
    public record Message(@Pattern(regexp = "user|assistant") @NotNull String role, @NotBlank @Size(max = 16000) String content) {}
    public record Chat(@NotEmpty @Size(max = 20) List<@NotNull @Valid Message> messages) {}
    private record Stored(Configuration configuration, String ciphertext) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final String encryptionKey;
    private final Set<String> externalOrigins;
    private final Set<String> internalOrigins;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final SecureRandom random = new SecureRandom();

    public AiModelController(JdbcTemplate jdbc, ObjectMapper json,
                             @Value("${OPENDATA_AI_ENCRYPTION_KEY:}") String encryptionKey,
                             @Value("${OPENDATA_AI_EXTERNAL_ORIGINS:https://api.deepseek.com,https://api.openai.com,https://api.anthropic.com,https://open.bigmodel.cn}") String externalOrigins,
                             @Value("${OPENDATA_AI_INTERNAL_ORIGINS:}") String internalOrigins) {
        this.jdbc = jdbc;
        this.json = json;
        this.encryptionKey = encryptionKey;
        this.externalOrigins = Set.copyOf(Arrays.stream(externalOrigins.split(",")).map(String::strip).toList());
        this.internalOrigins = Set.copyOf(Arrays.stream(internalOrigins.split(",")).map(String::strip).toList());
    }

    private Optional<Stored> find(String tenant) {
        return jdbc.query("SELECT configuration, api_key_ciphertext FROM ai_model_configuration WHERE tenant_id = ?",
            (row, index) -> {
                try {
                    return new Stored(json.readValue(row.getString(1), Configuration.class), row.getString(2));
                } catch (JsonProcessingException error) {
                    throw new IllegalStateException("Invalid stored AI model configuration", error);
                }
            }, tenant).stream().findFirst();
    }

    @GetMapping("/model")
    public Configuration get(Authentication auth) {
        return find(RequestIdentity.actor(auth).tenantId()).map(Stored::configuration).orElseGet(() ->
            new Configuration(new Settings("anthropic", "", "", "medium", 64000, 300, false, false), false, null, null));
    }

    @PutMapping("/model")
    @Transactional
    public Configuration save(Authentication auth, @Valid @RequestBody Update input) throws JsonProcessingException {
        var actor = RequestIdentity.actor(auth);
        var settings = input.settings();
        if (!settings.baseUrl().isBlank() || settings.enabled()) endpoint(settings);
        jdbc.update("INSERT INTO ai_model_configuration VALUES (?, ?, '') ON CONFLICT (tenant_id) DO NOTHING",
            actor.tenantId(), json.writeValueAsString(get(auth)));
        jdbc.queryForObject("SELECT tenant_id FROM ai_model_configuration WHERE tenant_id = ? FOR UPDATE", String.class, actor.tenantId());
        var old = find(actor.tenantId()).orElseThrow();
        requireCredentials(settings, input.apiKey(), old, settings.enabled());
        requireEgress(input, old);
        var renewed = !settings.internal() && input.egressConfirmed();
        var retain = !settings.internal() && sameDestination(settings, old);
        var ciphertext = supplied(input.apiKey()) ? encrypt(actor.tenantId(), input.apiKey().strip()) : old.ciphertext();
        var result = new Configuration(settings, !ciphertext.isEmpty(),
            renewed ? actor.userId() : retain ? old.configuration().confirmedBy() : null,
            renewed ? Instant.now() : retain ? old.configuration().confirmedAt() : null);
        jdbc.update("UPDATE ai_model_configuration SET configuration = ?, api_key_ciphertext = ? WHERE tenant_id = ?",
            json.writeValueAsString(result), ciphertext, actor.tenantId());
        return result;
    }

    @PostMapping("/model/test")
    public Map<String, String> test(Authentication auth, @Valid @RequestBody Update input) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        var old = find(tenant).orElse(null);
        requireCredentials(input.settings(), input.apiKey(), old, true);
        if (!input.settings().internal() && !input.egressConfirmed() &&
            !(sameDestination(input.settings(), old) && old.configuration().confirmedAt() != null))
            throw invalid("AI_EGRESS_REQUIRED");
        return Map.of("reply", complete(input.settings(), supplied(input.apiKey()) ? input.apiKey().strip() :
            decrypt(tenant, old.ciphertext()), List.of(new Message("user", "Reply only with OK.")), true));
    }

    @PostMapping("/chat")
    public Map<String, String> chat(Authentication auth, @Valid @RequestBody Chat input) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        var stored = find(tenant).orElseThrow(() -> invalid("AI_NOT_ENABLED"));
        var config = stored.configuration();
        if (!config.settings().enabled() || !config.hasApiKey() || (!config.settings().internal() && config.confirmedAt() == null))
            throw invalid("AI_NOT_ENABLED");
        if (!input.messages().getLast().role().equals("user")) throw invalid("INVALID_REQUEST");
        return Map.of("reply", complete(config.settings(), decrypt(tenant, stored.ciphertext()), input.messages(), false));
    }

    private static boolean supplied(String key) {
        return key != null && !key.isBlank();
    }

    private static boolean sameDestination(Settings settings, Stored old) {
        if (old == null) return false;
        var previous = old.configuration().settings();
        return previous.format().equals(settings.format()) && previous.baseUrl().equals(settings.baseUrl())
            && previous.modelName().equals(settings.modelName()) && previous.internal() == settings.internal();
    }

    private static void requireCredentials(Settings settings, String key, Stored old, boolean required) {
        if (required && (settings.modelName().isBlank() || settings.baseUrl().isBlank() ||
            (!supplied(key) && (old == null || old.ciphertext().isEmpty())))) throw invalid("AI_REQUIRED_FIELDS");
        if (!supplied(key) && old != null && !old.ciphertext().isEmpty() &&
            (!settings.format().equals(old.configuration().settings().format())
                || !settings.baseUrl().equals(old.configuration().settings().baseUrl())
                || settings.internal() != old.configuration().settings().internal())) throw invalid("AI_NEW_KEY_REQUIRED");
    }

    private static void requireEgress(Update input, Stored old) {
        if (input.settings().enabled() && !input.settings().internal() && !input.egressConfirmed() &&
            !(sameDestination(input.settings(), old) && old.configuration().confirmedAt() != null))
            throw invalid("AI_EGRESS_REQUIRED");
    }

    private static DomainException invalid(String code) {
        return new DomainException(400, code, "Check AI model configuration");
    }

    private URI endpoint(Settings settings) {
        try {
            var base = URI.create(settings.baseUrl().strip());
            var scheme = base.getScheme();
            if (base.getHost() == null || base.getUserInfo() != null || base.getQuery() != null || base.getFragment() != null ||
                !("https".equals(scheme) || settings.internal() && "http".equals(scheme))) throw invalid("AI_INVALID_URL");
            var origin = scheme + "://" + base.getHost().toLowerCase(Locale.ROOT) + (base.getPort() == -1 ? "" : ":" + base.getPort());
            if (!(settings.internal() ? internalOrigins : externalOrigins).contains(origin)) throw invalid("AI_ORIGIN_DENIED");
            var suffix = settings.format().equals("anthropic") ? "/v1/messages" : "/chat/completions";
            var url = base.toString().replaceAll("/+$", "");
            if (suffix.equals("/v1/messages") && url.endsWith("/v1")) suffix = "/messages";
            return URI.create(url.endsWith(suffix) ? url : url + suffix);
        } catch (IllegalArgumentException error) {
            throw invalid("AI_INVALID_URL");
        }
    }

    private String complete(Settings settings, String key, List<Message> messages, boolean test) {
        var endpoint = endpoint(settings);
        var anthropic = settings.format().equals("anthropic");
        var payload = new LinkedHashMap<String, Object>();
        payload.put("model", settings.modelName().strip());
        payload.put("messages", messages);
        payload.put("max_tokens", test && !anthropic ? Math.min(256, settings.maxOutputTokens()) : settings.maxOutputTokens());
        if (!anthropic && endpoint.getHost().equalsIgnoreCase("api.openai.com") &&
            settings.modelName().matches("(?i)(o[134].*|gpt-5.*)")) {
            payload.put("max_completion_tokens", payload.remove("max_tokens"));

        }
        if (anthropic && settings.modelName().strip().matches("claude-(?:opus-4-[5-9]|sonnet-4-6|(?:opus|sonnet|haiku)-5)(?:[.-].*)?")) {
            payload.put("output_config", Map.of("effort", settings.effort()));
        }
        try {
            var request = HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(settings.timeoutSeconds()))
                .header("Content-Type", "application/json");
            if (anthropic) request.header("x-api-key", key).header("anthropic-version", "2023-06-01");
            else request.header("Authorization", "Bearer " + key);
            var response = client.send(request.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build(),
                HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300)
                throw new DomainException(502, "AI_UPSTREAM_ERROR", "Model service returned HTTP " + response.statusCode());
            var body = json.readTree(response.body());
            if (test && (anthropic ? body.path("content").isArray() && !body.path("content").isEmpty()
                : body.path("choices").path(0).path("message").isObject())) return "OK";
            if (!anthropic) {
                var reply = body.path("choices").path(0).path("message").path("content").asText("");
                if (!reply.isBlank()) return reply;
            } else {
                var reply = new StringJoiner("\n");
                for (var part : body.path("content")) if (part.path("type").asText().equals("text")) reply.add(part.path("text").asText());
                if (!reply.toString().isBlank()) return reply.toString();
            }
            throw new DomainException(502, "AI_EMPTY_RESPONSE", "Model returned no text");
        } catch (HttpTimeoutException error) {
            throw new DomainException(504, "AI_TIMEOUT", "Model request timed out");
        } catch (java.io.IOException | IllegalArgumentException error) {
            throw new DomainException(502, "AI_CONNECTION_FAILED", "Unable to communicate with model");
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw new DomainException(502, "AI_CONNECTION_FAILED", "Model request interrupted");
        }
    }

    private Cipher cipher(int mode, String tenant, byte[] nonce) throws GeneralSecurityException {
        byte[] key = Base64.getDecoder().decode(encryptionKey);
        if (key.length != 32) throw new GeneralSecurityException("Expected 32-byte key");
        var cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
        cipher.updateAAD(tenant.getBytes(StandardCharsets.UTF_8));
        return cipher;
    }

    private String encrypt(String tenant, String apiKey) {
        try {
            var nonce = new byte[12];
            random.nextBytes(nonce);
            var bytes = cipher(Cipher.ENCRYPT_MODE, tenant, nonce).doFinal(apiKey.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(java.nio.ByteBuffer.allocate(nonce.length + bytes.length).put(nonce).put(bytes).array());
        } catch (GeneralSecurityException | IllegalArgumentException error) {
            throw new DomainException(503, "AI_KEY_STORAGE_UNAVAILABLE", "AI credential storage is unavailable");
        }
    }

    private String decrypt(String tenant, String ciphertext) {
        try {
            var bytes = Base64.getDecoder().decode(ciphertext);
            return new String(cipher(Cipher.DECRYPT_MODE, tenant, Arrays.copyOf(bytes, 12))
                .doFinal(Arrays.copyOfRange(bytes, 12, bytes.length)), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException error) {
            throw new DomainException(503, "AI_KEY_STORAGE_UNAVAILABLE", "AI credential storage is unavailable");
        }
    }
}

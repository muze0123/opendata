package com.metritag.opendata.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.metritag.opendata.security.RequestIdentity;
import com.metritag.opendata.shared.DomainException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.*;

@RestController
public class McpController {
    private static final String MANAGEMENT = "/api/opendata/v1/mcp";
    private static final String PROTOCOL_VERSION = "2025-11-25";
    private static final String TOOL_NAME = "list_my_tasks";
    private static final Set<String> ADDITIONAL_TOOL_FAMILIES =
        Set.of("vehicles", "parts", "certificates", "regulations", "home", "messages", "settings");
    private static final String TOKEN_PREFIX = "odmcp_";
    private static final String TOKEN_FIELDS = "id, user_id, client_name, issued_at, expires_at, last_used_at, revoked_at, revoked_reason, credential_type";
    public record Settings(boolean enabled, String confirmedBy, OffsetDateTime confirmedAt, boolean tasksAllowed, String issuer, String admissionMode, List<String> allowedHosts, boolean loopbackAllowed,
                           List<String> additionalToolFamilies, boolean administrationDataRequested) {}
    public record SettingsUpdate(boolean enabled, boolean confirmed, Boolean tasksAllowed, String admissionMode, List<String> allowedHosts, Boolean loopbackAllowed,
                                 List<String> additionalToolFamilies, Boolean administrationDataRequested) {}
    public record TokenRequest(@NotBlank @Size(max = 100) String clientName, @Min(1) @Max(30) int validDays) {}
    public record Credential(UUID id, String userId, String clientName, OffsetDateTime issuedAt,
                             OffsetDateTime expiresAt, OffsetDateTime lastUsedAt, OffsetDateTime revokedAt, String revokedReason, String credentialType) {}
    public record Issued(Credential credential, String token) {}
    private record Identity(String tenantId, String userId) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final McpOAuth oauth;
    private final SecureRandom random = new SecureRandom();

    public McpController(JdbcTemplate jdbc, ObjectMapper json, McpOAuth oauth) {
        this.jdbc = jdbc;
        this.json = json;
        this.oauth = oauth;
    }

    @GetMapping(MANAGEMENT + "/settings")
    public Settings settings(Authentication authentication) {
        return settings(RequestIdentity.actor(authentication).tenantId());
    }

    @PutMapping(MANAGEMENT + "/settings")
    public Settings save(Authentication authentication, @RequestBody SettingsUpdate update) {
        var actor = RequestIdentity.actor(authentication);
        if (update.enabled() && !update.confirmed()) throw error(400, "MCP_CONFIRMATION_REQUIRED");
        var mode = update.admissionMode();
        if (mode != null && !Set.of("registered", "allowlist", "open").contains(mode)) throw error(400, "INVALID_REQUEST");
        var hosts = update.allowedHosts();
        if (hosts != null && (hosts.size() > 100 || hosts.stream().anyMatch(host -> host == null || !host.matches(
            "(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*"))))
            throw error(400, "MCP_INVALID_HOST");
        var hostArray = hosts == null ? null : hosts.stream().distinct().toArray(String[]::new);
        var families = update.additionalToolFamilies();
        if (families != null && (families.size() > ADDITIONAL_TOOL_FAMILIES.size()
            || families.stream().anyMatch(family -> family == null || !ADDITIONAL_TOOL_FAMILIES.contains(family))))
            throw error(400, "INVALID_REQUEST");
        var familyArray = families == null ? null : families.stream().distinct().toArray(String[]::new);
        var administration = update.administrationDataRequested();
        return jdbc.queryForObject("""
            INSERT INTO mcp_service_settings (tenant_id, enabled, confirmed_by, confirmed_at, tasks_allowed, admission_mode, allowed_hosts, loopback_allowed,
                additional_tool_families, administration_data_requested)
            VALUES (?, ?, ?, CASE WHEN ? THEN now() ELSE NULL END, COALESCE(?, true),
                COALESCE(?, 'registered'), COALESCE(?::text[], '{}'), COALESCE(?, false), COALESCE(?::text[], '{}'), COALESCE(?, false))
            ON CONFLICT (tenant_id) DO UPDATE SET enabled = EXCLUDED.enabled,
                tasks_allowed = COALESCE(?, mcp_service_settings.tasks_allowed),
                admission_mode = COALESCE(?, mcp_service_settings.admission_mode),
                allowed_hosts = COALESCE(?::text[], mcp_service_settings.allowed_hosts),
                loopback_allowed = COALESCE(?, mcp_service_settings.loopback_allowed),
                additional_tool_families = COALESCE(?::text[], mcp_service_settings.additional_tool_families),
                administration_data_requested = COALESCE(?, mcp_service_settings.administration_data_requested),
                confirmed_by = COALESCE(EXCLUDED.confirmed_by, mcp_service_settings.confirmed_by),
                confirmed_at = COALESCE(EXCLUDED.confirmed_at, mcp_service_settings.confirmed_at)
            RETURNING *
            """, (row, index) -> readSettings(row), actor.tenantId(), update.enabled(),
            update.enabled() ? actor.userId() : null, update.enabled(), update.tasksAllowed(), mode, hostArray, update.loopbackAllowed(), familyArray, administration,
            update.tasksAllowed(), mode, hostArray, update.loopbackAllowed(), familyArray, administration);
    }

    @GetMapping(MANAGEMENT + "/credentials")
    public List<Credential> credentials(Authentication authentication) {
        return jdbc.query("SELECT " + TOKEN_FIELDS + " FROM mcp_access_token WHERE tenant_id = ? ORDER BY issued_at DESC",
            McpController::readCredential, RequestIdentity.actor(authentication).tenantId());
    }

    @PostMapping(MANAGEMENT + "/credentials")
    public Issued create(Authentication authentication, @Valid @RequestBody TokenRequest request) {
        var actor = RequestIdentity.actor(authentication);
        if (authentication.getAuthorities().stream().noneMatch(scope -> scope.getAuthority().equals("SCOPE_opendata.tasks.read")))
            throw error(403, "FORBIDDEN");
        var bytes = new byte[32];
        random.nextBytes(bytes);
        var token = TOKEN_PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        var credential = jdbc.query("""
            INSERT INTO mcp_access_token (id, tenant_id, user_id, client_name, token_hash, expires_at)
            SELECT ?, tenant_id, ?, ?, ?, now() + (? * interval '1 day')
            FROM mcp_service_settings WHERE tenant_id = ? AND enabled
            RETURNING
            """ + TOKEN_FIELDS, McpController::readCredential, UUID.randomUUID(), actor.userId(),
            request.clientName().strip(), hash(token), request.validDays(), actor.tenantId())
            .stream().findFirst().orElseThrow(() -> error(409, "MCP_DISABLED"));
        return new Issued(credential, token);
    }

    @DeleteMapping(MANAGEMENT + "/credentials/{id}")
    public ResponseEntity<Void> revoke(Authentication authentication, @PathVariable UUID id) {
        var actor = RequestIdentity.actor(authentication);
        var changed = jdbc.update("UPDATE mcp_access_token SET revoked_at = COALESCE(revoked_at, now()), revoked_reason = COALESCE(revoked_reason, 'ADMIN_SINGLE') WHERE tenant_id = ? AND id = ?",
            actor.tenantId(), id);
        if (changed == 0) throw error(404, "MCP_CREDENTIAL_NOT_FOUND");
        return ResponseEntity.noContent().build();
    }

    @Transactional
    @PostMapping(MANAGEMENT + "/credentials/revoke")
    public Map<String, Integer> revokeGroup(Authentication authentication, @RequestBody Map<String, Object> filter) {
        var tenant = RequestIdentity.actor(authentication).tenantId();
        var user = filter.get("userId");
        if (user != null && !(user instanceof String text && !text.isBlank())) throw error(400, "INVALID_REQUEST");
        if (user == null && !"all".equals(filter.get("target"))) throw error(400, "INVALID_REQUEST");
        var userId = (String) user;
        var count = userId == null
            ? jdbc.update("UPDATE mcp_access_token SET revoked_at = now(), revoked_reason = 'ADMIN_ALL' WHERE tenant_id = ? AND revoked_at IS NULL AND expires_at > now()", tenant)
            : jdbc.update("UPDATE mcp_access_token SET revoked_at = now(), revoked_reason = 'ADMIN_USER' WHERE tenant_id = ? AND user_id = ? AND revoked_at IS NULL AND expires_at > now()", tenant, userId);
        if (userId == null && Boolean.TRUE.equals(filter.get("alsoDisable"))) {
            jdbc.update("UPDATE mcp_service_settings SET enabled = false, confirmed_by = NULL, confirmed_at = NULL WHERE tenant_id = ?", tenant);
        }
        return Map.of("count", count);
    }

    @GetMapping("/.well-known/oauth-protected-resource/api/mcp")
    public ResponseEntity<?> discovery() {
        if (!oauth.configured()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("resource", oauth.resource(), "authorization_servers", List.of(oauth.issuer()),
            "scopes_supported", List.of("opendata.mcp.read"), "bearer_methods_supported", List.of("header")));
    }

    @RequestMapping(path = "/api/mcp", method = { RequestMethod.GET, RequestMethod.DELETE })
    public ResponseEntity<Void> noStream() {
        return ResponseEntity.status(405).header("Allow", "POST").build();
    }

    @PostMapping(path = "/api/mcp", consumes = "application/json")
    public ResponseEntity<?> invoke(@RequestHeader(value = "Authorization", required = false) String bearer,
                                    @RequestHeader(value = "Origin", required = false) String origin,
                                    @RequestHeader(value = "MCP-Protocol-Version", required = false) String protocol,
                                    @RequestBody JsonNode request) throws Exception {
        if (origin != null) return ResponseEntity.status(403).build();
        var identity = authenticate(bearer);
        if (identity.isEmpty()) {
            var challenge = "Bearer";
            if (oauth.configured()) {
                var resource = java.net.URI.create(oauth.resource());
                challenge += " resource_metadata=\"" + resource.resolve("/.well-known/oauth-protected-resource/api/mcp") + "\"";
            }
            return ResponseEntity.status(401).header("WWW-Authenticate", challenge).build();
        }
        var tasksAllowed = settings(identity.orElseThrow().tenantId()).tasksAllowed();
        if (protocol != null && !PROTOCOL_VERSION.equals(protocol)) return ResponseEntity.badRequest().build();
        var id = request.path("id");
        if (!"2.0".equals(request.path("jsonrpc").asText()) || !request.path("method").isTextual()
            || !(id.isMissingNode() || id.isTextual() || id.isNumber())) return rpcError(json.nullNode(), -32600, "Invalid request");
        var method = request.path("method").asText();
        if (id.isMissingNode()) return ResponseEntity.accepted().build();
        var params = request.path("params");
        return switch (method) {
            case "initialize" -> result(id, Map.of("protocolVersion", PROTOCOL_VERSION,
                "serverInfo", Map.of("name", "opendata", "version", "1.0.0"), "capabilities", Map.of("tools", Map.of())));
            case "ping" -> result(id, Map.of());
            case "tools/list" -> result(id, Map.of("tools", !tasksAllowed ? List.of() : List.of(Map.of("name", TOOL_NAME,
                "description", "List recent OpenData business tasks assigned to or created by the authorized user.",
                "inputSchema", Map.of("type", "object", "additionalProperties", false,
                    "properties", Map.of("limit", Map.of("type", "integer", "minimum", 1, "maximum", 20))),
                "annotations", Map.of("readOnlyHint", true, "destructiveHint", false)))));
            case "tools/call" -> tasksAllowed ? callTool(id, params, identity.orElseThrow()) : rpcError(id, -32602, "Tool unavailable");
            default -> rpcError(id, -32601, "Method not found");
        };
    }

    private ResponseEntity<?> callTool(JsonNode id, JsonNode params, Identity identity) throws Exception {
        if (!TOOL_NAME.equals(params.path("name").asText())) return rpcError(id, -32602, "Unknown tool");
        var args = params.path("arguments");
        var limit = args.path("limit");
        if ((!args.isMissingNode() && !args.isObject()) || args.size() > (limit.isMissingNode() ? 0 : 1) ||
            (!limit.isMissingNode() && (!limit.isIntegralNumber() || !limit.canConvertToInt() || limit.intValue() < 1 || limit.intValue() > 20)))
            return rpcError(id, -32602, "Expected an optional integer limit from 1 to 20");
        var tasks = jdbc.query("""
            SELECT id, title, status, updated_at FROM business_task
            WHERE tenant_id = ? AND (creator_id = ? OR assignee_id = ?)
            ORDER BY updated_at DESC, id LIMIT ?
            """, (row, index) -> Map.of("id", row.getString("id"), "title", row.getString("title"),
            "status", row.getString("status"), "updatedAt", row.getObject("updated_at", OffsetDateTime.class).toString()),
            identity.tenantId(), identity.userId(), identity.userId(), limit.asInt(10));
        return result(id, Map.of("content", List.of(Map.of("type", "text", "text", json.writeValueAsString(Map.of("tasks", tasks))))));
    }

    private Optional<Identity> authenticate(String bearer) {
        if (bearer == null || bearer.length() > 16384 || !bearer.startsWith("Bearer ")) return Optional.empty();
        if (!bearer.matches("Bearer " + TOKEN_PREFIX + "[A-Za-z0-9_-]{43}"))
            return oauth.authenticate(bearer.substring(7)).map(principal -> new Identity(principal.tenantId(), principal.userId()));
        return jdbc.query("""
            UPDATE mcp_access_token token SET last_used_at = now()
            FROM mcp_service_settings service
            WHERE token.tenant_id = service.tenant_id AND service.enabled AND token.token_hash = ?
                AND token.revoked_at IS NULL AND token.expires_at > now()
            RETURNING token.tenant_id, token.user_id
            """, (row, index) -> new Identity(row.getString(1), row.getString(2)), hash(bearer.substring(7)))
            .stream().findFirst();
    }

    private Settings settings(String tenant) {
        return jdbc.query("SELECT * FROM mcp_service_settings WHERE tenant_id = ?",
            (row, index) -> readSettings(row), tenant).stream().findFirst().orElse(new Settings(false, null, null, true, oauth.issuer(), "registered", List.of(), false, List.of(), false));
    }

    private Settings readSettings(ResultSet row) throws SQLException {
        return new Settings(row.getBoolean("enabled"), row.getString("confirmed_by"), row.getObject("confirmed_at", OffsetDateTime.class), row.getBoolean("tasks_allowed"), oauth.issuer(), row.getString("admission_mode"),
            List.of((String[]) row.getArray("allowed_hosts").getArray()), row.getBoolean("loopback_allowed"), List.of((String[]) row.getArray("additional_tool_families").getArray()),
            row.getBoolean("administration_data_requested"));
    }

    private static Credential readCredential(ResultSet row, int index) throws SQLException {
        return new Credential(row.getObject("id", UUID.class), row.getString("user_id"), row.getString("client_name"),
            row.getObject("issued_at", OffsetDateTime.class), row.getObject("expires_at", OffsetDateTime.class),
            row.getObject("last_used_at", OffsetDateTime.class), row.getObject("revoked_at", OffsetDateTime.class), row.getString("revoked_reason"), row.getString("credential_type"));
    }

    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 is unavailable", error);
        }
    }

    private static DomainException error(int status, String code) {
        return new DomainException(status, code, "MCP request could not be completed");
    }

    private static ResponseEntity<?> result(JsonNode id, Object result) {
        return ResponseEntity.ok(Map.of("jsonrpc", "2.0", "id", id, "result", result));
    }

    private static ResponseEntity<?> rpcError(JsonNode id, int code, String message) {
        return ResponseEntity.ok(Map.of("jsonrpc", "2.0", "id", id, "error", Map.of("code", code, "message", message)));
    }
}

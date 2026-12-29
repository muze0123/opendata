package com.metritag.opendata.mcp;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import java.util.*;
import java.time.ZoneOffset;
import java.net.URI;

@Component
public class McpOAuth {
    public record Principal(String tenantId, String userId) {}
    private final JdbcTemplate jdbc;
    private final String issuer;
    private final String resource;
    private final JwtDecoder decoder;

    public McpOAuth(JdbcTemplate jdbc, @Value("${OPENDATA_MCP_OAUTH_ISSUER:}") String issuer,
                    @Value("${OPENDATA_MCP_OAUTH_JWK_SET_URI:}") String keys,
                    @Value("${OPENDATA_MCP_OAUTH_RESOURCE:}") String resource) {
        this.jdbc = jdbc;
        this.issuer = issuer;
        this.resource = resource;
        if (issuer.isBlank() && keys.isBlank() && resource.isBlank()) {
            decoder = null;
        } else {
            if (issuer.isBlank() || keys.isBlank() || resource.isBlank())
                throw new IllegalArgumentException("Set MCP OAuth issuer, JWK set URI and resource together");
            var jwtDecoder = NimbusJwtDecoder.withJwkSetUri(keys).build();
            jwtDecoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer), new JwtAudienceValidator(resource)));
            decoder = jwtDecoder;
        }
    }

    boolean configured() { return decoder != null; }
    String issuer() { return issuer; }
    String resource() { return resource; }

    Optional<Principal> authenticate(String token) {
        if (decoder == null) return Optional.empty();
        try {
            var jwt = decoder.decode(token);
            var scopes = jwt.getClaimAsString("scope");
            var tenant = jwt.getClaimAsString("tenant_id");
            var subject = jwt.getSubject();
            var client = jwt.getClaimAsString("client_id");
            if (client == null) client = jwt.getClaimAsString("azp");
            if (jwt.getExpiresAt() == null || jwt.getIssuedAt() == null || scopes == null || !Arrays.asList(scopes.split(" ")).contains("opendata.mcp.read") ||
                tenant == null || tenant.isBlank() || tenant.length() > 128 || subject == null || subject.isBlank() || subject.length() > 128 ||
                client == null || client.isBlank() || client.length() > 200) return Optional.empty();
            var clientUri = jwt.getClaimAsString("client_uri");
            var clientHost = clientUri == null ? "" : Objects.toString(URI.create(clientUri).getHost(), "").toLowerCase(Locale.ROOT);
            return jdbc.query("""
                INSERT INTO mcp_access_token
                    (id, tenant_id, user_id, client_name, token_hash, issued_at, expires_at, last_used_at, credential_type, registered_client_id)
                SELECT ?, s.tenant_id, ?, COALESCE(c.name, left(?, 100)), ?, ?, ?, now(), 'oauth', c.id
                FROM mcp_service_settings s
                LEFT JOIN mcp_client c ON c.tenant_id = s.tenant_id AND c.provider_client_id = ?
                WHERE s.tenant_id = ? AND s.enabled AND (c.id IS NULL OR c.enabled)
                    AND (s.admission_mode = 'open'
                         OR (s.admission_mode = 'registered' AND c.id IS NOT NULL)
                         OR (s.admission_mode = 'allowlist' AND ? = ANY(s.allowed_hosts)))
                ON CONFLICT (token_hash) DO UPDATE SET last_used_at = now(),
                    registered_client_id = COALESCE(mcp_access_token.registered_client_id, EXCLUDED.registered_client_id)
                WHERE mcp_access_token.revoked_at IS NULL AND mcp_access_token.expires_at > now()
                RETURNING tenant_id, user_id
                """, (row, index) -> new Principal(row.getString(1), row.getString(2)),
                UUID.randomUUID(), subject, client, McpController.hash(token), jwt.getIssuedAt().atOffset(ZoneOffset.UTC),
                jwt.getExpiresAt().atOffset(ZoneOffset.UTC), client, tenant, clientHost).stream().findFirst();
        } catch (JwtException | IllegalArgumentException invalid) {
            return Optional.empty();
        }
    }
}

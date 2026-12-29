package com.metritag.opendata.mcp;

import com.metritag.opendata.security.RequestIdentity;
import com.metritag.opendata.shared.DomainException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/opendata/v1/mcp/clients")
public class McpClientRegistry {
    public record Client(UUID id, String name, String providerClientId, List<String> redirectUris,
                         String authMethod, String notes, boolean enabled, OffsetDateTime createdAt,
                         long activeGrants, OffsetDateTime lastGrantAt) {}
    public record Registration(@NotBlank @Size(max=100) String name,
                               @NotBlank @Size(max=200) String providerClientId,
                               @NotNull @Size(min=1,max=5) List<@NotBlank @Size(max=2048) String> redirectUris,
                               @NotNull @Pattern(regexp="none|client_secret_basic|client_secret_post") String authMethod,
                               @NotNull @Size(max=500) String notes) {}
    public record Edit(@NotBlank @Size(max=100) String name,
                       @NotNull @Size(min=1,max=5) List<@NotBlank @Size(max=2048) String> redirectUris,
                       @NotNull @Pattern(regexp="none|client_secret_basic|client_secret_post") String authMethod,
                       @NotNull @Size(max=500) String notes) {}
    public record State(boolean enabled) {}
    private static final String CLIENT_VIEW = """
        SELECT c.*, grants.active_grants, grants.last_grant_at
        FROM mcp_client c
        LEFT JOIN LATERAL (
            SELECT count(*) FILTER (WHERE t.revoked_at IS NULL AND t.expires_at > now()) AS active_grants,
                max(t.issued_at) AS last_grant_at
            FROM mcp_access_token t WHERE t.registered_client_id = c.id AND t.tenant_id = c.tenant_id
        ) grants ON true
        WHERE c.tenant_id = ? AND c.deleted_at IS NULL
        """;
    private final JdbcTemplate jdbc;

    public McpClientRegistry(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @GetMapping
    public List<Client> list(Authentication auth) {
        return jdbc.query(CLIENT_VIEW + " ORDER BY c.created_at DESC, c.id",
            McpClientRegistry::read, RequestIdentity.actor(auth).tenantId());
    }

    @PostMapping
    @Transactional
    public Client create(Authentication auth, @Valid @RequestBody Registration request) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        var routes = redirects(tenant, request.redirectUris());
        var id = UUID.randomUUID();
        jdbc.update("""
            INSERT INTO mcp_client (id, tenant_id, name, provider_client_id, redirect_uris, auth_method, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, id, tenant, request.name().strip(), request.providerClientId().strip(), routes, request.authMethod(), request.notes().strip());
        return get(tenant, id);
    }

    @PutMapping("/{id}")
    @Transactional
    public Client edit(Authentication auth, @PathVariable UUID id, @Valid @RequestBody Edit request) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        var current = get(tenant, id);
        var routes = request.redirectUris().stream().map(String::strip).distinct().toArray(String[]::new);
        if (!current.redirectUris().equals(List.of(routes))) routes = redirects(tenant, request.redirectUris());
        if (jdbc.update("""
            UPDATE mcp_client SET name = ?, redirect_uris = ?, auth_method = ?, notes = ?
            WHERE id = ? AND tenant_id = ? AND deleted_at IS NULL
            """, request.name().strip(), routes, request.authMethod(), request.notes().strip(), id, tenant) == 0)
            throw notFound();
        return get(tenant, id);
    }

    @PutMapping("/{id}/state")
    @Transactional
    public Client setState(Authentication auth, @PathVariable UUID id, @RequestBody State state) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        if (jdbc.update("""
            UPDATE mcp_client SET enabled = ? WHERE id = ? AND tenant_id = ? AND deleted_at IS NULL
            """, state.enabled(), id, tenant) == 0) throw notFound();
        return get(tenant, id);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable UUID id) {
        var tenant = RequestIdentity.actor(auth).tenantId();
        if (jdbc.update("""
            UPDATE mcp_client SET enabled = false, deleted_at = now()
            WHERE id = ? AND tenant_id = ? AND deleted_at IS NULL
            """, id, tenant) == 0) throw notFound();
        jdbc.update("""
            UPDATE mcp_access_token SET revoked_at = now(), revoked_reason = 'CLIENT_REMOVED'
            WHERE registered_client_id = ? AND tenant_id = ? AND revoked_at IS NULL AND expires_at > now()
            """, id, tenant);
        return ResponseEntity.noContent().build();
    }

    private Client get(String tenant, UUID id) {
        return jdbc.query(CLIENT_VIEW + " AND c.id = ?", McpClientRegistry::read, tenant, id)
            .stream().findFirst().orElseThrow(McpClientRegistry::notFound);
    }

    private String[] redirects(String tenant, List<String> values) {
        var routes = values.stream().map(String::strip).distinct().toArray(String[]::new);
        var allowLoopback = jdbc.query("SELECT loopback_allowed FROM mcp_service_settings WHERE tenant_id = ?",
            (row, index) -> row.getBoolean(1), tenant).stream().findFirst().orElse(false);
        for (var route : routes) validateRedirect(route, allowLoopback);
        return routes;
    }

    private static DomainException notFound() {
        return new DomainException(404, "MCP_CLIENT_NOT_FOUND", "Client not found");
    }

    private static Client read(ResultSet row, int index) throws SQLException {
        return new Client(row.getObject("id", UUID.class), row.getString("name"), row.getString("provider_client_id"),
            List.of((String[]) row.getArray("redirect_uris").getArray()), row.getString("auth_method"),
            row.getString("notes"), row.getBoolean("enabled"), row.getObject("created_at", OffsetDateTime.class),
            row.getLong("active_grants"), row.getObject("last_grant_at", OffsetDateTime.class));
    }

    private static void validateRedirect(String value, boolean allowLoopback) {
        try {
            var uri = URI.create(value);
            var host = uri.getHost();
            if (host != null && uri.getFragment() == null && uri.getUserInfo() == null &&
                ("https".equalsIgnoreCase(uri.getScheme()) ||
                 allowLoopback && "http".equalsIgnoreCase(uri.getScheme()) && Set.of("127.0.0.1", "[::1]", "localhost")
                     .contains(host.toLowerCase(Locale.ROOT)))) return;
        } catch (IllegalArgumentException ignored) {
            // Return the same validation error for malformed and unsupported callback URLs.
        }
        throw new DomainException(400, "MCP_INVALID_REDIRECT", "Callback must use HTTPS or loopback HTTP");
    }
}

CREATE TABLE mcp_service_settings (
    tenant_id varchar(128) PRIMARY KEY,
    enabled boolean NOT NULL,
    confirmed_by varchar(128),
    confirmed_at timestamptz
);
CREATE TABLE mcp_access_token (
    id uuid PRIMARY KEY,
    tenant_id varchar(128) NOT NULL,
    user_id varchar(128) NOT NULL,
    client_name varchar(100) NOT NULL,
    token_hash varchar(64) NOT NULL UNIQUE,
    issued_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    last_used_at timestamptz,
    revoked_at timestamptz
);
CREATE INDEX mcp_access_token_tenant_idx ON mcp_access_token (tenant_id, issued_at DESC);

CREATE TABLE mcp_client (
    id uuid PRIMARY KEY,
    tenant_id varchar(128) NOT NULL,
    name varchar(100) NOT NULL,
    provider_client_id varchar(200) NOT NULL,
    redirect_uris text[] NOT NULL,
    auth_method varchar(32) NOT NULL,
    notes varchar(500) NOT NULL,
    enabled boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, provider_client_id)
);
ALTER TABLE mcp_access_token ADD COLUMN revoked_reason varchar(30);
ALTER TABLE mcp_service_settings ADD COLUMN tasks_allowed boolean NOT NULL DEFAULT true;
ALTER TABLE mcp_access_token ADD COLUMN credential_type varchar(16) NOT NULL DEFAULT 'personal';
ALTER TABLE mcp_service_settings ADD COLUMN admission_mode varchar(20) NOT NULL DEFAULT 'registered';
ALTER TABLE mcp_service_settings ADD COLUMN allowed_hosts text[] NOT NULL DEFAULT '{}';
ALTER TABLE mcp_service_settings ADD COLUMN loopback_allowed boolean NOT NULL DEFAULT false;

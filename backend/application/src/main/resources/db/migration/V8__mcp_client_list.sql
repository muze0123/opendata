ALTER TABLE mcp_client ADD COLUMN deleted_at timestamptz;
ALTER TABLE mcp_access_token ADD COLUMN registered_client_id uuid REFERENCES mcp_client(id);
CREATE INDEX mcp_access_token_registered_client_idx ON mcp_access_token (registered_client_id)
    WHERE registered_client_id IS NOT NULL;

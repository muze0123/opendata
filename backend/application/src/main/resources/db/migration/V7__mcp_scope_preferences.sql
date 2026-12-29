ALTER TABLE mcp_service_settings ADD COLUMN additional_tool_families text[] NOT NULL DEFAULT '{}';
ALTER TABLE mcp_service_settings ADD COLUMN administration_data_requested boolean NOT NULL DEFAULT false;

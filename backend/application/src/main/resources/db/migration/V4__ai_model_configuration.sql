CREATE TABLE ai_model_configuration (
    tenant_id varchar(128) PRIMARY KEY,
    configuration text NOT NULL,
    api_key_ciphertext text NOT NULL
);

# AI 模型配置接口

接口前缀为 `/api/opendata/v1/ai`。使用现有业务后端 JWT 认证。平台为系统管理员授予 `opendata.ai.manage`，为可使用 AI 助手的用户授予 `opendata.ai.chat`。管理员权限包含对话权限。每个租户保存一套配置，后端以认证身份中的 `tenant_id` 为准。

| 方法 | 路径 | 请求 | 返回 |
| --- | --- | --- | --- |
| GET | `/model` | 无 | 配置视图 |
| PUT | `/model` | ModelUpdate | 配置视图 |
| POST | `/model/test` | ModelUpdate | `{"reply":"OK"}`，发送固定测试消息且不保存当前输入 |
| POST | `/chat` | `{"messages":[{"role":"user","content":"问题"}]}` | `{"reply":"模型回复"}` |

配置视图包含 `settings`、`hasApiKey`、`confirmedBy`、`confirmedAt`。ModelUpdate 包含 `settings`、`apiKey`、`egressConfirmed`。API Key 为写入字段，留空时保留原密钥。更换接口格式、地址或内外网部署类型时需要重新提供密钥。启用或测试外部服务需要确认数据外发。已有确认绑定接口格式、地址、模型及部署类型。

`settings` 包含接口格式 `format`（`anthropic` / `openai`）、地址 `baseUrl`、模型 `modelName`、思考强度 `effort`（`low` / `medium` / `high` / `xhigh` / `max`）、最大输出 `maxOutputTokens`（1–128000）、超时 `timeoutSeconds`（1–600）、内网标志 `internal` 和启用标志 `enabled`。OpenAI 配置页隐藏思考强度，使用服务端默认值。支持该参数的 Claude 模型通过 `output_config.effort` 请求，实际可用档位由模型决定。对话最多接收 20 条消息，最后一条必须是用户消息。

部署时将 32 字节随机密钥的 Base64 值作为 `OPENDATA_AI_ENCRYPTION_KEY` 持久注入业务后端。已有密钥使用 AES-GCM 加密保存。外部接口默认允许 DeepSeek、OpenAI、Anthropic 和智谱官方来源。可通过 `OPENDATA_AI_EXTERNAL_ORIGINS` 和 `OPENDATA_AI_INTERNAL_ORIGINS` 分别配置逗号分隔的来源，形如 `https://gateway.example.com`。服务器不跟随上游重定向。

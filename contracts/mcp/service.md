# OpenData MCP 服务

系统设置中的 MCP 服务用于向外部客户端开放业务任务的只读查询。管理员使用现有 `opendata.ai.manage` 权限管理服务和凭据，签发还需要 `opendata.tasks.read`。设置和凭据按认证身份中的租户隔离。启用时每次保存均要求确认数据外发。

| 接口 | 用途 |
| --- | --- |
| GET /api/opendata/v1/mcp/settings | 查询服务状态和最近一次外发确认 |
| PUT /api/opendata/v1/mcp/settings | 提交 enabled 和 confirmed |
| GET /api/opendata/v1/mcp/credentials | 查询当前租户的凭据元数据 |
| POST /api/opendata/v1/mcp/credentials | 提交 clientName 和 validDays（1–30），签发当前用户自己的访问令牌 |
| DELETE /api/opendata/v1/mcp/credentials/{id} | 吊销本租户的指定令牌 |
| POST /api/opendata/v1/mcp/credentials/revoke | 批量吊销：按 `userId` 吊销该用户全部有效凭据，或 `target: "all"` 吊销租户全部有效凭据；后者可附 `alsoDisable: true` 同时关闭 MCP 服务并清除确认记录，返回 `{ count }` |

接入地址为当前平台地址下的 `/api/mcp`。将令牌作为 `Authorization: Bearer <token>` 发送。签发时只返回一次明文，数据库仅保存摘要。服务停用时拒绝全部查询，重新开启后未过期且未吊销的凭据恢复可用。

传输采用 2025-11-25 Streamable HTTP 的 JSON 响应模式，支持 initialize、ping、tools/list、tools/call。应答通知返回 HTTP 202。单一工具 `list_my_tasks` 通过可选的 limit（1–20，默认 10）查询令牌签发人创建或负责的业务任务，返回 ID、标题、状态和更新时间。本接口采用预先签发的 Bearer 令牌，适用于能够设置请求头的服务器端 MCP 客户端。生产反向代理需把 `/api/mcp` 转发给业务后端，上游公开入口应使用 HTTPS。

## 独立 OAuth/OIDC 身份平台

将 `OPENDATA_MCP_OAUTH_ISSUER`、`OPENDATA_MCP_OAUTH_JWK_SET_URI` 和 `OPENDATA_MCP_OAUTH_RESOURCE` 一起配置。Resource 使用客户端实际访问的 MCP 完整地址。OpenData 提供该地址的 Protected Resource Metadata。身份平台负责 OAuth 授权、回调和客户端认证。访问令牌须为可用 JWKS 验证的 JWT，包含目标 Resource audience、`tenant_id`、`sub`、`scope` 中的 `opendata.mcp.read`、`iat`、`exp` 及 `client_id` 或 `azp`。其中 `sub` 必须映射到 OpenData 业务任务使用的用户标识。

仅预注册模式下，先在身份平台注册客户端，再把分配的 Client ID 和注册资料录入 OpenData。白名单模式匹配签名访问令牌中由身份平台验证并签发的 `client_uri` 主机。开放模式接受符合租户、audience 和权限的 OAuth 令牌。OpenData 内停用的预注册客户端在所有模式中均被拒绝。动态客户端注册和客户端元数据文档由选定的身份平台决定是否提供。

外部 JWT 首次成功访问后出现在已授权凭据列表。管理员可吊销指定令牌、某用户当前的全部有效凭据或租户当前的全部有效凭据。吊销立即阻止已记录的访问令牌。是否继续签发新令牌由身份平台的授权和会话状态决定。OAuth 接入策略不改变个人访问令牌的校验规则。

服务设置可在任意准入模式编辑并保存白名单，只有白名单模式使用它校验访问。除任务中心外，OpenData 允许保存其他工具族和系统管理数据的范围偏好。当前 MCP 目录仍仅发布任务工具，保存偏好不会提前开放其他数据。

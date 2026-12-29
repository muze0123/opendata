/**
 * AI 模型配置 / MCP 服务的静态演示数据层。
 *
 * 纯静态托管（分享链接）没有 /api/opendata/v1 后端，生产构建下由本
 * 模块提供等价的本地实现（localStorage 持久化），保证两个页面可打开、
 * 可交互。本地 dev 仍走真实 fetch（见 api.ts 的环境切换）。
 *
 * 后端语义参考：
 * - SessionController：scopes 含 opendata.ai.manage 才有管理权（菜单/路由门控）。
 * - AiModelController：GET /model 无记录时返回默认 Configuration（anthropic、空、未启用）；
 *   保存时按 egressConfirmed 记录确认人/时间；测试连接返回固定 reply。
 * - McpController：settings 默认未启用、registered 准入、空白名单；凭据 /
 *   客户端列表与增删改查；revokeMcpGroup 按用户或全量吊销。
 */
import { AI_MANAGE_SCOPE } from '../ai-model/api';
import type { McpClient, McpClientRegistration, McpCredential, McpSettings } from '../mcp/api';
import type { Session } from '../business-tasks/data/contracts';
import { AI_DEFAULT_SETTINGS } from './staticData';

const STORAGE_KEY = 'opendata-ai-mcp-static-v1';

export interface StaticAiConfiguration {
  settings: typeof AI_DEFAULT_SETTINGS;
  hasApiKey: boolean;
  confirmedBy: string | null;
  confirmedAt: string | null;
}

export type StaticMcpClient = McpClient;

interface Store {
  session: Session;
  ai: StaticAiConfiguration;
  mcp: StaticMcpSettings & {
    credentials: Array<StaticMcpCredential>;
    clients: StaticMcpClient[];
  };
}

export type StaticMcpSettings = McpSettings;

export interface StaticMcpCredential extends McpCredential {
  token?: string;
}

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

function isoNow(): string {
  return new Date().toISOString();
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function read(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (parsed && parsed.session && parsed.ai && parsed.mcp) return parsed;
    }
  } catch {
    // 数据损坏时回退到种子数据
  }
  return seed();
}

function write(store: Store): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 存储不可用（隐私模式等）：仅本次会话内存态可用，不视为错误
  }
}

function seed(): Store {
  return {
    session: { tenantId: 'demo-tenant', userId: 'u-admin', scopes: ['opendata.tasks.read', 'opendata.tasks.write', 'opendata.tasks.dispatch', 'opendata.ai.manage', 'opendata.ai.chat'] },
    ai: { settings: { ...AI_DEFAULT_SETTINGS }, hasApiKey: false, confirmedBy: null, confirmedAt: null },
    mcp: {
      enabled: false,
      confirmedBy: null,
      confirmedAt: null,
      tasksAllowed: true,
      issuer: '',
      admissionMode: 'registered',
      allowedHosts: [],
      loopbackAllowed: false,
      additionalToolFamilies: [],
      administrationDataRequested: false,
      credentials: [],
      clients: [],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Session（业务任务 / 布局 / 路由守卫共用）                            */
/* ------------------------------------------------------------------ */

export function staticSession(): Session {
  const store = read();
  return clone(store.session);
}

export function staticHasManageScope(): boolean {
  return staticSession().scopes.includes(AI_MANAGE_SCOPE);
}

/* ------------------------------------------------------------------ */
/* AI 模型配置                                                          */
/* ------------------------------------------------------------------ */

export function staticLoadModel(): StaticAiConfiguration {
  const store = read();
  return clone(store.ai);
}

export interface StaticAiUpdate {
  settings: typeof AI_DEFAULT_SETTINGS;
  apiKey: string;
  egressConfirmed: boolean;
}

function sameDestination(a: typeof AI_DEFAULT_SETTINGS, b: typeof AI_DEFAULT_SETTINGS): boolean {
  return a.format === b.format && a.baseUrl.trim() === b.baseUrl.trim()
    && a.modelName.trim() === b.modelName.trim() && a.internal === b.internal;
}

export function staticSaveModel(update: StaticAiUpdate): StaticAiConfiguration {
  const store = read();
  const previous = store.ai;
  const settings = { ...update.settings, baseUrl: update.settings.baseUrl.trim(), modelName: update.settings.modelName.trim() };
  if (update.apiKey.trim()) store.ai.hasApiKey = true;
  const renewed = !settings.internal && update.egressConfirmed;
  const retain = !settings.internal && sameDestination(settings, previous.settings);
  store.ai = {
    settings,
    hasApiKey: store.ai.hasApiKey,
    confirmedBy: renewed ? store.session.userId : retain ? previous.confirmedBy : null,
    confirmedAt: renewed ? isoNow() : retain ? previous.confirmedAt : null,
  };
  write(store);
  return clone(store.ai);
}

/** 测试连接：静态环境无真实模型服务，返回固定成功回复（与后端测试消息语义一致）。 */
export function staticTestModel(): { reply: string } {
  return { reply: 'OK' };
}

/* ------------------------------------------------------------------ */
/* MCP 服务                                                             */
/* ------------------------------------------------------------------ */

function readSettings(store: Store): McpSettings {
  const { credentials: _credentials, clients: _clients, ...settings } = store.mcp;
  return clone(settings as McpSettings);
}

export function staticGetMcpSettings(): McpSettings {
  return readSettings(read());
}

export interface StaticMcpSettingsUpdate {
  enabled: boolean;
  confirmed: boolean;
  tasksAllowed: boolean;
  admissionMode: 'registered' | 'allowlist' | 'open';
  allowedHosts: string[];
  loopbackAllowed: boolean;
  additionalToolFamilies: string[];
  administrationDataRequested: boolean;
}

const HOST_PATTERN = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
const ADDITIONAL_TOOL_FAMILIES = ['vehicles', 'parts', 'certificates', 'regulations', 'home', 'messages', 'settings'];

export function staticSaveMcpSettings(update: StaticMcpSettingsUpdate): McpSettings {
  const store = read();
  if (update.enabled && !update.confirmed) {
    throw new Error('MCP_CONFIRMATION_REQUIRED');
  }
  if (update.admissionMode && !['registered', 'allowlist', 'open'].includes(update.admissionMode)) {
    throw new Error('INVALID_REQUEST');
  }
  if (update.allowedHosts.length > 100 || update.allowedHosts.some(host => !HOST_PATTERN.test(host))) {
    throw new Error('MCP_INVALID_HOST');
  }
  const families = [...new Set(update.additionalToolFamilies)];
  if (families.length > ADDITIONAL_TOOL_FAMILIES.length
    || families.some(family => !ADDITIONAL_TOOL_FAMILIES.includes(family))) {
    throw new Error('INVALID_REQUEST');
  }
  store.mcp.enabled = update.enabled;
  store.mcp.tasksAllowed = update.tasksAllowed;
  store.mcp.admissionMode = update.admissionMode;
  store.mcp.allowedHosts = [...new Set(update.allowedHosts)];
  store.mcp.loopbackAllowed = update.loopbackAllowed;
  store.mcp.additionalToolFamilies = families;
  store.mcp.administrationDataRequested = update.administrationDataRequested;
  if (update.enabled && update.confirmed) {
    store.mcp.confirmedBy = store.session.userId;
    store.mcp.confirmedAt = isoNow();
  }
  if (!update.enabled) {
    store.mcp.confirmedBy = null;
    store.mcp.confirmedAt = null;
  }
  write(store);
  return readSettings(store);
}

export function staticListMcpCredentials(): McpCredential[] {
  const store = read();
  return clone(store.mcp.credentials.map(({ token: _token, ...credential }: StaticMcpCredential) => credential));
}

export function staticCreateMcpCredential(clientName: string, validDays: number): { credential: McpCredential; token: string } {
  if (!clientName.trim() || clientName.length > 100) throw new Error('INVALID_REQUEST');
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 30) throw new Error('INVALID_REQUEST');
  const store = read();
  if (!store.mcp.enabled) throw new Error('MCP_DISABLED');
  const now = new Date();
  const expires = new Date(now.getTime() + validDays * 86400_000);
  const bytes = new Uint8Array(24);
  (globalThis.crypto ?? { getRandomValues: (b: Uint8Array) => b }).getRandomValues?.(bytes);
  const token = `odmcp_${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`;
  const credential: StaticMcpCredential = {
    id: uid(),
    userId: store.session.userId,
    clientName: clientName.trim(),
    issuedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    lastUsedAt: null,
    revokedAt: null,
    revokedReason: null,
    credentialType: 'personal',
  };
  store.mcp.credentials.unshift(credential);
  write(store);
  const { token: _token, ...publicCredential } = credential;
  return { credential: publicCredential, token };
}

export function staticRevokeMcpCredential(id: string, reason = 'ADMIN_SINGLE'): number {
  const store = read();
  const target = store.mcp.credentials.find((item: McpCredential) => item.id === id && !item.revokedAt);
  if (!target) throw new Error('MCP_CREDENTIAL_NOT_FOUND');
  target.revokedAt = isoNow();
  target.revokedReason = reason;
  write(store);
  return 1;
}

export function staticRevokeMcpGroup(userId?: string, alsoDisable = false): { count: number } {
  const store = read();
  let count = 0;
  for (const credential of store.mcp.credentials) {
    if (!credential.revokedAt && (!userId || credential.userId === userId)) {
      credential.revokedAt = isoNow();
      credential.revokedReason = userId ? 'ADMIN_USER' : 'ADMIN_ALL';
      count += 1;
    }
  }
  if (alsoDisable) {
    store.mcp.enabled = false;
    store.mcp.confirmedBy = null;
    store.mcp.confirmedAt = null;
  }
  write(store);
  return { count };
}

export function staticListMcpClients(): StaticMcpClient[] {
  const store = read();
  return clone(store.mcp.clients);
}

const REDIRECT_PATTERN = /^(https:\/\/[^\s]+|http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/\S*)?)$/i;

export function staticRegisterMcpClient(input: McpClientRegistration): StaticMcpClient {
  const name = input.name.trim();
  const providerClientId = input.providerClientId.trim();
  const redirects = [...new Set(input.redirectUris.map(uri => uri.trim()).filter(Boolean))];
  if (!name || name.length > 100) throw new Error('INVALID_REQUEST');
  if (!providerClientId || providerClientId.length > 200) throw new Error('INVALID_REQUEST');
  if (!redirects.length || redirects.length > 5 || redirects.some(uri => !REDIRECT_PATTERN.test(uri))) {
    throw new Error('MCP_INVALID_REDIRECT');
  }
  if (!['none', 'client_secret_basic', 'client_secret_post'].includes(input.authMethod)) throw new Error('INVALID_REQUEST');
  if (input.notes.length > 500) throw new Error('INVALID_REQUEST');
  const store = read();
  if (store.mcp.clients.some(client => client.providerClientId === providerClientId)) {
    throw new Error('DATA_CONFLICT');
  }
  const client: StaticMcpClient = {
    type: 'registered',
    id: uid(),
    name,
    providerClientId,
    redirectUris: redirects,
    authMethod: input.authMethod,
    notes: input.notes,
    enabled: true,
    createdAt: isoNow(),
    activeGrants: 0,
    lastGrantAt: null,
  };
  store.mcp.clients.push(client);
  write(store);
  return clone(client);
}

export function staticUpdateMcpClient(id: string, input: McpClientRegistration): StaticMcpClient {
  const name = input.name.trim();
  const providerClientId = input.providerClientId.trim();
  const redirects = [...new Set(input.redirectUris.map(uri => uri.trim()).filter(Boolean))];
  if (!name || name.length > 100) throw new Error('INVALID_REQUEST');
  if (!redirects.length || redirects.length > 5 || redirects.some(uri => !REDIRECT_PATTERN.test(uri))) {
    throw new Error('MCP_INVALID_REDIRECT');
  }
  const store = read();
  const target = store.mcp.clients.find(client => client.id === id);
  if (!target) throw new Error('MCP_CLIENT_NOT_FOUND');
  if (store.mcp.clients.some(client => client.id !== id && client.providerClientId === providerClientId)) {
    throw new Error('DATA_CONFLICT');
  }
  target.name = name;
  target.providerClientId = providerClientId;
  target.redirectUris = redirects;
  target.authMethod = input.authMethod;
  target.notes = input.notes;
  write(store);
  return clone(target);
}

export function staticSetMcpClientState(id: string, enabled: boolean): StaticMcpClient {
  const store = read();
  const target = store.mcp.clients.find(client => client.id === id);
  if (!target) throw new Error('MCP_CLIENT_NOT_FOUND');
  target.enabled = enabled;
  write(store);
  return clone(target);
}

export function staticDeleteMcpClient(id: string): void {
  const store = read();
  const index = store.mcp.clients.findIndex(client => client.id === id);
  if (index < 0) throw new Error('MCP_CLIENT_NOT_FOUND');
  store.mcp.clients.splice(index, 1);
  write(store);
}

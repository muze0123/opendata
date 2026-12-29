import { useAuthStore } from '../auth/stores/auth';
import {
  staticCreateMcpCredential, staticDeleteMcpClient, staticGetMcpSettings, staticListMcpClients,
  staticListMcpCredentials, staticRegisterMcpClient, staticRevokeMcpCredential, staticRevokeMcpGroup,
  staticSaveMcpSettings, staticSetMcpClientState, staticUpdateMcpClient,
  type StaticMcpSettingsUpdate,
} from '../ai-static/staticApi';

export interface McpSettings {
  enabled: boolean;
  confirmedBy: string | null;
  confirmedAt: string | null;
  tasksAllowed: boolean;
  issuer: string;
  admissionMode: 'registered' | 'allowlist' | 'open';
  allowedHosts: string[];
  loopbackAllowed: boolean;
  additionalToolFamilies: string[];
  administrationDataRequested: boolean;
}

export interface McpCredential {
  id: string;
  userId: string;
  clientName: string;
  issuedAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  revokedReason: string | null;
  credentialType: 'personal' | 'oauth';
}

async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = useAuthStore().token;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/opendata/v1/mcp${path}`, {
    method, headers, body: body && JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.code ?? 'SERVICE_UNAVAILABLE');
  return result as T;
}

/**
 * 静态兜底：纯静态托管（分享链接）没有 /api/opendata/v1 后端，spa.py 把
 * /mcp/* 回退成 index.html（非 JSON）→ request 抛 SERVICE_UNAVAILABLE。
 * 生产构建改走本地演示数据层（localStorage），dev 仍走真实后端。
 */
async function requestWithStatic<T>(path: string, method: string, body: unknown, fallback: () => T | Promise<T>): Promise<T> {
  if (import.meta.env.PROD) return fallback();
  try {
    return await request<T>(path, method, body as object | undefined);
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'SERVICE_UNAVAILABLE') return fallback();
    throw cause;
  }
}

export const getMcpSettings = (): Promise<McpSettings> =>
  requestWithStatic('/settings', 'GET', undefined, staticGetMcpSettings);

export const saveMcpSettings = (settings: Pick<McpSettings, 'enabled' | 'tasksAllowed' | 'admissionMode' | 'allowedHosts' | 'loopbackAllowed' | 'additionalToolFamilies' | 'administrationDataRequested'>, confirmed: boolean): Promise<McpSettings> => {
  const update: StaticMcpSettingsUpdate = { ...settings, confirmed };
  return requestWithStatic('/settings', 'PUT', update, () => staticSaveMcpSettings(update));
};

export const listMcpCredentials = (): Promise<McpCredential[]> =>
  requestWithStatic('/credentials', 'GET', undefined, staticListMcpCredentials);

export const createMcpCredential = (clientName: string, validDays: number): Promise<{ credential: McpCredential; token: string }> =>
  requestWithStatic('/credentials', 'POST', { clientName, validDays }, () => staticCreateMcpCredential(clientName, validDays));

export const revokeMcpCredential = (id: string): Promise<void> =>
  requestWithStatic('/credentials/' + encodeURIComponent(id), 'DELETE', undefined, () => {
    staticRevokeMcpCredential(id);
  });

export interface McpClientRegistration {
  name: string;
  providerClientId: string;
  redirectUris: string[];
  authMethod: 'none' | 'client_secret_basic' | 'client_secret_post';
  notes: string;
}

export interface McpClient extends McpClientRegistration {
  type?: 'registered' | 'metadata' | 'dynamic';
  id: string;
  enabled: boolean;
  createdAt: string;
  activeGrants: number;
  lastGrantAt: string | null;
}

export const listMcpClients = (): Promise<McpClient[]> =>
  requestWithStatic('/clients', 'GET', undefined, staticListMcpClients);

export const registerMcpClient = (input: McpClientRegistration): Promise<McpClient> =>
  requestWithStatic('/clients', 'POST', input, () => staticRegisterMcpClient(input));

export const setMcpClientState = (id: string, enabled: boolean): Promise<McpClient> =>
  requestWithStatic(`/clients/${encodeURIComponent(id)}/state`, 'PUT', { enabled }, () => staticSetMcpClientState(id, enabled));

export const revokeMcpGroup = (userId?: string, alsoDisable = false): Promise<{ count: number }> =>
  requestWithStatic('/credentials/revoke', 'POST', userId
    ? { userId }
    : { target: 'all', alsoDisable }, () => staticRevokeMcpGroup(userId, alsoDisable));

export const updateMcpClient = (id: string, registration: McpClientRegistration): Promise<McpClient> =>
  requestWithStatic(`/clients/${encodeURIComponent(id)}`, 'PUT', registration, () =>
    staticUpdateMcpClient(id, registration));

export const deleteMcpClient = (id: string): Promise<void> =>
  requestWithStatic('/clients/' + encodeURIComponent(id), 'DELETE', undefined, () => {
    staticDeleteMcpClient(id);
  });

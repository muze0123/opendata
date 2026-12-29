import { useAuthStore } from '../auth/stores/auth';
import {
  staticLoadModel, staticSaveModel, staticTestModel,
  type StaticAiConfiguration, type StaticAiUpdate,
} from '../ai-static/staticApi';

export const AI_MANAGE_SCOPE = 'opendata.ai.manage';

export interface ModelSettings {
  format: 'anthropic' | 'openai';
  baseUrl: string;
  modelName: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  maxOutputTokens: number;
  timeoutSeconds: number;
  internal: boolean;
  enabled: boolean;
}

export interface ModelConfiguration {
  settings: ModelSettings;
  hasApiKey: boolean;
  confirmedBy: string | null;
  confirmedAt: string | null;
}

export interface ModelUpdate {
  settings: ModelSettings;
  apiKey: string;
  egressConfirmed: boolean;
}

export class AiApiError extends Error {
  constructor(readonly code: string) { super(code); }
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const token = useAuthStore().token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/opendata/v1/ai${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new AiApiError(result?.code ?? 'SERVICE_UNAVAILABLE');
  return result as T;
}

/**
 * 静态兜底：纯静态托管（分享链接）没有 /api/opendata/v1 后端，spa.py 把
 * /ai/* 回退成 index.html（非 JSON）→ request 抛 SERVICE_UNAVAILABLE。
 * 生产构建改走本地演示数据层（localStorage），dev 仍走真实后端。
 * 测试连接在静态环境无真实模型服务，返回固定成功回复。
 */
async function requestWithStatic<T>(path: string, method: string, body: unknown, fallback: () => T | Promise<T>): Promise<T> {
  if (import.meta.env.PROD) return fallback();
  try {
    return await request<T>(path, method, body);
  } catch (cause) {
    if (cause instanceof AiApiError && cause.code === 'SERVICE_UNAVAILABLE') return fallback();
    throw cause;
  }
}

export const loadModel = (): Promise<ModelConfiguration> =>
  requestWithStatic<StaticAiConfiguration & ModelConfiguration>('/model', 'GET', undefined, staticLoadModel);

export const saveModel = (update: ModelUpdate): Promise<ModelConfiguration> =>
  requestWithStatic<StaticAiConfiguration & ModelConfiguration>('/model', 'PUT', update, () => staticSaveModel(update as StaticAiUpdate));

export const testModel = (update: ModelUpdate): Promise<{ reply: string }> =>
  requestWithStatic('/model/test', 'POST', update, staticTestModel);

export const chatWithModel = (messages: { role: 'user' | 'assistant'; content: string }[]) =>
  request<{ reply: string }>('/chat', 'POST', { messages });

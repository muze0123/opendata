import { useAuthStore } from "../auth/stores/auth";
import { staticApi } from "./staticApi";

export class WorkflowError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/**
 * 流程配置数据入口。
 * - 本地 dev（npm run dev）：请求真实 /api/workflow 服务，行为不变。
 * - 生产构建（含 vite preview 与 Vercel 静态托管）：无后端承载，
 *   改用 localStorage 数据层。切换依据 import.meta.env.PROD。
 */
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (import.meta.env.PROD) {
    try {
      return await staticApi<T>(path, method, body);
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "server";
      throw new WorkflowError(code);
    }
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`/api/workflow/${path}`, {
      method,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${useAuthStore().token}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new WorkflowError(data.code);
    return data;
  } catch (e) {
    if (e instanceof WorkflowError) throw e;
    throw new WorkflowError("network");
  } finally {
    clearTimeout(timer);
  }
}

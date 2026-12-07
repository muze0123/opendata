import { useAuthStore } from "../auth/stores/auth";
import { staticApi } from "./staticApi";

export class WorkflowError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

let staticFallbackNotified = false;
function viaStatic<T>(path: string, method: string, body?: unknown): Promise<T> {
  if (!staticFallbackNotified) {
    staticFallbackNotified = true;
    console.warn(
      "[workflow] 流程服务不可用，已切换到本地演示数据（localStorage）。",
    );
  }
  return staticApi<T>(path, method, body).catch((e) => {
    const code = (e as { code?: string })?.code ?? "server";
    throw new WorkflowError(code);
  });
}

/**
 * 流程配置数据入口。
 * - 生产构建（vite preview / Vercel 静态托管）：无后端承载，直接用本地数据层。
 * - 本地 dev：优先请求真实 /api/workflow；仅当连接层失败（服务未启动、
 *   代理返回非 JSON）时降级到本地数据层，业务错误（4xx 带 code）不降级。
 */
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (import.meta.env.PROD) return viaStatic<T>(path, method, body);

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
    let data: { code?: string };
    try {
      data = await response.json();
    } catch {
      // 代理 500 返回 HTML/纯文本：连接层失败，降级
      return viaStatic<T>(path, method, body);
    }
    if (!response.ok) throw new WorkflowError(data.code ?? "server");
    return data as T;
  } catch (e) {
    if (e instanceof WorkflowError) throw e;
    // 网络中断或超时：连接层失败，降级
    return viaStatic<T>(path, method, body);
  } finally {
    clearTimeout(timer);
  }
}

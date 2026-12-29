import { useAuthStore } from "../auth/stores/auth";
import { staticApi } from "./staticApi";

export class WorkflowError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

type WorkflowSource = "remote" | "static";
const SOURCE_KEY = "opendata-workflow-source";
let sourceCheck: Promise<WorkflowSource> | undefined;

async function viaStatic<T>(path: string, method: string, body?: unknown): Promise<T> {
  try {
    return await staticApi<T>(path, method, body);
  } catch (error) {
    throw new WorkflowError((error as { code?: string })?.code ?? "server");
  }
}

async function viaRemote<T>(path: string, method: string, body?: unknown): Promise<T> {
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
    const data = await response.json() as { code?: string } | null;
    if (!response.ok) throw new WorkflowError(data?.code ?? "server");
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

// Select a source before any write. Losing a remote connection must not
// turn an unknown workflow result into a local automatic approval.
async function selectSource(): Promise<WorkflowSource> {
  const stored = sessionStorage.getItem(SOURCE_KEY);
  if (stored === "remote" || stored === "static") return stored;
  let source: WorkflowSource = "remote";
  try {
    await viaRemote("bootstrap", "GET");
  } catch (error) {
    if (error instanceof WorkflowError) throw error;
    source = "static";
  }
  sessionStorage.setItem(SOURCE_KEY, source);
  return source;
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  if (import.meta.env.PROD) return viaStatic<T>(path, method, body);
  sourceCheck ??= selectSource().catch((error) => {
    sourceCheck = undefined;
    throw error;
  });
  if (await sourceCheck === "static") return viaStatic<T>(path, method, body);
  try {
    return await viaRemote<T>(path, method, body);
  } catch (error) {
    if (error instanceof WorkflowError) throw error;
    throw new WorkflowError("server");
  }
}

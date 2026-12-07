/**
 * 静态演示数据层。
 *
 * Vercel 等纯静态托管没有 /api/workflow 后端，生产构建下由本模块提供
 * 等价的本地实现（localStorage 持久化），保证流程配置页可打开、可交互。
 * 本地 dev 仍走真实 fetch（见 api.ts 的环境切换）。
 */
import type {
  Bootstrap,
  Definition,
  FormField,
  WorkflowNode,
} from "./data/model";
import { dictionaries, platforms } from "./staticData";

const STORAGE_KEY = "opendata-workflow-static-v1";

interface Store {
  definitions: Definition[];
}

function formFields(platformCode: string, formCode: string): FormField[] {
  const form = platforms
    .find((p) => p.code === platformCode)
    ?.forms.find((f) => f.code === formCode);
  return form ? form.fields.map((field) => ({ ...field })) : [];
}

function validBinding(platformCode: string, formCode: string): boolean {
  return Boolean(
    platforms
      .find((p) => p.code === platformCode)
      ?.forms.some((f) => f.code === formCode),
  );
}

function seed(): Store {
  const review = (id: string, name: string): WorkflowNode => ({
    id: `${id}-review`,
    kind: "review",
    name,
    assignment: { mode: "projectRoles", ids: ["projectOwner"] },
    approval: "any",
  });
  const definitions: Definition[] = [
    {
      id: "demo-task-dispatch",
      platformCode: "opendata",
      formCode: "regulation",
      formFields: formFields("opendata", "regulation"),
      name: "任务下发审批",
      description: "演示流程：任务下发后由负责人审批。",
      type: "normal",
      enabled: false,
      revision: 1,
      nodes: [],
    },
    {
      id: "hmg-approval",
      platformCode: "hmg",
      formCode: "certificate-management",
      formFields: formFields("hmg", "certificate-management"),
      name: "HMG审批流程",
      description: "演示流程：HMG 业务审批。",
      type: "normal",
      enabled: false,
      revision: 1,
      nodes: [],
    },
    {
      id: "builtin-extension",
      name: "申请延期",
      description: "系统内置流程，结构锁定，仅可调整审核指派。",
      type: "project",
      enabled: true,
      builtin: "extension",
      revision: 1,
      nodes: [
        {
          id: "extension-execute",
          kind: "execute",
          name: "系统自动完成",
          assignment: { mode: "auto", ids: [] },
          approval: "all",
        },
        review("extension", "延期审批"),
      ],
    },
    {
      id: "builtin-risk",
      name: "添加风险",
      description: "系统内置流程，结构锁定，仅可调整审核指派。",
      type: "project",
      enabled: false,
      builtin: "risk",
      revision: 1,
      nodes: [
        {
          id: "risk-execute",
          kind: "execute",
          name: "风险处置",
          assignment: { mode: "field", ids: [], field: "responsible" },
          approval: "all",
        },
        review("risk", "风险关闭确认"),
      ],
    },
    {
      id: "ecoc-approval",
      platformCode: "ecoc",
      formCode: "whole-order-review",
      formFields: formFields("ecoc", "whole-order-review"),
      name: "ECOC审批流程",
      description: "演示流程：ECOC 业务审批。",
      type: "normal",
      enabled: false,
      revision: 1,
      nodes: [],
    },
  ];
  return { definitions };
}

function read(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (Array.isArray(parsed.definitions)) return parsed;
    }
  } catch {
    /* 损坏数据回退到种子 */
  }
  const initial = seed();
  write(initial);
  return initial;
}

function write(store: Store): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function fail(code: string): never {
  const error = new Error(code) as Error & { code: string };
  error.code = code;
  throw error;
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const bodyOf = (body: unknown): Record<string, unknown> =>
  body && typeof body === "object" ? (body as Record<string, unknown>) : {};

function structureOf(definition: Definition): string {
  return JSON.stringify(
    definition.nodes.map((node) => [node.id, node.kind, node.name]),
  );
}

function assertName(name: string): void {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 20) fail("basic");
}

function assertUnique(name: string, store: Store, excludeId?: string): void {
  const trimmed = name.trim();
  if (
    store.definitions.some(
      (d) => d.id !== excludeId && d.name.trim() === trimmed,
    )
  ) {
    fail("duplicate");
  }
}

/** 与后端 api() 同签名，供生产静态构建调用。 */
export async function staticApi<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  await Promise.resolve();
  const store = read();
  const parts = path.split("/").filter(Boolean);
  const [resource, id, operation] = parts;
  const payload = bodyOf(body);

  if (resource === "bootstrap" && method === "GET") {
    const result: Bootstrap = {
      definitions: clone(store.definitions),
      platforms: clone(platforms),
      dictionaries: clone(dictionaries),
    };
    return result as T;
  }

  if (resource === "definitions") {
    if (method === "POST" && !id) {
      const name = String(payload.name ?? "");
      assertName(name);
      assertUnique(name, store);
      const type = payload.type;
      const platformCode = String(payload.platformCode ?? "");
      const formCode = String(payload.formCode ?? "");
      if (type !== "normal" && type !== "project") fail("basic");
      if (!validBinding(platformCode, formCode)) fail("binding");
      const created: Definition = {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: String(payload.description ?? ""),
        type,
        platformCode,
        formCode,
        formFields: formFields(platformCode, formCode),
        enabled: false,
        revision: 1,
        nodes: [],
      };
      store.definitions.push(created);
      write(store);
      return clone(created) as T;
    }
    if (id && method === "PUT" && operation === "status") {
      const current = store.definitions.find((d) => d.id === id);
      if (!current) fail("missing");
      if (current.builtin) fail("locked");
      if (payload.revision !== current.revision) fail("conflict");
      current.enabled = Boolean(payload.enabled);
      current.revision += 1;
      write(store);
      return clone(current) as T;
    }
    if (id && method === "PUT") {
      const current = store.definitions.find((d) => d.id === id);
      if (!current) fail("missing");
      if (current.enabled) fail("locked");
      if (payload.revision !== current.revision) fail("conflict");
      const incoming = payload as unknown as Definition;
      assertName(incoming.name);
      assertUnique(incoming.name, store, id);
      if (current.builtin) {
        if (
          incoming.builtin !== current.builtin ||
          structureOf(incoming) !== structureOf(current)
        ) {
          fail("locked");
        }
        incoming.nodes = current.nodes;
      }
      incoming.id = id;
      incoming.enabled = false;
      incoming.builtin = current.builtin;
      incoming.revision = current.revision + 1;
      store.definitions = store.definitions.map((d) =>
        d.id === id ? incoming : d,
      );
      write(store);
      return clone(incoming) as T;
    }
    if (id && method === "DELETE") {
      const current = store.definitions.find((d) => d.id === id);
      if (!current) fail("missing");
      if (current.builtin || current.enabled) fail("locked");
      store.definitions = store.definitions.filter((d) => d.id !== id);
      write(store);
      return undefined as T;
    }
  }

  fail("missing");
}

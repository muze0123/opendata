import { formFields } from './registry.mjs';
import { platforms, validateBinding, assertUniqueBinding } from "./catalog.mjs";
import { publishDefinition, synchronizeInstance } from "./warmflow.mjs";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  builtins,
  validateDefinition,
  normalizeFormContext,
  start,
  act,
  terminate,
  DomainError,
  dictionaries,
  completeExternal,
} from "./engine.mjs";
const directory = fileURLToPath(
  new URL("../../.workflow-data/", import.meta.url),
);
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(
  process.env.WORKFLOW_DB ?? `${directory}workflow.sqlite`,
);
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (kind TEXT,id TEXT,data TEXT,PRIMARY KEY(kind,id));",
);
const all = (kind) =>
  db
    .prepare("SELECT data FROM records WHERE kind=?")
    .all(kind)
    .map((r) => JSON.parse(r.data));
const get = (kind, id) => {
  const r = db
    .prepare("SELECT data FROM records WHERE kind=? AND id=?")
    .get(kind, id);
  if (!r) throw new DomainError("missing", 404);
  return JSON.parse(r.data);
};
const put = (kind, item) =>
  db
    .prepare("INSERT OR REPLACE INTO records VALUES (?,?,?)")
    .run(kind, item.id, JSON.stringify(item));
for (const def of builtins()) {
  const existing = all("definition").find(item => item.id === def.id);
  const binding = { platformCode: 'opendata', formCode: def.builtin === 'extension' ? 'activity-extension' : 'activity-risk' };
  if (!existing) put("definition", { ...def, ...binding });
  else if (!existing.platformCode && !existing.formCode) put("definition", { ...existing, ...binding });
}
const requireValue = (value, code = "basic") => {
  if (!value) throw new DomainError(code);
};
function effects(instance) {
  for (const e of instance.effects.filter((e) => !e.applied)) {
    if (e.type === "extendActivity") {
      const a = get("activity", e.activityId);
      a.planEnd = new Date(Date.parse(a.planEnd) + e.days * 86400000)
        .toISOString()
        .slice(0, 10);
      a.extensionPending = false;
      put("activity", a);
    }
    if (e.type === "extensionDeclined") {
      const a = get("activity", e.activityId);
      a.extensionPending = false;
      put("activity", a);
    }
    if (e.type === "resolveRisk") {
      const r = get("risk", e.riskId);
      r.status = "resolved";
      put("risk", r);
    }
    if (
      ["extendActivity", "extensionDeclined", "resolveRisk", "cc"].includes(
        e.type,
      )
    )
      put("message", {
        id: randomUUID(),
        type: e.type,
        instanceId: instance.id,
        at: new Date().toISOString(),
        recipients: e.recipients ?? [instance.initiator],
      });
    e.applied = true;
  }
}
// Retain materialized notification content from definitions created before
// template management was retired. Historical template records remain untouched.
function inlineMessageContent(definition) {
  definition.formFields ??= formFields(definition);
  const visit = (nodes) => {
    for (const node of nodes) {
      if (node.message?.source === "template") {
        const legacy = all("template").find(item => item.id === node.message.templateId);
        node.message.title ||= legacy?.title ?? "";
        node.message.content ||= legacy?.content ?? "";
        node.message.attachments ??= legacy?.attachments ?? [];
        node.message.source = "custom";
        delete node.message.templateId;
      }
      for (const branch of node.branches ?? []) visit(branch.nodes);
    }
  };
  visit(definition.nodes);
  return definition;
}

export function dispatch(method, path, body, actor) {
  const parts = path.split("/").filter(Boolean).slice(2),
    [resource, id, operation] = parts;
  if (method === "GET" && resource === "bootstrap")
    return {
      definitions: all("definition").map(inlineMessageContent),
      instances: all("instance"),
      activities: all("activity"),
      risks: all("risk"),
      messages: all("message"),
      dictionaries,
      platforms,
      adapters: Object.fromEntries(
        ["email", "sms", "lims", "tara"].map((channel) => [
          channel,
          Boolean(process.env[`WORKFLOW_${channel.toUpperCase()}_URL`]),
        ]),
      ),
    };
  if (resource === 'submissions' && method === 'POST' && !id) {
    validateBinding(body);
    requireValue(typeof body.requestId === 'string' && /^[A-Za-z0-9._-]{1,128}$/.test(body.requestId), 'basic');
    const request = JSON.stringify({ platformCode:body.platformCode, formCode:body.formCode, context:body.context ?? {} });
    const existing = db.prepare("SELECT data FROM records WHERE kind='submission' AND id=?").get(body.requestId);
    if (existing) {
      const saved = JSON.parse(existing.data);
      requireValue(saved.request === request, 'conflict');
      return saved;
    }
    const matches = all('definition').filter(item => item.enabled && item.platformCode === body.platformCode && item.formCode === body.formCode);
    requireValue(matches.length <= 1, 'bindingConflict');
    const instance = matches.length ? dispatch('POST', '/api/workflow/instances', {
      definitionId:matches[0].id, platformCode:body.platformCode, formCode:body.formCode, context:body.context ?? {},
    }, actor) : undefined;
    const receipt = {
      id:body.requestId, request, platformCode:body.platformCode, formCode:body.formCode,
      status:instance?.status ?? 'completed',
      approvalResult: !instance || instance.status === 'completed' ? 'approved' : 'pending',
      approvalRequired:Boolean(instance), instance,
      context:instance?.context ?? normalizeFormContext(formFields(body), body.context),
      createdAt:new Date().toISOString(),
    };
    put('submission', receipt);
    return receipt;
  }
  if (resource === "definitions") {
    if (method === "POST" && !id) {
      validateDefinition({ ...body, nodes: [] }, false);
      validateBinding(body);
      requireValue(
        !all("definition").some(
          (d) => d.name.toLowerCase() === body.name.trim().toLowerCase(),
        ),
        "duplicate",
      );
      const d = {
        id: randomUUID(),
        name: body.name.trim(),
        type: body.type,
        description: body.description,
        platformCode: body.platformCode,
        formCode: body.formCode,
        formFields: formFields(body),
        enabled: false,
        revision: 1,
        nodes: [],
      };
      put("definition", d);
      return d;
    }
    const d = inlineMessageContent(get("definition", id));
    if (method === "DELETE") {
      requireValue(!d.enabled && !d.builtin, "locked");
      requireValue(
        !all("instance").some((i) => i.definitionId === id),
        "referenced",
      );
      db.prepare("DELETE FROM records WHERE kind=? AND id=?").run(
        "definition",
        id,
      );
      return {};
    }
    if (method === "PUT") {
      requireValue(body.revision === d.revision, "conflict");
      if (operation === "status") {
        if (body.enabled) {
          validateDefinition(d);
          validateBinding(d);
          assertUniqueBinding(d, all('definition'));
        }
        d.enabled = !!body.enabled;
      } else {
        requireValue(!d.enabled || d.builtin, "locked");
        requireValue(body.type === d.type, "locked");
        body.formFields = formFields(body);
        validateDefinition(body);
        validateBinding(body);
        if (d.builtin) requireValue(body.platformCode === d.platformCode && body.formCode === d.formCode, 'locked');
        requireValue(
          !all("definition").some(
            (v) =>
              v.id !== id &&
              v.name.toLowerCase() === body.name.trim().toLowerCase(),
          ),
          "duplicate",
        );
        if (d.builtin) {
          const canonical = structuredClone(d.nodes),
            incoming = structuredClone(body.nodes);
          canonical
            .filter((n) => n.kind === "review")
            .forEach((n) => {
              delete n.assignment;
              delete n.approval;
            });
          incoming
            .filter((n) => n.kind === "review")
            .forEach((n) => {
              delete n.assignment;
              delete n.approval;
            });
          requireValue(
            JSON.stringify(canonical) === JSON.stringify(incoming) &&
              body.name === d.name,
            "locked",
          );
        }
        Object.assign(d, {
          name: body.name.trim(),
          description: body.description,
          platformCode: body.platformCode,
          formCode: body.formCode,
          formFields: body.formFields,
          nodes: body.nodes,
        });
      }
      d.revision++;
      put("definition", d);
      return d;
    }
  }
  if (resource === "instances") {
    if (method === "POST" && !id) {
      let definitionId = body.definitionId;
      if (!definitionId) {
        validateBinding(body);
        const matches = all('definition').filter(item => item.enabled && item.platformCode === body.platformCode && item.formCode === body.formCode);
        requireValue(matches.length === 1, matches.length ? 'bindingConflict' : 'noWorkflow');
        definitionId = matches[0].id;
      }
      const d = inlineMessageContent(get("definition", definitionId));
      validateBinding(d);
      if (body.platformCode || body.formCode) requireValue(body.platformCode === d.platformCode && body.formCode === d.formCode, 'binding');
      const context = body.context ?? {};
      context.returnCount = 0;
      if (d.builtin) {
        requireValue(
          context.activityId && context.projectRoles?.projectOwner?.length,
          "context",
        );
        const activity = get("activity", context.activityId);
        if (d.builtin === "extension") {
          requireValue(
            !activity.extensionPending &&
              Number.isInteger(context.extensionDays) &&
              context.extensionDays > 0 &&
              context.extensionDays <= 365,
            "context",
          );
          activity.extensionPending = true;
          put("activity", activity);
        } else {
          requireValue(
            context.responsible && context.riskDescription?.trim(),
            "context",
          );
          const risk = {
            id: randomUUID(),
            activityId: activity.id,
            description: context.riskDescription,
            responsible: context.responsible,
            status: "processing",
          };
          put("risk", risk);
          context.riskId = risk.id;
        }
      }
      const instance = start(d, context, actor);
      effects(instance);
      put("instance", instance);
      return instance;
    }
    if (method === "POST" && id) {
      const i = get("instance", id);
      requireValue(body.revision === i.revision, "conflict");
      if (operation === "action")
        act(i, body.taskId, body.action, actor, body.comment);
      else if (operation === "withdraw") {
        requireValue(i.initiator === actor, "forbidden");
        terminate(i, "withdrawn", actor);
      } else if (operation === "cancel") terminate(i, "cancelled", actor);
      else throw new DomainError("missing", 404);
      i.revision = (i.revision ?? 0) + 1;
      effects(i);
      put("instance", i);
      return i;
    }
  }
  if (resource === "activities" && method === "POST") {
    requireValue(
      body.name?.trim() &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.planEnd) &&
        Number.isFinite(Date.parse(body.planEnd)),
      "context",
    );
    const item = {
      id: randomUUID(),
      name: body.name,
      planEnd: body.planEnd,
      extensionPending: false,
    };
    put("activity", item);
    return item;
  }
  throw new DomainError("missing", 404);
}
let requests = Promise.resolve();
const server = http.createServer((req, res) => {
  requests = requests.then(() => handleRequest(req, res)).catch(() => {
    if (!res.writableEnded) { res.statusCode = 500; res.end(JSON.stringify({ code: "server" })); }
  });
});
async function handleRequest(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.url === "/api/workflow/health") {
      res.end(JSON.stringify({ ok: true, mode: "local-development" }));
      return;
    }
    // The host project has mock authentication. This service intentionally listens on loopback only.
    if (!req.headers.authorization?.startsWith("Bearer mock-token-"))
      throw new DomainError("unauthorized", 401);
    if (
      req.method !== "GET" &&
      req.headers.origin &&
      !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)
    )
      throw new DomainError("forbidden", 403);
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 100_000_000) throw new DomainError("tooLarge", 413);
    }
    const body = raw ? JSON.parse(raw) : {};
    const requestPath = new URL(req.url, "http://localhost").pathname;
    const retry = requestPath.match(
      /^\/api\/workflow\/instances\/([^/]+)\/retry$/,
    );
    if (req.method === "POST" && retry) {
      const instance = get("instance", retry[1]);
      requireValue(instance.revision === body.revision, "conflict");
      const task = instance.tasks.find(
        (t) => t.id === body.taskId && t.status === "external",
      );
      requireValue(task && instance.status === "running", "taskMissing");
      const prefix = `WORKFLOW_${task.node.kind.toUpperCase()}`;
      const url = process.env[`${prefix}_URL`];
      requireValue(url, "adapterMissing");
      const endpoint = new URL(url);
      requireValue(
        ["http:", "https:"].includes(endpoint.protocol),
        "adapterMissing",
      );
      const response = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(15000),
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": task.id,
          ...(process.env[`${prefix}_TOKEN`]
            ? { Authorization: `Bearer ${process.env[`${prefix}_TOKEN`]}` }
            : {}),
        },
        body: JSON.stringify({
          instanceId: instance.id,
          nodeId: task.node.id,
          recipients: task.assignees,
          message: task.node.message,
          context: instance.context,
        }),
      });
      requireValue(response.ok, "adapterFailed");
      const confirmation = await response.json();
      requireValue(confirmation.completed === true, "adapterPending");
      db.exec("BEGIN IMMEDIATE");
      try {
        const latest = get("instance", instance.id);
        requireValue(latest.revision === body.revision, "conflict");
        const before = structuredClone(latest);
        completeExternal(latest, task.id);
        latest.revision = (latest.revision ?? 0) + 1;
        await synchronizeInstance(before, latest, "external", task.id);
        effects(latest);
        put("instance", latest);
        db.exec("COMMIT");
        res.end(JSON.stringify(latest));
        return;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      const instanceMatch = requestPath.match(/^\/api\/workflow\/instances\/([^/]+)\//);
      const before = instanceMatch ? get("instance", instanceMatch[1]) : undefined;
      const result = dispatch(
        req.method,
        new URL(req.url, "http://localhost").pathname,
        body,
        "u-admin",
      );
      if (req.method === "POST" && /^\/api\/workflow\/instances(?:\/[^/]+\/(?:action|withdraw|cancel))?$/.test(requestPath)) {
        await synchronizeInstance(before, result, body.action, body.taskId);
        put("instance", result);
      }
      if (req.method === 'POST' && requestPath === '/api/workflow/submissions' && result.instance && !result.instance.engineInstanceId) {
        await synchronizeInstance(undefined, result.instance);
        put('instance', result.instance);
        put('submission', result);
      }
      // The standard launcher configures Warm-Flow. Legacy isolated unit tests
      // can still exercise the business repository without a Java process.
      if (process.env.WORKFLOW_LEGACY_ENGINE !== "1" && req.method === "PUT" &&
          /^\/api\/workflow\/definitions\/[^/]+\/status$/.test(requestPath) && result.enabled) {
        result.engine = await publishDefinition(result);
        put("definition", result);
      }
      db.exec("COMMIT");
      res.end(JSON.stringify(result));
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    res.statusCode =
      e instanceof DomainError
        ? e.status
        : e instanceof SyntaxError
          ? 400
          : 500;
    res.end(
      JSON.stringify({
        code:
          e instanceof DomainError
            ? e.code
            : res.statusCode === 400
              ? "basic"
              : "server",
      }),
    );
  }
}
server.listen(Number(process.env.WORKFLOW_PORT ?? 4318), "127.0.0.1", () =>
  console.log("Workflow service: http://127.0.0.1:4318 (local development)"),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );

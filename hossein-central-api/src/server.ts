import "dotenv/config";
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { RecordStore } from "./store.js";
import { createApiKey, hashApiKey, safeEqual, FixedWindowLimiter } from "./security.js";

const connectionString = process.env.DATABASE_URL;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!connectionString) throw new Error("DATABASE_URL is required");
if (!adminPassword || adminPassword.length < 16) throw new Error("ADMIN_PASSWORD must contain at least 16 characters");

const store = new RecordStore(connectionString);
const port = Number(process.env.PORT ?? 8787);
const MAX_BODY = 256 * 1024;
const MAX_BATCH = 100;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map<string, number>();
const loginLimiter = new FixedWindowLimiter(8, 15 * 60 * 1000);
const apiLimiter = new FixedWindowLimiter(600, 60 * 1000);
const adminLimiter = new FixedWindowLimiter(120, 60 * 1000);
const allowedOrigins = (process.env.CORS_ORIGINS ?? "*").split(",").map(value => value.trim()).filter(Boolean);

function corsHeaders(req: IncomingMessage) {
  const origin = req.headers.origin;
  const allowOrigin = !origin || allowedOrigins.includes("*") ? "*" : allowedOrigins.includes(origin) ? origin : "null";
  return {
    "access-control-allow-origin": allowOrigin,
    "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-max-age": "600",
    "vary": "Origin"
  };
}
function send(req: IncomingMessage, res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    ...corsHeaders(req),
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer"
  });
  res.end(JSON.stringify(body));
}
function text(value: unknown, name: string, max = 200): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new Error("invalid_" + name);
  return value.trim();
}
async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += data.length;
    if (size > MAX_BODY) throw new Error("body_too_large");
    chunks.push(data);
  }
  let parsed: unknown;
  try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw new Error("invalid_json"); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid_body");
  return parsed as Record<string, unknown>;
}
function bearer(req: IncomingMessage) {
  const value = req.headers.authorization;
  return typeof value === "string" && value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}
function ip(req: IncomingMessage) {
  return req.socket.remoteAddress ?? "unknown";
}
function isAdmin(req: IncomingMessage) {
  const token = bearer(req);
  const expiresAt = sessions.get(token);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) { sessions.delete(token); return false; }
  return true;
}
function namespaceOf(input: Record<string, unknown>) {
  return input.namespace == null || input.namespace === "" ? "default" : text(input.namespace, "namespace", 100);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const remote = ip(req);
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders(req));
      return res.end();
    }
    if (req.method === "GET" && url.pathname === "/_api/central/health") {
      try {
        await store.health();
        return send(req, res, 200, { ok: true, service: "Hossein Central API", version: "2", database: "connected" });
      } catch {
        return send(req, res, 503, { ok: false, service: "Hossein Central API", version: "2", database: "disconnected" });
      }
    }

    if (req.method === "POST" && url.pathname === "/_api/central/admin/session") {
      if (!loginLimiter.allow(remote)) return send(req, res, 429, { ok: false, error: "rate_limited" });
      const input = await readBody(req);
      const password = typeof input.password === "string" ? input.password : "";
      if (!safeEqual(password, adminPassword)) return send(req, res, 401, { ok: false, error: "invalid_credentials" });
      for (const [session, expiresAt] of sessions) if (expiresAt <= Date.now()) sessions.delete(session);
      const token = "hc_admin_" + randomBytes(32).toString("base64url");
      sessions.set(token, Date.now() + SESSION_TTL_MS);
      return send(req, res, 200, { ok: true, token, expiresIn: SESSION_TTL_MS });
    }

    if (url.pathname.startsWith("/_api/central/admin/")) {
      if (!adminLimiter.allow(remote)) return send(req, res, 429, { ok: false, error: "rate_limited" });
      if (!isAdmin(req)) return send(req, res, 401, { ok: false, error: "admin_auth_required" });
      if (req.method === "GET" && url.pathname === "/_api/central/admin/apps") {
        return send(req, res, 200, { ok: true, apps: await store.listApps() });
      }
      if (req.method === "POST" && url.pathname === "/_api/central/admin/apps") {
        const input = await readBody(req);
        const name = text(input.name, "name", 80);
        const type = text(input.type, "type", 20);
        if (!["game", "chat", "app", "vpn"].includes(type)) throw new Error("invalid_type");
        const id = "app_" + randomBytes(12).toString("hex");
        const apiKey = createApiKey();
        const app = await store.createApp(id, name, type, hashApiKey(apiKey));
        return send(req, res, 201, { ok: true, app, apiKey, warning: "این کلید فقط همین یک‌بار نمایش داده می‌شود." });
      }
      const appMatch = url.pathname.match(/^\/_api\/central\/admin\/apps\/([A-Za-z0-9_-]+)$/);
      if (req.method === "PATCH" && appMatch) {
        const input = await readBody(req);
        const name = text(input.name, "name", 80);
        const app = await store.renameApp(appMatch[1], name);
        return send(req, res, app ? 200 : 404, { ok: Boolean(app), app });
      }
      if (req.method === "DELETE" && appMatch) {
        const revoked = await store.revokeApp(appMatch[1]);
        return send(req, res, revoked ? 200 : 404, { ok: true, revoked });
      }
      return send(req, res, 404, { ok: false, error: "not_found" });
    }

    if (req.method !== "POST" || url.pathname !== "/_api/central/data") {
      return send(req, res, 404, { ok: false, error: "not_found" });
    }

    const apiKey = bearer(req);
    if (!apiKey.startsWith("hc_live_")) return send(req, res, 401, { ok: false, error: "api_key_required" });
    const keyHash = hashApiKey(apiKey);
    if (!apiLimiter.allow(keyHash)) return send(req, res, 429, { ok: false, error: "rate_limited" });
    const app = await store.findAppByKeyHash(keyHash);
    if (!app) return send(req, res, 401, { ok: false, error: "invalid_or_revoked_api_key" });

    const input = await readBody(req);
    const namespace = namespaceOf(input);
    const action = text(input.action, "action", 30);
    if (action === "set") {
      const key = text(input.key, "key", 200);
      if (!("value" in input)) throw new Error("missing_value");
      await store.set(app.id, namespace, key, input.value);
      return send(req, res, 200, { ok: true });
    }
    if (action === "get") {
      const record = await store.get(app.id, namespace, text(input.key, "key", 200));
      return send(req, res, 200, { ok: true, found: Boolean(record), record });
    }
    if (action === "list") {
      const rawLimit = Number(input.limit ?? 100);
      const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 100;
      return send(req, res, 200, { ok: true, records: await store.list(app.id, namespace, limit) });
    }
    if (action === "delete") {
      const deleted = await store.delete(app.id, namespace, text(input.key, "key", 200));
      return send(req, res, 200, { ok: true, deleted });
    }
    if (action === "batchSet") {
      if (!Array.isArray(input.records) || input.records.length > MAX_BATCH) throw new Error("invalid_records");
      const records = input.records.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item) || !("value" in item)) throw new Error("invalid_record");
        const row = item as Record<string, unknown>;
        return { key: text(row.key, "key", 200), value: row.value };
      });
      await store.batchSet(app.id, namespace, records);
      return send(req, res, 200, { ok: true, count: records.length });
    }
    if (action === "batchGet") {
      if (!Array.isArray(input.keys) || input.keys.length > MAX_BATCH) throw new Error("invalid_keys");
      const records = await Promise.all(input.keys.map(key => store.get(app.id, namespace, text(key, "key", 200))));
      return send(req, res, 200, { ok: true, records });
    }
    return send(req, res, 400, { ok: false, error: "unsupported_action" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "request_failed";
    const status = message === "body_too_large" ? 413 : message === "invalid_json" || message === "invalid_body" ? 400 : 400;
    return send(req, res, status, { ok: false, error: message });
  }
});

server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;
server.listen(port, () => console.log(`Hossein Central API v2 listening on :${port}`));
process.on("SIGTERM", async () => { server.close(); await store.close(); });

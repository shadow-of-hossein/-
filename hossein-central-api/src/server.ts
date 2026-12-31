import "dotenv/config";
import { createServer } from "node:http";
import { RecordStore } from "./store.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const store = new RecordStore(connectionString);
const port = Number(process.env.PORT ?? 8787);
const MAX_BODY = 256 * 1024;
const MAX_BATCH = 100;
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, authorization"
};

function send(res: any, status: number, body: unknown) {
  res.writeHead(status, { ...cors, "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
function text(value: unknown, name: string): string {
  if (typeof value !== "string" || !value.trim() || value.length > 200) throw new Error("invalid_" + name);
  return value.trim();
}
async function body(req: any): Promise<any> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error("body_too_large");
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw new Error("invalid_json"); }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors);
      return res.end();
    }
    if (req.method === "GET" && url.pathname === "/_api/central/health") {
      try {
        await store.health();
        return send(res, 200, { ok: true, service: "Hossein Central API", version: "1", database: "connected" });
      } catch {
        return send(res, 503, { ok: false, service: "Hossein Central API", version: "1", database: "disconnected" });
      }
    }
    if (req.method !== "POST" || url.pathname !== "/_api/central/data") {
      return send(res, 404, { ok: false, error: "not_found" });
    }

    const input = await body(req);
    if (!input || typeof input !== "object" || Array.isArray(input)) return send(res, 400, { ok: false, error: "invalid_body" });
    const appId = text(input.appId, "appId");
    const namespace = input.namespace == null || input.namespace === "" ? "default" : text(input.namespace, "namespace");
    const action = text(input.action, "action");

    if (action === "set") {
      const key = text(input.key, "key");
      if (!("value" in input)) throw new Error("missing_value");
      await store.set(appId, namespace, key, input.value);
      return send(res, 200, { ok: true });
    }
    if (action === "get") {
      const record = await store.get(appId, namespace, text(input.key, "key"));
      return send(res, 200, { ok: true, found: Boolean(record), record });
    }
    if (action === "list") {
      const rawLimit = Number(input.limit ?? 100);
      const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 100;
      return send(res, 200, { ok: true, records: await store.list(appId, namespace, limit) });
    }
    if (action === "delete") {
      const deleted = await store.delete(appId, namespace, text(input.key, "key"));
      return send(res, 200, { ok: true, deleted });
    }
    if (action === "batchSet") {
      if (!Array.isArray(input.records) || input.records.length > MAX_BATCH) throw new Error("invalid_records");
      for (const item of input.records) {
        if (!item || typeof item !== "object" || Array.isArray(item) || !("value" in item)) throw new Error("invalid_record");
        await store.set(appId, namespace, text(item.key, "key"), item.value);
      }
      return send(res, 200, { ok: true, count: input.records.length });
    }
    if (action === "batchGet") {
      if (!Array.isArray(input.keys) || input.keys.length > MAX_BATCH) throw new Error("invalid_keys");
      const records = await Promise.all(input.keys.map((key: unknown) => store.get(appId, namespace, text(key, "key"))));
      return send(res, 200, { ok: true, records });
    }
    return send(res, 400, { ok: false, error: "unsupported_action" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "request_failed";
    const status = message === "body_too_large" ? 413 : 400;
    return send(res, status, { ok: false, error: message });
  }
});

server.listen(port, () => console.log(`Hossein Central API listening on :${port}`));
process.on("SIGTERM", async () => { server.close(); await store.close(); });

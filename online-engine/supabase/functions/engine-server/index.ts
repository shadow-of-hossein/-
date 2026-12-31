import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const secretKey = Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !secretKey) return json({ error: "Server configuration is incomplete." }, 500);

  const projectId = request.headers.get("X-Engine-Project");
  const credential = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!projectId || !/^[0-9a-f-]{36}$/i.test(projectId) || !credential.startsWith("he_sec_")) {
    return json({ error: "Project credentials required." }, 401);
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const action = String(body.action ?? "");
  const namespace = String(body.namespace ?? "default");
  const key = String(body.key ?? "");
  if (!["get", "set", "delete"].includes(action)) return json({ error: "Unknown action." }, 400);
  if (!namespace || namespace.length > 80 || !key || key.length > 120) {
    return json({ error: "Namespace or key is invalid." }, 400);
  }

  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: project, error: projectError } = await admin
    .from("engine_projects")
    .select("id,secret_hash")
    .eq("id", projectId)
    .is("revoked_at", null)
    .maybeSingle();
  if (projectError) return json({ error: "Credential validation failed." }, 500);
  if (!project || !safeEqual(await sha256(credential), project.secret_hash)) {
    return json({ error: "Invalid or revoked project secret." }, 403);
  }

  if (action === "get") {
    const { data, error } = await admin.from("engine_data")
      .select("value,updated_at")
      .eq("project_id", projectId).eq("namespace", namespace).eq("record_key", key)
      .maybeSingle();
    if (error) return json({ error: "Could not read project data." }, 500);
    return json({ found: Boolean(data), value: data?.value ?? null, updatedAt: data?.updated_at ?? null });
  }

  if (action === "set") {
    let serialized: string;
    try { serialized = JSON.stringify(body.value); } catch { return json({ error: "Value must be JSON serializable." }, 400); }
    if (new TextEncoder().encode(serialized).byteLength > 32768) {
      return json({ error: "A stored value may not exceed 32 KB." }, 413);
    }
    const { error } = await admin.from("engine_data").upsert({
      project_id: projectId, namespace, record_key: key, value: body.value, updated_at: new Date().toISOString(),
    });
    if (error) return json({ error: "Could not save project data." }, 500);
    return json({ ok: true });
  }

  const { error } = await admin.from("engine_data")
    .delete().eq("project_id", projectId).eq("namespace", namespace).eq("record_key", key);
  if (error) return json({ error: "Could not delete project data." }, 500);
  return json({ ok: true });
});

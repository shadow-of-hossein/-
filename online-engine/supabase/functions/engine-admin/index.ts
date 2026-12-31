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

function randomToken(prefix: string, byteLength: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  const encoded = btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  return prefix + encoded;
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY");
  const secretKey = Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !secretKey) return json({ error: "Server configuration is incomplete." }, 500);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required." }, 401);
  const token = authorization.slice(7);

  const authClient = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user || authData.user.is_anonymous) {
    return json({ error: "A verified dashboard account is required." }, 401);
  }

  const admin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }

  const action = String(body.action ?? "");
  if (action === "list") {
    const { data, error } = await admin
      .from("engine_projects")
      .select("id,name,kind,public_key,created_at,revoked_at")
      .eq("owner_id", authData.user.id)
      .order("created_at", { ascending: false });
    if (error) return json({ error: "Could not load projects." }, 500);
    return json({ projects: data ?? [] });
  }

  if (action === "create") {
    const name = String(body.name ?? "").trim();
    const kind = String(body.kind ?? "game");
    if (!name || name.length > 80) return json({ error: "Project name must be 1–80 characters." }, 400);
    if (!["game", "chat", "app"].includes(kind)) return json({ error: "Invalid project type." }, 400);

    const publicKey = randomToken("he_pub_", 24);
    const secretKeyOnce = randomToken("he_sec_", 36);
    const secretHash = await sha256(secretKeyOnce);
    const { data, error } = await admin
      .from("engine_projects")
      .insert({
        owner_id: authData.user.id,
        name,
        kind,
        public_key: publicKey,
        secret_hash: secretHash,
      })
      .select("id,name,kind,public_key,created_at,revoked_at")
      .single();
    if (error) return json({ error: "Project could not be created." }, 500);
    return json({ project: data, secretKey: secretKeyOnce }, 201);
  }

  if (action === "revoke") {
    const projectId = String(body.projectId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(projectId)) return json({ error: "Invalid project ID." }, 400);
    const { data, error } = await admin
      .from("engine_projects")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", projectId)
      .eq("owner_id", authData.user.id)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();
    if (error) return json({ error: "Project could not be revoked." }, 500);
    if (!data) return json({ error: "Project not found or already revoked." }, 404);
    return json({ ok: true });
  }

  return json({ error: "Unknown action." }, 400);
});

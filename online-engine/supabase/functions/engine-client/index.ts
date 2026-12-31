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

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY");
  const secretKey = Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !secretKey) return json({ error: "Server configuration is incomplete." }, 500);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Guest session required." }, 401);

  const client = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await client.auth.getUser(authorization.slice(7));
  if (userError || !userData.user) return json({ error: "Invalid guest session." }, 401);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  if (body.action !== "validate_project") return json({ error: "Unknown action." }, 400);

  const projectId = String(body.projectId ?? "");
  const publicKey = String(body.publicKey ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(projectId) || !/^he_pub_[A-Za-z0-9_-]{20,}$/.test(publicKey)) {
    return json({ error: "Invalid project credentials." }, 400);
  }

  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin
    .from("engine_projects")
    .select("id")
    .eq("id", projectId)
    .eq("public_key", publicKey)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) return json({ error: "Project validation failed." }, 500);
  if (!data) return json({ error: "Project is invalid or revoked." }, 403);
  return json({ ok: true, projectId });
});

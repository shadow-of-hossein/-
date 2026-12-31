import { db } from "../../helpers/db";

export const flootPublic = true;
export const flootPreviewPublic = true;
export const flootPreflight = true;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

export async function handle(request: Request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "GET") return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    await db.selectFrom("centralRecords").select("id").limit(1).execute();
    return new Response(
      JSON.stringify({ ok: true, service: "Hossein Central API", version: "2", database: "connected" }),
      { status: 200, headers: cors },
    );
  } catch {
    return new Response(
      JSON.stringify({ ok: false, service: "Hossein Central API", version: "2", database: "disconnected" }),
      { status: 503, headers: cors },
    );
  }
}

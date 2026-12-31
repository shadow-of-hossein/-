import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { backendRecords } from "../../helpers/backendRecords";

const APP_ID = "hossein-platform";
const NAMESPACE = "backends";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db
      .selectFrom("centralRecords")
      .select(["value"])
      .where("appId", "=", APP_ID)
      .where("namespace", "=", NAMESPACE)
      .orderBy("updatedAt", "desc")
      .limit(500)
      .execute();

    const backends = rows
      .map((row) => backendRecords.fromValue(row.value, user.id))
      .filter((row): row is NonNullable<typeof row> => row !== null);

    return json({ ok: true, backends });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) return json({ error: "ابتدا وارد حساب Floot شو." }, 401);
    console.error("Failed to list backend spaces:", error);
    return json({ error: "دریافت فهرست فضاهای پروژه ناموفق بود." }, 500);
  }
}

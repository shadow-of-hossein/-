import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { backendRecords } from "../../helpers/backendRecords";
import { schema } from "./backends_POST.schema";

const APP_ID = "hossein-platform";
const BACKENDS_NAMESPACE = "backends";
const KEYS_NAMESPACE = "api_keys";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

type StoredBackend = { id: string; name: string; ownerId: number; createdAt: number };

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(await request.json());

    if (input.action === "create") {
      const id = input.id || `hb_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
      const recordKey = backendRecords.recordKey(user.id, id);
      const existing = await db
        .selectFrom("centralRecords")
        .select(["value"])
        .where("appId", "=", APP_ID)
        .where("namespace", "=", BACKENDS_NAMESPACE)
        .where("recordKey", "=", recordKey)
        .executeTakeFirst();

      if (existing) {
        const backend = backendRecords.fromValue(existing.value, user.id);
        if (backend) return json({ ok: true, backend, existing: true });
        return json({ error: "شناسه فضای پروژه معتبر نیست." }, 409);
      }

      const backend: StoredBackend = {
        id,
        name: input.name,
        ownerId: user.id,
        createdAt: input.createdAt || Date.now(),
      };
      await db.insertInto("centralRecords").values({
        appId: APP_ID,
        namespace: BACKENDS_NAMESPACE,
        recordKey,
        value: backend,
      }).execute();

      return json({ ok: true, backend: { id: backend.id, name: backend.name, createdAt: backend.createdAt } }, 201);
    }

    const recordKey = backendRecords.recordKey(user.id, input.id);
    const target = await db
      .selectFrom("centralRecords")
      .select(["recordKey", "value"])
      .where("appId", "=", APP_ID)
      .where("namespace", "=", BACKENDS_NAMESPACE)
      .where("recordKey", "=", recordKey)
      .executeTakeFirst();

    const current = target ? backendRecords.fromValue(target.value, user.id) : null;
    if (!target || !current) return json({ error: "فضای پروژه پیدا نشد." }, 404);

    if (input.action === "rename") {
      const previous = target.value as Record<string, unknown>;
      const backend = { ...previous, name: input.name };
      await db.updateTable("centralRecords")
        .set({ value: backend, updatedAt: new Date() })
        .where("appId", "=", APP_ID)
        .where("namespace", "=", BACKENDS_NAMESPACE)
        .where("recordKey", "=", target.recordKey)
        .execute();
      return json({ ok: true, backend: { ...current, name: input.name } });
    }

    await db.deleteFrom("centralRecords")
      .where("appId", "=", APP_ID)
      .where("namespace", "=", BACKENDS_NAMESPACE)
      .where("recordKey", "=", target.recordKey)
      .execute();

    const keyRows = await db.selectFrom("centralRecords")
      .select(["recordKey", "value"])
      .where("appId", "=", APP_ID)
      .where("namespace", "=", KEYS_NAMESPACE)
      .execute();

    for (const row of keyRows) {
      const keyInfo = row.value as unknown as { ownerId?: number; appId?: string; active?: boolean };
      if (keyInfo.ownerId === user.id && keyInfo.appId === input.id && keyInfo.active) {
        await db.updateTable("centralRecords")
          .set({
            value: { ...keyInfo, active: false, revokedAt: new Date().toISOString() },
            updatedAt: new Date(),
          })
          .where("appId", "=", APP_ID)
          .where("namespace", "=", KEYS_NAMESPACE)
          .where("recordKey", "=", row.recordKey)
          .execute();
      }
    }

    return json({ ok: true, deleted: true, revokedKeys: true });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) return json({ error: "ابتدا وارد حساب Floot شو." }, 401);
    if (error && typeof error === "object" && "issues" in error) return json({ error: "اطلاعات ارسالی معتبر نیست." }, 400);
    console.error("Failed to manage backend space:", error);
    return json({ error: "مدیریت فضای پروژه ناموفق بود." }, 500);
  }
}

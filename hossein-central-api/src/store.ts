import pg from "pg";

const { Pool } = pg;
export type JsonValue = unknown;

export class RecordStore {
  private pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });
  }

  async health(): Promise<boolean> {
    await this.pool.query("SELECT 1");
    return true;
  }

  async set(appId: string, namespace: string, key: string, value: JsonValue) {
    await this.pool.query(
      `INSERT INTO public.central_records (app_id, namespace, record_key, value, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, now())
       ON CONFLICT (app_id, namespace, record_key)
       DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [appId, namespace, key, JSON.stringify(value)]
    );
  }

  async get(appId: string, namespace: string, key: string) {
    const result = await this.pool.query(
      "SELECT record_key AS key, value FROM public.central_records WHERE app_id=$1 AND namespace=$2 AND record_key=$3 LIMIT 1",
      [appId, namespace, key]
    );
    return result.rows[0] ?? null;
  }

  async list(appId: string, namespace: string, limit: number) {
    const result = await this.pool.query(
      'SELECT record_key AS key, value, updated_at AS "updatedAt" FROM public.central_records WHERE app_id=$1 AND namespace=$2 ORDER BY updated_at DESC LIMIT $3',
      [appId, namespace, limit]
    );
    return result.rows;
  }

  async delete(appId: string, namespace: string, key: string) {
    const result = await this.pool.query(
      "DELETE FROM public.central_records WHERE app_id=$1 AND namespace=$2 AND record_key=$3",
      [appId, namespace, key]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async close() {
    await this.pool.end();
  }
}

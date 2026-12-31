import pg from "pg";

const { Pool } = pg;
export type JsonValue = unknown;
export type AppRecord = { id: string; name: string; type: string; createdAt: string };

export class RecordStore {
  private pool: pg.Pool;
  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });
  }
  async health() { await this.pool.query("SELECT 1"); return true; }
  async createApp(id: string, name: string, type: string, apiKeyHash: string): Promise<AppRecord> {
    const result = await this.pool.query('INSERT INTO public.central_apps (id, name, type, api_key_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, type, created_at AS "createdAt"', [id, name, type, apiKeyHash]);
    return result.rows[0] as AppRecord;
  }
  async listApps(): Promise<AppRecord[]> {
    const result = await this.pool.query('SELECT id, name, type, created_at AS "createdAt" FROM public.central_apps WHERE revoked_at IS NULL ORDER BY created_at DESC');
    return result.rows as AppRecord[];
  }
  async findAppByKeyHash(apiKeyHash: string): Promise<AppRecord | null> {
    const result = await this.pool.query('SELECT id, name, type, created_at AS "createdAt" FROM public.central_apps WHERE api_key_hash=$1 AND revoked_at IS NULL LIMIT 1', [apiKeyHash]);
    return (result.rows[0] as AppRecord | undefined) ?? null;
  }
  async renameApp(id: string, name: string) {
    const result = await this.pool.query(
      'UPDATE public.central_apps SET name=$2 WHERE id=$1 AND revoked_at IS NULL RETURNING id, name, type, created_at AS "createdAt"',
      [id, name]
    );
    return (result.rows[0] as AppRecord | undefined) ?? null;
  }
  async revokeApp(id: string) {
    const result = await this.pool.query('UPDATE public.central_apps SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL', [id]);
    return (result.rowCount ?? 0) > 0;
  }
  async set(appId: string, namespace: string, key: string, value: JsonValue) {
    await this.pool.query(`INSERT INTO public.central_records (app_id, namespace, record_key, value, updated_at) VALUES ($1, $2, $3, $4::jsonb, now()) ON CONFLICT (app_id, namespace, record_key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [appId, namespace, key, JSON.stringify(value)]);
  }
  async batchSet(appId: string, namespace: string, records: Array<{ key: string; value: JsonValue }>) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      for (const record of records) await client.query(`INSERT INTO public.central_records (app_id, namespace, record_key, value, updated_at) VALUES ($1, $2, $3, $4::jsonb, now()) ON CONFLICT (app_id, namespace, record_key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [appId, namespace, record.key, JSON.stringify(record.value)]);
      await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
  }
  async get(appId: string, namespace: string, key: string) {
    const result = await this.pool.query("SELECT record_key AS key, value FROM public.central_records WHERE app_id=$1 AND namespace=$2 AND record_key=$3 LIMIT 1", [appId, namespace, key]);
    return result.rows[0] ?? null;
  }
  async list(appId: string, namespace: string, limit: number) {
    const result = await this.pool.query('SELECT record_key AS key, value, updated_at AS "updatedAt" FROM public.central_records WHERE app_id=$1 AND namespace=$2 ORDER BY updated_at DESC LIMIT $3', [appId, namespace, limit]);
    return result.rows;
  }
  async delete(appId: string, namespace: string, key: string) {
    const result = await this.pool.query("DELETE FROM public.central_records WHERE app_id=$1 AND namespace=$2 AND record_key=$3", [appId, namespace, key]);
    return (result.rowCount ?? 0) > 0;
  }
  async close() { await this.pool.end(); }
}

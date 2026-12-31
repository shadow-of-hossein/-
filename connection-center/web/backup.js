const TYPES = new Set(['game', 'chat', 'app', 'vpn']);
const FORMAT = 'connection-center-backup';
const MAX_RECORDS = 500;

export function serializeBackup(records) {
  if (!Array.isArray(records) || records.length > MAX_RECORDS) {
    throw new Error('تعداد ارتباط‌ها برای تهیه نسخه پشتیبان معتبر نیست.');
  }
  return JSON.stringify({
    format: FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    connections: records
  }, null, 2);
}

export function parseBackup(source) {
  let payload;
  try { payload = JSON.parse(source); }
  catch { throw new Error('فایل پشتیبان JSON معتبر نیست.'); }

  if (payload?.format !== FORMAT || payload?.version !== 1 || !Array.isArray(payload.connections)) {
    throw new Error('ساختار یا نسخه فایل پشتیبان پشتیبانی نمی‌شود.');
  }
  if (payload.connections.length > MAX_RECORDS) {
    throw new Error('حداکثر ۵۰۰ ارتباط قابل بازیابی است.');
  }

  const seen = new Set();
  return payload.connections.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('یکی از رکوردهای فایل معتبر نیست.');
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!id || id.length > 100 || !name || name.length > 80 || !TYPES.has(item.type)) {
      throw new Error('اطلاعات یکی از ارتباط‌ها معتبر نیست.');
    }
    if (seen.has(id)) throw new Error('شناسه تکراری در فایل پشتیبان پیدا شد.');
    seen.add(id);
    const createdAt = typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
      ? new Date(item.createdAt).toISOString()
      : new Date().toISOString();
    const clientCount = Number.isInteger(item.clientCount) && item.clientCount >= 0 ? item.clientCount : 0;
    return {
      id, name, type: item.type,
      status: 'pending_provider',
      publicIp: null,
      endpoint: null,
      clientSecret: typeof item.clientSecret === 'string' ? item.clientSecret.slice(0, 256) : '',
      clientCount,
      createdAt
    };
  });
}

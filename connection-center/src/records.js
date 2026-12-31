export const CONNECTION_TYPES = Object.freeze(['game', 'chat', 'app', 'vpn']);

export function isConnectionType(type) {
  return CONNECTION_TYPES.includes(type);
}

export function normalizeName(value) {
  if (typeof value !== 'string') throw new Error('نام سرویس معتبر نیست');
  const name = value.trim();
  if (!name || name.length > 80) throw new Error('نام باید بین ۱ تا ۸۰ نویسه باشد');
  return name;
}

export function createConnection(input, makeId = () => crypto.randomUUID(), makeSecret = () => {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((n) => n.toString(16).padStart(2, '0')).join('');
}) {
  const name = normalizeName(input?.name);
  if (!isConnectionType(input?.type)) throw new Error('نوع سرویس پشتیبانی نمی‌شود');
  return {
    id: makeId(),
    name,
    type: input.type,
    status: 'pending_provider',
    publicIp: null,
    endpoint: null,
    clientSecret: makeSecret(),
    clientCount: 0,
    createdAt: new Date().toISOString()
  };
}

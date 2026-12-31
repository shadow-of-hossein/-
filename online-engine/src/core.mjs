const ROOM_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function normalizeProjectName(value) {
  const name = String(value ?? "").trim();
  if (!name) throw new Error("نام پروژه الزامی است.");
  if (name.length > 80) throw new Error("نام پروژه حداکثر ۸۰ نویسه می‌تواند باشد.");
  return name;
}

export function buildRoomTopic(projectId, roomCode) {
  const project = String(projectId ?? "");
  const code = String(roomCode ?? "").toUpperCase();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(project)) {
    throw new Error("شناسه پروژه معتبر نیست.");
  }
  if (!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code)) {
    throw new Error("کد اتاق باید ۸ نویسه معتبر داشته باشد.");
  }
  return `he:${project}:room:${code}`;
}

export function createRoomCode(cryptoApi = globalThis.crypto) {
  if (!cryptoApi?.getRandomValues) throw new Error("مولد تصادفی امن در دسترس نیست.");
  const bytes = new Uint8Array(8);
  cryptoApi.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ROOM_ALPHABET[byte % ROOM_ALPHABET.length]).join("");
}

export function assertSafeEvent(eventName, payload, maxBytes = 8192) {
  const name = String(eventName ?? "");
  if (!/^[a-z][a-z0-9-]{0,39}$/.test(name)) {
    throw new Error("نام رویداد معتبر نیست.");
  }
  let serialized;
  try {
    serialized = JSON.stringify(payload ?? null);
  } catch {
    throw new Error("داده رویداد باید JSON معتبر باشد.");
  }
  if (new TextEncoder().encode(serialized).byteLength > maxBytes) {
    throw new Error("حجم هر رویداد حداکثر ۸ کیلوبایت است.");
  }
  return true;
}

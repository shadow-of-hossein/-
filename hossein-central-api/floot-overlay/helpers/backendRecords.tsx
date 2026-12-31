type BackendValue = {
  id?: unknown;
  name?: unknown;
  ownerId?: unknown;
  createdAt?: unknown;
};

export const backendRecords = {
  recordKey(ownerId: number, backendId: string): string {
    return `${ownerId}:${backendId}`;
  },

  fromValue(value: unknown, ownerId: number): { id: string; name: string; createdAt: number } | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;

    const row = value as BackendValue;
    if (
      row.ownerId !== ownerId ||
      typeof row.id !== "string" ||
      row.id.length < 4 ||
      row.id.length > 80 ||
      typeof row.name !== "string" ||
      !row.name.trim() ||
      typeof row.createdAt !== "number" ||
      !Number.isFinite(row.createdAt)
    ) {
      return null;
    }

    return {
      id: row.id,
      name: row.name.trim(),
      createdAt: row.createdAt,
    };
  },
};

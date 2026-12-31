import { backendRecords } from "./backendRecords";

describe("backendRecords", () => {
  it("builds a record key scoped to one owner and backend", () => {
    expect(backendRecords.recordKey(42, "hb_abc123")).toBe("42:hb_abc123");
  });

  it("returns a backend only to its authenticated owner", () => {
    const row = {
      id: "hb_abc123",
      name: "Game",
      ownerId: 42,
      createdAt: 123456,
    };
    expect(backendRecords.fromValue(row, 42)).toEqual({
      id: "hb_abc123",
      name: "Game",
      createdAt: 123456,
    });
    expect(backendRecords.fromValue(row, 99)).toBeNull();
  });

  it("rejects malformed backend records", () => {
    expect(backendRecords.fromValue({ ownerId: 42 }, 42)).toBeNull();
  });
});

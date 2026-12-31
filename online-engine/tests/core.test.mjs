import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  normalizeProjectName,
  buildRoomTopic,
  createRoomCode,
  assertSafeEvent,
} from "../src/core.mjs";

test("normalizes project names and rejects blank or oversized names", () => {
  assert.equal(normalizeProjectName("  جنگجو  "), "جنگجو");
  assert.throws(() => normalizeProjectName("   "), /نام پروژه/);
  assert.throws(() => normalizeProjectName("x".repeat(81)), /۸۰/);
});

test("builds isolated room topics for each project and room code", () => {
  const topic = buildRoomTopic("project-123", "ABCD2345");
  assert.equal(topic, "he:project-123:room:ABCD2345");
  assert.notEqual(topic, buildRoomTopic("project-456", "ABCD2345"));
  assert.throws(() => buildRoomTopic("project-123", "bad code"), /کد اتاق/);
});

test("creates an eight-character room code using a cryptographic random source", () => {
  const code = createRoomCode(webcrypto);
  assert.match(code, /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/);
});

test("allows safe event names and bounded JSON payloads", () => {
  assert.equal(assertSafeEvent("player-moved", { x: 2, y: 3 }), true);
  assert.throws(() => assertSafeEvent("../admin", {}), /نام رویداد/);
  assert.throws(() => assertSafeEvent("player-moved", { text: "x".repeat(9000) }), /۸ کیلوبایت/);
});

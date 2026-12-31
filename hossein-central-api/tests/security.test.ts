import test from "node:test";
import assert from "node:assert/strict";
import { createApiKey, hashApiKey, safeEqual, FixedWindowLimiter } from "../src/security.js";

test("API keys are high-entropy, prefixed, and unique", () => {
  const first = createApiKey();
  const second = createApiKey();
  assert.match(first, /^hc_live_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(first, second);
});

test("API key hashes are deterministic without exposing the original key", () => {
  const key = createApiKey();
  const digest = hashApiKey(key);
  assert.equal(digest, hashApiKey(key));
  assert.notEqual(digest, key);
  assert.match(digest, /^[a-f0-9]{64}$/);
});

test("constant-time comparison rejects unequal values", () => {
  assert.equal(safeEqual("same", "same"), true);
  assert.equal(safeEqual("same", "diff"), false);
  assert.equal(safeEqual("short", "longer"), false);
});

test("fixed-window limiter resets and blocks excess requests", () => {
  const limiter = new FixedWindowLimiter(2, 1000);
  assert.equal(limiter.allow("client", 100), true);
  assert.equal(limiter.allow("client", 200), true);
  assert.equal(limiter.allow("client", 300), false);
  assert.equal(limiter.allow("client", 1100), true);
});

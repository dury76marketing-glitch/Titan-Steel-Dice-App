// LANG-01 completion: guest Atom access, throttling and answer caching.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CACHE_DAYS, DAILY_TOTAL, GUEST_PER_SESSION, SESSION_HOURS, USER_PER_DAY,
  cacheFresh, cacheKey, dayKey, sessionExpiry, sessionValid,
} from "../../src/atom/guestPolicy.js";
import { handleAtomRequest } from "../../src/atom/endpoint.js";

const req = (body, headers = {}) => new Request("https://example.test/api/atom", {
  method: "POST",
  headers: { Origin: "https://example.test", "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
});

test("G01 every spend cap is finite and ordered", () => {
  for (const value of [SESSION_HOURS, GUEST_PER_SESSION, USER_PER_DAY, DAILY_TOTAL, CACHE_DAYS]) {
    assert.ok(Number.isFinite(value) && value > 0);
  }
  assert.ok(GUEST_PER_SESSION < USER_PER_DAY, "guests get a smaller allowance");
  assert.ok(USER_PER_DAY < DAILY_TOTAL, "one user cannot exhaust the global budget");
  assert.ok(DAILY_TOTAL <= 500, "the global daily budget stays bounded");
});

test("G02 the cache key is stable, normalised and language-scoped", () => {
  assert.equal(cacheKey("How do I Charge?", "en"), cacheKey("  how   do i charge?  ", "en"));
  assert.notEqual(cacheKey("How do I Charge?", "en"), cacheKey("How do I Charge?", "de"));
  assert.match(cacheKey("x", "nl"), /^1\.24:nl:/);
  // A rulebook upgrade must never reuse an answer generated from older rules.
  assert.notEqual(cacheKey("How do I Charge?", "en", "1.23"), cacheKey("How do I Charge?", "en", "1.24"));
});

test("G03 guest sessions expire and invalid ids are refused", () => {
  const now = new Date("2026-12-29T10:00:00Z");
  const expires = sessionExpiry(now);
  assert.equal(new Date(expires).getTime() - now.getTime(), SESSION_HOURS * 3600 * 1000);
  assert.equal(sessionValid({ sid: "abc", expires }, now), true);
  assert.equal(sessionValid({ sid: "abc", expires }, new Date("2026-12-30T10:00:00Z")), false);
  assert.equal(sessionValid({ sid: "", expires }, now), false);
  assert.equal(sessionValid(null, now), false);
});

test("G04 cached answers expire and empty rows are never served", () => {
  const now = new Date("2026-12-29T10:00:00Z");
  assert.equal(cacheFresh({ answer: "Five squares.", created_date: now.toISOString() }, now), true);
  assert.equal(cacheFresh({ answer: "", created_date: now.toISOString() }, now), false);
  const old = new Date(now.getTime() - (CACHE_DAYS + 1) * 86400 * 1000).toISOString();
  assert.equal(cacheFresh({ answer: "Five squares.", created_date: old }, now), false);
});

test("G05 day keys are UTC so caps reset once per day", () => {
  assert.equal(dayKey(new Date("2026-12-29T23:59:00Z")), "2026-12-29");
  assert.equal(dayKey(new Date("2026-12-30T00:01:00Z")), "2026-12-30");
});

test("G06 a guest without a session never reaches the provider", async () => {
  let called = 0;
  const response = await handleAtomRequest(req({ question: "Can I shoot across a hole?" }), {
    admit: () => false,
    generate: () => { called += 1; },
  });
  assert.equal(response.status, 200);
  assert.equal(called, 0);
  assert.equal((await response.json()).kind, "reference");
});

test("G07 an admitted question uses the cache before spending anything", async () => {
  let called = 0;
  const response = await handleAtomRequest(req({ question: "What is the maximum reach of a shot on a Targeting field?", language: "de" }), {
    admit: () => true,
    generate: () => { called += 1; },
    cache: { get: async () => ({ kind: "ai", answer: "Fünf Felder.", pages: [19] }) },
  });
  assert.equal(called, 0, "a cached answer costs no model call");
  const body = await response.json();
  assert.equal(body.kind, "ai");
  assert.deepEqual(body.pages, [19]);
});

test("G08 a fresh live answer is stored for the next visitor", async () => {
  const stored = [];
  const response = await handleAtomRequest(req({ question: "What is the maximum reach of a shot on a Targeting field?", language: "en" }), {
    admit: () => true,
    generate: () => ({ supported: true, answer: "Five squares.", evidence: [{ page: 19, quote: "Extend the occupant’s Shooting range from 3" }] }),
    cache: { get: async () => null, set: async (question, language, result) => { stored.push({ language, result }); } },
  });
  assert.equal((await response.json()).kind, "ai");
  assert.equal(stored.length, 1);
  assert.equal(stored[0].language, "en");
});

test("G09 a local or failed answer is never cached as if it were live", async () => {
  const stored = [];
  await handleAtomRequest(req({ question: "What is the maximum reach of a shot on a Targeting field?" }), {
    admit: () => true,
    generate: () => ({ supported: false }),
    cache: { get: async () => null, set: async (q, l, r) => { stored.push(r); } },
  });
  assert.equal(stored.length, 0);
});

test("G10 a broken cache never blocks or breaks the answer", async () => {
  const response = await handleAtomRequest(req({ question: "What is the maximum reach of a shot on a Targeting field?" }), {
    admit: () => true,
    generate: () => ({ supported: true, answer: "Five squares.", evidence: [{ page: 19, quote: "Extend the occupant’s Shooting range from 3" }] }),
    cache: { get: async () => { throw new Error("store down"); }, set: async () => { throw new Error("store down"); } },
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).kind, "ai");
});
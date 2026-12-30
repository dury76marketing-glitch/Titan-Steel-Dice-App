import { isValidState, newGame, player, SCHEMA } from "./state.js";
import { RULEBOOK, LEGACY_RULEBOOKS } from "./data.js";
import { settleArmy } from "./turn.js";

export const KEY = "titan-steel-dice-battle";
export const DB_NAME = "titan-steel-dice";
export const STORE_NAME = "battle";
export const RECORD = "current";

/** Statuses in which the board may be played. Everything else is read-only. */
export const PLAYABLE = ["ready", "memory"];
export const canAct = (status) => PLAYABLE.includes(status);

export const storedRev = (raw) => (raw && Number.isInteger(raw.rev) && raw.rev >= 0 ? raw.rev : 0);

/**
 * Deterministic repair of a save that is coherent but not yet canonical: it repairs the
 * two states older builds could store, and never resets or discards anything else.
 */
function normalize(raw) {
  try {
    let s = raw;
    // A correction flag without a snapshot is stale metadata: clear the flag, keep the battle.
    if (s.undo && !player(s, s.undo.player)?.army?.undo) s = { ...s, undo: null };
    // A stored digital army with no living robot is eliminated, exactly as the live path does.
    const dead = Array.isArray(s.players) && s.players.find((p) => p.army && !p.eliminated && p.army.units.every((u) => u.hp === 0));
    return dead ? settleArmy(s, dead.id) : s;
  } catch {
    return raw;
  }
}

/** V1.0/V1.1 saves (schema 1) gain a revision counter. Returns null when unusable. */
export function migrate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  let s = raw;
  if (s.schema === 1) s = { ...s, schema: SCHEMA, rev: 0 };
  if (s.schema !== SCHEMA) return null;
  if (!Number.isInteger(s.rev) || s.rev < 0) s = { ...s, rev: 0 };
  // Schema version and edition label are separate: a compatible older battle is normalized, never discarded.
  if (LEGACY_RULEBOOKS.includes(s.rulebook)) s = { ...s, rulebook: RULEBOOK };
  const repaired = normalize(s);
  return isValidState(repaired) ? repaired : null;
}

export function readLs(store) {
  try {
    const raw = store().getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** LocalStorage fallback: read, compare revision, write. Advisory only, never assumed atomic. */
export function writeLs(store, state) {
  try {
    const s = store();
    if (storedRev(readLs(store)) !== state.rev - 1) return { ok: false, reason: "conflict" };
    s.setItem(KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error?.name === "QuotaExceededError" ? "quota" : "unavailable" };
  }
}

const reasonOf = (error) => (error?.name === "QuotaExceededError" ? "quota" : "unavailable");

export function openDb(timeoutMs = 3000) {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    let settled = false;
    const done = (db) => {
      if (settled) {
        try { db?.close(); } catch { /* already closed */ }
        return;
      }
      settled = true;
      resolve(db);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { try { req.result.createObjectStore(STORE_NAME); } catch { /* exists */ } };
      req.onsuccess = () => { clearTimeout(timer); done(req.result); };
      req.onerror = () => { clearTimeout(timer); done(null); };
      req.onblocked = () => { clearTimeout(timer); done(null); };
    } catch {
      clearTimeout(timer);
      done(null);
    }
  });
}

// A failed read is not an empty database. Never import or reset on a read error.
const idbGet = (db, signal) => new Promise((resolve) => {
  if (signal?.aborted) return resolve({ ok: false, reason: "unavailable" });
  try {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(RECORD);
    const abort = () => { try { tx.abort(); } catch { /* completed */ } };
    signal?.addEventListener("abort", abort, { once: true });
    const finish = (result) => { signal?.removeEventListener("abort", abort); resolve(result); };
    tx.oncomplete = () => finish({ ok: true, raw: req.result ?? null });
    tx.onabort = tx.onerror = () => finish({ ok: false, reason: reasonOf(tx.error) });
  } catch (error) {
    resolve({ ok: false, reason: reasonOf(error) });
  }
});

/** Revision check and write happen inside one IndexedDB transaction. */
const idbPut = (db, state, signal) => new Promise((resolve) => {
  if (signal?.aborted) return resolve({ ok: false, reason: "unavailable" });
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const os = tx.objectStore(STORE_NAME);
    const get = os.get(RECORD);
    let outcome = { ok: false, reason: "conflict" };
    const abort = () => { try { tx.abort(); } catch { /* completed */ } };
    signal?.addEventListener("abort", abort, { once: true });
    const finish = (result) => { signal?.removeEventListener("abort", abort); resolve(result); };
    get.onsuccess = () => {
      if (signal?.aborted) return abort();
      if (storedRev(get.result) !== state.rev - 1) return;
      os.put(state, RECORD);
      outcome = { ok: true };
    };
    tx.oncomplete = () => finish(outcome);
    tx.onerror = tx.onabort = () => finish({ ok: false, reason: reasonOf(tx.error) });
  } catch (error) {
    resolve({ ok: false, reason: reasonOf(error) });
  }
});

const memoryStore = {
  kind: "none",
  async load() { return { state: null, problem: null, rev: 0 }; },
  async write() { return { ok: false, reason: "unavailable" }; },
  close() {},
};

const decode = (raw) => {
  const state = migrate(raw);
  return { state, problem: raw !== null && !state ? "corrupt" : null, rev: storedRev(raw) };
};

/** IndexedDB is the only persistent writer. LocalStorage is migration input only. */
export async function createStore(ls = () => window.localStorage, { signal } = {}) {
  const db = await openDb();
  if (!db || signal?.aborted) {
    db?.close();
    return memoryStore;
  }
  return {
    kind: "idb",
    async load(loadSignal = signal) {
      const first = await idbGet(db, loadSignal);
      if (!first.ok) return { state: null, problem: first.reason, rev: 0 };
      if (first.raw !== null) return decode(first.raw);
      let legacyRaw;
      try { legacyRaw = ls().getItem(KEY); }
      catch { return decode(null); } // no access to legacy storage; IndexedDB remains usable
      if (legacyRaw === null) return decode(null);
      let legacy;
      try { legacy = migrate(JSON.parse(legacyRaw)); } catch { /* corrupt */ }
      if (!legacy) return { state: null, problem: "corrupt", rev: 0 };
      const next = { ...legacy, rev: 1 };
      const res = await idbPut(db, next, loadSignal);
      if (res.ok) return decode(next);
      if (res.reason !== "conflict") return { state: null, problem: res.reason, rev: 0 };
      // Another tab won migration; read its committed battle, never return an empty one.
      const winner = await idbGet(db, loadSignal);
      return winner.ok ? decode(winner.raw) : { state: null, problem: winner.reason, rev: 0 };
    },
    write: (state, writeSignal) => idbPut(db, state, writeSignal),
    close: () => { try { db.close(); } catch { /* closed */ } },
  };
}

/** Legacy single-shot helpers kept for the V1.1 storage tests. */
export function load(store) {
  let raw;
  try {
    const s = store();
    raw = s.getItem(KEY);
    s.setItem(`${KEY}-probe`, "1");
    s.removeItem(`${KEY}-probe`);
  } catch {
    return { state: newGame(), problem: "unavailable" };
  }
  if (raw === null) return { state: newGame(), problem: null };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: newGame(), problem: "corrupt" };
  }
  const state = migrate(parsed);
  return state ? { state, problem: null } : { state: newGame(), problem: "corrupt" };
}

export function save(store, state) {
  return writeLs(store, { ...state, rev: Math.max(1, state.rev) }).ok;
}
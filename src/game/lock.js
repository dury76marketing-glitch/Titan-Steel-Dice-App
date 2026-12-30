// Single-writer guard for browsers without Web Locks: a timestamped claim plus heartbeat.
export const LOCK = "titan-steel-dice-lock";
export const LOCK_TTL = 5000;

export const fresh = (entry, now) =>
  Boolean(entry) && typeof entry.id === "string" && Number.isFinite(entry.at) && Math.abs(now - entry.at) < LOCK_TTL;

export function readLock(store) {
  try {
    const raw = store().getItem(LOCK);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function claim(store, id, now = Date.now()) {
  const cur = readLock(store);
  if (fresh(cur, now) && cur.id !== id) return false;
  try {
    store().setItem(LOCK, JSON.stringify({ id, at: now }));
  } catch {
    return false;
  }
  const back = readLock(store);
  return Boolean(back) && back.id === id;
}

export function beat(store, id, now = Date.now()) {
  const cur = readLock(store);
  if (cur && cur.id !== id && fresh(cur, now)) return false;
  try {
    store().setItem(LOCK, JSON.stringify({ id, at: now }));
  } catch {
    return false;
  }
  return true;
}

export function owns(store, id, now = Date.now()) {
  const cur = readLock(store);
  return Boolean(cur) && cur.id === id && fresh(cur, now);
}

export function release(store, id) {
  const cur = readLock(store);
  if (!cur || cur.id !== id) return;
  try {
    store().removeItem(LOCK);
  } catch {
    // nothing to release
  }
}
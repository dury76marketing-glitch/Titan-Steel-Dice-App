// LANG-01 language controller: detection, persistence, direction and subscribers.
// No network, no AI: the dictionaries ship with the app.
import { DEFAULT_LANGUAGE, byCode, closestSupported, dirOf, selectable } from "./languages.js";

export const LANG_KEY = "titan-steel-lang";

let current = DEFAULT_LANGUAGE;
let manual = false;
const listeners = new Set();

const localStore = () => {
  try { return window.localStorage; } catch { return null; }
};
const sessionStore = () => {
  try { return window.sessionStorage; } catch { return null; }
};

const isSelectable = (code) => selectable().some((l) => l.code === code);

/** A stored manual choice wins; otherwise null so browser detection can run. */
export function storedLanguage() {
  for (const store of [localStore(), sessionStore()]) {
    try {
      const value = store?.getItem(LANG_KEY);
      if (value && byCode(value) && isSelectable(value)) return value;
    } catch { /* storage unavailable */ }
  }
  return null;
}

export function browserLanguages(nav) {
  const source = nav || (typeof navigator !== "undefined" ? navigator : null);
  if (!source) return [];
  const list = Array.isArray(source.languages) && source.languages.length ? source.languages : [source.language];
  return list.filter(Boolean);
}

/** Manual choice first, then the closest browser language, then English. */
export function resolveInitial(nav) {
  const stored = storedLanguage();
  if (stored) return { code: stored, manual: true };
  return { code: closestSupported(browserLanguages(nav)), manual: false };
}

export const getLanguage = () => current;
export const isManualChoice = () => manual;
export const dirOfLanguage = () => dirOf(current);

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persist(code) {
  for (const store of [localStore(), sessionStore()]) {
    try { store?.setItem(LANG_KEY, code); } catch { /* session only */ }
  }
}

/** Apply the language and, in a browser, the document language and text direction. */
export function setLanguage(code, { manual: chosen = true } = {}) {
  const next = isSelectable(code) ? code : DEFAULT_LANGUAGE;
  if (chosen) manual = true;
  if (chosen) persist(next);
  if (next === current) return current;
  current = next;
  listeners.forEach((fn) => { try { fn(current); } catch { /* subscriber */ } });
  return current;
}

export function applyDocument(code = current) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.lang = code;
  root.dir = dirOf(code);
}
// AUDIO-01: one shared, bounded gameplay sound controller.
// No React, no DOM at import time, no network calls: the six cues are local files.
import { DICE } from "./data.js";

export const AUDIO_PREF = "titan-steel-audio";
export const AUDIO_VOLUME = 0.35;
/** AUDIO-01 cues, then the two AUDIO-02 reward alerts. */
export const BASE_CUES = ["roll", "settle", "hit", "counter", "evade", "absorb"];
export const ALERT_CUES = ["energy-earned", "upgrade-earned"];
export const AUDIO_CUES = [...BASE_CUES, ...ALERT_CUES];
export const OUTCOME_CUES = ["hit", "counter", "evade", "absorb"];
export const SETTLE_DELAY = 180;
/** A reward chime lands after the settlement click and the outcome cue. */
export const ALERT_DELAY = 460;
/** A tap that already started the tumble before the reducer reported a roll id. */
const PENDING = "\u0000tap";
export const KICK_GRACE = 900;

/** The tumble cue is a soft synthesized whoosh under its own name; the rest are supplied MP3s. */
export const AUDIO_FILE = { roll: "roll-quiet.wav" };
export const audioFile = (id, base = "/titan/audio/") => `${base}${AUDIO_FILE[id] || `${id}.mp3`}`;

/** One outcome cue per committed result. Special Powers settle with the click only. */
export function cueFor(result) {
  if (!result || result.die === "special") return "settle";
  const face = DICE[result.die]?.faces?.[result.face];
  return OUTCOME_CUES.includes(face?.outcome) ? face.outcome : "settle";
}

export function readPref(store) {
  try {
    const raw = store().getItem(AUDIO_PREF);
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return typeof parsed?.enabled === "boolean" ? parsed.enabled : true;
  } catch {
    return true;
  }
}

export function writePref(store, enabled) {
  try {
    store().setItem(AUDIO_PREF, JSON.stringify({ enabled: Boolean(enabled) }));
  } catch {
    // storage unavailable: the preference lasts for this session only
  }
}

function defaultLoad(url) {
  if (typeof Audio === "undefined") return null;
  try {
    const element = new Audio(url);
    element.preload = "auto";
    element.volume = AUDIO_VOLUME;
    return element;
  } catch {
    return null;
  }
}

const defaultClock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id),
};

/**
 * createAudio({ sources, load, store, volume, settleDelay, clock })
 * - sources: { roll, settle, hit, counter, evade, absorb } local URLs
 * - load: (url) => media element or null (tests inject a fake)
 * Playback never throws, never blocks gameplay and never replays a recovered result.
 */
export function createAudio({
  sources = {},
  load = defaultLoad,
  store = () => window.localStorage,
  volume = AUDIO_VOLUME,
  settleDelay = SETTLE_DELAY,
  alertDelay = ALERT_DELAY,
  clock = defaultClock,
} = {}) {
  let enabled = readPref(store);
  let blocked = false;
  let unlocked = false;
  let currentRoll = null;
  let seq = 0;
  /** Bumped by every accepted roll and settlement: stale timers can never fire. */
  let gen = 0;
  const media = new Map();
  const pending = new Map();
  const listeners = new Set();

  const snapshot = () => ({ enabled, blocked, unlocked });
  const emit = () => {
    const state = snapshot();
    listeners.forEach((fn) => { try { fn(state); } catch { /* listener */ } });
  };

  const element = (name) => {
    if (media.has(name)) return media.get(name);
    const url = sources[name];
    const el = url ? load(url) : null;
    media.set(name, el);
    return el;
  };

  const stop = (name) => {
    const el = media.get(name);
    if (!el) return;
    try { el.pause(); el.currentTime = 0; } catch { /* never started */ }
  };

  const clearPending = () => {
    pending.forEach((id) => clock.clear(id));
    pending.clear();
  };

  const fire = (name, loop = false) => {
    if (!enabled) return false;
    const el = element(name);
    if (!el) return false;
    try {
      el.loop = loop;
      el.muted = false;
      el.volume = volume;
      el.currentTime = 0;
      const played = el.play();
      if (played && typeof played.catch === "function") {
        played.catch(() => { blocked = true; emit(); });
      }
      return true;
    } catch {
      blocked = true;
      emit();
      return false;
    }
  };

  const api = {
    isEnabled: () => enabled,
    isBlocked: () => blocked,
    snapshot,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setEnabled(next) {
      const value = Boolean(next);
      if (value === enabled) return enabled;
      enabled = value;
      if (!enabled) {
        gen += 1;
        clearPending();
        api.stopAll();
      }
      writePref(store, enabled);
      emit();
      return enabled;
    },
    toggle() {
      return api.setEnabled(!enabled);
    },
    /** One confirmation click when the switch is turned on. */
    preview() {
      return enabled ? fire("settle") : false;
    },
    /** Call from a trusted gesture so later plays are allowed on mobile browsers. */
    unlock() {
      if (unlocked || !enabled) return unlocked;
      unlocked = true;
      AUDIO_CUES.forEach((name) => {
        const el = element(name);
        if (!el) return;
        try {
          el.muted = true;
          const played = el.play();
          if (played && typeof played.then === "function") {
            played.then(() => { try { el.pause(); el.currentTime = 0; } catch { /* done */ } el.muted = false; })
              .catch(() => { blocked = true; el.muted = false; });
          } else {
            el.pause();
            el.currentTime = 0;
            el.muted = false;
          }
        } catch {
          // priming is best effort
        }
      });
      emit();
      return true;
    },
    startRoll(id) {
      if (!enabled || !id || id === currentRoll) return false;
      if (currentRoll === PENDING) { currentRoll = id; gen += 1; return true; }
      if (currentRoll) stop("roll");
      gen += 1;
      clearPending();
      currentRoll = id;
      return fire("roll", true);
    },
    /** Start the tumble cue inside the die tap, where the browser allows sound. */
    kickRoll() {
      if (!enabled || currentRoll) return false;
      gen += 1;
      clearPending();
      currentRoll = PENDING;
      if (!fire("roll", true)) { currentRoll = null; return false; }
      const token = clock.set(() => {
        pending.delete(token);
        if (currentRoll === PENDING) { currentRoll = null; stop("roll"); }
      }, KICK_GRACE);
      pending.set(token, token);
      return true;
    },
    settle(id, cue) {
      if (!enabled || !id || id !== currentRoll) return false;
      currentRoll = null;
      stop("roll");
      const g = ++gen;
      const outcome = OUTCOME_CUES.includes(cue) ? cue : null;
      fire("settle");
      if (outcome) {
        const token = ++seq;
        const timer = clock.set(() => {
          pending.delete(token);
          if (enabled && gen === g && currentRoll === null) fire(outcome);
        }, settleDelay);
        pending.set(token, timer);
      }
      return true;
    },
    /** AUDIO-02 reward chime: after the click, cancelled by a newer roll. */
    alert(name) {
      if (!enabled || !ALERT_CUES.includes(name)) return false;
      const g = gen;
      const token = ++seq;
      const timer = clock.set(() => {
        pending.delete(token);
        if (enabled && gen === g && currentRoll === null) fire(name);
      }, alertDelay);
      pending.set(token, timer);
      return true;
    },
    stopAll() {
      clearPending();
      currentRoll = null;
      AUDIO_CUES.forEach(stop);
    },
    dispose() {
      clearPending();
      listeners.clear();
      api.stopAll();
      media.clear();
    },
  };

  return api;
}
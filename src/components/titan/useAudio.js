import { useCallback, useEffect, useRef, useState } from "react";
import { AUDIO_CUES, createAudio, cueFor } from "../../game/audio.js";
import { reservesOf, rewardAlert } from "../../game/alerts.js";
import { audioArt } from "./assets.js";

let shared = null;

const sources = () => Object.fromEntries(AUDIO_CUES.map((id) => [id, audioArt(id)]));

/** One controller for the whole app, created lazily in the browser. */
export function getAudio() {
  if (!shared) shared = createAudio({ sources: sources() });
  return shared;
}

export function stopAudio() {
  if (shared) shared.stopAll();
}

/** Starts the tumble cue inside a real tap so mobile browsers allow the sound. */
export function kickRoll() {
  return getAudio().kickRoll();
}

/** Sound preference plus the one-time gesture unlock and background stop. */
export function useAudio() {
  const [enabled, setEnabled] = useState(true);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const audio = getAudio();
    const sync = (state) => { setEnabled(state.enabled); setBlocked(state.blocked); };
    sync(audio.snapshot());
    const off = audio.subscribe(sync);
    const unlock = () => audio.unlock();
    const hidden = () => { if (document.hidden) audio.stopAll(); };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });
    document.addEventListener("visibilitychange", hidden);
    return () => {
      off();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  const toggle = useCallback(() => {
    const audio = getAudio();
    const next = audio.toggle();
    if (next) audio.preview();
  }, []);
  return { enabled, blocked, toggle };
}

/**
 * Drives the cues from committed state, never from clicks or animation effects.
 * A roll already present at mount (refresh, recovery, tab takeover) stays silent.
 */
export function useRollSounds(state) {
  const lastRoll = useRef(null);
  const settled = useRef(null);
  const primed = useRef(false);
  const admitted = useRef(null);

  useEffect(() => {
    const audio = getAudio();
    const roll = state.roll;
    if (!primed.current) {
      primed.current = true;
      if (roll) {
        lastRoll.current = roll.id;
        settled.current = roll.id;
      }
      return;
    }
    if (roll) {
      if (roll.id !== lastRoll.current) {
        lastRoll.current = roll.id;
        admitted.current = { id: roll.id, attacker: roll.attacker, reserves: reservesOf(state, roll.attacker) };
        audio.startRoll(roll.id);
      }
      return;
    }
    const id = lastRoll.current;
    const result = state.result;
    if (id && result?.id === id && settled.current !== id) {
      settled.current = id;
      audio.settle(id, cueFor(result));
      const snap = admitted.current?.id === id ? admitted.current : null;
      admitted.current = null;
      if (snap) {
        const alert = rewardAlert({ result, before: snap.reserves, after: reservesOf(state, snap.attacker) });
        if (alert) audio.alert(alert);
      }
    }
  }, [state]);

  useEffect(() => () => getAudio().stopAll(), []);
}
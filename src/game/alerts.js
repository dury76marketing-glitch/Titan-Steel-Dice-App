// AUDIO-02: pure classification of the reward a committed Special Powers roll actually earned.
// Reads the real before/after reserves; never parses log text, never infers from the face alone,
// and never mutates the engine state.
import { DICE, ORDINARY } from "./data.js";

/** Reserve snapshot of one player, taken before and after the same commit. */
export const reservesOf = (state, playerId) => {
  const p = state?.players?.find((x) => x.id === playerId);
  if (!p) return null;
  return { ordinary: { ...p.ordinary }, upgrade: p.upgrade };
};

/**
 * Which alert a committed roll earned, or null.
 * result: the committed roll (die, face, attacker); before/after: reservesOf snapshots
 * for that same recipient.
 */
export function rewardAlert({ result, before, after }) {
  if (!result || result.die !== "special" || !before || !after) return null;
  const face = DICE.special.faces[result.face];
  if (!face) return null;
  if (face.id === "captain-upgrade") {
    return after.upgrade > before.upgrade ? "upgrade-earned" : null;
  }
  if (!ORDINARY.includes(face.id)) return null;
  const gained = (after.ordinary?.[face.id] ?? 0) - (before.ordinary?.[face.id] ?? 0);
  return gained > 0 ? "energy-earned" : null;
}
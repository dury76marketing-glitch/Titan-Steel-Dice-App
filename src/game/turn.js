import { POWER_LABELS } from "./data.js";
import { addLog, emptyOrdinary, finalized, groupPlayable, patchPlayer, player, replyable, winner } from "./state.js";
import { finishExchange } from "./combat.js";
import { startOwnTurn, loseCaptain } from "./army.js";

/** Rulebook pp11/20/30: a digital army repairs, then expires marks and fields at its own turn start. */
const ownTurnStart = (army, empSkipped) => startOwnTurn(army, {
  repairEligibleSlots: army.units.filter((u) => u.hp > 0 && u.field === "repair").map((u) => u.slot),
  empSkipped,
});

export const turnBlock = (s) =>
  s.roll || s.ex || s.pendingUpgrade ? "Resolve the current roll or exchange first." : null;

function advance(s) {
  const n = s.players.length;
  for (let step = 1; step <= n; step++) {
    const id = ((s.active - 1 + step) % n) + 1;
    const p = player(s, id);
    if (p.eliminated) continue;
    const army = p.army ? ownTurnStart(p.army, p.emp) : null;
    const next = patchPlayer(s, id, army
      ? { powerUsed: false, army, captainAlive: army.units.find((u) => u.slot === "C").hp > 0 }
      : { powerUsed: false });
    const text = p.emp
      ? "EMP skip: reset marks and expire own field powers. No Repair, no activation."
      : "Turn start: reset attack and used-field marks, apply eligible Repair, then expire own field powers.";
    return addLog({ ...next, active: id, skipping: p.emp, target: null, group: null, result: null }, id, text);
  }
  return s;
}

export function nextTurn(s) {
  if (turnBlock(s) || winner(s)) return s;
  const cleared = s.skipping ? patchPlayer(s, s.active, { emp: false }) : s;
  return advance({ ...cleared, started: true });
}

export function captainLost(s, { id }) {
  // A final battle is read-only for gameplay, exactly as it is for the ledger and surrender.
  if (turnBlock(s) || finalized(s)) return s;
  const p = player(s, id);
  if (!p || p.eliminated || !p.captainAlive) return s;
  const captainUp = p.army ? p.army.units.find((u) => u.slot === "C").hp > 0 : false;
  const next = patchPlayer(s, id, captainUp
    ? { captainAlive: false, army: loseCaptain(p.army) }
    : { captainAlive: false });
  // The same elimination path as every other last-robot loss: reserves and turn follow the cards.
  return settleArmy(addLog({ ...next, group: null }, id, "Captain destroyed. Saved tokens are kept."), id);
}

export function eliminate(s, { id }) {
  const p = player(s, id);
  if (!p || p.eliminated || finalized(s)) return s;
  // The digital cards follow the canonical elimination instead of staying at full HP.
  const army = p.army
    ? { ...p.army, undo: null, units: p.army.units.map((u) => (u.hp > 0 ? { ...u, hp: 0, outReason: "damage", field: null } : u)) }
    : null;
  let next = patchPlayer(s, id, {
    eliminated: true, emp: false, upgrade: 0, ordinary: emptyOrdinary(), captainAlive: false,
    ...(army ? { army } : {}),
  });
  next = addLog({ ...next, started: true, group: id === s.active ? null : next.group }, id, "Eliminated: both reserves cleared.");
  // A committed roll, exchange or upgrade still resolves; the turn only advances once it is finished.
  const pending = s.roll || s.ex || s.pendingUpgrade;
  if (s.active === id && !pending) next = advance({ ...next, skipping: false });
  return next;
}

/**
 * Central invariant, run after every committed action: a live declaration only
 * survives while it is still playable, a committed reply queue never offers an
 * army that left the board, and an eliminated player never holds the turn once
 * nothing is pending. Committed snapshots on the roll itself are untouched.
 */
export function reconcile(s) {
  let next = s.group && !groupPlayable(s) ? { ...s, group: null } : s;
  if (next.ex?.step === "queue") {
    const pending = next.ex.group.pending.filter((t) => replyable(next, t));
    if (pending.length !== next.ex.group.pending.length) {
      next = pending.length
        ? { ...next, ex: { ...next.ex, group: { ...next.ex.group, pending } } }
        : { ...next, ex: null };
    }
  }
  // A responder who left the board while choosing never gets to counter, charge or collect:
  // the same eligibility holds through every uncommitted stage. A committed die always resolves.
  const cur = next.ex?.cur;
  const choosing = ["choose", "reply", "collect"].includes(next.ex?.step);
  if (!next.roll && choosing && cur && !replyable(next, { player: cur.defender, robot: cur.robot })) {
    next = finishExchange(next);
  }
  if (next.roll || next.ex || next.pendingUpgrade) return next;
  const active = player(next, next.active);
  if (!active?.eliminated || winner(next)) return next;
  return advance(next);
}

/** A digital army with no living robot is eliminated, whichever path removed the last one. */
export function settleArmy(s, id) {
  const p = player(s, id);
  if (!p?.army || p.eliminated || !p.army.units.every((u) => u.hp === 0)) return s;
  return eliminate(s, { id });
}

export function drainPins(s, { token }) {
  const p = player(s, s.active);
  if (turnBlock(s) || s.skipping) return s;
  if (token === "upgrade") {
    if (!p.upgrade) return s;
    return addLog(patchPlayer(s, p.id, { upgrade: p.upgrade - 1 }), p.id, "Pins drain: −1 Captain Upgrade token.");
  }
  if (!p.ordinary[token]) return s;
  const next = patchPlayer(s, p.id, { ordinary: { ...p.ordinary, [token]: p.ordinary[token] - 1 } });
  return addLog(next, p.id, `Pins drain: −1 ${POWER_LABELS[token]} token.`);
}
// Digital army actions. Each one commits exactly once against the canonical player
// record, keeps the Captain flag in step, and writes one history line.
import { addLog, player, patchPlayer, finalized, groupPlayable, winner } from "./state.js";
import { eliminate, turnBlock } from "./turn.js";
import { applyUnitAction, startOwnTurn, undoLast, summary, applyConfirmedNano, evolveCaptainArmy, loseCaptain } from "./army.js";

const withArmy = (s, id, next, who, text) => {
  const p = player(s, id);
  const captainAlive = next.units.find((u) => u.slot === "C").hp > 0;
  const patched = patchPlayer({ ...s }, id, { army: next, captainAlive });
  // A declaration only survives while every charger, every target and the Captain stay playable.
  const logged = addLog({ ...patched, group: groupPlayable(patched) ? patched.group : null }, who, text);
  // No survivors ends that army: elimination clears both reserves instead of leaving full cards.
  return next.units.every((u) => u.hp === 0) && !p.eliminated ? eliminate(logged, { id }) : logged;
};

const label = (slot, faction) => (slot === "C" ? "Captain" : slot);

export function armyAction(s, a) {
  const p = player(s, a.player);
  if (!p?.army || p.eliminated) return s;
  // A finalized battle is read-only for gameplay, and a roll in flight has no recorded
  // outcome yet: neither may be contradicted by a ledger edit.
  if (finalized(s) || s.roll) return s;
  // Fire during a committed upgrade belongs to the upgrade, so a manual edit cannot contradict it.
  if (a.slot === "C" && (a.type === "damage" || a.type === "remove") && s.pendingUpgrade?.player === a.player) return s;
  if (a.type === "markAttack" && (a.player !== s.active || s.skipping)) return s;
  const before = summary(p.army);
  try {
    const result = applyUnitAction(p.army, a);
    const after = summary(result.army);
    const lost = before.remainingHP - after.remainingHP;
    const text = a.type === "damage"
      ? `${label(a.slot)} −${a.amount} HP`
      : a.type === "heal"
        ? `${label(a.slot)} +1 HP`
        : a.type === "remove"
          ? `${label(a.slot)} out (${a.reason === "ringOut" ? "Ring-Out" : "Black Hole"})`
          : a.type === "markAttack"
            ? `${label(a.slot)} attack marked`
            : a.type === "activateField"
              ? `${label(a.slot)} field: ${a.field}`
              : `${label(a.slot)} field cleared`;
    return withArmy(s, a.player, result.army, a.player, lost > 0 ? `${text} · ${lost} HP lost` : text);
  } catch {
    return s;
  }
}

/**
 * Correction is one battle-wide window: only the newest manual ledger entry, in
 * the same battle revision, may be taken back. Any later canonical change closes it.
 */
export function canUndo(s) {
  const p = player(s, s.undo?.player);
  return Boolean(p?.army?.undo && !p.eliminated && !turnBlock(s) && winner(s) === null);
}

export function armyUndo(s, a) {
  const p = player(s, a.player);
  if (!canUndo(s) || s.undo?.player !== a.player) return s;
  if (!p?.army?.undo || p.eliminated) return s;
  const restored = undoLast(p.army);
  // Ordinary entries stay correctable after a Captain loss; a lost Captain never comes back.
  if (!p.captainAlive && restored.units.find((u) => u.slot === "C").hp > 0) return s;
  return withArmy(s, a.player, restored, a.player, "Last entry corrected");
}

/** Own turn start: repair, then clear that player's own marks and temporary fields. */
export function armyTurnStart(s, a) {
  const p = player(s, a.player);
  if (!p?.army || s.active !== a.player) return s;
  const eligible = p.army.units.filter((u) => u.hp > 0 && u.field === "repair").map((u) => u.slot);
  const next = startOwnTurn(p.army, { repairEligibleSlots: a.repairSlots || eligible, empSkipped: Boolean(s.skipping) });
  return withArmy(s, a.player, next, a.player, "Own turn start: marks and fields cleared");
}

/** Mirror a confirmed Nano activation into the digital ledger, once. */
export function armyNano(s, a) {
  const p = player(s, a.player);
  if (!p?.army || a.confirmed !== true) return s;
  try {
    const next = applyConfirmedNano(p.army, { canonicalActivationConfirmed: true });
    return withArmy(s, a.player, next, a.player, "Nano Regeneration applied");
  } catch {
    return s;
  }
}

const captainAliveIn = (army) => army.units.find((u) => u.slot === "C").hp > 0;
const liveHP = (army) => army.units.reduce((n, u) => n + u.hp, 0);

/**
 * Nano Regeneration, mirrored from the canonical activation in the same commit.
 * The activation itself already spent the token and set powerUsed, so this can
 * never heal twice; it returns the HP actually restored for the history line.
 */
export function nanoLedger(s, playerId) {
  const p = player(s, playerId);
  if (!p?.army) return { state: s, healed: 0 };
  try {
    const before = liveHP(p.army);
    const army = applyConfirmedNano(p.army, { canonicalActivationConfirmed: true });
    const healed = liveHP(army) - before;
    return { state: patchPlayer(s, playerId, { army, captainAlive: captainAliveIn(army) }), healed };
  } catch {
    return { state: s, healed: 0 };
  }
}

/**
 * Captain evolution, mirrored when the upgrade resolves (Fire already known):
 * the Captain takes the new tier and full HP with the higher-tier artwork, or
 * goes out when Fire destroyed it. The army edition never changes.
 */
export function upgradeLedger(s, playerId, { tier, died }) {
  const p = player(s, playerId);
  if (!p?.army) return s;
  if (died) return patchPlayer(s, playerId, { army: loseCaptain(p.army), captainAlive: false });
  try {
    const { army } = evolveCaptainArmy(p.army, { targetTier: tier, fireLoss: 0 });
    return patchPlayer(s, playerId, { army, captainAlive: true });
  } catch {
    return s;
  }
}
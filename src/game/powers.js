import { POWER_LABELS, UPGRADE_COSTS, EDITIONS } from "./data.js";
import { addLog, enemies, patchPlayer, player, winner } from "./state.js";
import { nanoLedger, upgradeLedger } from "./armyActions.js";
import { settleArmy } from "./turn.js";

/** Why the active player cannot start any activation now, or null. */
export function activationBlock(s) {
  const p = player(s, s.active);
  if (winner(s)) return "The battle is over.";
  if (s.roll || s.ex) return "Resolve the current roll or exchange first.";
  if (s.pendingUpgrade) return "Finish the Captain Upgrade first.";
  if (s.skipping) return "EMP: this turn is skipped.";
  if (p.powerUsed) return "A Special Power was already used this turn.";
  return null;
}

export function powerBlock(s, power) {
  const base = activationBlock(s);
  if (base) return base;
  if (!player(s, s.active).ordinary[power]) return "No saved token.";
  // Nano heals living robots only: with nothing damaged there is nothing to spend a token on.
  const army = player(s, s.active).army;
  if (power === "nano-regeneration" && army && !army.units.some((u) => u.hp > 0 && u.hp < u.maxHP)) {
    return "No damaged survivor to repair.";
  }
  if (power === "emp-blackout" && !enemies(s, s.active).some((p) => !p.emp)) {
    return "All opponents are already marked.";
  }
  return null;
}

export function upgradeBlock(s, to) {
  const p = player(s, s.active);
  const cost = UPGRADE_COSTS[p.tier][to];
  if (!p.captainAlive) return "The Captain is destroyed.";
  if (!cost) return "No higher tier available.";
  if (p.upgrade < cost) return `Needs ${cost} Upgrade tokens (saved: ${p.upgrade}).`;
  return activationBlock(s);
}

export function activate(s, { power, targets = [] }) {
  if (powerBlock(s, power)) return s;
  if (power === "orbital-laser" && (targets.length < 1 || targets.length > 5 || new Set(targets).size !== targets.length)) {
    return s;
  }
  const p = player(s, s.active);
  let next = patchPlayer(s, p.id, { ordinary: { ...p.ordinary, [power]: p.ordinary[power] - 1 }, powerUsed: true });
  let extra = "";
  if (power === "emp-blackout") {
    const marked = enemies(s, p.id).filter((e) => !e.emp);
    marked.forEach((e) => (next = patchPlayer(next, e.id, { emp: true })));
    extra = ` Marked: ${marked.map((e) => `P${e.id}`).join(", ")}.`;
  }
  if (power === "orbital-laser") extra = ` Targets: ${targets.join(", ")}. 1 HP each on the board.`;
  if (power === "nano-regeneration") {
    const mirrored = nanoLedger(next, p.id);
    next = mirrored.state;
    extra = mirrored.healed
      ? ` Digital tracker: ${mirrored.healed} HP restored across living robots.`
      : " Digital tracker: no HP to restore.";
  }
  return addLog({ ...next, started: true }, p.id, `Spent 1 ${POWER_LABELS[power]} token + 1 AP on the board.${extra}`);
}

export function startUpgrade(s, { to }) {
  if (upgradeBlock(s, to)) return s;
  const p = player(s, s.active);
  const cost = UPGRADE_COSTS[p.tier][to];
  const next = patchPlayer(s, p.id, { upgrade: p.upgrade - cost, powerUsed: true });
  return addLog(
    { ...next, started: true, pendingUpgrade: { player: p.id, to, cost } },
    p.id, `Upgrade to ${EDITIONS[to].label} committed: ${cost} Upgrade tokens + 1 AP spent.`,
  );
}

export function resolveUpgrade(s, { died }) {
  const u = s.pendingUpgrade;
  if (!u) return s;
  // One atomic outcome: a Captain that is already out can never take the upgrade, so a
  // contradictory save (or Fire) resolves as lost instead of advancing the canonical tier.
  const p = player(s, u.player);
  const captainOnBoard = p.army ? p.army.units.find((x) => x.slot === "C").hp > 0 : p.captainAlive;
  const lost = Boolean(died) || !captainOnBoard;
  // Tokens and AP were spent once at commit; only the outcome is applied here.
  const spent = patchPlayer(s, u.player, lost ? { captainAlive: false } : { tier: u.to, captainAlive: true });
  const next = upgradeLedger(spent, u.player, { tier: u.to, died: lost });
  const digital = s.tracker === "digital" ? " Digital tracker updated." : "";
  const text = lost
    ? `Fire destroyed the Captain. No upgrade; tokens and AP stay spent.${digital}`
    : `Captain is now ${EDITIONS[u.to].label}: redeploy at full HP on your baseline.${digital}`;
  // Fire can remove the army's last robot: that army is then eliminated like any other.
  return settleArmy(addLog({ ...next, pendingUpgrade: null, group: lost ? null : next.group }, u.player, text), u.player);
}
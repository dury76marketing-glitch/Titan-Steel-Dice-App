// Digital army ledger for one player. Pure and side-effect free: the canonical game
// state owns it, the reducer commits every change, and nothing here rolls dice or
// decides legality on the physical board.
export const TIERS = ["standard", "advanced", "elite"];
export const ORDER = ["R1", "R2", "C", "R3", "R4"];
export const STATS = Object.freeze({
  standard: Object.freeze({ captainHP: 5, robotHP: 4, ordinarySlots: 3, captainDamage: 1 }),
  advanced: Object.freeze({ captainHP: 5, robotHP: 5, ordinarySlots: 4, captainDamage: 1 }),
  elite: Object.freeze({ captainHP: 6, robotHP: 6, ordinarySlots: 6, captainDamage: 2 }),
});
export const FIELDS = ["attackBoost", "shield", "repair", "targeting"];

// Data-driven registry. Adding a faction means adding one entry with the same artwork
// layout: /titan/factions/<id>/<slot>-<tier>.webp and /titan/factions/<id>/logo.webp.
export const FACTIONS = [
  {
    id: "titan", name: "Titan",
    units: { C: ["Titan", "captain"], R1: ["Bulwark", "proposed"], R2: ["Tread", "proposed"], R3: ["Grappler", "proposed"], R4: ["Barrage", "proposed"] },
  },
  {
    id: "scorpion", name: "Scorpion",
    units: { C: ["Scorpion", "captain"], R1: ["Scarab", "proposed"], R2: ["Sand Crawler", "proposed"], R3: ["Quadstrike", "proposed"], R4: ["Sand Viper", "proposed"] },
  },
  {
    id: "colossus", name: "Colossus",
    units: { C: ["Colossus", "captain"], R1: ["Earthbreaker", "registered"], R2: ["Bulldozer", "registered"], R3: ["Wrecker", "registered"], R4: ["Tremor", "registered"] },
  },
  {
    id: "infernus", name: "Infernus",
    units: { C: ["Vulcan", "captain"], R1: ["Crucible", "registered"], R2: ["Slag", "registered"], R3: ["Anvil", "registered"], R4: ["Smelter", "registered"] },
  },
];

export const factionById = (id) => FACTIONS.find((f) => f.id === id) || FACTIONS[0];
export const isFaction = (id) => FACTIONS.some((f) => f.id === id);

const slug = (slot) => slot.toLowerCase();
const base = (import.meta.env?.BASE_URL || "/") + "titan/factions/";
export const artUrl = (factionId, slot, tier) => `${base}${factionId}/${slug(slot)}-${TIERS.includes(tier) ? tier : "standard"}.webp`;
export const logoUrl = (factionId) => `${base}${factionId}/logo.webp`;
export const unitName = (factionId, slot) => factionById(factionId).units[slot]?.[0] || slot;

const fail = (msg) => { throw new Error(msg); };
const need = (condition, msg) => { if (!condition) fail(msg); };
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const unitOf = (army, slot) => army.units.find((u) => u.slot === slot) ?? fail("unknown unit");
const captainAlive = (army) => unitOf(army, "C").hp > 0;
const replace = (army, next) => ({ ...army, units: army.units.map((u) => (u.slot === next.slot ? next : u)) });
const removeUnit = (u, reason) => ({ ...u, hp: 0, outReason: reason, field: null });
const live = (u) => need(u.hp > 0, "removed unit");

export function makeArmy({ battleId = "local", playerId = "1", factionId = "titan", edition = "standard" } = {}) {
  need(TIERS.includes(edition), "invalid edition");
  const faction = factionById(factionId);
  return {
    schemaVersion: 1,
    battleId,
    playerId: String(playerId),
    factionId: faction.id,
    originalEdition: edition,
    units: ORDER.map((slot) => {
      const maxHP = slot === "C" ? STATS[edition].captainHP : STATS[edition].robotHP;
      return { slot, tier: edition, maxHP, hp: maxHP, attackUsed: false, field: null, outReason: null };
    }),
  };
}

// `undoable` is false for anything resolved by a power, Fire or turn transition: correcting the
// cards alone would leave the canonical spend or loss in place, so no snapshot is offered.
const outcome = (before, after, extra = {}, undoable = true) => ({
  army: { ...after, undo: undoable ? { ...before, undo: null } : null },
  actualHPLost: before.units.reduce((sum, u) => sum + Math.max(0, u.hp - unitOf(after, u.slot).hp), 0),
  noSurvivors: after.units.every((u) => u.hp === 0),
  captainLost: captainAlive(before) && !captainAlive(after),
  ...extra,
});

/** One confirmed physical outcome. Amounts are actual post-Shield HP, never raw dice. */
export function applyUnitAction(army, action) {
  const u = unitOf(army, action.slot);
  live(u);
  let next;
  switch (action.type) {
    case "damage":
      need(integer(action.amount, 1, 99), "invalid actual damage");
      next = { ...u, hp: Math.max(0, u.hp - action.amount) };
      if (next.hp === 0) next = removeUnit(next, "damage");
      break;
    case "heal":
      need(action.confirmed === true && captainAlive(army), "ordinary healing needs a surviving Captain");
      need(action.amount === 1, "ordinary heal is exactly 1");
      need(u.hp < u.maxHP, "already full");
      next = { ...u, hp: u.hp + 1 };
      break;
    case "remove":
      need(action.confirmed === true && ["ringOut", "blackHole"].includes(action.reason), "confirm legal removal");
      next = removeUnit(u, action.reason);
      break;
    case "markAttack":
      need(action.ownTurn === true && !u.attackUsed, "planned attack invalid");
      next = { ...u, attackUsed: true };
      break;
    case "activateField":
      need(action.confirmed === true && FIELDS.includes(action.field), "confirm available field entry");
      need(u.field === null, "clear the old field first");
      next = { ...u, field: action.field };
      break;
    case "leaveField":
      need(action.confirmed === true && u.field !== null, "confirm field departure");
      next = { ...u, field: null };
      break;
    default: fail("unsupported action");
  }
  return outcome(army, replace(army, next));
}

/** Own turn start: eligible repair, then every own mark and temporary field expires. */
export function startOwnTurn(army, { repairEligibleSlots = [], empSkipped = false } = {}) {
  need(typeof empSkipped === "boolean", "invalid EMP state");
  need(Array.isArray(repairEligibleSlots) && repairEligibleSlots.every((s) => ORDER.includes(s)), "invalid repair slots");
  const allow = captainAlive(army) && !empSkipped;
  return {
    ...army,
    undo: null,
    units: army.units.map((u) => ({
      ...u,
      hp: allow && u.hp > 0 && u.field === "repair" && repairEligibleSlots.includes(u.slot) ? Math.min(u.maxHP, u.hp + 1) : u.hp,
      attackUsed: false,
      field: null,
    })),
  };
}

/** Nano is resolved by the existing power activation; this only mirrors its healing. */
export function applyConfirmedNano(army, { canonicalActivationConfirmed = false } = {}) {
  need(canonicalActivationConfirmed, "Nano must be resolved by the canonical activation");
  need(army.units.some((u) => u.hp > 0 && u.hp < u.maxHP), "no damaged survivor");
  return { ...army, undo: null, units: army.units.map((u) => (u.hp > 0 ? { ...u, hp: Math.min(u.maxHP, u.hp + 2) } : u)) };
}

/**
 * Digital half of a Captain evolution: the captain slot only. The army edition
 * (originalEdition) and every ordinary robot keep their own tier and HP.
 */
export function evolveCaptainArmy(army, { targetTier, fireLoss = 0 } = {}) {
  const c = unitOf(army, "C");
  live(c);
  need(TIERS.includes(targetTier) && TIERS.indexOf(targetTier) > TIERS.indexOf(c.tier), "higher tier only");
  need(integer(fireLoss, 0, 1) && fireLoss <= c.hp, "resolve start Fire before replacement");
  const damaged = { ...c, hp: c.hp - fireLoss };
  if (damaged.hp === 0) {
    return { ...outcome(army, replace(army, removeUnit(damaged, "damage")), { evolved: false, fireHPLost: fireLoss }, false), actualHPLost: fireLoss };
  }
  const next = { ...damaged, tier: targetTier, maxHP: STATS[targetTier].captainHP, hp: STATS[targetTier].captainHP, field: null };
  return { ...outcome(army, replace(army, next), { evolved: true, fireHPLost: fireLoss }, false), actualHPLost: fireLoss };
}

/** Fire destroyed the Captain during an upgrade: the slot goes out, nothing revives. */
export function loseCaptain(army) {
  const c = unitOf(army, "C");
  // Idempotent: a Captain already out (a save from before this fix) simply stays out.
  if (c.hp === 0) return { ...army, undo: null };
  return { ...army, undo: { ...army, undo: null }, units: army.units.map((u) => (u.slot === "C" ? removeUnit(u, "damage") : u)) };
}

/** Captain evolution: one transaction over the captain slot, AP and tokens stay canonical. */
export function evolveCaptain(army, ledger, request) {
  const c = unitOf(army, "C");
  live(c);
  const { targetTier, ownTurn, betweenActions, legalBaselineConfirmed, fireLoss } = request;
  need(ownTurn === true && betweenActions === true && legalBaselineConfirmed === true, "illegal upgrade timing or baseline");
  need(TIERS.includes(targetTier) && TIERS.indexOf(targetTier) > TIERS.indexOf(c.tier), "higher tier only");
  need(integer(ledger.remainingAP, 1, 5) && ledger.powerUsed === false, "AP or power unavailable");
  const cost = targetTier === "advanced" ? 2 : 4;
  need(integer(ledger.upgradeTokens, cost, 6), "insufficient upgrade tokens");
  const spent = { ...ledger, remainingAP: ledger.remainingAP - 1, upgradeTokens: ledger.upgradeTokens - cost, powerUsed: true };
  return { ...evolveCaptainArmy(army, { targetTier, fireLoss }), ledger: spent };
}

/** Correction of the last entry only; never resurrects a robot as a play action. */
export function undoLast(army) {
  if (!army?.undo) return army;
  const { undo, ...rest } = army.undo;
  return { ...rest, undo: null };
}

export function summary(army) {
  return {
    remainingHP: army.units.reduce((s, u) => s + u.hp, 0),
    maxHP: army.units.reduce((s, u) => s + u.maxHP, 0),
    survivors: army.units.filter((u) => u.hp > 0).length,
    ordinarySlots: STATS[army.originalEdition].ordinarySlots,
    captainAlive: captainAlive(army),
  };
}
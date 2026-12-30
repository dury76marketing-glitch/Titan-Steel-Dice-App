import { EDITIONS, ORDINARY, UPGRADE_CAP, RULEBOOK, LEGACY_RULEBOOKS, MODES, DICE, ROBOTS } from "./data.js";
import { makeArmy, isFaction, TIERS, ORDER, FIELDS, STATS } from "./army.js";

export const SCHEMA = 2;
export const STEPS = ["done", "choose", "reply", "collect", "queue"];
export const OUTCOMES = ["hit", "counter", "absorb", "evade"];
export const CONTEXTS = ["normal", "reply", "collect", "group"];

export const emptyOrdinary = () => Object.fromEntries(ORDINARY.map((id) => [id, 0]));

const newPlayer = (id, edition) => ({
  id, edition, tier: edition, captainAlive: true, eliminated: false,
  ordinary: emptyOrdinary(), upgrade: 0, powerUsed: false, emp: false, army: null,
});

export function newGame({ mode = "1v1", editions = [], start = 1, battleId = "local", tracker = "physical", factions = [] } = {}) {
  const count = mode === "1v1" ? 2 : 4;
  const digital = tracker === "digital";
  return {
    schema: SCHEMA, rulebook: RULEBOOK, battleId, mode, rev: 0,
    tracker: digital ? "digital" : "physical",
    players: Array.from({ length: count }, (_, i) => {
      const p = newPlayer(i + 1, editions[i] || "standard");
      if (!digital) return p;
      const factionId = isFaction(factions[i]) ? factions[i] : "titan";
      return { ...p, army: makeArmy({ battleId, playerId: String(i + 1), factionId, edition: p.edition }) };
    }),
    active: start <= count ? start : 1,
    started: false, skipping: false, target: null, group: null,
    roll: null, ex: null, pendingUpgrade: null, result: null,
    faces: { attack: 0, fire: 0, special: 0 },
    seq: 0, log: [],
  };
}

export const player = (s, id) => s.players.find((p) => p.id === id);
export const ordinaryTotal = (p) => ORDINARY.reduce((n, id) => n + p.ordinary[id], 0);
export const capacity = (p) => EDITIONS[p.edition].capacity;
export const allied = (mode, a, b) => a === b || (mode === "2v2" && a % 2 === b % 2);
export const enemies = (s, id) => s.players.filter((p) => !p.eliminated && !allied(s.mode, id, p.id));
export const canUpgradeCollect = (p) => p.captainAlive && p.tier !== "elite";
export const canCollect = (p) =>
  !p.eliminated && (ordinaryTotal(p) < capacity(p) || (canUpgradeCollect(p) && p.upgrade < UPGRADE_CAP));

export function targetOf(s) {
  const list = enemies(s, s.active);
  return list.some((p) => p.id === s.target) ? s.target : list[0]?.id ?? null;
}

/** Surviving side(s): returns player ids of the winner, or null while the battle continues. */
export function winner(s) {
  const alive = s.players.filter((p) => !p.eliminated);
  if (!alive.length) return [];
  return alive.every((p) => allied(s.mode, p.id, alive[0].id)) ? alive.map((p) => p.id) : null;
}

/**
 * A battle is final only once a side is the only one left AND nothing is still
 * resolving: a committed roll, exchange or upgrade finishes before the outcome is
 * announced, and a final battle is read-only for gameplay.
 */
export const finalized = (s) => Boolean(winner(s)) && !s.roll && !s.ex && !s.pendingUpgrade;

export const patchPlayer = (s, id, patch) => ({
  ...s,
  players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
});

export function addLog(s, who, text) {
  const seq = s.seq + 1;
  return { ...s, seq, log: [{ n: seq, who, text }, ...s.log].slice(0, 60) };
}

/** A group declaration: 2-4 distinct robots, each with a legal enemy target. */
export function validMembers(s, members) {
  if (!Array.isArray(members) || members.length < 2 || members.length > 4) return false;
  const foes = enemies(s, s.active).map((p) => p.id);
  const seen = new Set();
  return members.every((m) => {
    if (!m || !ROBOTS.includes(m.robot) || !ROBOTS.includes(m.target) || !foes.includes(m.player)) return false;
    if (seen.has(m.robot)) return false;
    seen.add(m.robot);
    return true;
  });
}

/** Declaration also honours the digital facts already known: a robot that is out or has spent its attack cannot join. */
export function eligibleMembers(s, members) {
  if (!validMembers(s, members)) return false;
  const army = player(s, s.active).army;
  if (!army) return true;
  return members.every((m) => {
    const u = army.units.find((x) => x.slot === m.robot);
    return Boolean(u) && u.hp > 0 && !u.attackUsed;
  });
}

/**
 * A declared group is playable only while every charger, every target and the
 * Captain are still on the board. Rechecked at the roll, the charge and after
 * every ledger edit, so a stale declaration can never produce a roll.
 */
export function groupPlayable(s, members = s.group?.members) {
  if (!eligibleMembers(s, members)) return false;
  if (!player(s, s.active)?.captainAlive) return false;
  return members.every((m) => {
    const target = player(s, m.player);
    if (!target || target.eliminated) return false;
    const card = target.army?.units.find((u) => u.slot === m.target);
    return !card || card.hp > 0;
  });
}

/**
 * A committed group reply is only offered to a player still in the battle whose
 * targeted robot is still on the board. Rechecked at PICK and on every edit.
 */
export function replyable(s, target) {
  const p = player(s, target.player);
  if (!p || p.eliminated) return false;
  const card = p.army?.units.find((u) => u.slot === target.robot);
  return !card || card.hp > 0;
}

const isInt = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const isBool = (v) => typeof v === "boolean";
const isPlayer = (s, id) => Number.isInteger(id) && s.players.some((p) => p.id === id);

const validCur = (s, cur) => {
  if (!cur || typeof cur !== "object" || !OUTCOMES.includes(cur.outcome)) return false;
  if (!isPlayer(s, cur.attacker) || !isBool(cur.initial)) return false;
  if (cur.defender !== null && cur.defender !== undefined && !isPlayer(s, cur.defender)) return false;
  if (cur.robot !== undefined && cur.robot !== null && !ROBOTS.includes(cur.robot)) return false;
  if (cur.sources !== undefined && !(Array.isArray(cur.sources) && cur.sources.length && cur.sources.every((r) => ROBOTS.includes(r)))) return false;
  if (cur.source !== undefined && cur.source !== null && !ROBOTS.includes(cur.source)) return false;
  return true;
};

const validTargets = (s, list) =>
  Array.isArray(list) && list.length > 0 &&
  list.every((t) => t && typeof t.key === "string" && t.key.length > 0 && isPlayer(s, t.player) &&
    ROBOTS.includes(t.robot) && Array.isArray(t.sources) && t.sources.length > 0 &&
    t.sources.every((r) => ROBOTS.includes(r)));

const validEx = (s, ex) => {
  if (!ex) return true;
  if (typeof ex !== "object" || !STEPS.includes(ex.step)) return false;
  if (ex.step === "queue") {
    if (!OUTCOMES.includes(ex.shared) || !isPlayer(s, ex.attacker)) return false;
    return validTargets(s, ex.group?.pending);
  }
  if (!validCur(s, ex.cur)) return false;
  if (ex.group && !(Array.isArray(ex.group.collected) && ex.group.collected.every((id) => isPlayer(s, id)))) return false;
  return true;
};

const validRoll = (s, roll) => {
  if (!roll) return true;
  if (typeof roll !== "object" || typeof roll.id !== "string" || !roll.id) return false;
  if (!DICE[roll.die] || !isInt(roll.face, 5)) return false;
  if (!Number.isFinite(roll.startedAt) || roll.startedAt < 0) return false;
  if (!isPlayer(s, roll.attacker)) return false;
  if (roll.defender !== null && roll.defender !== undefined && !isPlayer(s, roll.defender)) return false;
  if (!CONTEXTS.includes(roll.context)) return false;
  if (roll.source !== undefined && roll.source !== null && !ROBOTS.includes(roll.source)) return false;
  // A committed group roll carries the membership it was admitted with.
  if (roll.group !== undefined && roll.group !== null) {
    if (!Array.isArray(roll.group) || !roll.group.length) return false;
    if (!roll.group.every((m) => m && ROBOTS.includes(m.robot) && ROBOTS.includes(m.target) && isPlayer(s, m.player))) return false;
  }
  return true;
};

/** The digital ledger must be as trustworthy as the rest of a saved battle. */
const validArmy = (army, p, s) => {
  if (!army) return true;
  if (army.schemaVersion !== 1 || !isFaction(army.factionId) || !TIERS.includes(army.originalEdition)) return false;
  if (String(army.playerId) !== String(p.id)) return false;
  // The ledger belongs to this battle and to this player's edition.
  if (army.battleId !== s.battleId) return false;
  if (army.originalEdition !== p.edition) return false;
  if (!Array.isArray(army.units) || army.units.length !== ORDER.length) return false;
  const seen = new Set();
  const tierOf = (t) => TIERS.indexOf(t);
  for (const u of army.units) {
    if (!u || !ORDER.includes(u.slot) || seen.has(u.slot)) return false;
    seen.add(u.slot);
    if (!TIERS.includes(u.tier) || tierOf(u.tier) < tierOf(army.originalEdition)) return false;
    // Only the Captain may hold a higher tier; ordinary robots keep the army edition.
    if (u.slot !== "C" && u.tier !== army.originalEdition) return false;
    // Official maximum for that slot and tier, so a hand-edited card cannot load.
    const max = u.slot === "C" ? STATS[u.tier].captainHP : STATS[army.originalEdition].robotHP;
    if (u.maxHP !== max) return false;
    if (!isInt(u.hp, u.maxHP) || !isBool(u.attackUsed)) return false;
    if (!(u.field === null || u.field === undefined || FIELDS.includes(u.field))) return false;
  }
  const captain = army.units.find((u) => u.slot === "C");
  // The flag, the card and the canonical tier must agree, or the save is not trustworthy.
  if (p.captainAlive !== (captain.hp > 0)) return false;
  if (p.tier !== captain.tier) return false;
  return true;
};

const validPlayer = (p, i, s) => {
  if (!(Boolean(p) && p.id === i + 1 && Boolean(EDITIONS[p.edition]) && Boolean(EDITIONS[p.tier]) &&
    isBool(p.captainAlive) && isBool(p.eliminated) && isBool(p.powerUsed) && isBool(p.emp) &&
    Boolean(p.ordinary) && ORDINARY.every((id) => isInt(p.ordinary[id], 6)) &&
    ordinaryTotal(p) <= capacity(p) && isInt(p.upgrade, UPGRADE_CAP) && validArmy(p.army, p, s))) return false;
  // An eliminated army keeps no reserves and no living cards.
  if (p.eliminated) {
    if (p.captainAlive || p.upgrade !== 0 || ordinaryTotal(p) !== 0) return false;
    if (p.army && p.army.units.some((u) => u.hp > 0)) return false;
  }
  // A ledger with no living robot is an eliminated army, never a "still playing" one.
  if (!p.eliminated && p.army && p.army.units.every((u) => u.hp === 0)) return false;
  return true;
};

/** Deep check of a saved battle. Malformed data must be reported, never rendered. */
export function isValidState(s) {
  try {
    if (!s || s.schema !== SCHEMA || !MODES[s.mode]) return false;
    // The edition label may lag the rules; an older compatible save is accepted and normalized on load.
    if (s.rulebook !== RULEBOOK && !LEGACY_RULEBOOKS.includes(s.rulebook)) return false;
    if (!Array.isArray(s.players) || s.players.length !== (s.mode === "1v1" ? 2 : 4)) return false;
    if (!s.players.every((p, i) => validPlayer(p, i, s))) return false;
    // Tracking mode decides whether every army must carry its ledger.
    const tracker = s.tracker === undefined ? "physical" : s.tracker;
    if (!["physical", "digital"].includes(tracker)) return false;
    if (tracker === "digital" && !s.players.every((p) => p.army)) return false;
    if (tracker === "physical" && s.players.some((p) => p.army)) return false;
    // A correction window must carry the snapshot it restores, from this battle.
    if (s.undo !== undefined && s.undo !== null) {
      if (!(typeof s.undo === "object" && isPlayer(s, s.undo.player))) return false;
      const holder = player(s, s.undo.player);
      if (!holder.army?.undo || holder.army.undo.battleId !== s.battleId) return false;
      if (String(holder.army.undo.playerId) !== String(holder.id)) return false;
    }
    if (!Number.isInteger(s.rev) || s.rev < 0) return false;
    if (!isPlayer(s, s.active) || !isBool(s.started) || !isBool(s.skipping)) return false;
    if (s.target !== null && s.target !== undefined && !isPlayer(s, s.target)) return false;
    if (!s.faces || !["attack", "fire", "special"].every((d) => isInt(s.faces[d], 5))) return false;
    if (!isInt(s.seq, 1e9)) return false;
    if (!Array.isArray(s.log) || !s.log.every((e) => e && Number.isInteger(e.n) && isPlayer(s, e.who) && typeof e.text === "string")) return false;
    if (s.group && !validMembers(s, s.group.members)) return false;
    if (!validRoll(s, s.roll)) return false;
    if (!validEx(s, s.ex)) return false;
    if (s.pendingUpgrade) {
      const u = s.pendingUpgrade;
      if (!isPlayer(s, u.player) || !EDITIONS[u.to] || !isInt(u.cost, UPGRADE_CAP)) return false;
    }
    if (s.result && (!DICE[s.result.die] || !isInt(s.result.face, 5))) return false;
    return true;
  } catch {
    return false;
  }
}
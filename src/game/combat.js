import { DICE, POWER_LABELS, ROLL_MS, UPGRADE_CAP } from "./data.js";
import {
  addLog, canCollect, canUpgradeCollect, capacity, groupPlayable, ordinaryTotal, patchPlayer, player,
  replyable, targetOf, winner,
} from "./state.js";

/** Milliseconds left in a committed roll animation; survives refresh and background tabs. */
export const remainingMs = (roll, now) => Math.min(ROLL_MS, Math.max(0, roll.startedAt + ROLL_MS - now));

/** Why this die cannot be rolled now, or null when it can. */
export function rollBlock(s, die) {
  if (s.roll) return "A roll is in progress.";
  if (s.pendingUpgrade) return "Finish the Captain Upgrade first.";
  const step = s.ex?.step;
  if (die === "special") {
    return step === "collect" ? null : "Only after choosing “Collect power” on an Energy Absorption result.";
  }
  if (step === "reply") return null;
  if (step === "collect") return "Roll the Special Powers die, or go back.";
  if (s.ex) return "Resolve the current result first.";
  if (winner(s)) return "The battle is over.";
  if (s.skipping) return "EMP: this turn is skipped.";
  return null;
}

export function startRoll(s, { die, face, id, now }) {
  if (rollBlock(s, die)) return s;
  let who, group = null;
  if (die === "special") who = { attacker: s.ex.cur.defender, defender: null, context: "collect" };
  else if (s.ex) {
    who = {
      attacker: s.ex.cur.defender, defender: s.ex.cur.attacker,
      context: "reply", source: s.ex.cur.source ?? null,
    };
  } else if (s.group) {
    // Revalidated at the moment of the roll: a stale declaration is dropped and no roll happens.
    if (!groupPlayable(s)) return { ...s, group: null };
    group = s.group.members;
    who = { attacker: s.active, defender: null, context: "group" };
  } else who = { attacker: s.active, defender: targetOf(s), context: "normal" };
  return { ...s, started: true, result: null, roll: { id, die, face, startedAt: now, ...who, ...(group ? { group } : {}) } };
}

export function finishExchange(s) {
  const group = s.ex?.group;
  if (group) {
    const pending = group.pending.filter((t) => replyable(s, t));
    if (pending.length) return { ...s, ex: { ...s.ex, step: "queue", cur: null, group: { ...group, pending } } };
  }
  return { ...s, ex: null };
}

function award(s, roll) {
  const p = player(s, roll.attacker);
  const id = DICE.special.faces[roll.face].id;
  let next = s;
  let text;
  // An eliminated army keeps no reserves: the award forfeits instead of reviving a cleared token.
  if (p.eliminated) {
    text = "Forfeited: the army is eliminated. No reroll.";
    return finishExchange(addLog({ ...s, result: { ...roll, text } }, p.id, `${POWER_LABELS[id]} rolled. ${text}`));
  }
  if (id === "captain-upgrade") {
    const gain = canUpgradeCollect(p) ? Math.min(2, UPGRADE_CAP - p.upgrade) : 0;
    next = patchPlayer(s, p.id, { upgrade: p.upgrade + gain });
    if (gain === 2) text = "+2 Captain Upgrade tokens.";
    else if (gain === 1) text = "+1 Upgrade token. The second is forfeited: the meter holds 6.";
    else if (!p.captainAlive) text = "Forfeited: the Captain is destroyed. No reroll.";
    else if (p.tier === "elite") text = "Forfeited: the Captain is already Elite. No reroll.";
    else text = "Forfeited: the Upgrade meter is full. No reroll.";
  } else if (ordinaryTotal(p) < capacity(p)) {
    next = patchPlayer(s, p.id, { ordinary: { ...p.ordinary, [id]: p.ordinary[id] + 1 } });
    text = `+1 ${POWER_LABELS[id]} token.`;
  } else {
    text = `Forfeited: ordinary reserve is full (${capacity(p)}/${capacity(p)}). No reroll.`;
  }
  next = addLog(next, p.id, `${POWER_LABELS[id]} rolled. ${text}`);
  return finishExchange({ ...next, result: { ...roll, text } });
}

function groupTargets(members, attacker) {
  const map = new Map();
  members.forEach((m) => {
    const key = `${m.player}-${m.target}`;
    if (!map.has(key)) map.set(key, { key, player: m.player, robot: m.target, sources: [] });
    map.get(key).sources.push(m.robot);
  });
  // Defending players reply clockwise from the attacker.
  return [...map.values()].sort((a, b) => ((a.player - attacker + 4) % 4) - ((b.player - attacker + 4) % 4));
}

export function settleRoll(s, { rollId }) {
  const roll = s.roll;
  if (!roll || roll.id !== rollId) return s;
  const face = DICE[roll.die].faces[roll.face];
  let next = { ...s, roll: null, faces: { ...s.faces, [roll.die]: roll.face } };
  if (roll.die === "special") return award(next, roll);

  const ends = face.outcome === "hit" || face.outcome === "evade";
  const cur = {
    rollId, die: roll.die, outcome: face.outcome, attacker: roll.attacker,
    defender: roll.defender, source: roll.source ?? null, initial: false,
  };
  let ex;
  if (roll.context === "group") {
    // The committed membership is the roll's own snapshot, so a later ledger edit cannot break the settle.
    const members = roll.group ?? s.group?.members ?? [];
    const group = {
      members, collected: [],
      pending: ends ? [] : groupTargets(members, roll.attacker),
    };
    ex = { group, cur, step: ends ? "done" : "queue", shared: face.outcome, attacker: roll.attacker };
    next = { ...next, group: null };
  } else {
    // A nested reply keeps the shared group queue of the original roll.
    ex = { ...s.ex, cur, step: ends ? "done" : "choose" };
  }
  const versus = roll.defender
    ? ` vs P${roll.defender}${roll.source ? ` ${roll.source}` : ""}`
    : " (group, one shared roll)";
  next = addLog(next, roll.attacker, `${DICE[roll.die].name} die${versus}: ${face.label}.`);
  return { ...next, ex, result: { ...roll, text: null } };
}

export function mayCollect(s) {
  const cur = s.ex?.cur;
  if (!cur || s.ex.step !== "choose" || cur.outcome !== "absorb") return false;
  if (cur.initial && s.ex.group?.collected.includes(cur.defender)) return false;
  return canCollect(player(s, cur.defender));
}

/** Original attackers a counter or Counter Charge may be aimed at. */
export const sourcesOf = (cur) => (cur.sources?.length ? cur.sources : [null]);

export function respond(s, a) {
  const ex = s.ex;
  if (!ex || s.roll) return s;
  const cur = ex.cur;
  const source = a.source ?? null;
  const note = (text) => finishExchange(addLog(s, cur.defender, text));
  switch (a.type) {
    case "RESOLVED":
      return ex.step === "done" ? finishExchange(s) : s;
    case "PICK": {
      const target = ex.step === "queue" && ex.group.pending.find((t) => t.key === a.key);
      if (!target) return s;
      // A responder that left the board since the queue was committed is skipped, never entered.
      if (!replyable(s, target)) {
        const rest = ex.group.pending.filter((t) => t.key !== a.key);
        return rest.length
          ? { ...s, ex: { ...ex, group: { ...ex.group, pending: rest } } }
          : { ...s, ex: null };
      }
      const pending = ex.group.pending.filter((t) => t.key !== a.key);
      const reply = {
        outcome: ex.shared, attacker: ex.attacker, defender: target.player,
        robot: target.robot, sources: target.sources, initial: true,
      };
      return { ...s, ex: { ...ex, step: "choose", cur: reply, group: { ...ex.group, pending } } };
    }
    case "DECLINE":
      return ex.step === "choose" ? note("Declined / no legal reply.") : s;
    case "REPAIR":
      if (ex.step !== "choose" || cur.outcome !== "absorb" || !player(s, cur.defender).captainAlive) return s;
      return note("Repair: restore 1 HP on the physical board.");
    case "CHARGE":
      if (ex.step !== "choose" || !sourcesOf(cur).includes(source)) return s;
      return note(`Counter Charge${source ? ` at ${source}` : ""}: direct Hit, no die. Apply on the board.`);
    case "COUNTER":
      if (ex.step !== "choose" || !sourcesOf(cur).includes(source)) return s;
      return { ...s, ex: { ...ex, step: "reply", cur: { ...cur, source } } };
    case "COLLECT": {
      if (!mayCollect(s)) return s;
      return { ...s, ex: { ...ex, step: "collect" } };
    }
    case "BACK":
      return ex.step === "reply" || ex.step === "collect" ? { ...s, ex: { ...ex, step: "choose" } } : s;
    default:
      return s;
  }
}

/** Group Charge: 2-4 declared members, living Captain, no die and no reply. */
export function groupCharge(s) {
  if (s.roll || s.ex || s.pendingUpgrade || s.skipping || winner(s)) return s;
  const p = player(s, s.active);
  if (!p.captainAlive || !groupPlayable(s)) return s;
  const members = s.group.members;
  const list = members.map((m) => `${m.robot}→P${m.player} ${m.target}`).join(", ");
  return addLog(
    { ...s, group: null, result: null, started: true }, p.id,
    `Group Charge (${list}): no die, no reply. 1 HP per surviving charger, Shield once per target, no red boost.`,
  );
}

/** Shared-roll collection limit is recorded when the Power die is actually committed. */
export function markCollected(before, after) {
  const cur = before.ex?.cur;
  if (after === before || !cur?.initial || !after.ex?.group) return after;
  const group = after.ex.group;
  return { ...after, ex: { ...after.ex, group: { ...group, collected: [...group.collected, cur.defender] } } };
}
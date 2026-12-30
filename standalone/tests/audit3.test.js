// Post-import audit A–F: battle-ledger integrity. Each case reproduces the audit's
// D-numbered defect and asserts the corrected invariant.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, player, isValidState, winner, ordinaryTotal } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { setupOf } from "../../src/game/setup.js";
import { migrate } from "../../src/game/storage.js";
import { RULEBOOK } from "../../src/game/data.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const digital = (patch = {}) => {
  const draft = { ...setupOf(newGame()), tracker: "digital", factions: ["titan", "scorpion"], editions: ["standard", "advanced"], ...patch };
  return reducer(newGame(), { type: "SETUP", setup: draft, begin: true });
};
const unit = (s, id, slot) => player(s, id).army.units.find((u) => u.slot === slot);
const go = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, a), s);
const withPlayer = (s, id, patch) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
const roll = (id = "r1", die = "attack", face = 0) => ({ type: "ROLL", die, face, id, now: 0 });
const settle = (rollId = "r1") => ({ type: "SETTLE", rollId });
const group = (members) => ({ type: "GROUP", members });
const pair = [
  { robot: "R1", player: 2, target: "R3" },
  { robot: "R2", player: 2, target: "R4" },
];
/** P2 down to its last robot (R4), with saved tokens the audit used. */
const lastRobot = (s) => {
  let next = go(s,
    { type: "ARMY_REMOVE", player: 2, slot: "R1", reason: "ringOut", confirmed: true },
    { type: "ARMY_REMOVE", player: 2, slot: "R2", reason: "ringOut", confirmed: true },
    { type: "ARMY_REMOVE", player: 2, slot: "R3", reason: "ringOut", confirmed: true },
    { type: "ARMY_REMOVE", player: 2, slot: "C", reason: "ringOut", confirmed: true });
  return withPlayer(next, 2, { upgrade: 2 });
};

test("A1 the final robot removed during a committed exchange eliminates that army", () => {
  let s = lastRobot(digital());
  s = go(s, roll(), settle(), { type: "ARMY_DAMAGE", player: 2, slot: "R4", amount: 99 });
  const p2 = player(s, 2);
  assert.equal(p2.army.units.every((u) => u.hp === 0), true, "every card is out");
  assert.equal(p2.eliminated, true, "the army is eliminated, not left alive at 0 HP");
  assert.equal(p2.upgrade, 0, "both reserves are cleared");
  assert.equal(ordinaryTotal(p2), 0);
  s = go(s, { type: "RESOLVED" });
  assert.deepEqual(winner(s), [1], "the committed exchange resolves first, then victory");
  assert.equal(s.ex, null);
});

test("A2 no further roll is accepted once the battle is over", () => {
  let s = lastRobot(digital());
  s = go(s, roll(), settle(), { type: "ARMY_DAMAGE", player: 2, slot: "R4", amount: 99 }, { type: "RESOLVED" });
  const after = go(s, roll("r2"));
  assert.equal(after.roll, null, "a terminal battle accepts no new roll");
  assert.equal(after, s);
});

test("A3 a Ring-Out of the last robot during a reply eliminates it too", () => {
  let s = lastRobot(digital());
  s = go(s, roll(), settle(), { type: "ARMY_REMOVE", player: 2, slot: "R4", reason: "blackHole", confirmed: true });
  assert.equal(player(s, 2).eliminated, true);
  assert.deepEqual(winner(s), [1]);
});

test("B1 removing an unrelated enemy robot never cancels a declared group", () => {
  let s = go(digital(), group(pair));
  assert.ok(s.group, "group declared");
  s = go(s, { type: "ARMY_REMOVE", player: 2, slot: "R1", reason: "ringOut", confirmed: true });
  assert.ok(s.group, "P2 R1 is neither a charger nor a target");
});

test("B2 a charger that has spent its attack cannot roll for the group", () => {
  let s = go(digital(), group(pair), { type: "ARMY_MARK", player: 1, slot: "R1", ownTurn: true });
  assert.equal(s.group, null, "the declaration is dropped once a charger is spent");
  s = go(s, roll("g1"));
  assert.notEqual(s.roll?.context, "group", "a spent charger never rolls for the group");
});

test("B3 a group whose target left the board cannot roll", () => {
  let s = go(digital(), group(pair), { type: "ARMY_REMOVE", player: 2, slot: "R3", reason: "ringOut", confirmed: true });
  assert.equal(s.group, null, "the declaration is dropped when a target is gone");
  assert.notEqual(go(s, roll("g1")).roll?.context, "group", "no group roll with a target gone");
});

test("B4 a group without a living Captain cannot roll", () => {
  let s = go(digital(), group(pair), { type: "ARMY_REMOVE", player: 1, slot: "C", reason: "ringOut", confirmed: true });
  assert.equal(s.group, null);
  assert.notEqual(go(s, roll("g1")).roll?.context, "group", "no group roll without a Captain");
});

test("B5 removing a charger mid-roll settles without crashing", () => {
  let s = go(digital(), group(pair), roll("g1", "attack", 1));
  assert.equal(s.roll.context, "group");
  s = go(s, { type: "ARMY_REMOVE", player: 1, slot: "R1", reason: "ringOut", confirmed: true });
  let settled;
  assert.doesNotThrow(() => { settled = go(s, settle("g1")); });
  assert.equal(settled.roll, null, "the committed roll always settles");
  assert.ok(settled.ex, "the exchange is available for resolution");
});

test("C1 a turn transition ends the correction window", () => {
  let s = go(digital(), { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.equal(unit(s, 1, "R1").hp, 3);
  s = go(s, { type: "NEXT_TURN" }, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(s, 1, "R1").hp, 3, "no correction across a turn transition");
});

test("C2 only the last manual entry in the whole battle can be corrected", () => {
  let s = go(digital(),
    { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 },
    { type: "ARMY_DAMAGE", player: 2, slot: "R1", amount: 1 });
  s = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(s, 1, "R1").hp, 3, "P1's older entry is no longer correctable");
  s = go(s, { type: "ARMY_UNDO", player: 2 });
  assert.equal(unit(s, 2, "R1").hp, 5, "P2's entry is the last one");
});

test("C3 an ordinary entry stays correctable after the Captain is lost", () => {
  let s = go(digital(), { type: "CAPTAIN_LOST", id: 1 }, { type: "ARMY_DAMAGE", player: 1, slot: "R2", amount: 1 });
  assert.equal(player(s, 1).captainAlive, false);
  s = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(s, 1, "R2").hp, 4, "the robot entry is corrected");
  assert.equal(unit(s, 1, "C").hp, 0, "the Captain is never resurrected");
});

test("C4 a settled roll closes the correction window", () => {
  let s = go(digital(), { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 }, roll(), settle());
  s = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(s, 1, "R1").hp, 3);
});

test("D1 a manual action cannot contradict a committed upgrade", () => {
  let s = withPlayer(digital(), 1, { upgrade: 4 });
  s = go(s, { type: "UPGRADE", to: "advanced" });
  assert.ok(s.pendingUpgrade);
  const blocked = go(s, { type: "ARMY_DAMAGE", player: 1, slot: "C", amount: 99 });
  assert.equal(unit(blocked, 1, "C").hp, 5, "the pending Fire is resolved by the upgrade, not manually");
  let resolved;
  assert.doesNotThrow(() => { resolved = go(blocked, { type: "UPGRADE_FIRE", died: true }); });
  assert.equal(player(resolved, 1).captainAlive, false);
  assert.equal(unit(resolved, 1, "C").hp, 0);
  assert.equal(player(resolved, 1).tier, "standard", "no tier advance on a destroyed Captain");
});

test("D2 a surviving Captain still evolves after the upgrade resolves", () => {
  let s = withPlayer(digital(), 1, { upgrade: 4 });
  s = go(s, { type: "UPGRADE", to: "advanced" }, { type: "UPGRADE_FIRE", died: false });
  assert.equal(player(s, 1).tier, "advanced");
  assert.equal(unit(s, 1, "C").tier, "advanced");
  assert.equal(unit(s, 1, "C").hp, 5, "redeployed at full higher-tier HP");
  assert.equal(player(s, 1).upgrade, 2, "the 2-token cost was spent exactly once");
  const again = go(s, { type: "UPGRADE_FIRE", died: false });
  assert.equal(again, s, "a repeated resolve changes nothing");
});

test("D3 a legacy pending upgrade with an already-dead Captain reconciles safely", () => {
  let s = withPlayer(digital(), 1, { upgrade: 4 });
  s = go(s, { type: "UPGRADE", to: "advanced" });
  // A save written before this fix could carry a destroyed Captain with the upgrade still pending.
  s = withPlayer(s, 1, { captainAlive: false, army: { ...player(s, 1).army, units: player(s, 1).army.units.map((u) => (u.slot === "C" ? { ...u, hp: 0, outReason: "damage" } : u)) } });
  let resolved;
  assert.doesNotThrow(() => { resolved = go(s, { type: "UPGRADE_FIRE", died: false }); });
  assert.equal(player(resolved, 1).captainAlive, false);
  assert.equal(player(resolved, 1).tier, "standard", "a dead Captain never advances");
  assert.equal(resolved.pendingUpgrade, null);
});

test("E1 a digital battle without a ledger is rejected", () => {
  const s = digital();
  assert.equal(isValidState(s), true, "the honest state is valid");
  const broken = withPlayer(s, 2, { army: null });
  assert.equal(isValidState(broken), false, "every digital player needs its army");
});

test("E2 the Captain flag must match the Captain card", () => {
  const s = digital();
  assert.equal(isValidState(withPlayer(s, 1, { captainAlive: false })), false);
});

test("E3 HP above the official maximum is rejected", () => {
  const s = digital();
  const army = player(s, 1).army;
  const units = army.units.map((u) => (u.slot === "R1" ? { ...u, hp: 12, maxHP: 12 } : u));
  assert.equal(isValidState(withPlayer(s, 1, { army: { ...army, units } })), false);
});

test("E4 an eliminated player cannot keep reserves or living cards", () => {
  const s = digital();
  assert.equal(isValidState(withPlayer(s, 1, { eliminated: true })), false);
  const army = player(s, 1).army;
  const cleared = { ...army, units: army.units.map((u) => ({ ...u, hp: 0, outReason: "damage" })) };
  assert.equal(isValidState(withPlayer(s, 1, { eliminated: true, captainAlive: false, upgrade: 0, ordinary: { "emp-blackout": 0, "orbital-laser": 0, "nano-regeneration": 0, "turbo-drive": 0, "energy-warp": 0 }, army: cleared })), true);
});

test("E5 the Captain card tier must match the canonical tier", () => {
  const s = digital();
  const army = player(s, 1).army;
  const units = army.units.map((u) => (u.slot === "C" ? { ...u, tier: "elite" } : u));
  assert.equal(isValidState(withPlayer(s, 1, { army: { ...army, units } })), false);
});

test("F1 one authoritative registry labels the rules V1.24", () => {
  assert.equal(RULEBOOK, "1.24");
  assert.equal(newGame().rulebook, "1.24");
  const panel = readFileSync(fileURLToPath(new URL("../../src/components/titan/RulesPanel.jsx", import.meta.url)), "utf8");
  assert.ok(!/V1\.23/.test(panel), "no active surface may label the rules V1.23");
});

test("F2 a compatible V1.23 save is accepted and normalized, never lost", () => {
  const s = digital();
  const legacy = { ...s, rulebook: "1.23" };
  const migrated = migrate(legacy);
  assert.ok(migrated, "an older compatible save still loads");
  assert.equal(migrated.rulebook, "1.24", "normalized to the active edition");
  assert.equal(migrated.players[0].army.units[0].hp, s.players[0].army.units[0].hp, "no data loss");
});

const team = (mode) => {
  const base = newGame({ mode });
  const draft = {
    ...setupOf(base), tracker: "digital",
    factions: ["titan", "scorpion", "colossus", "infernus"],
    editions: ["standard", "standard", "standard", "standard"],
  };
  return reducer(base, { type: "SETUP", setup: draft, begin: true });
};
/** Removes every robot of a player, one recorded outcome at a time. */
const wipe = (s, id) => ["R1", "R2", "C", "R3", "R4"].reduce(
  (acc, slot) => go(acc, { type: "ARMY_REMOVE", player: id, slot, reason: "ringOut", confirmed: true }), s);

test("A4 in 2v2 the side only wins when both opposing armies are out", () => {
  let s = team("2v2");
  s = wipe(s, 2);
  assert.equal(player(s, 2).eliminated, true);
  assert.equal(winner(s), null, "one opposing army is not victory");
  s = wipe(s, 4);
  assert.deepEqual(winner(s), [1, 3], "seats 1 and 3 share the win");
});

// A5 as first supplied wiped all four armies one after another with nothing pending, and only
// passed because ledger edits were still accepted after victory had already been declared. The
// final audit reports that as defect I4b, so the case now records the same simultaneous losses
// inside one committed exchange, where a real draw is decided (see audit4 I4c).
test("A5 simultaneous final losses in a free-for-all are a draw", () => {
  let s = team("ffa");
  s = go(s, roll(), settle());
  assert.ok(s.ex, "the exchange is open while its losses are recorded");
  for (const id of [1, 2, 3, 4]) s = wipe(s, id);
  s = go(s, { type: "RESOLVED" });
  assert.deepEqual(winner(s), [], "nobody survives: draw");
  assert.equal(go(s, roll("r9")).roll, null, "a drawn battle accepts no roll");
});

test("A6 Fire that removes the last robot eliminates that army", () => {
  let s = digital();
  for (const slot of ["R1", "R2", "R3", "R4"]) {
    s = go(s, { type: "ARMY_REMOVE", player: 1, slot, reason: "ringOut", confirmed: true });
  }
  s = withPlayer(s, 1, { upgrade: 2 });
  s = go(s, { type: "UPGRADE", to: "advanced" });
  s = go(s, { type: "UPGRADE_FIRE", died: true });
  const p1 = player(s, 1);
  assert.equal(p1.captainAlive, false);
  assert.equal(p1.eliminated, true, "no living robot left: the army is out");
  assert.equal(p1.upgrade, 0, "reserves cleared");
  assert.deepEqual(winner(s), [2]);
});

test("A7 a saved pending upgrade stays valid and resolves once", () => {
  let s = withPlayer(digital(), 1, { upgrade: 2 });
  s = go(s, { type: "UPGRADE", to: "advanced" });
  const saved = migrate(JSON.parse(JSON.stringify(s)));
  assert.ok(saved, "the pending upgrade survives a save and load");
  assert.equal(saved.pendingUpgrade.to, "advanced");
  const resolved = go(saved, { type: "UPGRADE_FIRE", died: false });
  assert.equal(player(resolved, 1).tier, "advanced");
  assert.equal(player(resolved, 1).upgrade, 0);
  assert.equal(isValidState(resolved), true, "the resolved battle is a valid save");
});
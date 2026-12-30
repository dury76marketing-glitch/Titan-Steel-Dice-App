// V1.9.8 narrow gate C1–C3. Each case reproduces one verified integration defect of the
// V1.9.7 audit and asserts the corrected transaction, persistence and reply invariant.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, player, isValidState, winner, ordinaryTotal } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { setupOf } from "../../src/game/setup.js";
import { migrate } from "../../src/game/storage.js";

const digital = (patch = {}) => {
  const draft = { ...setupOf(newGame()), tracker: "digital", factions: ["titan", "scorpion"], editions: ["standard", "advanced"], ...patch };
  return reducer(newGame(), { type: "SETUP", setup: draft, begin: true });
};
const team = (mode) => {
  const base = newGame({ mode });
  const draft = {
    ...setupOf(base), tracker: "digital",
    factions: ["titan", "scorpion", "colossus", "infernus"],
    editions: ["standard", "standard", "standard", "standard"],
  };
  return reducer(base, { type: "SETUP", setup: draft, begin: true });
};
const go = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, a), s);
const withPlayer = (s, id, patch) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
const roll = (id = "r1", die = "attack", face = 0) => ({ type: "ROLL", die, face, id, now: 0 });
const settle = (rollId = "r1") => ({ type: "SETTLE", rollId });
const unit = (s, id, slot) => player(s, id).army.units.find((u) => u.slot === slot);
const roundTrip = (s) => {
  assert.equal(isValidState(s), true, "every committed transition leaves a valid state");
  const stored = migrate(JSON.parse(JSON.stringify(s)));
  assert.ok(stored, "the save loads again instead of being reported damaged");
  assert.equal(stored.log.length, s.log.length, "history is preserved");
  assert.equal(stored.active, s.active, "the active turn is preserved");
  return stored;
};

// C1 — a successful Undo consumes its snapshot and closes the window.
test("C1 a successful Undo leaves a valid, reloadable save", () => {
  let s = digital();
  s = go(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.equal(unit(s, 1, "R1").hp, 3);
  assert.deepEqual(s.undo, { player: 1 }, "the entry is correctable");
  const undone = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(undone, 1, "R1").hp, 4, "the HP actually came back");
  assert.equal(player(undone, 1).army.undo, null, "the snapshot is consumed");
  assert.equal(undone.undo, null, "the correction window is closed, not re-armed");
  const stored = roundTrip(undone);
  assert.equal(unit(stored, 1, "R1").hp, 4, "the corrected HP survives the reload");
});

test("C1 a repeated Undo is a no-op, never a redo chain", () => {
  let s = go(digital(), { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 }, { type: "ARMY_UNDO", player: 1 });
  const again = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(again, s);
  roundTrip(again);
});

test("C1 Undo works for the other player and after a Captain loss", () => {
  let s = digital();
  s = go(s, { type: "CAPTAIN_LOST", id: 1 });
  assert.equal(player(s, 1).captainAlive, false);
  s = go(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  const undone = go(s, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(undone, 1, "R1").hp, 4, "an ordinary robot is corrected");
  assert.equal(player(undone, 1).captainAlive, false, "a lost Captain never returns");
  roundTrip(undone);
  let t = go(digital(), { type: "ARMY_DAMAGE", player: 2, slot: "R2", amount: 1 }, { type: "ARMY_UNDO", player: 2 });
  assert.equal(unit(t, 2, "R2").hp, 5, "P2 is corrected too");
  roundTrip(t);
});

test("C1 a legacy save with a dangling correction flag keeps its battle", () => {
  const s = digital();
  const legacy = { ...s, undo: { player: 1 } };
  assert.equal(isValidState(legacy), false, "the flag contradicts the missing snapshot");
  const migrated = migrate(JSON.parse(JSON.stringify(legacy)));
  assert.ok(migrated, "the battle is preserved, never discarded");
  assert.equal(migrated.undo, null, "only the stale flag is cleared");
  assert.equal(unit(migrated, 1, "R1").hp, 4, "no data is lost");
});

// C2 — Captain destruction uses the same elimination path as every other last-robot loss.
test("C2 the Captain destroyed button eliminates an army with no survivors", () => {
  let s = digital();
  for (const slot of ["R1", "R2", "R3", "R4"]) {
    s = go(s, { type: "ARMY_REMOVE", player: 1, slot, reason: "ringOut", confirmed: true });
  }
  s = go(s, { type: "CAPTAIN_LOST", id: 1 });
  const p1 = player(s, 1);
  assert.equal(p1.captainAlive, false);
  assert.equal(p1.eliminated, true, "no survivors ends that army");
  assert.equal(ordinaryTotal(p1), 0, "both reserves are cleared");
  assert.equal(p1.upgrade, 0);
  assert.deepEqual(winner(s), [2]);
  roundTrip(s);
});

test("C2 a Captain loss with survivors keeps the army and its reserves", () => {
  const s = withPlayer(digital(), 1, { ordinary: { "emp-blackout": 1, "orbital-laser": 0, "nano-regeneration": 0, "turbo-drive": 0, "energy-warp": 0 } });
  const after = go(s, { type: "CAPTAIN_LOST", id: 1 });
  assert.equal(player(after, 1).eliminated, false, "surviving robots keep the army in play");
  assert.equal(player(after, 1).ordinary["emp-blackout"], 1, "saved tokens stay");
  assert.equal(winner(after), null);
  roundTrip(after);
});

test("C2 a finalized battle refuses a Captain loss", () => {
  const s = go(digital(), { type: "ELIMINATE", id: 2 });
  const after = go(s, { type: "CAPTAIN_LOST", id: 1 });
  assert.equal(after, s, "the winning Captain cannot be removed after finalization");
});

test("C2 in 2v2 an eliminated army does not end the battle", () => {
  let s = team("2v2");
  for (const slot of ["R1", "R2", "R3", "R4"]) {
    s = go(s, { type: "ARMY_REMOVE", player: 1, slot, reason: "ringOut", confirmed: true });
  }
  s = go(s, { type: "CAPTAIN_LOST", id: 1 });
  assert.equal(player(s, 1).eliminated, true);
  assert.equal(winner(s), null, "P3 is still fighting");
  roundTrip(s);
});

test("C2 a stored zero-survivor army reconciles to elimination on load", () => {
  const s = digital();
  const army = player(s, 1).army;
  const dead = { ...army, undo: null, units: army.units.map((u) => ({ ...u, hp: 0, outReason: "damage" })) };
  const legacy = withPlayer(s, 1, { army: dead, captainAlive: false });
  assert.equal(isValidState(legacy), false);
  const migrated = migrate(JSON.parse(JSON.stringify(legacy)));
  assert.ok(migrated, "the battle is repaired, never reset");
  assert.equal(player(migrated, 1).eliminated, true, "the army is eliminated deterministically");
  assert.equal(ordinaryTotal(player(migrated, 1)), 0);
  assert.equal(unit(migrated, 2, "R1").hp, 5, "the other army is untouched");
});

// C3 — every uncommitted reply stage uses the same responder eligibility.
test("C3 a counter whose responder was removed never commits a die", () => {
  let s = team("2v2");
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 4, target: "R1" },
  ];
  s = go(s, { type: "GROUP", members }, roll("g1", "attack", 3), settle("g1"));
  assert.equal(s.ex.step, "queue");
  s = go(s, { type: "PICK", key: "2-R1" }, { type: "COUNTER", source: "R1" });
  assert.equal(s.ex.step, "reply", "the counter is chosen");
  s = go(s, { type: "ARMY_REMOVE", player: 2, slot: "R1", reason: "ringOut", confirmed: true });
  assert.notEqual(s.ex?.step, "reply", "a dead responder no longer holds the reply");
  const after = go(s, roll("c1", "attack", 0));
  assert.equal(after.roll, null, "no die is committed for a dead responder");
  roundTrip(s);
});

test("C3 a collector whose army is eliminated never collects", () => {
  let s = digital();
  s = go(s, roll("r1", "attack", 4), settle(), { type: "COLLECT" });
  assert.equal(s.ex.step, "collect");
  s = go(s, { type: "ELIMINATE", id: 2 });
  assert.equal(s.ex, null, "the exchange closes instead of offering a dead collector");
  roundTrip(s);
});

test("C3 a committed reply die is never cancelled by a later loss", () => {
  let s = team("2v2");
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 4, target: "R1" },
  ];
  s = go(s, { type: "GROUP", members }, roll("g1", "attack", 3), settle("g1"));
  s = go(s, { type: "PICK", key: "2-R1" }, { type: "COUNTER", source: "R1" });
  s = go(s, roll("c1", "attack", 0));
  assert.equal(s.roll.context, "reply");
  const still = go(s, { type: "ELIMINATE", id: 2 });
  assert.ok(still.roll, "the committed die resolves even when its army is out");
  roundTrip(go(still, settle("c1"), { type: "RESOLVED" }));
});

test("C3 an ordinary non-group counter keeps working with a living defender", () => {
  let s = digital();
  s = go(s, roll("r1", "attack", 3), settle());
  assert.equal(s.ex.step, "choose");
  s = go(s, { type: "COUNTER" });
  assert.equal(s.ex.step, "reply");
  const committed = go(s, roll("c1", "attack", 0));
  assert.equal(committed.roll.attacker, 2, "the defender rolls the counter");
  roundTrip(go(committed, settle("c1"), { type: "RESOLVED" }));
});
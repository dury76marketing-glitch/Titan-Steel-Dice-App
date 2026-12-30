// V1.9.7 integrity gate I1–I5. Each case reproduces one finding of the final audit
// and asserts the corrected transaction/persistence invariant.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, player, isValidState, winner, finalized, ordinaryTotal } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { setupOf } from "../../src/game/setup.js";
import { migrate } from "../../src/game/storage.js";

const digital = (patch = {}) => {
  const draft = { ...setupOf(newGame()), tracker: "digital", factions: ["titan", "scorpion"], editions: ["standard", "advanced"], ...patch };
  return reducer(newGame(), { type: "SETUP", setup: draft, begin: true });
};
const physical = (patch = {}) => {
  const draft = { ...setupOf(newGame()), tracker: "physical", ...patch };
  return reducer(newGame(), { type: "SETUP", setup: draft, begin: true });
};
const team = (mode, tracker = "digital") => {
  const base = newGame({ mode });
  const draft = {
    ...setupOf(base), tracker,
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
const wipe = (s, id) => ["R1", "R2", "C", "R3", "R4"].reduce(
  (acc, slot) => go(acc, { type: "ARMY_REMOVE", player: id, slot, reason: "ringOut", confirmed: true }), s);
const pair = [
  { robot: "R1", player: 2, target: "R1" },
  { robot: "R2", player: 2, target: "R2" },
];
/** A save must survive its own store round trip, never come back damaged. */
const roundTrip = (s) => {
  assert.equal(isValidState(s), true, "every committed transition leaves a valid state");
  const stored = migrate(JSON.parse(JSON.stringify(s)));
  assert.ok(stored, "the save loads again instead of being reported damaged");
  assert.equal(stored.players.filter((p) => !p.eliminated).length, s.players.filter((p) => !p.eliminated).length, "surviving armies are preserved");
  assert.equal(stored.active, s.active, "the active turn is preserved");
  assert.equal(stored.log.length, s.log.length, "history is preserved");
  return stored;
};

// I1 — a surrender during a live group declaration must not leave an unloadable save.
for (const tracker of ["physical", "digital"]) {
  test(`I1 a surrender during a live group declaration leaves a valid save (${tracker})`, () => {
    let s = team("2v2", tracker);
    s = go(s, { type: "GROUP", members: pair });
    assert.ok(s.group, "group declared before the surrender");
    s = go(s, { type: "ELIMINATE", id: 2 });
    assert.equal(player(s, 2).eliminated, true);
    assert.equal(s.group, null, "a declaration whose target surrendered is dropped");
    const stored = roundTrip(s);
    assert.deepEqual(winner(stored), null, "2v2 still needs both opposing armies out");
  });
}

test("I1 a digital group whose target army is wiped mid-declaration is dropped", () => {
  let s = team("2v2", "digital");
  s = go(s, { type: "GROUP", members: pair });
  s = go(s, { type: "ELIMINATE", id: 2 });
  roundTrip(s);
});

// I2 — the ledger never admits an edit that a pending roll cannot absorb.
test("I2 ledger edits are refused while a roll is still in flight", () => {
  let s = digital();
  const hp = unit(s, 2, "R1").hp;
  s = go(s, roll());
  const after = go(s, { type: "ARMY_REMOVE", player: 2, slot: "R1", reason: "ringOut", confirmed: true });
  assert.equal(after, s, "the ledger is inert during the tumble");
  s = go(s, settle());
  assert.equal(unit(s, 2, "R1").hp, hp, "nothing was recorded behind the roll's back");
});

test("I2 a special award never revives an eliminated reserve", () => {
  let s = digital();
  s = go(s, roll("r1", "attack", 4), settle(), { type: "COLLECT" });
  assert.equal(s.ex.step, "collect");
  // The army is out before the Power die is committed: the award must forfeit.
  s = go(s, { type: "ELIMINATE", id: 2 }, roll("s1", "special", 0), settle("s1"));
  const p2 = player(s, 2);
  assert.equal(p2.eliminated, true);
  assert.equal(p2.ordinary["emp-blackout"], 0, "an eliminated army keeps no token");
  assert.equal(ordinaryTotal(p2), 0);
  roundTrip(s);
});

// I3 — the committed group reply queue reconciles targets that left the board.
test("I3 a committed group reply skips a target whose army was eliminated", () => {
  let s = team("2v2", "digital");
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 4, target: "R1" },
  ];
  s = go(s, { type: "GROUP", members }, roll("g1", "attack", 4), settle("g1"));
  assert.equal(s.ex.step, "queue");
  assert.equal(s.ex.group.pending.length, 2);
  s = go(s, { type: "ELIMINATE", id: 2 });
  assert.deepEqual(s.ex.group.pending.map((t) => t.player), [4], "the eliminated target is pruned");
  const picked = go(s, { type: "PICK", key: "2-R1" });
  assert.equal(picked, s, "an eliminated player can never be picked");
  const live = go(s, { type: "PICK", key: "4-R1" });
  assert.equal(live.ex.step, "choose");
  assert.equal(live.ex.cur.defender, 4);
  roundTrip(go(live, { type: "DECLINE" }));
});

test("I3 a responder eliminated while choosing is skipped", () => {
  let s = team("2v2", "digital");
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 4, target: "R1" },
  ];
  s = go(s, { type: "GROUP", members }, roll("g1", "attack", 4), settle("g1"));
  s = go(s, { type: "PICK", key: "2-R1" });
  assert.equal(s.ex.step, "choose");
  s = go(s, { type: "ELIMINATE", id: 2 });
  assert.equal(s.ex.step, "queue", "an eliminated responder never holds the choice");
  assert.deepEqual(s.ex.group.pending.map((t) => t.player), [4], "the next reply is offered");
  roundTrip(s);
});

test("I3 an emptied reply queue closes the exchange instead of crashing", () => {
  let s = team("2v2", "digital");
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 4, target: "R1" },
  ];
  s = go(s, { type: "GROUP", members }, roll("g1", "attack", 4), settle("g1"));
  s = go(s, { type: "ELIMINATE", id: 2 }, { type: "ELIMINATE", id: 4 });
  assert.equal(s.ex, null, "no responder left: the exchange is over");
  assert.deepEqual(winner(s), [1, 3]);
  roundTrip(s);
});

// I4 — terminal timing: never finalize early, never mutate a finalized battle.
test("I4 victory is not declared while a committed roll or exchange is still resolving", () => {
  let s = digital();
  s = go(s, { type: "ELIMINATE", id: 2 });
  assert.deepEqual(winner(s), [1]);
  assert.equal(finalized(s), true, "nothing pending: the battle is over");
  let p = digital();
  p = go(p, roll(), { type: "ELIMINATE", id: 2 });
  assert.deepEqual(winner(p), [1]);
  assert.equal(finalized(p), false, "the roll still resolves before victory is announced");
  p = go(p, settle(), { type: "RESOLVED" });
  assert.equal(finalized(p), true);
});

test("I4 a finalized battle refuses ledger edits, so victory cannot turn into a draw", () => {
  let s = go(digital(), { type: "ELIMINATE", id: 2 });
  const after = go(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 99 });
  assert.equal(after, s, "the winner's cards are frozen");
  assert.deepEqual(winner(after), [1], "the outcome cannot be mutated after finalization");
});

test("I4c simultaneous final losses inside one committed exchange are a draw", () => {
  let s = team("ffa", "digital");
  s = go(s, roll(), settle());
  assert.ok(s.ex, "the exchange is open, so its losses may still be recorded");
  for (const id of [1, 2, 3, 4]) s = wipe(s, id);
  s = go(s, { type: "RESOLVED" });
  assert.deepEqual(winner(s), [], "nobody survives: draw");
  assert.equal(finalized(s), true);
  assert.equal(go(s, roll("r9")).roll, null, "a drawn battle accepts no roll");
  roundTrip(s);
});

// I5 — save identity and coherence.
test("I5 an army from another battle is rejected", () => {
  const s = digital();
  const army = player(s, 1).army;
  assert.equal(isValidState(withPlayer(s, 1, { army: { ...army, battleId: "other" } })), false);
});

test("I5 the army edition must match the player edition", () => {
  const s = digital();
  const army = player(s, 1).army;
  assert.equal(isValidState(withPlayer(s, 1, { edition: "elite" })), false);
  assert.equal(isValidState(withPlayer(s, 1, { edition: "advanced" })), false);
  assert.equal(isValidState(withPlayer(s, 1, { army: { ...army, originalEdition: "elite" } })), false);
});

test("I5 an army with no survivors must be eliminated", () => {
  const s = digital();
  const army = player(s, 1).army;
  const dead = { ...army, units: army.units.map((u) => ({ ...u, hp: 0, outReason: "damage" })) };
  assert.equal(isValidState(withPlayer(s, 1, { army: dead, captainAlive: false })), false);
  assert.equal(isValidState(withPlayer(s, 1, { army: dead, captainAlive: false, eliminated: true, upgrade: 0, ordinary: Object.fromEntries(Object.keys(player(s, 1).ordinary).map((k) => [k, 0])) })), true);
});

test("I5 a correction window without its snapshot is rejected", () => {
  const s = digital();
  assert.equal(isValidState({ ...s, undo: { player: 1 } }), false, "no snapshot exists to restore");
  const snapshot = player(s, 1).army;
  const armed = withPlayer(s, 1, { army: { ...snapshot, undo: { ...snapshot, battleId: "other" } } });
  assert.equal(isValidState({ ...armed, undo: { player: 1 } }), false, "a foreign snapshot cannot be restored");
});

test("I5 a digital declaration rejects a target that is already out", () => {
  let s = go(digital(), { type: "ARMY_REMOVE", player: 2, slot: "R1", reason: "ringOut", confirmed: true });
  const declared = go(s, { type: "GROUP", members: pair });
  assert.equal(declared.group, null, "an invalid target is refused at declaration");
  roundTrip(declared);
});

test("I5 every committed transition of a scripted battle round-trips", () => {
  let s = digital();
  // The exchange is resolved before the ledger is corrected, so the Undo really executes
  // instead of being refused behind a still-pending exchange (see audit5 C1).
  const steps = [
    roll(), settle(), { type: "RESOLVED" },
    { type: "ARMY_DAMAGE", player: 2, slot: "R1", amount: 2 },
    { type: "ARMY_UNDO", player: 2 },
    { type: "ARMY_MARK", player: 1, slot: "R1" },
    { type: "NEXT_TURN" },
    { type: "ARMY_HEAL", player: 2, slot: "R1" },
    { type: "CAPTAIN_LOST", id: 2 },
    { type: "NEXT_TURN" },
    { type: "ELIMINATE", id: 2 },
  ];
  for (const step of steps) {
    const before = s;
    s = go(s, step);
    if (step.type === "ARMY_UNDO") assert.notEqual(s, before, "the correction actually ran");
    roundTrip(s);
  }
});
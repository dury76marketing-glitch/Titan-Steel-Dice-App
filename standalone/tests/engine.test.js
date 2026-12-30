import test from "node:test";
import assert from "node:assert/strict";
import { DICE, ORDINARY, ROLL_MS } from "../../src/game/data.js";
import { rollFace, LIMIT } from "../../src/game/random.js";
import { newGame, player, isValidState, ordinaryTotal } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { rollBlock, mayCollect, remainingMs } from "../../src/game/combat.js";
import { load, save, KEY, createStore, migrate, canAct, writeLs } from "../../src/game/storage.js";
import { ORIENT } from "../../src/game/faces.js";
import { claim, beat, owns, release, LOCK_TTL } from "../../src/game/lock.js";

let n = 0;
const roll = (s, die, face) => {
  const id = `r${++n}`;
  return reducer(reducer(s, { type: "ROLL", die, face, id, now: 0 }), { type: "SETTLE", rollId: id });
};
const act = (s, type, extra = {}) => reducer(s, { type, ...extra });
const set = (s, id, patch) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
const tokens = (p, patch) => ({ ...p.ordinary, ...patch });
const [HIT, COUNTER, ABSORB, EVADE] = [0, 3, 4, 5];
const collect = (s, face) => roll(act(roll(s, "attack", ABSORB), "COLLECT"), "special", face);

test("D01-D04 face mapping: 3 hits plus counter, absorb, evade; six power faces", () => {
  for (const die of ["attack", "fire"]) {
    assert.deepEqual(DICE[die].faces.map((f) => f.outcome), ["hit", "hit", "hit", "counter", "absorb", "evade"]);
    assert.equal(DICE[die].faces[0].id, `${die}-hit`);
  }
  assert.deepEqual(DICE.special.faces.map((f) => f.id), [...ORDINARY, "captain-upgrade"]);
});

test("D05 rejection sampling boundaries", () => {
  for (const x of [0, 1, 2, 3, 4, 5, LIMIT - 1]) assert.equal(rollFace(() => x), x % 6);
  const queue = [LIMIT, LIMIT + 1, LIMIT + 2, 4294967295, 9];
  assert.equal(rollFace(() => queue.shift()), 3);
  assert.equal(queue.length, 0);
});

test("D06 60,000 draws per die, chi-square df=5 at 1%", (t) => {
  for (const die of ["attack", "fire", "special"]) {
    const counts = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 60000; i++) counts[rollFace()]++;
    const chi = counts.reduce((a, c) => a + (c - 10000) ** 2 / 10000, 0);
    t.diagnostic(`${die}: ${counts.join(", ")} chi=${chi.toFixed(2)}`);
    assert.ok(chi < 15.086, `${die} chi-square ${chi}`);
  }
});

test("D07-D09 nothing is awarded before settlement, once only, no second roll", () => {
  let s = act(roll(newGame(), "attack", ABSORB), "COLLECT");
  s = act(s, "ROLL", { die: "special", face: 0, id: "p", now: 0 });
  assert.equal(ordinaryTotal(player(s, 2)), 0);
  assert.equal(act(s, "ROLL", { die: "special", face: 1, id: "q", now: 0 }), s);
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(isValidState(restored));
  const done = act(restored, "SETTLE", { rollId: "p" });
  assert.equal(ordinaryTotal(player(done, 2)), 1);
  assert.equal(act(done, "SETTLE", { rollId: "p" }), done);
});

test("C01-C04 combat flow and counter role swap", () => {
  let s = roll(newGame(), "attack", HIT);
  assert.equal(s.ex.step, "done");
  assert.equal(act(s, "RESOLVED").ex, null);
  assert.equal(roll(newGame(), "fire", EVADE).ex.step, "done");
  s = act(roll(newGame(), "attack", COUNTER), "COUNTER");
  s = roll(s, "fire", COUNTER);
  assert.deepEqual([s.ex.cur.attacker, s.ex.cur.defender], [2, 1]);
  assert.equal(act(s, "DECLINE").ex, null);
  s = set(roll(newGame(), "attack", ABSORB), 2, { captainAlive: false });
  assert.equal(act(s, "REPAIR"), s);
});

test("C06-C08 shared group roll: one reply per target, one collection per player", () => {
  let s = act(newGame(), "GROUP", {
    members: [
      { robot: "R1", player: 2, target: "R1" },
      { robot: "R2", player: 2, target: "R2" },
      { robot: "R3", player: 2, target: "R2" },
    ],
  });
  s = roll(s, "attack", ABSORB);
  assert.equal(s.ex.group.pending.length, 2);
  s = act(s, "PICK", { key: "2-R1" });
  s = roll(act(s, "COLLECT"), "special", 0);
  assert.equal(s.ex.step, "queue");
  s = act(s, "PICK", { key: "2-R2" });
  assert.equal(mayCollect(s), false);
  s = roll(act(s, "COUNTER", { source: "R3" }), "attack", ABSORB);
  assert.equal(s.ex.cur.defender, 1);
  assert.equal(mayCollect(s), true);
  assert.equal(act(s, "DECLINE").ex, null);
});

test("R01-R07 capacities, forfeits and Upgrade cap", () => {
  assert.match(rollBlock(newGame(), "special"), /Absorption/);
  let s = set(newGame(), 2, { ordinary: tokens(player(newGame(), 2), { "turbo-drive": 2 }) });
  s = collect(s, 3);
  assert.equal(player(s, 2).ordinary["turbo-drive"], 3);
  s = collect(s, 0);
  assert.equal(ordinaryTotal(player(s, 2)), 3);
  assert.match(s.result.text, /Forfeited/);
  assert.equal(player(collect(set(s, 2, { upgrade: 5 }), 5), 2).upgrade, 6);
  assert.equal(player(collect(set(newGame(), 2, { upgrade: 6 }), 5), 2).upgrade, 6);
  assert.equal(player(collect(set(newGame(), 2, { captainAlive: false }), 5), 2).upgrade, 0);
  const full = set(s, 2, { upgrade: 6 });
  assert.equal(mayCollect(roll(full, "attack", ABSORB)), false);
});

test("P01-P03 activation: one per turn, EMP marks enemies and skips", () => {
  const ordinary = tokens(player(newGame(), 1), { "emp-blackout": 2 });
  let s = set(newGame({ mode: "2v2" }), 1, { ordinary });
  s = act(s, "ACTIVATE", { power: "emp-blackout" });
  assert.deepEqual(s.players.map((p) => p.emp), [false, true, false, true]);
  assert.equal(player(s, 1).ordinary["emp-blackout"], 1);
  assert.equal(act(s, "ACTIVATE", { power: "emp-blackout" }), s);
  s = act(s, "NEXT_TURN");
  assert.deepEqual([s.active, s.skipping], [2, true]);
  assert.ok(rollBlock(s, "attack"));
  s = act(s, "NEXT_TURN");
  assert.equal(player(s, 2).emp, false);
  assert.equal(s.active, 3);
});

test("P04 Laser needs 1-5 distinct targets", () => {
  const s = set(newGame(), 1, { ordinary: tokens(player(newGame(), 1), { "orbital-laser": 1 }) });
  assert.equal(act(s, "ACTIVATE", { power: "orbital-laser", targets: [] }), s);
  assert.equal(act(s, "ACTIVATE", { power: "orbital-laser", targets: ["P2 C", "P2 C"] }), s);
  assert.notEqual(act(s, "ACTIVATE", { power: "orbital-laser", targets: ["P2 C"] }), s);
});

test("U01-U06 Captain Upgrade costs, original capacity and Fire death", () => {
  let s = act(set(newGame(), 1, { upgrade: 6 }), "UPGRADE", { to: "advanced" });
  assert.equal(player(s, 1).upgrade, 4);
  assert.equal(act(s, "UPGRADE", { to: "advanced" }), s);
  s = act(s, "UPGRADE_FIRE", { died: false });
  assert.deepEqual([player(s, 1).tier, player(s, 1).edition], ["advanced", "standard"]);
  assert.equal(act(s, "UPGRADE", { to: "elite" }), s);
  let f = act(set(newGame(), 1, { upgrade: 5 }), "UPGRADE", { to: "elite" });
  f = act(f, "UPGRADE_FIRE", { died: true });
  assert.deepEqual([player(f, 1).captainAlive, player(f, 1).tier, player(f, 1).upgrade], [false, "standard", 1]);
});

test("R09-R10 Pins drain and elimination", () => {
  let s = set(newGame(), 1, { upgrade: 2 });
  s = act(s, "PINS", { token: "upgrade" });
  assert.deepEqual([player(s, 1).upgrade, player(s, 1).powerUsed], [1, false]);
  s = act(s, "CAPTAIN_LOST", { id: 1 });
  assert.equal(player(s, 1).upgrade, 1);
  s = act(s, "ELIMINATE", { id: 1 });
  assert.deepEqual([player(s, 1).upgrade, player(s, 1).eliminated, s.active], [0, true, 2]);
});

test("X02-X03 storage: corrupt and blocked storage are reported", () => {
  const mem = new Map();
  const store = () => ({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  assert.equal(load(store).problem, null);
  assert.ok(save(store, newGame({ mode: "ffa" })));
  assert.equal(load(store).state.mode, "ffa");
  mem.set("titan-steel-dice-battle", "{broken");
  assert.equal(load(store).problem, "corrupt");
  assert.equal(load(() => { throw new Error("blocked"); }).problem, "unavailable");
});

test("G01 Group Charge needs 2-4 declared members, a living Captain and a free turn", () => {
  const base = newGame();
  assert.equal(act(base, "GROUP_CHARGE"), base);
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 2, target: "R2" },
  ];
  assert.equal(act(newGame(), "GROUP", { members: [members[0]] }).group, null);
  assert.equal(act(newGame(), "GROUP", { members: [members[0], { ...members[1], robot: "R1" }] }).group, null);
  assert.equal(act(newGame(), "GROUP", { members: [{ robot: "R1", player: 1, target: "R1" }, members[1]] }).group, null);
  const g = act(newGame(), "GROUP", { members });
  assert.equal(g.group.members.length, 2);
  assert.ok(act(set(g, 1, { captainAlive: false }), "GROUP_CHARGE").group, "a destroyed Captain cannot charge");
  const rolling = reducer(g, { type: "ROLL", die: "attack", face: HIT, id: "g1", now: 0 });
  assert.equal(act(rolling, "GROUP_CHARGE"), rolling);
  const charged = act(g, "GROUP_CHARGE");
  assert.equal(charged.group, null);
  assert.match(charged.log[0].text, /Group Charge/);
});

test("G02 multi-source group reply names the original attacker for Charge and counters", () => {
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 2, target: "R1" },
    { robot: "R3", player: 2, target: "R2" },
  ];
  let s = act(newGame(), "GROUP", { members });
  s = roll(s, "attack", COUNTER);
  assert.equal(s.group, null);
  assert.equal(s.ex.step, "queue");
  assert.equal(s.ex.group.pending.length, 2);
  s = act(s, "PICK", { key: "2-R1" });
  assert.deepEqual(s.ex.cur.sources, ["R1", "R2"]);
  assert.equal(act(s, "CHARGE"), s);
  assert.equal(act(s, "CHARGE", { source: "R9" }), s);
  const charged = act(s, "CHARGE", { source: "R2" });
  assert.match(charged.log[0].text, /at R2/);
  assert.equal(charged.ex.step, "queue");
  assert.equal(charged.ex.group.pending.length, 1);
  let c = act(s, "COUNTER", { source: "R1" });
  assert.equal(c.ex.step, "reply");
  c = roll(c, "attack", HIT);
  assert.equal(c.ex.cur.defender, 1);
  assert.equal(c.ex.cur.source, "R1");
  assert.match(c.log[0].text, /vs P1 R1/);
  assert.equal(act(c, "RESOLVED").ex.step, "queue");
});

test("G03 a finished group exchange clears the declaration", () => {
  const members = [
    { robot: "R1", player: 2, target: "R1" },
    { robot: "R2", player: 2, target: "R2" },
  ];
  let s = act(newGame(), "GROUP", { members });
  s = roll(s, "attack", HIT);
  assert.equal(s.group, null);
  s = act(s, "RESOLVED");
  assert.equal(s.ex, null);
  assert.equal(act(s, "GROUP_CANCEL").group, null);
});

test("V01 deep validation rejects malformed saved state", () => {
  assert.ok(isValidState(JSON.parse(JSON.stringify(roll(newGame(), "attack", ABSORB)))));
  const bad = (mutate) => {
    const s = JSON.parse(JSON.stringify(roll(newGame(), "attack", ABSORB)));
    mutate(s);
    return isValidState(s);
  };
  assert.equal(bad((s) => (s.faces.attack = 6)), false);
  assert.equal(bad((s) => (s.faces.special = "3")), false);
  assert.equal(bad((s) => (s.ex.cur.attacker = 99)), false);
  assert.equal(bad((s) => (s.ex.step = "weird")), false);
  assert.equal(bad((s) => (s.players[0].captainAlive = "yes")), false);
  assert.equal(bad((s) => (s.log = [{}])), false);
  assert.equal(bad((s) => (s.pendingUpgrade = { player: 9, to: "elite", cost: 4 })), false);
  assert.equal(bad((s) => (s.group = { members: [{ robot: "R1", player: 2, target: "R1" }] })), false);
  const withRoll = (mutate) => {
    const s = reducer(newGame(), { type: "ROLL", die: "attack", face: 2, id: "v1", now: 1000 });
    mutate(s);
    return isValidState(s);
  };
  assert.ok(withRoll(() => {}));
  assert.equal(withRoll((s) => (s.roll.face = 6)), false);
  assert.equal(withRoll((s) => (s.roll.id = "")), false);
  assert.equal(withRoll((s) => (s.roll.startedAt = "soon")), false);
  assert.equal(withRoll((s) => (s.roll.attacker = 9)), false);
});

test("V02 parseable but malformed saved battle shows recovery instead of crashing", () => {
  const mem = new Map([[KEY, JSON.stringify({ ...newGame(), players: "nope" })]]);
  const store = () => ({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  const r = load(store);
  assert.equal(r.problem, "corrupt");
  assert.equal(r.state.schema, newGame().schema);
  assert.equal(r.state.players.length, 2);
});

test("L01 lock claim, stale takeover, heartbeat and release", () => {
  const mem = new Map();
  const store = () => ({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  assert.ok(claim(store, "a", 1000));
  assert.equal(claim(store, "b", 1200), false);
  assert.ok(owns(store, "a", 1200));
  assert.equal(owns(store, "b", 1200), false);
  assert.equal(beat(store, "b", 1200), false);
  assert.ok(claim(store, "b", 1000 + LOCK_TTL + 1));
  assert.equal(owns(store, "a", 1000 + LOCK_TTL + 2), false);
  release(store, "b");
  assert.equal(owns(store, "b", 1000 + LOCK_TTL + 3), false);
  assert.ok(claim(store, "c", 1000 + LOCK_TTL + 4));
});

test("S01 V1.1 saves migrate to the revisioned schema", () => {
  const legacy = { ...newGame(), schema: 1 };
  delete legacy.rev;
  const migrated = migrate(legacy);
  assert.equal(migrated.schema, 2);
  assert.equal(migrated.rev, 0);
  assert.ok(isValidState(migrated));
  assert.equal(migrate({ schema: 1, players: "nope" }), null);
  assert.equal(migrate({ schema: 9 }), null);
  assert.equal(migrate(null), null);
});

test("S02 non-atomic revision-checked localStorage cannot be selected as a persistent writer", async () => {
  const mem = new Map();
  const ls = () => ({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  const store = await createStore(ls);
  assert.equal(store.kind, "none");
  assert.deepEqual(await store.load(), { state: null, problem: null, rev: 0 });
  assert.equal((await store.write({ ...newGame(), rev: 1 })).reason, "unavailable");
  assert.equal(mem.size, 0);
  // Retain original advisory CAS assertions for the historical helper only.
  assert.equal(writeLs(ls, { ...newGame(), rev: 1 }).ok, true);
  assert.equal(writeLs(ls, { ...newGame({ mode: "ffa" }), rev: 1 }).reason, "conflict");
  assert.equal(load(ls).state.mode, "1v1");
  assert.equal(writeLs(ls, { ...newGame(), rev: 2 }).ok, true);
});

test("S03 unavailable storage offers isolated play instead of hanging", async () => {
  const store = await createStore(() => { throw new Error("denied"); });
  assert.equal(store.kind, "none");
  assert.equal((await store.write({ ...newGame(), rev: 1 })).reason, "unavailable");
  assert.equal((await store.load()).state, null);
});

test("S04 quota errors are reported, not swallowed", () => {
  const ls = () => ({
    getItem: () => null,
    setItem: () => { const error = new Error("full"); error.name = "QuotaExceededError"; throw error; },
    removeItem: () => {},
  });
  assert.equal(writeLs(ls, { ...newGame(), rev: 1 }).reason, "quota");
});

test("S05 controls stay locked until the battle is ready", () => {
  for (const s of ["loading", "locked", "conflict", "corrupt", "quota", "unavailable"]) assert.equal(canAct(s), false);
  assert.equal(canAct("ready"), true);
  assert.equal(canAct("memory"), true);
});

test("S06 a pending roll survives serialized reload and settles exactly once", async () => {
  // Node has no IndexedDB. Browser regression separately checks real transactional persistence.
  const pending = { ...reducer({ ...newGame(), rev: 1 }, { type: "ROLL", die: "attack", face: 2, id: "p1", now: 1000 }), rev: 2 };
  const back = migrate(JSON.parse(JSON.stringify(pending)));
  assert.equal(back.roll.id, "p1");
  const settled = { ...act(back, "SETTLE", { rollId: "p1" }), rev: 3 };
  assert.equal(settled.faces.attack, 2);
  assert.equal(settled.ex.step, "done");
  const again = migrate(JSON.parse(JSON.stringify(settled)));
  assert.equal(act(again, "SETTLE", { rollId: "p1" }), again);
});

test("S07 all 18 faces commit to the rolled face", () => {
  for (const die of ["attack", "fire"]) {
    for (let face = 0; face < 6; face++) assert.equal(roll(newGame(), die, face).faces[die], face);
  }
  for (let face = 0; face < 6; face++) {
    const rolled = reducer(act(roll(newGame(), "attack", ABSORB), "COLLECT"), { type: "ROLL", die: "special", face, id: "sp", now: 0 });
    assert.equal(act(rolled, "SETTLE", { rollId: "sp" }).faces.special, face);
  }
  assert.equal(new Set(ORIENT.map((o) => o.join(","))).size, 6);
});

test("T01 roll timing, rapid taps and a stale settle id", () => {
  assert.equal(remainingMs({ startedAt: 1000 }, 1000), ROLL_MS);
  assert.equal(remainingMs({ startedAt: 1000 }, 2000), ROLL_MS - 1000);
  assert.equal(remainingMs({ startedAt: 1000 }, 9000), 0);
  const s = reducer(newGame(), { type: "ROLL", die: "fire", face: 1, id: "a", now: 0 });
  assert.equal(reducer(s, { type: "ROLL", die: "attack", face: 1, id: "b", now: 10 }), s);
  assert.equal(act(s, "SETTLE", { rollId: "b" }), s);
  assert.equal(act(s, "SETTLE", { rollId: "a" }).roll, null);
});
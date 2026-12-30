// V1.9.4 integrity: turn-start ledger, captain/elimination sync, undo scope,
// Nano eligibility, saved-ledger and group validation.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, player, isValidState } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { powerBlock } from "../../src/game/powers.js";
import { setupOf } from "../../src/game/setup.js";

const digital = (patch = {}) => {
  const draft = { ...setupOf(newGame()), tracker: "digital", factions: ["titan", "scorpion"], editions: ["standard", "advanced"], ...patch };
  return reducer(newGame(), { type: "SETUP", setup: draft, begin: true });
};
const unit = (s, id, slot) => player(s, id).army.units.find((u) => u.slot === slot);
const go = (s, ...actions) => actions.reduce((acc, a) => reducer(acc, a), s);
const withTokens = (s, id, patch) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

test("T01 own turn start repairs first, then expires marks and fields", () => {
  let s = go(digital(),
    { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 2 },
    { type: "ARMY_MARK", player: 1, slot: "R2", ownTurn: true },
    { type: "ARMY_FIELD", player: 1, slot: "R1", field: "repair", confirmed: true });
  assert.equal(unit(s, 1, "R1").hp, 2);
  s = go(s, { type: "NEXT_TURN" }, { type: "NEXT_TURN" });
  assert.equal(s.active, 1);
  assert.equal(unit(s, 1, "R1").hp, 3, "eligible Repair +1 at own turn start");
  assert.equal(unit(s, 1, "R1").field, null, "own field expires");
  assert.equal(unit(s, 1, "R2").attackUsed, false, "own mark resets");
});

test("T02 EMP skip omits the Repair but still expires marks and fields", () => {
  let s = go(digital(),
    { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 2 },
    { type: "ARMY_FIELD", player: 1, slot: "R1", field: "repair", confirmed: true });
  s = withTokens(s, 1, { emp: true });
  s = go(s, { type: "NEXT_TURN" }, { type: "NEXT_TURN" });
  assert.equal(unit(s, 1, "R1").hp, 2, "no Repair on an EMP skip");
  assert.equal(unit(s, 1, "R1").field, null);
});

test("T03 Captain destruction takes the digital card with it", () => {
  const s = reducer(digital(), { type: "CAPTAIN_LOST", id: 1 });
  assert.equal(player(s, 1).captainAlive, false);
  assert.equal(unit(s, 1, "C").hp, 0);
  assert.equal(player(s, 1).ordinary["nano-regeneration"], 0);
});

test("T04 elimination empties the cards instead of leaving them full", () => {
  const s = reducer(digital(), { type: "ELIMINATE", id: 2 });
  assert.equal(player(s, 2).eliminated, true);
  assert.equal(player(s, 2).army.units.every((u) => u.hp === 0), true);
});

test("T05 losing the last robot eliminates that army and clears its reserves", () => {
  let s = withTokens(digital(), 2, { ordinary: { "nano-regeneration": 1, "emp-blackout": 1, "orbital-laser": 1, "ion-shield": 1, "overclock": 1 } });
  for (const slot of ["R1", "R2", "C", "R3", "R4"]) {
    s = reducer(s, { type: "ARMY_REMOVE", player: 2, slot, reason: "ringOut", confirmed: true });
  }
  assert.equal(player(s, 2).eliminated, true);
  assert.equal(player(s, 2).captainAlive, false);
  assert.equal(Object.values(player(s, 2).ordinary).every((n) => n === 0), true);
});

test("T06 correction is offered for a manual entry and dropped after a turn transition", () => {
  const s = reducer(digital(), { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.ok(player(s, 1).army.undo, "manual entry offers one correction");
  assert.equal(unit(reducer(s, { type: "ARMY_UNDO", player: 1 }), 1, "R1").hp, 4);
  const later = go(s, { type: "NEXT_TURN" }, { type: "NEXT_TURN" });
  assert.equal(player(later, 1).army.undo, null);
  assert.equal(reducer(later, { type: "ARMY_UNDO", player: 1 }), later);
});

test("T07 Captain evolution offers no undo and cannot be half reversed", () => {
  let s = withTokens(digital(), 1, { upgrade: 2 });
  s = go(s, { type: "UPGRADE", to: "advanced" }, { type: "UPGRADE_FIRE", died: false });
  assert.equal(player(s, 1).tier, "advanced");
  assert.equal(unit(s, 1, "C").tier, "advanced");
  assert.equal(player(s, 1).army.undo, null);
  assert.equal(reducer(s, { type: "ARMY_UNDO", player: 1 }), s);
  assert.equal(player(s, 1).upgrade, 0, "tokens stay spent");
});

test("T08 Nano is refused before any spend when nothing is damaged", () => {
  const full = withTokens(digital(), 1, { ordinary: { "nano-regeneration": 1, "emp-blackout": 0, "orbital-laser": 0, "ion-shield": 0, "overclock": 0 } });
  assert.match(powerBlock(full, "nano-regeneration"), /damaged/i);
  assert.equal(reducer(full, { type: "ACTIVATE", power: "nano-regeneration" }), full);
  const hurt = reducer(full, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 2 });
  const used = reducer(hurt, { type: "ACTIVATE", power: "nano-regeneration" });
  assert.equal(player(used, 1).ordinary["nano-regeneration"], 0, "one token spent");
  assert.equal(unit(used, 1, "R1").hp, 4, "healed to the maximum only");
});

test("T09 a saved battle with a broken digital ledger is rejected", () => {
  const s = digital();
  assert.equal(isValidState(s), true);
  const empty = { ...s, players: s.players.map((p) => (p.id === 1 ? { ...p, army: { ...p.army, units: [] } } : p)) };
  assert.equal(isValidState(empty), false);
  const duplicate = { ...s, players: s.players.map((p) => (p.id === 1 ? { ...p, army: { ...p.army, units: p.army.units.map((u) => (u.slot === "R2" ? { ...u, slot: "R1" } : u)) } } : p)) };
  assert.equal(isValidState(duplicate), false);
  const overHP = { ...s, players: s.players.map((p) => (p.id === 1 ? { ...p, army: { ...p.army, units: p.army.units.map((u) => (u.slot === "R1" ? { ...u, hp: 99 } : u)) } } : p)) };
  assert.equal(isValidState(overHP), false);
  const wrongFaction = { ...s, players: s.players.map((p) => (p.id === 1 ? { ...p, army: { ...p.army, factionId: "nope" } } : p)) };
  assert.equal(isValidState(wrongFaction), false);
});

test("T10 a destroyed or already committed robot cannot join a group", () => {
  let s = reducer(digital(), { type: "ARMY_REMOVE", player: 1, slot: "R1", reason: "ringOut", confirmed: true });
  const withOut = [{ robot: "R1", player: 2, target: "R1" }, { robot: "R2", player: 2, target: "R2" }];
  assert.equal(reducer(s, { type: "GROUP", members: withOut }).group, null);
  const legal = [{ robot: "R2", player: 2, target: "R1" }, { robot: "R3", player: 2, target: "R2" }];
  assert.ok(reducer(s, { type: "GROUP", members: legal }).group);
  s = reducer(s, { type: "ARMY_MARK", player: 1, slot: "R3", ownTurn: true });
  assert.equal(reducer(s, { type: "GROUP", members: legal }).group, null);
});

test("T11 a group loses its declaration when a member leaves the board", () => {
  let s = reducer(digital(), { type: "GROUP", members: [{ robot: "R1", player: 2, target: "R1" }, { robot: "R2", player: 2, target: "R2" }] });
  assert.ok(s.group);
  s = reducer(s, { type: "ARMY_REMOVE", player: 1, slot: "R1", reason: "ringOut", confirmed: true });
  assert.equal(s.group, null);
});
// AUDIO-02: reward alerts are classified from the real before/after reserves of the
// committed Special Powers roll, never from text, the face alone or a render pass.
import test from "node:test";
import assert from "node:assert/strict";
import { DICE, ORDINARY, UPGRADE_CAP } from "../../src/game/data.js";
import { newGame, patchPlayer, player } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { reservesOf, rewardAlert } from "../../src/game/alerts.js";

const ABSORB = DICE.attack.faces.findIndex((f) => f.outcome === "absorb");
const UPGRADE_FACE = DICE.special.faces.findIndex((f) => f.id === "captain-upgrade");
let n = 0;

const act = (s, type, extra = {}) => reducer(s, { type, ...extra });
const rollDie = (s, die, face) => {
  const id = `r-${++n}`;
  return reducer(reducer(s, { type: "ROLL", die, face, id, now: 0 }), { type: "SETTLE", rollId: id });
};

/** State waiting for the collector's Special Powers die: attack, absorb, collect. */
const ready = (patch = (s) => s) => patch(act(rollDie(newGame(), "attack", ABSORB), "COLLECT"));

/** Roll the special die, keeping the pre-settlement reserves of the real recipient. */
const credit = (setup, face) => {
  const id = `s-${++n}`;
  const rolling = reducer(setup, { type: "ROLL", die: "special", face, id, now: 0 });
  const recipient = rolling.roll.attacker;
  const before = reservesOf(rolling, recipient);
  const state = reducer(rolling, { type: "SETTLE", rollId: id });
  return { recipient, before, after: reservesOf(state, recipient), result: state.result, state };
};

test("B01 each ordinary face alerts once when its token is credited", () => {
  ORDINARY.forEach((powerId, face) => {
    const { recipient, before, after, result } = credit(ready(), face);
    assert.equal(recipient, 2, "the collecting defender is the recipient");
    assert.equal(after.ordinary[powerId] - before.ordinary[powerId], 1);
    assert.equal(rewardAlert({ result, before, after }), "energy-earned", powerId);
  });
});

test("B02 a full ordinary reserve forfeits the reward and stays silent", () => {
  const full = ready((s) => patchPlayer(s, 2, { ordinary: { ...player(s, 2).ordinary, "emp-blackout": 3 } }));
  const { before, after, result } = credit(full, 1);
  assert.equal(after.ordinary["orbital-laser"], before.ordinary["orbital-laser"]);
  assert.equal(rewardAlert({ result, before, after }), null);
});

test("B03 the upgrade face alerts once for a +2 award", () => {
  const { before, after, result } = credit(ready(), UPGRADE_FACE);
  assert.equal(after.upgrade - before.upgrade, 2);
  assert.equal(rewardAlert({ result, before, after }), "upgrade-earned");
});

test("B04 the upgrade face alerts once for the capped +1 at five", () => {
  const five = ready((s) => patchPlayer(s, 2, { upgrade: 5 }));
  const { before, after, result } = credit(five, UPGRADE_FACE);
  assert.equal(before.upgrade, 5);
  assert.equal(after.upgrade, UPGRADE_CAP);
  assert.equal(rewardAlert({ result, before, after }), "upgrade-earned");
});

test("B05 a full upgrade meter forfeits the reward and stays silent", () => {
  const full = ready((s) => patchPlayer(s, 2, { upgrade: UPGRADE_CAP }));
  const { before, after, result } = credit(full, UPGRADE_FACE);
  assert.equal(after.upgrade, UPGRADE_CAP);
  assert.equal(rewardAlert({ result, before, after }), null);
});

test("B06 Elite and destroyed Captains cannot collect, so no alert", () => {
  const elite = credit(ready((s) => patchPlayer(s, 2, { tier: "elite" })), UPGRADE_FACE);
  assert.equal(elite.after.upgrade, 0);
  assert.equal(rewardAlert(elite), null);

  const lost = credit(ready((s) => patchPlayer(s, 2, { captainAlive: false })), UPGRADE_FACE);
  assert.equal(lost.after.upgrade, 0);
  assert.equal(rewardAlert(lost), null);
});

test("B07 the alert follows the real recipient, not the active player", () => {
  const { recipient, before, after, result } = credit(ready(), 0);
  assert.equal(recipient, 2);
  assert.equal(result.attacker, 2);
  const activePlayer = reservesOf(newGame(), 1);
  assert.equal(rewardAlert({ result, before, after: activePlayer }), null, "the active player's reserves are irrelevant");
  assert.equal(rewardAlert({ result, before, after }), "energy-earned");
});

test("B08 only the Special Powers die can earn a reward alert", () => {
  const before = reservesOf(newGame(), 1);
  const after = reservesOf(patchPlayer(newGame(), 1, { ordinary: { ...player(newGame(), 1).ordinary, "emp-blackout": 1 } }), 1);
  assert.equal(rewardAlert({ result: { die: "attack", face: 0, attacker: 1, id: "a" }, before, after }), null);
  assert.equal(rewardAlert({ result: { die: "fire", face: 0, attacker: 1, id: "b" }, before, after }), null);
});

test("B09 a duplicate settlement never earns a second alert", () => {
  const id = "dup-1";
  const rolling = reducer(ready(), { type: "ROLL", die: "special", face: 0, id, now: 0 });
  const before = reservesOf(rolling, rolling.roll.attacker);
  const settled = reducer(rolling, { type: "SETTLE", rollId: id });
  const afterFirst = reservesOf(settled, rolling.roll.attacker);
  assert.equal(rewardAlert({ result: settled.result, before, after: afterFirst }), "energy-earned");
  const again = reducer(settled, { type: "SETTLE", rollId: id });
  assert.equal(again, settled, "the engine ignores the repeated settlement");
  assert.equal(rewardAlert({ result: again.result, before: afterFirst, after: reservesOf(again, rolling.roll.attacker) }), null);
});

test("B10 a full collector stays silent while the other player still has room", () => {
  const full = ready((s) => patchPlayer(s, 2, { ordinary: { ...player(s, 2).ordinary, "emp-blackout": 3 } }));
  assert.equal(reservesOf(full, 1).ordinary["emp-blackout"], 0, "the active player has room");
  const { before, after, result } = credit(full, 0);
  assert.equal(rewardAlert({ result, before, after }), null);
});

test("B11 recovered rolls and mismatched snapshots stay silent", () => {
  const { before, after, result } = credit(ready(), 0);
  assert.equal(rewardAlert({ result, before: null, after }), null);
  assert.equal(rewardAlert({ result, before, after: null }), null);
  assert.equal(rewardAlert({ result: null, before, after }), null);
  assert.equal(rewardAlert({ result: { die: "special", face: 99, attacker: 2, id: "x" }, before, after }), null);
});

test("B12 classification never mutates the state or the snapshots", () => {
  const { before, after, result, state } = credit(ready(), 1);
  const stateBefore = JSON.stringify(state);
  const beforeCopy = JSON.stringify(before);
  const afterCopy = JSON.stringify(after);
  rewardAlert({ result, before, after });
  assert.equal(JSON.stringify(state), stateBefore);
  assert.equal(JSON.stringify(before), beforeCopy);
  assert.equal(JSON.stringify(after), afterCopy);
});
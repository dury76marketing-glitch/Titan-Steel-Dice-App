// V1.9 digital army ledger: rosters, assets, damage/repair, removal, fields, undo, Nano, evolution.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  FACTIONS, ORDER, STATS, TIERS, applyConfirmedNano, applyUnitAction, artUrl, evolveCaptain,
  logoUrl, makeArmy, startOwnTurn, summary, undoLast,
} from "../../src/game/army.js";
import { newGame, isValidState, player } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { ARMY_TEXT, armyText } from "../../src/i18n/content/army.js";
import { LANGUAGES } from "../../src/i18n/languages.js";

const root = fileURLToPath(new URL("../../public/titan/factions/", import.meta.url));
const army = (edition = "standard", factionId = "titan", playerId = "1") => makeArmy({ battleId: "b1", playerId, factionId, edition });
const unit = (a, slot) => a.units.find((u) => u.slot === slot);
const act = (a, type, slot, extra = {}) => applyUnitAction(a, { type, slot, ...extra });
const hpTotal = { standard: 21, advanced: 25, elite: 30 };
const slots = { standard: 3, advanced: 4, elite: 6 };

test("A01 every faction and edition has a full roster with the right HP and reserve", () => {
  assert.equal(FACTIONS.length, 4);
  assert.deepEqual(FACTIONS.map((f) => f.id), ["titan", "scorpion", "colossus", "infernus"]);
  for (const f of FACTIONS) {
    for (const tier of TIERS) {
      const a = army(tier, f.id);
      assert.deepEqual(a.units.map((u) => u.slot), ORDER, `${f.id} ${tier}`);
      assert.equal(summary(a).remainingHP, hpTotal[tier]);
      assert.equal(summary(a).ordinarySlots, slots[tier]);
      assert.equal(summary(a).captainAlive, true);
      assert.equal(unit(a, "C").maxHP, STATS[tier].captainHP);
      assert.equal(unit(a, "R1").maxHP, STATS[tier].robotHP);
    }
  }
});

test("A02 all 60 cards and 4 logos exist on disk", () => {
  const seen = new Set();
  for (const f of FACTIONS) {
    assert.ok(existsSync(`${root}${f.id}/logo.webp`), `${f.id} logo`);
    assert.ok(statSync(`${root}${f.id}/logo.webp`).size > 1000);
    for (const slot of ORDER) for (const tier of TIERS) {
      const file = `${root}${f.id}/${slot.toLowerCase()}-${tier}.webp`;
      assert.ok(existsSync(file), file);
      assert.ok(statSync(file).size > 1000, file);
      seen.add(file);
    }
  }
  assert.equal(seen.size, 60);
  assert.match(artUrl("titan", "C", "elite"), /titan\/c-elite\.webp$/);
  assert.match(logoUrl("infernus"), /infernus\/logo\.webp$/);
});

test("A03 damage records actual HP only, one marker per HP, and stops at zero", () => {
  let a = army();
  const first = act(a, "damage", "R1", { amount: 1 });
  assert.equal(first.actualHPLost, 1);
  assert.equal(unit(first.army, "R1").hp, 3);
  assert.equal(summary(first.army).remainingHP, 20);
  a = first.army;
  const lethal = act(a, "damage", "R1", { amount: 9 });
  assert.equal(unit(lethal.army, "R1").hp, 0);
  assert.equal(unit(lethal.army, "R1").outReason, "damage");
  assert.equal(lethal.actualHPLost, 3, "never more than the HP it had");
  assert.throws(() => act(lethal.army, "damage", "R1", { amount: 1 }), /removed unit/);
  assert.throws(() => act(a, "damage", "R1", { amount: 0 }), /invalid actual damage/);
});

test("A04 repair is one legal HP, needs a living Captain and never exceeds the maximum", () => {
  let a = army();
  assert.throws(() => act(a, "heal", "R1", { amount: 1, confirmed: true }), /already full/);
  a = act(a, "damage", "R1", { amount: 2 }).army;
  const healed = act(a, "heal", "R1", { amount: 1, confirmed: true });
  assert.equal(unit(healed.army, "R1").hp, 3);
  assert.throws(() => act(a, "heal", "R1", { amount: 1 }), /surviving Captain/);
  assert.throws(() => act(a, "heal", "R1", { amount: 2, confirmed: true }), /exactly 1/);
});

test("A05 Ring-Out and Black Hole remove every remaining HP and keep the slot", () => {
  const a = act(army(), "damage", "R2", { amount: 1 }).army;
  const ring = act(a, "remove", "R2", { reason: "ringOut", confirmed: true });
  assert.equal(unit(ring.army, "R2").hp, 0);
  assert.equal(unit(ring.army, "R2").outReason, "ringOut");
  assert.equal(ring.army.units.length, 5, "the card stays for history");
  assert.equal(ring.actualHPLost, 3);
  assert.throws(() => act(a, "remove", "R2", { reason: "ringOut" }), /confirm legal removal/);
  assert.throws(() => act(a, "remove", "R2", { reason: "damage", confirmed: true }), /confirm legal removal/);
});

test("A06 Captain loss is reported, not defeat", () => {
  const a = act(army("elite"), "damage", "C", { amount: 6 }).army;
  assert.equal(summary(a).captainAlive, false);
  assert.equal(summary(a).survivors, 4);
  assert.equal(summary(a).remainingHP, 24);
});

test("A07 undo restores exactly the previous ledger, one step only", () => {
  const base = army();
  const hit = act(base, "damage", "R3", { amount: 2 }).army;
  const restored = undoLast(hit);
  assert.deepEqual(restored.units, base.units);
  assert.equal(undoLast(restored), restored, "no second step");
});

test("A08 planned attack and field power are per unit and never touch AP", () => {
  let a = army();
  a = act(a, "markAttack", "R1", { ownTurn: true }).army;
  assert.equal(unit(a, "R1").attackUsed, true);
  assert.equal(unit(a, "R2").attackUsed, false);
  assert.throws(() => act(a, "markAttack", "R1", { ownTurn: true }), /planned attack invalid/);
  assert.throws(() => act(a, "markAttack", "R2", {}), /planned attack invalid/);
  a = act(a, "activateField", "R2", { field: "shield", confirmed: true }).army;
  assert.equal(unit(a, "R2").field, "shield");
  assert.throws(() => act(a, "activateField", "R2", { field: "repair", confirmed: true }), /clear the old field/);
  const left = act(a, "leaveField", "R2", { confirmed: true }).army;
  assert.equal(unit(left, "R2").field, null);
});

test("A09 own turn start repairs eligible units, then clears every own mark and field", () => {
  let a = act(army(), "damage", "R2", { amount: 2 }).army;
  a = act(a, "activateField", "R2", { field: "repair", confirmed: true }).army;
  a = act(a, "markAttack", "R1", { ownTurn: true }).army;
  const started = startOwnTurn(a, { repairEligibleSlots: ["R2"] });
  assert.equal(unit(started, "R2").hp, 3, "repair field healed one");
  assert.equal(unit(started, "R2").field, null);
  assert.equal(unit(started, "R1").attackUsed, false);
  const skipped = startOwnTurn(a, { repairEligibleSlots: ["R2"], empSkipped: true });
  assert.equal(unit(skipped, "R2").hp, 2, "EMP skips the repair but still expires the field");
  assert.equal(unit(skipped, "R2").field, null);
});

test("A10 Nano heals living units up to 2 and never revives a removed one", () => {
  let a = act(army(), "damage", "R1", { amount: 1 }).army;
  a = act(a, "damage", "R2", { amount: 4 }).army;
  const healed = applyConfirmedNano(a, { canonicalActivationConfirmed: true });
  assert.equal(unit(healed, "R1").hp, 4);
  assert.equal(unit(healed, "R2").hp, 0, "removed stays removed");
  assert.throws(() => applyConfirmedNano(army(), { canonicalActivationConfirmed: true }), /no damaged survivor/);
  assert.throws(() => applyConfirmedNano(a, {}), /canonical activation/);
});

test("A11 Captain evolution spends once, raises the tier and keeps the other robots", () => {
  const a = army();
  const ledger = { remainingAP: 3, upgradeTokens: 4, powerUsed: false };
  const request = { targetTier: "advanced", ownTurn: true, betweenActions: true, legalBaselineConfirmed: true, fireLoss: 0 };
  const result = evolveCaptain(a, ledger, request);
  assert.equal(result.evolved, true);
  assert.equal(result.ledger.remainingAP, 2);
  assert.equal(result.ledger.upgradeTokens, 2);
  assert.equal(result.ledger.powerUsed, true);
  assert.equal(unit(result.army, "C").tier, "advanced");
  assert.equal(unit(result.army, "C").hp, 5);
  assert.equal(unit(result.army, "R1").maxHP, 4, "ordinary robots keep the original edition");
  assert.throws(() => evolveCaptain(a, { ...ledger, upgradeTokens: 1 }, request), /insufficient/);
  assert.throws(() => evolveCaptain(a, ledger, { ...request, ownTurn: false }), /timing/);
  const weakCaptain = act(a, "damage", "C", { amount: 4 }).army;
  const lethalFire = evolveCaptain(weakCaptain, ledger, { ...request, fireLoss: 1 });
  assert.equal(lethalFire.evolved, false);
  assert.equal(lethalFire.ledger.remainingAP, 2, "AP and tokens stay spent");
});

test("A12 physical remains the default and digital setup builds five cards per player", () => {
  const physical = newGame({ mode: "1v1" });
  assert.equal(physical.tracker, "physical");
  assert.equal(player(physical, 1).army, null);
  assert.equal(isValidState(physical), true);

  const digital = newGame({ mode: "1v1", tracker: "digital", factions: ["scorpion", "infernus"], editions: ["elite", "standard"] });
  assert.equal(digital.tracker, "digital");
  assert.equal(player(digital, 1).army.factionId, "scorpion");
  assert.equal(summary(player(digital, 1).army).remainingHP, 30);
  assert.equal(summary(player(digital, 2).army).remainingHP, 21);
  assert.equal(isValidState(digital), true, "a saved digital battle validates");
});

test("A13 tracker actions commit once through the canonical reducer", () => {
  let s = newGame({ mode: "1v1", tracker: "digital", factions: ["titan", "titan"], start: 1 });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.equal(unit(player(s, 1).army, "R1").hp, 3);
  assert.equal(s.log[0].text.includes("1 HP"), true);
  const again = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.equal(unit(player(again, 1).army, "R1").hp, 2, "separate taps are separate entries");
  const undone = reducer(again, { type: "ARMY_UNDO", player: 1 });
  assert.equal(unit(player(undone, 1).army, "R1").hp, 3);
  const wrongPlayer = reducer(s, { type: "ARMY_DAMAGE", player: 9, slot: "R1", amount: 1 });
  assert.equal(wrongPlayer, s);
  const physical = reducer(newGame({ mode: "1v1" }), { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 1 });
  assert.equal(player(physical, 1).army, null, "physical sessions are untouched");
});

test("A14 captain loss syncs the canonical player flag", () => {
  let s = newGame({ mode: "1v1", tracker: "digital", start: 1 });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "C", amount: 5 });
  assert.equal(player(s, 1).captainAlive, false);
  assert.equal(player(s, 1).eliminated, false, "no automatic defeat from the local panel");
});

test("A15 tracker labels ship in every supported locale", () => {
  const codes = LANGUAGES.map((l) => l.code);
  assert.equal(codes.length, 29);
  assert.deepEqual(Object.keys(ARMY_TEXT).sort(), codes.slice().sort());
  const keys = Object.keys(ARMY_TEXT.en);
  for (const code of codes) {
    for (const key of keys) assert.ok(armyText(code, key).length > 0, `${code}:${key}`);
    if (code !== "en") assert.notEqual(armyText(code, "damage"), ARMY_TEXT.en.damage, code);
  }
  assert.equal(armyText("xx", "damage"), ARMY_TEXT.en.damage);
  assert.equal(ARMY_TEXT.en.ringOut, "Ring-Out", "official terms stay recognisable");
});

// V1.9.1 — Energy panel integration: Nano and Captain evolution update the digital card once.
const digital = (patch = {}) => {
  let s = newGame({ mode: "1v1", tracker: "digital", factions: ["titan", "scorpion"], start: 1 });
  s = { ...s, players: s.players.map((p) => (p.id === 1 ? { ...p, ...patch } : p)) };
  return s;
};
const tokens = (s, id, ordinary) => ({
  ...s, players: s.players.map((p) => (p.id === id ? { ...p, ordinary: { ...p.ordinary, ...ordinary } } : p)),
});

test("A16 Nano activation heals the digital cards once and spends one token", () => {
  let s = tokens(digital(), 1, { "nano-regeneration": 1 });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "R1", amount: 2 });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "C", amount: 1 });
  const before = summary(player(s, 1).army).remainingHP;
  s = reducer(s, { type: "ACTIVATE", power: "nano-regeneration", targets: [] });
  const armyNow = player(s, 1).army;
  assert.equal(unit(armyNow, "R1").hp, 4, "2 HP restored, capped at max");
  assert.equal(unit(armyNow, "C").hp, 5, "Captain back to full, never above max");
  assert.equal(summary(armyNow).remainingHP - before, 3);
  assert.equal(player(s, 1).ordinary["nano-regeneration"], 0, "exactly one token spent");
  assert.equal(player(s, 1).powerUsed, true);
  assert.match(s.log[0].text, /3 HP restored/);
  const again = reducer(s, { type: "ACTIVATE", power: "nano-regeneration", targets: [] });
  assert.equal(again, s, "a second activation is refused");
  assert.equal(summary(player(again, 1).army).remainingHP, summary(armyNow).remainingHP, "no duplicate healing");
});

test("A17 Nano never revives a removed robot and leaves physical sessions alone", () => {
  let s = tokens(digital(), 1, { "nano-regeneration": 1 });
  s = reducer(s, { type: "ARMY_REMOVE", player: 1, slot: "R2", reason: "ringOut", confirmed: true });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "R3", amount: 1 });
  s = reducer(s, { type: "ACTIVATE", power: "nano-regeneration", targets: [] });
  assert.equal(unit(player(s, 1).army, "R2").hp, 0, "no resurrection");
  assert.equal(unit(player(s, 1).army, "R2").outReason, "ringOut");
  assert.equal(unit(player(s, 1).army, "R3").hp, 4);

  let p = tokens(newGame({ mode: "1v1" }), 1, { "nano-regeneration": 1 });
  p = reducer(p, { type: "ACTIVATE", power: "nano-regeneration", targets: [] });
  assert.equal(player(p, 1).army, null);
  assert.equal(player(p, 1).ordinary["nano-regeneration"], 0, "the canonical spend still happens");
});

test("A18 Captain upgrade resolves into the digital card, once, edition preserved", () => {
  let s = digital({ upgrade: 2 });
  s = reducer(s, { type: "UPGRADE", to: "advanced" });
  assert.equal(player(s, 1).upgrade, 0, "tokens spent at commit");
  assert.equal(unit(player(s, 1).army, "C").tier, "standard", "card waits for the Fire result");
  const blocked = reducer(s, { type: "UPGRADE", to: "advanced" });
  assert.equal(blocked, s, "no second deduction");

  s = reducer(s, { type: "UPGRADE_FIRE", died: false });
  const armyNow = player(s, 1).army;
  const c = unit(armyNow, "C");
  assert.equal(player(s, 1).tier, "advanced");
  assert.equal(c.tier, "advanced");
  assert.equal(c.maxHP, STATS.advanced.captainHP);
  assert.equal(c.hp, c.maxHP, "redeployed at full HP");
  assert.match(artUrl(armyNow.factionId, "C", c.tier), /c-advanced\.webp$/);
  assert.equal(armyNow.originalEdition, "standard", "army edition preserved");
  assert.equal(unit(armyNow, "R1").tier, "standard", "ordinary robots keep their tier");
  assert.equal(unit(armyNow, "R1").maxHP, STATS.standard.robotHP);
  assert.equal(player(s, 1).upgrade, 0, "tokens never spent twice");
  const repeat = reducer(s, { type: "UPGRADE_FIRE", died: false });
  assert.equal(repeat, s, "resolving twice is refused");
});

test("A19 Fire during an upgrade takes the Captain out without resurrection", () => {
  let s = digital({ upgrade: 4 });
  s = reducer(s, { type: "ARMY_DAMAGE", player: 1, slot: "C", amount: 1 });
  s = reducer(s, { type: "UPGRADE", to: "elite" });
  s = reducer(s, { type: "UPGRADE_FIRE", died: true });
  const c = unit(player(s, 1).army, "C");
  assert.equal(c.hp, 0);
  assert.equal(c.tier, "standard", "no tier change when Fire destroyed the Captain");
  assert.equal(player(s, 1).captainAlive, false);
  assert.equal(player(s, 1).upgrade, 0, "spent tokens are not refunded");
  assert.equal(isValidState(s), true);
});
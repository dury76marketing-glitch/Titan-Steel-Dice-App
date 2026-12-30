// Fixed gameplay guidance: present locally for every supported locale, no runtime translation.
import test from "node:test";
import assert from "node:assert/strict";
import { GUIDANCE, guidance } from "../../src/i18n/content/guidance.js";
import { LANGUAGES } from "../../src/i18n/languages.js";
import { phase, phaseText } from "../../src/components/titan/phase.js";
import { reducer } from "../../src/game/reducer.js";
import { newGame } from "../../src/game/state.js";

const KEYS = ["rolling", "choose", "reply", "collect", "done", "action"];

test("GD01 every supported locale carries the fixed guidance keys", () => {
  const codes = LANGUAGES.map((l) => l.code);
  assert.equal(codes.length, 29);
  assert.deepEqual(Object.keys(GUIDANCE).sort(), codes.slice().sort());
  for (const code of codes) {
    for (const key of KEYS) {
      const entry = GUIDANCE[code][key];
      assert.ok(Array.isArray(entry) && entry.length === 2, `${code}:${key}`);
      assert.ok(entry[0].length > 1 && entry[1].length > 10, `${code}:${key}`);
      assert.doesNotMatch(entry[1], /\{[a-z]+\}/i, `${code}:${key} placeholder`);
    }
  }
});

test("GD02 no locale silently reuses the English sentence", () => {
  const english = GUIDANCE.en;
  for (const [code, dict] of Object.entries(GUIDANCE)) {
    if (code === "en") continue;
    for (const key of KEYS) assert.notEqual(dict[key][1], english[key][1], `${code}:${key}`);
  }
});

test("GD03 the phase carries a key and renders translated guidance", () => {
  const fresh = newGame();
  assert.equal(phase(fresh).key, "action");
  assert.equal(phaseText(phase(fresh), "nl").title, GUIDANCE.nl.action[0]);
  assert.equal(phaseText(phase(fresh), "xx").title, "Choose your action");
  const rolling = reducer(fresh, { type: "ROLL", die: "attack", face: 0, id: "r", now: 10 });
  assert.equal(phase(rolling).key, "rolling");
  assert.equal(phaseText(phase(rolling), "ja")[0] ?? phaseText(phase(rolling), "ja").title, GUIDANCE.ja.rolling[0]);
});

test("GD04 every phase branch has a key and keeps an English fallback", () => {
  const seen = new Set();
  const fresh = newGame();
  seen.add(phase(fresh).key);
  const rolling = reducer(fresh, { type: "ROLL", die: "attack", face: 0, id: "r", now: 10 });
  seen.add(phase(rolling).key);
  const settled = reducer(rolling, { type: "SETTLE", rollId: "r" });
  seen.add(phase(settled).key);
  for (const p of [phase(fresh), phase(rolling), phase(settled)]) {
    assert.ok(p.key && p.title && p.text);
    assert.equal(phaseText(p, "en").title, p.title);
  }
  assert.ok(seen.size >= 3);
});
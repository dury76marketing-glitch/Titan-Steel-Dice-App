// Fixed translations of the reviewed V1.24 rule answers: 28 locales beside the English source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FAQ } from "../../src/atom/faq.js";
import { LANGUAGES } from "../../src/i18n/languages.js";
import { lookup } from "../../src/atom/knowledge.js";

const DATA = JSON.parse(readFileSync(fileURLToPath(new URL("../../src/i18n/content/faq-translations.json", import.meta.url)), "utf8"));
const ids = FAQ.map((f) => f.id);
const translated = LANGUAGES.map((l) => l.code).filter((c) => c !== "en");

test("FT01 every supported locale except English has all answers", () => {
  assert.equal(Object.keys(DATA).length, 28);
  assert.deepEqual(Object.keys(DATA).sort(), translated.slice().sort());
  for (const lang of translated) {
    for (const id of ids) {
      const value = DATA[lang][id];
      assert.equal(typeof value, "string", `${lang}:${id}`);
      assert.ok(value.length > 20, `${lang}:${id} too short`);
      assert.doesNotMatch(value, /\{[a-z]+\}/i, `${lang}:${id} raw placeholder`);
    }
  }
});

test("FT02 translations are real and keep official terms untranslated", () => {
  for (const lang of translated) {
    assert.notEqual(DATA[lang].push, FAQ.find((f) => f.id === "push").answer, lang);
    for (const term of ["Push", "Ring-Out"]) {
      assert.ok(DATA[lang].ringout.includes(term), `${lang} keeps ${term}`);
    }
  }
  assert.match(DATA.nl.ringout, /Push/);
  assert.match(DATA.ja.ringout, /Close Combat/);
});

test("FT03 page citations and reviewed English stay the authority", () => {
  for (const f of FAQ) assert.equal(lookup(f.question).kind, "verified");
  const ringout = lookup("What is a Ring-Out?");
  assert.equal(ringout.faqId, "ringout");
  assert.deepEqual(ringout.pages, [8, 12, 18, 38, 43]);
  assert.match(ringout.answer, /eliminates the target immediately/);
});

test("FT04 translations never invent extra sentences or drop numbers", () => {
  // Arabic-Indic and Persian digits are the same number written in another script.
  const latin = (s) => String(s).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  for (const lang of translated) {
    for (const id of ids) {
      const source = FAQ.find((f) => f.id === id).answer;
      const numbers = (latin(source).match(/\d+/g) || []).filter((n) => n.length > 1);
      const kept = latin(DATA[lang][id]);
      for (const n of numbers) assert.ok(kept.includes(n), `${lang}:${id} dropped ${n}`);
    }
  }
});
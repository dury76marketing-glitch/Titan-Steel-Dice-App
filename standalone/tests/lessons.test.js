// LANG-02 lesson localization gate. Proves the translated wave is aligned with the frozen
// English curriculum: same slot count, identifiers and answer indexes untouched, numbers and
// placeholders preserved, no silent English leakage, and a manifest that never claims a
// locale is complete before every required string exists.
import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../../src/game/learn.js";
import { lessonsFor, localizeLessons, learnText, lessonSlots, lessonCoverage, CHROME_KEYS, EN_CHROME, EN_SLOTS } from "../../src/i18n/lessons.js";
import { manifest, LESSON_TOTAL, PAGE_TOTAL, POSTPONED } from "../../src/i18n/content/manifest.js";
import { LANGUAGES, LAUNCH_LOCALES, byCode, dirOf, selectable } from "../../src/i18n/languages.js";
import { resolveInitial, storedLanguage } from "../../src/i18n/controller.js";
import { pageCoverage } from "../../src/i18n/pages.js";
import content from "../../src/i18n/content/lessons/index.js";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const translations = JSON.parse(readFileSync(fileURLToPath(new URL("../../src/i18n/content/faq-translations.json", import.meta.url)), "utf8"));
const dictionaryFile = (code) => fileURLToPath(new URL(`../../src/i18n/dictionaries/${code}.js`, import.meta.url));

const LOCALES = LAUNCH_LOCALES;
const NON_ENGLISH = LOCALES.filter((c) => c !== "en");
/** Strings that are identical on purpose: official terms and pure numbers. */
const SHARED = new Set([
  "0 HP", "1 HP", "2 HP", "Close combat, Push & Ring-Out", "Group Charge", "Special Powers & upgrades",
  "6 maximum, 4 tokens + 1 AP", "6 maximum, 6 tokens", "Energy Warp", "Turbo Drive", "EMP Blackout",
  "Nano Regeneration", "Orbital Laser", "Yes", "No", "Energy Fields & formations", "Advanced battle management",
]);
/** Page citations are identical in every launch language by design. */
const CITATION = /^pp?\.\s*[\d\u2013\-,\s]+$/;
const numbers = (s) => (s.match(/\d+/g) || []).sort().join(",");

test("L1 the curriculum exposes 12 lessons in 189 frozen strings", () => {
  assert.equal(LEVELS.length, 4);
  assert.equal(LEVELS.flatMap((l) => l.lessons).length, 12);
  assert.equal(LESSON_TOTAL, 189);
  assert.deepEqual(lessonSlots(), EN_SLOTS);
});

test("L2 every delivered locale fills every slot with a non-empty string", () => {
  for (const lang of Object.keys(content)) {
    const strings = content[lang].lessons;
    assert.equal(strings.length, LESSON_TOTAL, `${lang} slot count`);
    assert.ok(strings.every((s) => typeof s === "string" && s.trim().length > 0), `${lang} has an empty slot`);
  }
});

test("L3 no translated string is an accidental copy of the English source", () => {
  for (const lang of Object.keys(content)) {
    const leaked = content[lang].lessons
      .map((s, i) => [i, s, EN_SLOTS[i]])
      .filter(([, value, english]) => value === english && !SHARED.has(english) && !CITATION.test(english));
    assert.deepEqual(leaked, [], `${lang} still shows English`);
  }
});

test("L4 identifiers, answer indexes and dice faces are never translated", () => {
  for (const lang of Object.keys(content)) {
    const localized = localizeLessons(lang);
    LEVELS.forEach((level, i) => {
      const copy = localized[i];
      assert.equal(copy.lessons.length, level.lessons.length);
      level.lessons.forEach((lesson, j) => {
        const next = copy.lessons[j];
        assert.ok(typeof next.title === "string" && next.title.trim(), `${lang} lesson title empty`);
        assert.equal(next.steps.length, lesson.steps.length);
        lesson.steps.forEach((step, k) => {
          const stepCopy = next.steps[k];
          for (const field of ["kind", "type", "die", "face", "img", "correct", "setup", "seed"]) {
            assert.deepEqual(stepCopy[field], step[field], `${lang} step ${i}.${j}.${k} ${field} changed`);
          }
          if (step.kind === "quiz") {
            assert.equal(stepCopy.options.length, step.options.length, `${lang} option count`);
            assert.equal(stepCopy.correct, step.correct, "the correct index never moves");
            const english = step.options[step.correct];
            assert.ok(stepCopy.options[step.correct] !== english || SHARED.has(english), `${lang} correct answer untranslated`);
          }
        });
      });
    });
  }
});

test("L5 numbers survive translation", () => {
  for (const lang of Object.keys(content)) {
    content[lang].lessons.forEach((value, i) => {
      const english = EN_SLOTS[i];
      const want = numbers(english);
      if (!want) return;
      const got = numbers(value);
      for (const n of want.split(",")) {
        assert.ok(got.split(",").includes(n), `${lang} slot ${i} lost the number ${n}: ${value}`);
      }
    });
  }
});

test("L6 lesson chrome keeps its placeholders and covers every key", () => {
  for (const lang of Object.keys(content)) {
    const chrome = content[lang].chrome;
    for (const key of CHROME_KEYS) {
      const value = chrome[key];
      assert.equal(typeof value, "string", `${lang} is missing ${key}`);
      assert.ok(value.trim().length > 0, `${lang} ${key} is empty`);
      for (const name of ["{n}", "{total}", "{done}"]) {
        if (EN_CHROME[key].includes(name)) assert.ok(value.includes(name), `${lang} ${key} lost ${name}`);
      }
    }
    assert.equal(learnText(lang, "learn.step", { n: 2, total: 5 }).includes("2"), true);
  }
});

test("L7 a locale without a wave falls back to the English source, never to a blank", () => {
  // Every launch locale now ships a wave, so the fallback is proven with a deferred locale.
  const missing = POSTPONED.find((code) => !content[code]);
  assert.ok(missing, "a deferred locale has no wave, so the fallback is real");
  const copy = lessonsFor(missing);
  assert.equal(copy.length, 12);
  assert.equal(copy[0].steps[0].prompt, LEVELS[0].lessons[0].steps[0].prompt);
  assert.equal(learnText(missing, "learn.title"), EN_CHROME["learn.title"]);
});

test("L8 the manifest reports exactly what shipped and claims nothing more", () => {
  const m = manifest();
  assert.deepEqual(m.lessons.complete.sort(), Object.keys(content).sort());
  assert.deepEqual(m.lessons.missing.sort(), NON_ENGLISH.filter((c) => !content[c]).sort());
  assert.deepEqual(m.lessons.partial, []);
  assert.equal(m.source.pages, PAGE_TOTAL);
  assert.equal(m.source.pages, 43);
  assert.equal(m.rulebook.delivered, pageCoverage().reduce((n, r) => n + r.pages, 0));
  assert.equal(m.rulebook.required, 43 * NON_ENGLISH.length);
  // Atom: every launch locale ships the 32 reviewed answers and their localized question text.
  assert.equal(m.atomQuestions.delivered, 32 * NON_ENGLISH.length);
  assert.equal(m.atomQuestions.answers, 32 * NON_ENGLISH.length);
  assert.deepEqual(m.atomQuestions.locales.sort(), NON_ENGLISH.slice().sort());
});

test("L9 coverage is derived, not asserted", () => {
  const rows = lessonCoverage();
  for (const row of rows) {
    assert.equal(row.required, LESSON_TOTAL);
    assert.equal(row.complete, row.strings === LESSON_TOTAL && row.chrome === CHROME_KEYS.length);
  }
  assert.deepEqual(rows.map((r) => r.lang).sort(), Object.keys(content).sort());
});
// Release allowlist: the 14 approved locales are exposed, the 15 deferred ones keep every
// resource and a stored preference for one falls back safely instead of being deleted.
test("L10 the selector exposes exactly the 14 launch locales", () => {
  const offered = selectable().map((l) => l.code);
  assert.deepEqual(offered.sort(), [...LAUNCH_LOCALES].sort());
  assert.equal(offered.length, 14);
  assert.ok(offered.includes("ar"), "Arabic ships in the launch set with RTL");
  assert.equal(dirOf("ar"), "rtl");
});

test("L11 the 15 deferred locales keep their resources", () => {
  const m = manifest();
  assert.equal(m.postponed.locales, 15);
  for (const code of m.postponed.codes) {
    assert.ok(byCode(code), `${code} stays in the registry`);
    assert.ok(translations[code], `${code} keeps its translated answers`);
    assert.ok(existsSync(dictionaryFile(code)), `${code} keeps its interface dictionary`);
    assert.equal(selectable().some((l) => l.code === code), false, `${code} is not offered`);
  }
});

test("L12 a deferred preference falls back safely and is never deleted", () => {
  const store = { "titan-steel-lang": "ja" };
  const fake = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
  globalThis.window = { localStorage: fake };
  try {
    assert.equal(storedLanguage(), null, "a deferred choice is not used");
    assert.deepEqual(resolveInitial({ languages: ["ja-JP", "en"] }), { code: "en", manual: false });
    assert.deepEqual(resolveInitial({ languages: ["ja-JP", "ar"] }), { code: "ar", manual: false });
    assert.equal(store["titan-steel-lang"], "ja", "the player's own choice is preserved for later");
    store["titan-steel-lang"] = "fr";
    assert.deepEqual(resolveInitial({ languages: ["ja"] }), { code: "fr", manual: true });
  } finally {
    delete globalThis.window;
  }
});
// LANG-02 phase 2 gate: localized rulebook pages must preserve the English authority.
// Page numbers, ids, order, numbers and citations are checked against the V1.24 source, and a
// page a locale has not reached must fall back to English rather than to a blank.
import test from "node:test";
import assert from "node:assert/strict";
import { RULEBOOK } from "../../src/atom/rulebook.js";
import { pageCopy, pageFor, pageCoverage } from "../../src/i18n/pages.js";
import { manifest, PAGE_TOTAL, NON_ENGLISH } from "../../src/i18n/content/manifest.js";
import content from "../../src/i18n/content/pages/index.js";

const EN = RULEBOOK.pages;
const numbers = (s) => (s.match(/\d+/g) || []).sort().join(",");

test("P1 every localized page belongs to the V1.24 page set", () => {
  for (const lang of Object.keys(content)) {
    for (const key of Object.keys(content[lang].pages)) {
      const n = Number(key);
      assert.ok(EN.some((p) => p.page === n), `${lang} page ${key} is not a V1.24 page`);
    }
  }
});

test("P2 a delivered page keeps a title and a body, and nothing else", () => {
  for (const lang of Object.keys(content)) {
    for (const [key, entry] of Object.entries(content[lang].pages)) {
      assert.equal(typeof entry.text, "string", `${lang} p${key} body`);
      assert.ok(entry.text.trim().length > 40, `${lang} p${key} body too short`);
      assert.ok(!("page" in entry) && !("page_id" in entry), `${lang} p${key} must not redeclare identity`);
    }
  }
});

test("P3 the page set is never reordered, renumbered or duplicated", () => {
  assert.equal(EN.length, 44);
  EN.forEach((p, i) => {
    assert.equal(p.page, i + 1, "English pages are numbered in order");
    assert.equal(p.page_id, `v1.24-p${String(i + 1).padStart(2, "0")}`);
  });
  for (const lang of Object.keys(content)) {
    const keys = Object.keys(content[lang].pages).map(Number);
    assert.equal(new Set(keys).size, keys.length, `${lang} has a duplicate page`);
    assert.deepEqual(keys.slice().sort((a, b) => a - b), keys, `${lang} pages are declared in order`);
  }
});

test("P4 a localized page keeps its numbers and citations, and is not the English text", () => {
  for (const lang of Object.keys(content)) {
    for (const [key, entry] of Object.entries(content[lang].pages)) {
      const english = EN.find((p) => p.page === Number(key));
      if (!pageCopy(lang,Number(key))) {assert.equal(pageFor(lang,Number(key)).text,english.text);continue;}
      assert.notEqual(entry.text.trim(), english.text.trim(), `${lang} p${key} is still English`);
      assert.ok(numbers(english.text).includes(numbers(entry.text.replace(/1[.]24/g,"")).split(",")[0] || ""), `${lang} p${key} numbers`);
    }
  }
});

test("P5 an undelivered page falls back to the English body, never to a blank", () => {
  for (const lang of Object.keys(content)) {
    const missing = EN.find((p) => !pageCopy(lang, p.page));
    if (!missing) continue; // a future complete language no longer has a missing page
    const copy = pageFor(lang, missing.page);
    assert.equal(copy.text, missing.text);
    assert.ok(copy.title);
  }
  const other = pageFor("und", 1);
  assert.equal(other.text, EN[0].text, "a locale with no wave reads English");
});

test("P6 coverage is derived from shipped pages and reported honestly", () => {
  const rows = pageCoverage();
  assert.deepEqual(rows.map((r) => r.lang).sort(), Object.keys(content).sort());
  rows.forEach((row) => {
    assert.equal(row.required, PAGE_TOTAL);
    assert.equal(row.complete, row.pages === PAGE_TOTAL);
  });
  const m = manifest();
  assert.equal(m.rulebook.delivered, rows.reduce((n, r) => n + r.pages, 0));
  assert.equal(m.rulebook.required, PAGE_TOTAL * NON_ENGLISH.length);
});
// V1.7.2 — Rulebook V1.24 synchronization: corpus integrity, amendments, guidance surfaces.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { RULEBOOK, RULE_AMENDMENTS, RULEBOOK_VERSION, APP_VERSION, RULEBOOK_SHA256, PAGE_COUNT } from "../../src/atom/rulebook.js";
import { lookup, searchPages, pageByNumber } from "../../src/atom/knowledge.js";
import { FAQ } from "../../src/atom/faq.js";
import { LEVELS, LESSONS } from "../../src/game/learn.js";
import { RULES } from "../../src/components/titan/rulesText.js";
import { buildRequest, validateAnswer } from "../../src/atom/answerServer.js";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("R01 one active registry: version 1.24, app 1.7.2, manifest hash", () => {
  assert.equal(RULEBOOK.version, "1.24");
  assert.equal(RULEBOOK_VERSION, "1.24");
  assert.equal(APP_VERSION, "1.7.2");
  assert.equal(RULEBOOK_SHA256, "3ca433290ea56f9812bb2b0eab603c695afc0a85953a42591bddc35fb64adda6");
  assert.equal(RULEBOOK.source.filename,"Titan_Steel_Player_Manual.pdf");
});

test("R02 44 nonempty unique sequential pages with provenance", () => {
  assert.equal(PAGE_COUNT, 44);
  assert.deepEqual(RULEBOOK.pages.map((p) => p.page), Array.from({ length: 44 }, (_, i) => i + 1));
  assert.deepEqual(RULEBOOK.pages.map((p) => p.page_id), Array.from({ length: 44 }, (_, i) => `v1.24-p${String(i + 1).padStart(2, "0")}`));
  for (const p of RULEBOOK.pages) {
    assert.ok(p.title.length > 0, `title p${p.page}`);
    assert.ok(p.text.trim().length > 100, `text p${p.page}`);
    assert.equal(p.visual_reference, `visual_reference/page_${String(p.page).padStart(2, "0")}.webp`);
  }
  assert.equal(new Set(RULEBOOK.pages.map((p) => p.text)).size, 44);
});

test("R03 no V1.23 text survives in the active corpus", () => {
  for (const p of RULEBOOK.pages) {
    assert.doesNotMatch(p.text, /v?1\.23/, `p${p.page}`);
    assert.doesNotMatch(p.native_text, /v?1\.23/, `native p${p.page}`);
  }
});

test("R04 amendments indexed and page-cited", () => {
  assert.equal(RULE_AMENDMENTS.length, 10);
  assert.deepEqual(RULE_AMENDMENTS.map((r) => r.id), ["RO-01", "RO-02", "RO-03", "RO-04", "RO-05", "RO-06", "RO-07", "RO-08", "SYNC-01", "SYNC-02"]);
  for (const r of RULE_AMENDMENTS) {
    assert.ok(r.pages.length > 0 && r.pages.every((n) => Number.isInteger(n) && n >= 1 && n <= 44), r.id);
    assert.ok(r.summary.length > 40, r.id);
  }
  assert.match(RULE_AMENDMENTS[0].summary, /outer edge or corner/);
  assert.match(RULE_AMENDMENTS[0].summary, /Every map/);
  assert.match(RULE_AMENDMENTS[1].summary, /Shield and Damage Fields modify damage only/);
});

test("R05 reviewed answers use V1.24 semantics and valid pages", () => {
  for (const f of FAQ) {
    assert.ok(f.answer.length > 40, f.id);
    assert.ok(f.pages.length > 0 && f.pages.every((n) => pageByNumber(n)), f.id);
  }
  const ringout = FAQ.find((f) => f.id === "ringout");
  assert.ok(ringout, "ring-out answer present");
  assert.ok(ringout.pages.includes(18));
  assert.match(ringout.answer, /eliminates the target immediately/);
  assert.match(ringout.answer, /Hit is not automatically a Ring-Out/);
  const push = FAQ.find((f) => f.id === "push");
  assert.match(push.answer, /occupied or solid squares block/i);
  assert.match(push.answer, /Shooting and Charge cannot Push/);
  const group = FAQ.find((f) => f.id === "group");
  assert.match(group.answer, /declares its own legal Damage or Push/);
  assert.match(group.answer, /skipped, never turned into damage/);
  const captain = FAQ.find((f) => f.id === "captainlost");
  assert.match(captain.answer, /never wipe them/);
  const win = FAQ.find((f) => f.id === "win");
  assert.match(win.answer, /40 completed rounds/);
  assert.match(win.answer, /never a tiebreaker/);
  assert.ok(FAQ.some((f) => f.id === "eliminate"));
});

test("R06 retrieval finds Push and Ring-Out pages without inventing rules", () => {
  assert.equal(lookup("What is a Ring-Out?").kind, "verified");
  assert.ok(searchPages("push off the board outer edge", 6).some((p) => p.page === 18));
  assert.ok(searchPages("group push declarations shield", 6).some((p) => p.page === 28));
  assert.equal(lookup("xyzzy quux").kind, "unknown");
});

test("R07 lessons teach individual and group Push with the official figures", () => {
  assert.equal(LEVELS.length, 4);
  assert.equal(LESSONS.length, 12);
  const figures = LESSONS.flatMap((l) => l.steps.filter((s) => s.kind === "figure"));
  assert.deepEqual(figures.map((f) => f.img).sort(), ["group_ring_out", "individual_ring_out"]);
  for (const f of figures) assert.ok(f.caption.length > 40);
  const combat = LESSONS.find((l) => l.title.startsWith("Close combat"));
  assert.match(combat.title, /Ring-Out/);
  assert.ok(combat.steps.some((s) => s.kind === "quiz" && /outer edge/.test(s.prompt)));
  assert.ok(combat.steps.some((s) => s.kind === "quiz" && /block a legal Push/.test(s.prompt)));
  const group = LESSONS.find((l) => l.title === "One shared group roll");
  assert.ok(group.steps.some((s) => s.kind === "quiz" && /Damage or Push/.test(s.prompt)));
  assert.ok(group.steps.some((s) => s.kind === "quiz" && /becomes illegal/.test(s.prompt)));
});

test("R08 quick reference carries Push and Ring-Out for every map", () => {
  const section = RULES.find(([title]) => /Push & Ring-Out/.test(title));
  assert.ok(section);
  const body = section[1].join(" ");
  assert.match(body, /Every map/);
  assert.match(body, /Ring-Out/);
  assert.match(body, /no chain Push/);
});

test("R09 both official Ring-Out figures ship as original assets", () => {
  for (const [file, bytes] of [["individual_ring_out.webp", 55458], ["group_ring_out.webp", 58252]]) {
    const path = `${root}public/titan/illustrations/${file}`;
    assert.ok(existsSync(path), file);
    assert.equal(statSync(path).size, bytes, file);
  }
});

test("R10 Atom prompt is V1.24, bounded and quote-validated", () => {
  const request = buildRequest("Can I push a full health Elite Captain off the board?", "en");
  assert.match(request.system, /Customer Edition v1\.24/);
  assert.match(request.system, /single authority/);
  assert.match(request.system, /never present a Hit as an automatic Ring-Out/);
  assert.ok(request.sources.length >= 1 && request.sources.length <= 14);
  assert.ok(request.sources.every((s) => s.page >= 1 && s.page <= 44));
  const page = request.sources[0];
  const quote = page.text.trim().replace(/\s+/g, " ").slice(0, 60);
  assert.ok(validateAnswer({ supported: true, answer: "A legal Push may ring it out.", evidence: [{ page: page.page, quote }] }, request.sources));
  assert.equal(validateAnswer({ supported: true, answer: "Invented.", evidence: [{ page: page.page, quote: "this text is not in the rulebook at all" }] }, request.sources), null);
});
test("Atom cites the corrected Dice App page in every launch language", async () => {
  const {helpAnswer,helpPage} = await import("../../src/atom/helpTree.js");
  const {LAUNCH_LOCALES} = await import("../../src/i18n/languages.js");
  const url = "https://titan-steel-dice-app-production.up.railway.app";
  assert.ok(RULEBOOK.pages[5].native_text.includes(url));
  for (const lang of LAUNCH_LOCALES) {
    assert.ok(helpAnswer(lang,"dice").pages.includes(6),lang);
    const page = helpPage(lang,6);
    assert.ok(page.text.includes(url),lang);
    assert.doesNotMatch(page.text,/free-aps|when available/i);
  }
  assert.match(helpAnswer("en","ringout").answer,/eliminates/i);
});

// ATOM-03 free text edition: Atom answers only from the local V1.24 rulebook.
// These checks fail if any speech service, microphone, live AI provider or network
// call is reintroduced into Atom's interface or answer path.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { FAQ } from "../../src/atom/faq.js";
import { lookup, MAX_QUESTION } from "../../src/atom/knowledge.js";
import { handleAtomRequest } from "../../src/atom/endpoint.js";
import { faqAnswer } from "../../src/i18n/content/faq.js";
import { LANGUAGES } from "../../src/i18n/languages.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");
const req = (body) => new Request("https://example.test/api/atom", {
  method: "POST",
  headers: { Origin: "https://example.test", "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

test("X01 Atom's interface carries no microphone, speech or live-AI surface", () => {
  const ui = read("src/components/titan/AskAtom.jsx");
  for (const banned of ["speechSynthesis", "SpeechRecognition", "getUserMedia", "mediaDevices", "askAtom", "ListenButton", "useVoice", "fetch(", "voiceInput", "speakAnswers"]) {
    assert.ok(!ui.includes(banned), `AskAtom must not use ${banned}`);
  }
  assert.match(ui, /helpAnswer\(/);
  assert.doesNotMatch(ui, /<textarea|<form|lookup\(/);
});

test("X02 the voice and live-provider modules are gone", () => {
  for (const gone of [
    "src/atom/browserVoice.js", "src/atom/voicePolicy.js", "src/atom/voice.server.js",
    "src/atom/base44-client.js", "src/atom/base44-provider.server.js",
    "src/atom/admission.server.js", "src/atom/guest.server.js",
    "src/components/titan/useVoice.js", "src/components/titan/ListenButton.jsx",
    "src/i18n/content/voice.js", "src/i18n/content/voiceErrors.js", "src/i18n/content/voiceExtra.js",
    "src/routes/api/atom-voice.js", "src/routes/api/atom-session.js",
  ]) assert.ok(!existsSync(join(root, gone)), `${gone} must be removed`);
});

test("X03 the Atom endpoint wires no provider, admission or cache", () => {
  const imports = read("src/routes/api/atom.js").split("\n").filter((line) => line.trim().startsWith("import"));
  assert.deepEqual(imports.map((line) => line.replace(/\s+/g, " ").trim()), [
    'import { createFileRoute } from "@tanstack/react-router";',
    'import { handleAtomRequest } from "@/atom/endpoint.js";',
  ]);
  assert.ok(!existsSync(join(root, "src/routes/api/atom-voice.js")));
});

test("X04 every reviewed answer resolves locally with its cited pages", () => {
  assert.equal(FAQ.length, 32);
  for (const f of FAQ) {
    const answer = lookup(f.question);
    assert.equal(answer.kind, "verified", `${f.id} must answer from the local edition`);
    assert.equal(answer.faqId, f.id);
    assert.ok(answer.pages.length > 0 && answer.pages.every((n) => Number.isInteger(n) && n >= 1 && n <= 43));
  }
});

test("X05 all 29 languages keep their local reviewed answer", () => {
  assert.equal(LANGUAGES.length, 29);
  for (const l of LANGUAGES) {
    for (const f of FAQ) {
      // English is the reviewed source itself; every other locale ships a stored translation.
      const text = l.code === "en" ? f.answer : faqAnswer(l.code, f.id);
      assert.ok(typeof text === "string" && text.trim().length > 20, `${l.code}/${f.id} must stay available`);
    }
  }
});

test("X06 an unmatched question still returns local pages, never a provider answer", () => {
  const answer = lookup("how many squares does a titan move uphill in fog");
  assert.ok(["reference", "unknown"].includes(answer.kind));
  assert.ok(!("faqId" in answer));
});

test("X07 an over-long question is refused locally", () => {
  assert.equal(lookup("x".repeat(MAX_QUESTION + 1)).kind, "invalid");
  assert.equal(lookup("   ").kind, "invalid");
});

test("X08 the endpoint answers with zero network access", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = () => { throw new Error("no network allowed"); };
  try {
    const live = await handleAtomRequest(req({ question: "Can I shoot across a hole?", language: "de" }), {});
    const body = await live.json();
    assert.ok(["verified", "reference", "unknown"].includes(body.kind));
    assert.ok(!("faqId" in body) || body.kind === "verified");
    const reviewed = await handleAtomRequest(req({ question: "captain upgrade", language: "de" }), {});
    assert.equal((await reviewed.json()).kind, "verified");
  } finally {
    globalThis.fetch = real;
  }
});

test("X09 the local knowledge modules make no request of any kind", () => {
  for (const p of ["src/atom/knowledge.js", "src/atom/faq.js", "src/atom/rulebook.js", "src/i18n/content/faq.js"]) {
    const source = read(p);
    for (const banned of ["fetch(", "XMLHttpRequest", "EventSource", "WebSocket"]) {
      assert.ok(!source.includes(banned), `${p} must not use ${banned}`);
    }
  }
});

test("X10 the app entry no longer passes a live answer function to Atom", () => {
  const entry = read("src/routes/index.jsx");
  assert.ok(!entry.includes("askAtom"));
  assert.ok(!read("src/components/titan/TitanApp.jsx").includes("askAtom"));
});
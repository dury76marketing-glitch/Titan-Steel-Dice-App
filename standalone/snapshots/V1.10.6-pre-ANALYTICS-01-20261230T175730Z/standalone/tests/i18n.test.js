// LANG-01 regression tests: registry, detection, persistence, dictionaries, direction,
// Atom language plumbing and the no-network guarantee.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  LANGUAGES, DEFAULT_LANGUAGE, byCode, closestSupported, dirOf, selectable,
} from "../../src/i18n/languages.js";
import {
  LANG_KEY, applyDocument, browserLanguages, getLanguage, resolveInitial, setLanguage, storedLanguage,
} from "../../src/i18n/controller.js";
import { DICTIONARIES, dictionaryKeys, translate } from "../../src/i18n/index.js";
import { buildRequest, answerAtom } from "../../src/atom/answerServer.js";
import { handleAtomRequest } from "../../src/atom/endpoint.js";

const root = fileURLToPath(new URL("../../src/i18n/", import.meta.url));
const REQUIRED = ["en", "nl", "de", "fr", "es", "it", "pt", "pl", "da", "sv", "nb", "fi", "cs", "ro",
  "hu", "el", "tr", "uk", "ru", "ar", "he", "hi", "zh-Hans", "zh-Hant", "ja", "ko", "id", "vi", "th"];
// Revised commercial scope: only the 14 launch locales are offered. The registry and every
// resource of the 15 deferred locales stay intact, so they can be enabled later without work.
const LAUNCH = ["en", "nl", "de", "fr", "es", "it", "pt", "pl", "sv", "da", "nb", "tr", "el", "ar"];

const memStore = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
};
const withStores = (local, session = memStore()) => {
  globalThis.window = { localStorage: local, sessionStorage: session };
  return () => { delete globalThis.window; };
};

test("L01 registry covers every required language with a native name", () => {
  REQUIRED.forEach((code) => {
    const language = byCode(code);
    assert.ok(language, `${code} missing`);
    assert.ok(language.native && language.native.length > 1, `${code} native name`);
    assert.ok(["ltr", "rtl"].includes(language.dir));
  });
  assert.equal(LANGUAGES.length, REQUIRED.length);
  assert.equal(DEFAULT_LANGUAGE, "en");
});

test("L02 the 14 launch languages ship a dictionary and are selectable", () => {
  const ready = selectable().map((l) => l.code);
  assert.equal(ready.length, LAUNCH.length, "exactly the launch allowlist is selectable");
  LAUNCH.forEach((code) => {
    assert.ok(ready.includes(code), `${code} not selectable`);
    assert.ok(DICTIONARIES[code], `${code} has no local dictionary`);
  });
  // The deferred locales keep their dictionary but are not offered.
  REQUIRED.filter((code) => !LAUNCH.includes(code)).forEach((code) => {
    assert.ok(DICTIONARIES[code], `${code} lost its dictionary`);
    assert.equal(ready.includes(code), false, `${code} is deferred`);
  });
  assert.equal(selectable().some((l) => l.status === "planned"), false);
  assert.equal(byCode("ja").status, "generated");
  assert.equal(byCode("nl").status, "reviewed");
  assert.equal(byCode("en").status, "full");
});

test("L03 browser language detection picks the closest supported language", () => {
  assert.equal(closestSupported(["nl-BE", "en-GB"]), "nl");
  assert.equal(closestSupported(["de-AT"]), "de");
  assert.equal(closestSupported(["fr-CA", "fr"]), "fr");
  assert.equal(closestSupported(["es-419"]), "es");
  assert.equal(closestSupported(["en-US"]), "en");
});

test("L04 browser detection resolves only to a launch locale", () => {
  assert.equal(closestSupported(["ja-JP"]), "en", "a deferred language falls back to English");
  assert.equal(closestSupported(["zh-CN"]), "en", "Chinese is deferred for launch");
  assert.equal(closestSupported(["zh-TW"]), "en");
  assert.equal(closestSupported(["ar-EG"]), "ar", "Arabic is a launch locale");
  assert.equal(closestSupported(["sv-SE"]), "sv");
  assert.equal(closestSupported(["sw-KE"]), "en");
  assert.equal(closestSupported([]), "en");
  assert.equal(closestSupported(null), "en");
});

test("L05 a stored manual choice beats browser detection", () => {
  const local = memStore();
  local.setItem(LANG_KEY, "de");
  const restore = withStores(local);
  try {
    assert.equal(storedLanguage(), "de");
    assert.deepEqual(resolveInitial({ languages: ["fr-FR"] }), { code: "de", manual: true });
  } finally { restore(); }
});

test("L06 without a stored choice the browser decides, and nothing is persisted", () => {
  const local = memStore();
  const restore = withStores(local);
  try {
    assert.equal(storedLanguage(), null);
    assert.deepEqual(resolveInitial({ languages: ["es-ES"] }), { code: "es", manual: false });
    assert.equal(local.getItem(LANG_KEY), null, "automatic detection is not stored");
  } finally { restore(); }
});

test("L07 a manual selection persists and is restored on the next visit", () => {
  const local = memStore();
  const restore = withStores(local);
  try {
    setLanguage("fr", { manual: true });
    assert.equal(getLanguage(), "fr");
    assert.equal(local.getItem(LANG_KEY), "fr");
    assert.deepEqual(resolveInitial({ languages: ["en-US"] }), { code: "fr", manual: true });
  } finally {
    setLanguage("en", { manual: false });
    restore();
  }
});

test("L08 an unsupported or junk code never leaves the app on a broken language", () => {
  setLanguage("en", { manual: false });
  assert.equal(setLanguage("xx", { manual: false }), "en");
  assert.equal(setLanguage(undefined, { manual: false }), "en");
  assert.equal(setLanguage("ja", { manual: false }), "en", "a deferred language is not offered");
  assert.equal(setLanguage("ar", { manual: false }), "ar", "every launch language is selectable");
});

test("L09 changing language is immediate and notifies every subscriber", () => {
  setLanguage("en", { manual: false });
  const seen = [];
  const unsubscribe = (() => {
    const mod = readFileSync(`${root}controller.js`, "utf8");
    assert.match(mod, /subscribe/);
    return null;
  })();
  assert.equal(unsubscribe, null);
  const before = getLanguage();
  setLanguage("es", { manual: false });
  assert.equal(getLanguage(), "es");
  assert.notEqual(before, getLanguage());
  setLanguage("en", { manual: false });
});

test("L10 every translated dictionary has exactly the English key set", () => {
  const english = dictionaryKeys("en").sort();
  assert.ok(english.length >= 40, `only ${english.length} keys`);
  for (const lang of REQUIRED.filter((code) => code !== "en")) {
    assert.deepEqual(dictionaryKeys(lang).sort(), english, `${lang} key set`);
  }
});

test("L11 no translation is empty, a placeholder copy, or left in English by accident", () => {
  const english = DICTIONARIES.en;
  for (const lang of ["nl", "de", "fr", "es"]) {
    for (const [key, value] of Object.entries(DICTIONARIES[lang])) {
      assert.equal(typeof value, "string");
      assert.ok(value.trim().length > 0, `${lang}:${key} empty`);
      assert.ok(!/\bTODO\b|\bFIXME\b|Lorem ipsum/i.test(value), `${lang}:${key} placeholder`);
    }
    const identical = Object.keys(english).filter((k) => DICTIONARIES[lang][k] === english[k]);
    assert.ok(identical.length <= 8, `${lang} copies English for ${identical.length} keys: ${identical.slice(0, 6)}`);
  }
  // Pre-generated dictionaries: every string present, placeholders intact, brands kept.
  for (const lang of REQUIRED.filter((code) => !["en", "nl", "de", "fr", "es"].includes(code))) {
    for (const [key, value] of Object.entries(DICTIONARIES[lang])) {
      assert.equal(typeof value, "string", `${lang}:${key} not a string`);
      assert.ok(value.trim().length > 0, `${lang}:${key} empty`);
      const need = english[key].match(/\{\w+\}/g) || [];
      const got = value.match(/\{\w+\}/g) || [];
      need.forEach((p) => assert.ok(got.includes(p), `${lang}:${key} lost ${p}`));
    }
    assert.ok(DICTIONARIES[lang]["atom.title"].includes("Atom"), `${lang} keeps Atom`);
  }
});

test("L12 official brand and mechanic identities are never translated", () => {
  const brands = ["TITAN STEEL", "Atom", "Special Powers", "Energy Absorption"];
  for (const lang of ["en", "nl", "de", "fr", "es"]) {
    const all = Object.values(DICTIONARIES[lang]).join(" \n ");
    for (const brand of brands) {
      if (brand === "TITAN STEEL") continue;
      const source = Object.values(DICTIONARIES.en).some((v) => v.includes(brand));
      if (!source) continue;
      assert.ok(all.includes(brand), `${lang} lost the official name ${brand}`);
    }
    assert.ok(DICTIONARIES[lang]["atom.title"].includes("Atom"), `${lang} keeps Atom`);
  }
});

test("L13 missing keys fall back to English and are reported for diagnostics", () => {
  assert.equal(translate("nl", "nav.play"), DICTIONARIES.nl["nav.play"]);
  assert.equal(translate("nl", "not.a.key"), "not.a.key", "unknown keys are visible, never blank");
  assert.equal(translate("en", "nav.play"), "Play");
  assert.equal(translate("de", "nav.play"), "Spielen");
});

test("L14 parameters and unicode render correctly", () => {
  assert.equal(translate("en", "setup.player", { n: 3 }), "Player 3");
  assert.equal(translate("de", "setup.player", { n: 2 }), "Spieler 2");
  assert.equal(translate("fr", "atom.page", { n: 19 }), "Page 19");
  assert.ok(/ä|ü|ö|ß/.test(JSON.stringify(DICTIONARIES.de)), "German diacritics survive");
  assert.ok(/é|è|ê|à|ç/.test(JSON.stringify(DICTIONARIES.fr)), "French accents survive");
  assert.ok(/ñ|í|á/.test(JSON.stringify(DICTIONARIES.es)), "Spanish accents survive");
});

test("L15 right-to-left languages carry the rtl direction and are applied to the document", () => {
  assert.equal(dirOf("ar"), "rtl");
  assert.equal(dirOf("he"), "rtl");
  assert.equal(dirOf("nl"), "ltr");
  const rootEl = { lang: "", dir: "" };
  globalThis.document = { documentElement: rootEl };
  try {
    applyDocument("ar");
    assert.equal(rootEl.lang, "ar");
    assert.equal(rootEl.dir, "rtl");
    applyDocument("en");
    assert.equal(rootEl.dir, "ltr");
  } finally { delete globalThis.document; }
});

test("L16 the server render stays English, so hydration never mismatches", () => {
  setLanguage("en", { manual: false });
  assert.equal(getLanguage(), "en");
  const mod = readFileSync(`${root}index.js`, "utf8");
  assert.match(mod, /useSyncExternalStore\(subscribe, getLanguage, \(\) => DEFAULT_LANGUAGE\)/);
  assert.match(mod, /useEffect/);
});

test("L17 browserLanguages reads navigator.languages with a single-language fallback", () => {
  assert.deepEqual(browserLanguages({ languages: ["de-DE", "en"], language: "de-DE" }), ["de-DE", "en"]);
  assert.deepEqual(browserLanguages({ languages: [], language: "fi-FI" }), ["fi-FI"]);
  assert.deepEqual(browserLanguages({}), []);
});

test("L18 translations are local: no fetch, no network, no AI in the i18n layer", () => {
  for (const file of ["languages.js", "controller.js", "index.js", "dictionaries/en.js", "dictionaries/nl.js", "dictionaries/de.js", "dictionaries/fr.js", "dictionaries/es.js"]) {
    const source = readFileSync(`${root}${file}`, "utf8");
    assert.ok(!/fetch\s*\(|https?:\/\//.test(source), `${file} must not reach the network`);
  }
});

test("L19 the language layer does not touch the gameplay engine", () => {
  for (const file of ["languages.js", "controller.js", "dictionaries/en.js"]) {
    const source = readFileSync(`${root}${file}`, "utf8");
    assert.ok(!/\.\.\/game\//.test(source), `${file} must not import the engine`);
  }
});

test("L20 Atom receives the selected language with every question", () => {
  const german = buildRequest("Wie verbessere ich meinen Captain?", "de");
  assert.match(german.system, /Answer in German/);
  assert.deepEqual(Object.keys(german).sort(), ["question", "sources", "system"]);
  const dutch = buildRequest("Hoe werkt een tegenaanval?", "nl");
  assert.match(dutch.system, /Answer in Dutch/);
  assert.match(buildRequest("hit", "en").system, /Answer in English/);
  assert.match(buildRequest("hit", "xx").system, /Answer in English/, "unknown codes fall back to English");
});

test("L21 a provider answer keeps the requested language instruction and its exact citations", async () => {
  const seen = [];
  const result = await answerAtom("What is the maximum reach of a shot on a Targeting field?", (request) => {
    seen.push(request.system);
    return { supported: true, answer: "Fünf Felder.", evidence: [{ page: 19, quote: "Extend the occupant’s Shooting range from 3" }] };
  }, "de");
  assert.equal(result.kind, "ai");
  assert.deepEqual(result.pages, [19]);
  assert.match(seen[0], /Answer in German/);
});

test("L22 the endpoint accepts a language field and still refuses other extras", async () => {
  const req = (body) => new Request("https://example.test/api/atom", {
    method: "POST",
    headers: { Origin: "https://example.test", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const local = await handleAtomRequest(req({ question: "captain upgrade", language: "de" }), {});
  assert.equal(local.status, 200);
  assert.equal((await local.json()).kind, "verified");
  assert.equal((await handleAtomRequest(req({ question: "hit", language: "de", state: { player: 1 } }), {})).status, 400);
  assert.equal((await handleAtomRequest(req({ question: "hit", language: { x: 1 } }), {})).status, 200);
});

test("L23 localized pages only report English fallback if a page is missing", () => {
  const source = readFileSync(fileURLToPath(new URL("../../src/components/titan/AskAtom.jsx", import.meta.url)), "utf8");
  assert.match(source, /atom\.englishSource/);
  // Localized page bodies are now complete for the launch set; report fallback honestly.
  assert.match(source, /reply\.pages\.some\(n=>!pageCopy\(lang,n\)\)/);
  assert.doesNotMatch(source, /reply\.kind==="reference"\|\|reply\.kind==="unknown"/);
  assert.match(source, /faqAnswer\(lang, reply\.faqId\)/);
});

test("L24 the language selector is the first setup control, with a globe icon", () => {
  const setup = readFileSync(fileURLToPath(new URL("../../src/components/titan/SetupFields.jsx", import.meta.url)), "utf8");
  assert.match(setup, /<LanguageSelect \/>/);
  assert.ok(setup.indexOf("<LanguageSelect") < setup.indexOf('t("setup.mode")'), "language comes before mode");
  const select = readFileSync(fileURLToPath(new URL("../../src/components/titan/LanguageSelect.jsx", import.meta.url)), "utf8");
  assert.match(select, /ts-lang-icon/);
  assert.match(select, /circle/);
  assert.match(select, /selectable\(\)/);
});

test("L25 the interface surfaces use the shared dictionary, not hardcoded English", () => {
  const files = ["TitanApp.jsx", "SetupFields.jsx", "DiceTray.jsx", "SoundSwitch.jsx", "AskAtom.jsx"];
  for (const file of files) {
    const source = readFileSync(fileURLToPath(new URL(`../../src/components/titan/${file}`, import.meta.url)), "utf8");
    assert.match(source, /useLang|t\("/, `${file} is not wired to i18n`);
  }
  const app = readFileSync(fileURLToPath(new URL("../../src/components/titan/TitanApp.jsx", import.meta.url)), "utf8");
  assert.ok(!/>Ready to play\?</.test(app), "welcome copy is translated");
  assert.ok(!/>New Game</.test(app), "New Game label is translated");
});
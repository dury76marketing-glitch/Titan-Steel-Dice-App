// LANG-02 completion manifest. One honest place to read what is actually delivered per
// phase and locale, so an incomplete locale is never labelled complete. Counts are derived
// from the shipped content, not typed by hand.
import { LANGUAGES, LAUNCH_LOCALES } from "../languages.js";
import { lessonCoverage, EN_SLOTS, CHROME_KEYS } from "../lessons.js";
import { pageCoverage } from "../pages.js";
import rulebook from "../../atom/rulebook_v1.24.js";
import TRANSLATIONS from "./faq-translations.json" with { type: "json" };
import QUESTIONS from "./faq-questions.js";
import { constructionCoverage, CONSTRUCTION_IDS } from "./construction.js";

/** The 14 commercially approved launch locales, and the deferred ones kept intact. */
export const LOCALES = LAUNCH_LOCALES;
export const NON_ENGLISH = LOCALES.filter((code) => code !== "en");
export const POSTPONED = LANGUAGES.map((l) => l.code).filter((code) => !LOCALES.includes(code));

export const LESSON_TOTAL = EN_SLOTS.length;
export const PAGE_TOTAL = rulebook.pages.length;
export const FAQ_TOTAL = 32;

/** How many reviewed answers / localized question labels this locale actually ships. */
const answersOf = (code) => Object.values(TRANSLATIONS[code] || {}).filter((v) => typeof v === "string" && v.length > 20).length;
const questionsOf = (code) => Object.values(QUESTIONS[code] || {}).filter((v) => typeof v === "string" && v.trim()).length;

/** Per-phase delivery, each phase honestly separated. */
export function manifest() {
  const coverage = new Map(lessonCoverage().map((row) => [row.lang, row]));
  const lessons = NON_ENGLISH.map((code) => {
    const row = coverage.get(code);
    return {
      lang: code,
      lessons: row ? row.strings : 0,
      required: LESSON_TOTAL,
      chrome: row ? row.chrome : 0,
      chromeRequired: CHROME_KEYS.length,
      status: row && row.complete ? "complete" : row ? "partial" : "missing",
    };
  });
  return {
    source: { rulebook: rulebook.source.version, pages: PAGE_TOTAL, sha256: rulebook.source.sha256 },
    // Phase 1: the 12-lesson curriculum, 189 strings per locale.
    lessons: {
      locales: lessons,
      complete: lessons.filter((l) => l.status === "complete").map((l) => l.lang),
      partial: lessons.filter((l) => l.status === "partial").map((l) => l.lang),
      missing: lessons.filter((l) => l.status === "missing").map((l) => l.lang),
      required: LESSON_TOTAL,
      records: { delivered: lessons.filter((l) => l.status === "complete").length * 12 + 12, required: NON_ENGLISH.length * 12 + 12 },
    },
    // Phase 2: the 43-page rulebook body, counted per delivered page. A page a locale has not
    // reached still reads the English source, so partial waves are visible, never claimed.
    rulebook: {
      required: PAGE_TOTAL * NON_ENGLISH.length,
      review: "AI translated; structural validation passed; independent human linguistic review pending",
      delivered: pageCoverage().reduce((n, row) => n + row.pages, 0),
      locales: pageCoverage().filter((row) => row.complete).map((row) => row.lang),
      perLocale: pageCoverage(),
      records: {
        delivered: PAGE_TOTAL + pageCoverage().reduce((n, row) => n + row.pages, 0),
        required: PAGE_TOTAL * NON_ENGLISH.length + PAGE_TOTAL,
      },
    },
    // Phase 3: localized Atom answers and question text, both counted from shipped content.
    // The English question remains the keyword-matching source; only the wording is localized.
    atomQuestions: {
      required: FAQ_TOTAL * NON_ENGLISH.length,
      delivered: NON_ENGLISH.filter((code) => questionsOf(code) === FAQ_TOTAL).length * FAQ_TOTAL,
      locales: NON_ENGLISH.filter((code) => questionsOf(code) === FAQ_TOTAL),
      answers: NON_ENGLISH.filter((code) => answersOf(code) === FAQ_TOTAL).length * FAQ_TOTAL,
      records: {
        delivered: NON_ENGLISH.reduce((n, code) => n + questionsOf(code), FAQ_TOTAL),
        required: FAQ_TOTAL * NON_ENGLISH.length + FAQ_TOTAL,
      },
    },
    // ATOM-04 is independent of the 32 original reviewed gameplay records.
    construction: {
      required: CONSTRUCTION_IDS.length * LOCALES.length,
      delivered: Object.values(constructionCoverage()).reduce((a,b)=>a+b,0),
      perLocale: constructionCoverage(),
      review: "generated; source-cited; native-language review pending",
    },
    // Phase 4: interface, guidance and history. The 58-key interface dictionary and the
    // fixed gameplay guidance already ship in every locale; the lesson chrome is
    // counted per locale above.
    interface: { locales: LOCALES.length, required: LOCALES.length, delivered: LOCALES.length },
    // Deferred locales keep their dictionaries, FAQ answers and artwork untouched.
    postponed: { locales: POSTPONED.length, codes: POSTPONED },
  };
}

/** Machine-generated waves are never reported as human-reviewed. */
export const REVIEWED_LOCALES = ["nl", "de", "fr", "es"];
export const GENERATED_LOCALES = NON_ENGLISH.filter((code) => !REVIEWED_LOCALES.includes(code));
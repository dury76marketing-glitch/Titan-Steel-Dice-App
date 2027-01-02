// Local retrieval over the single active V1.24 corpus plus its page-cited amendments.
import { RULEBOOK, RULE_AMENDMENTS, CROSS_REFERENCE_PAGES, RULEBOOK_VERSION } from "./rulebook.js";
import { FAQ } from "./faq.js";
import { faqQuestion, faqAnswer } from "../i18n/content/faq.js";
import { constructionItems, constructionItem } from "../i18n/content/construction.js";
import { searchCopy as pageCopy } from "../i18n/pages.js";
import { atomMessage } from "../i18n/content/atom-messages.js";
export const MAX_QUESTION = 500;
export const RULEBOOK_IN_USE = RULEBOOK_VERSION;
export const normalize = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const STOP = new Set("a an and are as at be can could do does for from how i in into is it me my of on or our please should so the their them then this to up use what when where which who why will with would you your".split(" "));
const words = (s) => normalize(s).split(" ").filter((w) => w.length > 1 && !STOP.has(w));
const lex = (s) => new Set(words(s));
const INDEX = RULEBOOK.pages.map((p) => ({ ...p, terms: lex(p.text), titleTerms: lex(p.title) }));
const DF = new Map();
for (const p of INDEX) for (const w of p.terms) DF.set(w, (DF.get(w) || 0) + 1);
const weight = (w) => Math.log(1 + RULEBOOK.pages.length / (DF.get(w) || RULEBOOK.pages.length));
const AMEND_INDEX = RULE_AMENDMENTS.map((r) => ({ ...r, terms: lex(r.summary) }));

export function exactFAQ(question, locale = "en") {
  const key = normalize(question);
  return FAQ.find((f) => [f.question, ...f.aliases, faqQuestion(locale, f.id)].some((x) => x && normalize(x) === key)) ?? null;
}

// A unique exact question/alias is authoritative. For phrased questions permit only a
// unique whole-phrase, multiword construction alias; never guess across competing topics.
function constructionFAQ(question, locale) {
  const key = normalize(question);
  const local = constructionItems(locale);
  const candidates = [...local, ...(locale === "en" ? [] : constructionItems("en"))];
  const exact = candidates.filter(f => [f.question, ...f.aliases].some(x => normalize(x) === key));
  const distinct = new Set(exact.map(f => f.id));
  if (distinct.size === 1) return constructionItem(locale, exact[0].id);
  if (distinct.size > 1) return null;
  const hits = candidates.filter(f => f.aliases.some(a => {
    const phrase = normalize(a);
    return phrase.includes(" ") && phrase.length >= 8 && (" " + key + " ").includes(" " + phrase + " ");
  }));
  return new Set(hits.map(f => f.id)).size === 1 ? constructionItem(locale, hits[0].id) : null;
}

export function searchPages(question, limit = 6, locale = "en") {
  const tokens = [...lex(question)];
  if (!tokens.length) return [];
  const localIndex = locale === "en" ? INDEX : INDEX.map(p => {
    const copy = pageCopy(locale,p.page);
    return copy ? {...p, terms: new Set([...p.terms,...lex(copy.text)]), titleTerms: new Set([...p.titleTerms,...lex(copy.title)])} : p;
  });
  const ranked = localIndex.slice(1).map((p) => ({
    p,
    score: tokens.reduce((sum, w) => sum + (p.terms.has(w) ? weight(w) : 0) + (p.titleTerms.has(w) ? 2 * weight(w) : 0), 0),
    hits: tokens.filter((w) => p.terms.has(w)).length,
  }));
  const hits = ranked.filter((x) => x.hits > 0).sort((a, b) => b.score - a.score || a.p.page - b.p.page);
  // Amendment matches pull their own source pages in, then the combat cross-references.
  const extra = AMEND_INDEX.filter((r) => tokens.filter((w) => r.terms.has(w)).length >= 2).flatMap((r) => r.pages);
  const picked = [];
  for (const page of [...hits.map((h) => h.p.page), ...extra]) {
    if (picked.includes(page)) continue;
    picked.push(page);
    if (picked.length >= limit) break;
  }
  return picked.map((n) => RULEBOOK.pages.find((p) => p.page === n)).filter(Boolean).map((p) => ({ page: p.page, title: p.title, text: p.text }));
}

// Pages to attach as cross-references for a hit set, keeping the prompt bounded.
export function crossReferences(pages) {
  const extra = CROSS_REFERENCE_PAGES.filter((n) => pages.includes(n) || (pages.includes(18) && n >= 17 && n <= 20));
  return [...new Set(extra)].slice(0, 6);
}

export function lookup(question, locale = "en") {
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION) return { kind: "invalid", answer: atomMessage(locale, "invalid"), pages: [] };
  const faq = exactFAQ(question, locale);
  if (faq) return { kind: "verified", faqId: faq.id, answer: faqAnswer(locale,faq.id) || faq.answer, pages: faq.pages };
  const construction = constructionFAQ(question, locale);
  if (construction) return {kind:"verified", faqId: construction.id, answer: construction.answer, pages: construction.pages};
  const relevant = searchPages(question, 3, locale);
  if (!relevant.length) return { kind: "unknown", answer: atomMessage(locale, "unknown"), pages: [] };
  return { kind: "reference", answer: atomMessage(locale, "reference"), pages: relevant.map((p) => p.page) };
}
export const pageByNumber = (n) => RULEBOOK.pages.find((p) => p.page === n);
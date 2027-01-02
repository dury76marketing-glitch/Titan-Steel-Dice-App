// LANG-02 phase 2: localized rulebook page bodies.
// The English V1.24 corpus in src/atom/rulebook_v1.24.js stays the single authority and the
// source Atom cites. A locale module supplies a title and body per page number and nothing
// else: page order, page ids and the English source are never translated or reordered.
// A page a locale has not reached falls back to the English body, never to a blank.
import { RULEBOOK } from "../atom/rulebook.js";
import content from "./content/pages/index.js";

const EN_PAGES = RULEBOOK.pages;

/** Localized title and body for one page, or null so the caller keeps English. */
export function searchCopy(locale, number) {
  const entry = content[locale]?.pages?.[number];
  if (!entry) return null;
  const text = typeof entry.text === "string" ? entry.text.trim() : "";
  if (!text) return null;
  return { title: (typeof entry.title === "string" && entry.title.trim()) || null, text };
}

/** The page as this locale reads it: localized title and body, English where it has none. */
export function pageFor(locale, number) {
  const source = EN_PAGES.find((p) => p.page === number);
  if (!source) return null;
  const copy = pageCopy(locale, number);
  return { ...source, title: copy?.title || searchCopy(locale,number)?.title || source.title, text: copy?.text || source.text };
}

/** Honest per-locale page coverage: delivered page bodies over the 44 required. */
export function pageCoverage() {
  return Object.entries(content).map(([lang, entry]) => {
    const filled = EN_PAGES.filter((p) => {
      if (!pageCopy(lang,p.page)) return false;
      const text = entry?.pages?.[p.page]?.text;
      return typeof text === "string" && text.trim();
    }).length;
    return { lang, pages: filled, required: EN_PAGES.length, complete: filled === EN_PAGES.length };
  });
}
// Previous translations still supply search terms. Cite the revised English
// source on materially changed pages until their translations are reviewed.
export function pageCopy(locale,number){
  if([2,3,4,5,6,7,9,40,44].includes(Number(number)))return null;
  return searchCopy(locale,number);
}

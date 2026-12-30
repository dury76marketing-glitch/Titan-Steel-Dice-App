// ATOM-04: customer-facing construction guidance, not internal production specifications.
// Text based on Customer Edition 1.24 pp. 3, 5–8; digital mode describes existing app behavior.
import DATA from "./construction.json" with { type: "json" };
const refs = Object.freeze({ print:[6], tiles:[6], grid:[8], fold:[5], markers:[5], track:[7], equipment:[3,5,6], digital:[3,5,7] });
export const CONSTRUCTION_IDS = Object.freeze(Object.keys(refs).map(id => "build-" + id));
export const constructionLocales = Object.freeze(Object.keys(DATA));
const localeData = locale => Object.hasOwn(DATA,locale) ? DATA[locale] : DATA.en;
export const constructionLabel = (locale) => localeData(locale).label;
export function constructionItem(locale, id) {
  const key = String(id).replace(/^build-/, "");
  if (!Object.hasOwn(refs, key)) return null;
  const entry = localeData(locale).items[key];
  return { ...entry, id: "build-" + key, pages: [...refs[key]] };
}
export function constructionItems(locale) {
  return CONSTRUCTION_IDS.map(id => constructionItem(locale, id));
}
export const constructionCoverage = () => Object.fromEntries(constructionLocales.map(code => [code,
  CONSTRUCTION_IDS.filter(id => {
    const x = DATA[code].items[id.slice(6)];
    return x?.question?.trim() && x?.answer?.trim() && x?.aliases?.length;
  }).length]));
export const constructionIllustration = (n) => [5,6,7,8].includes(n) ? `titan/illustrations/build_page_${String(n).padStart(2,"0")}.webp` : null;

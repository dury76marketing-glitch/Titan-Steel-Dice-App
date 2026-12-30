// LANG-01 public i18n entry: dictionaries, t(), and the React binding.
// The server always renders English, and the browser applies the stored or detected
// language after hydration, so the markup never mismatches.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_LANGUAGE, byCode } from "./languages.js";
import {
  applyDocument, dirOfLanguage, getLanguage, resolveInitial, setLanguage, subscribe,
} from "./controller.js";
import en from "./dictionaries/en.js";
import nl from "./dictionaries/nl.js";
import de from "./dictionaries/de.js";
import fr from "./dictionaries/fr.js";
import es from "./dictionaries/es.js";
import it from "./dictionaries/it.js";
import pt from "./dictionaries/pt.js";
import pl from "./dictionaries/pl.js";
import da from "./dictionaries/da.js";
import sv from "./dictionaries/sv.js";
import nb from "./dictionaries/nb.js";
import fi from "./dictionaries/fi.js";
import cs from "./dictionaries/cs.js";
import ro from "./dictionaries/ro.js";
import hu from "./dictionaries/hu.js";
import el from "./dictionaries/el.js";
import tr from "./dictionaries/tr.js";
import uk from "./dictionaries/uk.js";
import ru from "./dictionaries/ru.js";
import ar from "./dictionaries/ar.js";
import he from "./dictionaries/he.js";
import hi from "./dictionaries/hi.js";
import id from "./dictionaries/id.js";
import vi from "./dictionaries/vi.js";
import th from "./dictionaries/th.js";
import ja from "./dictionaries/ja.js";
import ko from "./dictionaries/ko.js";
import zhHans from "./dictionaries/zh-Hans.js";
import zhHant from "./dictionaries/zh-Hant.js";

export const DICTIONARIES = {
  en, nl, de, fr, es, it, pt, pl, da, sv, nb, fi, cs, ro, hu, el, tr, uk, ru,
  ar, he, hi, id, vi, th, ja, ko, "zh-Hans": zhHans, "zh-Hant": zhHant,
};

const missing = new Set();

export function translate(lang, key, params) {
  const dict = DICTIONARIES[lang] || DICTIONARIES[DEFAULT_LANGUAGE];
  let text = dict[key];
  if (text === undefined) {
    if (lang !== DEFAULT_LANGUAGE) missing.add(`${lang}:${key}`);
    text = DICTIONARIES[DEFAULT_LANGUAGE][key];
  }
  if (text === undefined) return key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name) => (params[name] ?? whole));
}

/** Translate with the current language, outside React. */
export const t = (key, params) => translate(getLanguage(), key, params);

export const formatNumber = (value, lang = getLanguage()) => {
  try { return new Intl.NumberFormat(lang).format(value); } catch { return String(value); }
};

/** Diagnostics: keys a translated dictionary is missing. Empty means complete. */
export const missingKeys = () => [...missing];
export const dictionaryKeys = (lang) => Object.keys(DICTIONARIES[lang] || {});

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLanguage, () => DEFAULT_LANGUAGE);

  useEffect(() => {
    const resolved = resolveInitial();
    setLanguage(resolved.code, { manual: resolved.manual });
    applyDocument();
    return subscribe(() => applyDocument());
  }, []);

  const change = useCallback((code) => {
    setLanguage(code, { manual: true });
    applyDocument(code);
  }, []);

  const tr = useCallback((key, params) => translate(lang, key, params), [lang]);
  return { lang, dir: dirOfLanguage(), language: byCode(lang), t: tr, setLanguage: change };
}
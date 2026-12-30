// LANG-01 language registry. `status` is the honest capability state:
// "full" = every user-facing string in this build is translated and verified;
// "reviewed" = the whole interface dictionary, hand-checked, while rulebook text,
//   lessons and Atom's source excerpts are still the English edition;
// "generated" = the interface dictionary was pre-generated locally and is not yet
//   human-reviewed, so the selector marks it as machine translated.
// Every language ships a local dictionary: no runtime translation requests.
// `speech` is false everywhere: ATOM-03 ships Atom as text only, with no speech service.
export const DEFAULT_LANGUAGE = "en";

export const LANGUAGES = [
  { code: "en", native: "English", english: "English", dir: "ltr", status: "full", speech: false },
  { code: "nl", native: "Nederlands", english: "Dutch", dir: "ltr", status: "reviewed", speech: false },
  { code: "de", native: "Deutsch", english: "German", dir: "ltr", status: "reviewed", speech: false },
  { code: "fr", native: "Français", english: "French", dir: "ltr", status: "reviewed", speech: false },
  { code: "es", native: "Español", english: "Spanish", dir: "ltr", status: "reviewed", speech: false },
  { code: "it", native: "Italiano", english: "Italian", dir: "ltr", status: "generated", speech: false },
  { code: "pt", native: "Português", english: "Portuguese", dir: "ltr", status: "generated", speech: false },
  { code: "pl", native: "Polski", english: "Polish", dir: "ltr", status: "generated", speech: false },
  { code: "da", native: "Dansk", english: "Danish", dir: "ltr", status: "generated", speech: false },
  { code: "sv", native: "Svenska", english: "Swedish", dir: "ltr", status: "generated", speech: false },
  { code: "nb", native: "Norsk", english: "Norwegian", dir: "ltr", status: "generated", speech: false },
  { code: "fi", native: "Suomi", english: "Finnish", dir: "ltr", status: "generated", speech: false },
  { code: "cs", native: "Čeština", english: "Czech", dir: "ltr", status: "generated", speech: false },
  { code: "ro", native: "Română", english: "Romanian", dir: "ltr", status: "generated", speech: false },
  { code: "hu", native: "Magyar", english: "Hungarian", dir: "ltr", status: "generated", speech: false },
  { code: "el", native: "Ελληνικά", english: "Greek", dir: "ltr", status: "generated", speech: false },
  { code: "tr", native: "Türkçe", english: "Turkish", dir: "ltr", status: "generated", speech: false },
  { code: "uk", native: "Українська", english: "Ukrainian", dir: "ltr", status: "generated", speech: false },
  { code: "ru", native: "Русский", english: "Russian", dir: "ltr", status: "generated", speech: false },
  { code: "ar", native: "العربية", english: "Arabic", dir: "rtl", status: "generated", speech: false },
  { code: "he", native: "עברית", english: "Hebrew", dir: "rtl", status: "generated", speech: false },
  { code: "hi", native: "हिन्दी", english: "Hindi", dir: "ltr", status: "generated", speech: false },
  { code: "zh-Hans", native: "简体中文", english: "Chinese (Simplified)", dir: "ltr", status: "generated", speech: false },
  { code: "zh-Hant", native: "繁體中文", english: "Chinese (Traditional)", dir: "ltr", status: "generated", speech: false },
  { code: "ja", native: "日本語", english: "Japanese", dir: "ltr", status: "generated", speech: false },
  { code: "ko", native: "한국어", english: "Korean", dir: "ltr", status: "generated", speech: false },
  { code: "id", native: "Bahasa Indonesia", english: "Indonesian", dir: "ltr", status: "generated", speech: false },
  { code: "vi", native: "Tiếng Việt", english: "Vietnamese", dir: "ltr", status: "generated", speech: false },
  { code: "th", native: "ไทย", english: "Thai", dir: "ltr", status: "generated", speech: false },
];

export const byCode = (code) => LANGUAGES.find((l) => l.code === code) || null;
export const withStatus = (...states) => LANGUAGES.filter((l) => states.includes(l.status));

/**
 * Release allowlist: the 14 commercially approved launch locales. The full registry keeps
 * every deferred locale and all of its resources, so enabling one later is a one-line data
 * change, but the selector and every resolution path only offer the allowlist.
 */
export const LAUNCH_LOCALES = ["en", "nl", "de", "fr", "es", "it", "pt", "pl", "sv", "da", "nb", "tr", "el", "ar"];
export const isLaunch = (code) => LAUNCH_LOCALES.includes(code);

export const selectable = () => withStatus("full", "reviewed", "generated").filter((l) => isLaunch(l.code));
export const dirOf = (code) => byCode(code)?.dir || "ltr";

/** Chinese regions pick their own script instead of the first Chinese dictionary. */
function chineseScript(tag) {
  if (!tag.startsWith("zh")) return null;
  if (/-(tw|hk|mo)$/.test(tag)) return "zh-Hant";
  if (/-(cn|sg|my)$/.test(tag)) return "zh-Hans";
  return null;
}

/** Exact code, then base language, then the default. Never guesses across families. */
export function closestSupported(candidates) {
  const list = (Array.isArray(candidates) ? candidates : [candidates]).filter(Boolean);
  const usable = selectable();
  for (const raw of list) {
    const tag = String(raw).toLowerCase();
    const exact = usable.find((l) => l.code.toLowerCase() === tag);
    if (exact) return exact.code;
    const script = chineseScript(tag);
    if (script && isLaunch(script)) return script;
    const base = tag.split("-")[0];
    const family = usable.find((l) => l.code.toLowerCase().split("-")[0] === base);
    if (family) return family.code;
  }
  return DEFAULT_LANGUAGE;
}
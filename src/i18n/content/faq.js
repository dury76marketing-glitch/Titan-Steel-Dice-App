// Fixed, locally stored translations of the reviewed V1.24 rule answers.
// Generated once into faq-translations.json; nothing is translated at runtime and
// no AI credits are spent showing a saved answer.
import DATA from "./faq-translations.json" with { type: "json" };
import QUESTIONS from "./faq-questions.js";

export const FAQ_LOCALES = Object.keys(DATA);

/** Translated answer for a reviewed FAQ id, or null so the caller keeps English. */
export const faqAnswer = (locale, id) => {
  const value = DATA[locale]?.[id];
  return typeof value === "string" && value.length > 20 ? value : null;
};

/** Localized question text for a reviewed FAQ id, or null so the caller keeps English. */
export const faqQuestion = (locale, id) => {
  const value = QUESTIONS[locale]?.[id];
  return typeof value === "string" && value.trim() ? value : null;
};
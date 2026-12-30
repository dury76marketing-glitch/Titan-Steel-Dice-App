// LANG-02 lesson localization. The curriculum in src/game/learn.js stays the single
// authoritative English source: identifiers, step order, correct answer indexes, dice
// faces, setup drafts and citations are never translated or reordered. A locale module
// only supplies the same strings in the same frozen order, and any gap falls back to
// English instead of rendering an empty prompt.
import { LEVELS } from "../game/learn.js";
import content from "./content/lessons/index.js";

/** Every player-facing lesson string, in the frozen order the locale modules follow. */
export function lessonSlots() {
  const out = [];
  for (const level of LEVELS) {
    out.push(level.title, level.range, level.unlock);
    for (const lesson of level.lessons) {
      out.push(lesson.title);
      for (const step of lesson.steps) {
        out.push(step.prompt);
        if (step.kind === "quiz") {
          step.options.forEach((option) => out.push(option));
          out.push(step.why);
        }
        if (step.kind === "figure") out.push(step.caption);
      }
    }
  }
  return out;
}

export const EN_SLOTS = lessonSlots();

/** The lesson chrome around the curriculum, keyed so a locale can fill it in any order. */
export const CHROME_KEYS = [
  "learn.title", "learn.sub", "learn.level", "learn.locked", "learn.lessons", "learn.progress",
  "learn.restart", "learn.continue", "learn.next", "learn.finish", "learn.doneTitle", "learn.doneText",
  "learn.expert", "learn.review", "learn.completeTitle", "learn.completeText", "learn.step",
  "learn.rolling", "learn.rollingNote", "learn.wrong", "learn.followFirst", "learn.settings",
];

const chromeOf = (lang) => content[lang]?.chrome || {};

/** A translated lesson string, or the English source when this locale has not reached it. */
const pick = (translated, i) => {
  const value = translated?.[i];
  return typeof value === "string" && value.trim() ? value : EN_SLOTS[i];
};

/**
 * The curriculum as this locale reads it. Identifiers, order, `correct`, `type`, `die`,
 * `face`, `setup`, `seed` and images are passed through untouched.
 */
export function localizeLessons(lang) {
  const translated = content[lang]?.lessons || null;
  let i = 0;
  return LEVELS.map((level) => ({
    ...level,
    title: pick(translated, i++),
    range: pick(translated, i++),
    unlock: pick(translated, i++),
    lessons: level.lessons.map((lesson) => ({
      ...lesson,
      title: pick(translated, i++),
      steps: lesson.steps.map((step) => {
        const next = { ...step, prompt: pick(translated, i++) };
        if (step.kind === "quiz") {
          next.options = step.options.map(() => pick(translated, i++));
          next.why = pick(translated, i++);
        }
        if (step.kind === "figure") next.caption = pick(translated, i++);
        return next;
      }),
    })),
  }));
}

export const lessonsFor = (lang) => localizeLessons(lang).flatMap((level, i) =>
  level.lessons.map((lesson, j) => ({ ...lesson, level: i, number: j })));

/** Chrome string for this locale, with the English source as the documented fallback. */
export function learnText(lang, key, params = {}) {
  const value = chromeOf(lang)[key];
  const text = typeof value === "string" && value.trim() ? value : (EN_CHROME[key] ?? key);
  return Object.entries(params).reduce((out, [name, v]) => out.replaceAll(`{${name}}`, String(v)), text);
}

/** English chrome: the source copy, also used whenever a locale has not reached a key. */
export const EN_CHROME = {
  "learn.title": "Learn to play",
  "learn.sub": "Practice battle · fixed teaching outcomes · never affects your saved battle",
  "learn.level": "Level {n}",
  "learn.locked": "Locked",
  "learn.lessons": "Lessons",
  "learn.progress": "{done} of {total} completed",
  "learn.restart": "Restart this lesson",
  "learn.continue": "Continue",
  "learn.next": "Next lesson",
  "learn.finish": "Finish training",
  "learn.doneTitle": "Training complete",
  "learn.doneText": "All four levels are unlocked. You're ready for a real battle.",
  "learn.expert": "Play in Expert mode",
  "learn.review": "Review lessons",
  "learn.completeTitle": "Lesson complete!",
  "learn.completeText": "Your progress is unlocked. Continue to the next lesson.",
  "learn.step": "Step {n} of {total}",
  "learn.rolling": "Watch the die roll",
  "learn.rollingNote": "Practice outcomes are fixed for teaching; Expert dice use fair random rolls.",
  "learn.wrong": "Not quite. Try another answer.",
  "learn.followFirst": "Follow the highlighted practice instruction first. Your battle has not changed.",
  "learn.settings": "Settings",
};

/** Honest per-locale coverage of the lesson wave: translated strings over required strings. */
export function lessonCoverage() {
  const required = EN_SLOTS.length;
  return Object.entries(content).map(([lang, entry]) => {
    const filled = (entry.lessons || []).filter((s) => typeof s === "string" && s.trim()).length;
    const chrome = CHROME_KEYS.filter((k) => typeof chromeOf(lang)[k] === "string" && chromeOf(lang)[k].trim()).length;
    return {
      lang,
      strings: filled,
      required,
      chrome,
      chromeRequired: CHROME_KEYS.length,
      complete: filled === required && chrome === CHROME_KEYS.length,
    };
  });
}
import { winner } from "../../game/state.js";
import { guidance } from "../../i18n/content/guidance.js";

// Each phase carries an English sentence (engine fallback) and a stable key whose
// fixed translation ships locally for every supported language.
const phaseOf = (who, key, title, text) => ({ who, key, title, text });

/** The phase text for a locale, falling back to the engine's English sentence. */
export function phaseText(p, locale) {
  const fixed = guidance(locale, p.key);
  return fixed ? { title: fixed[0], text: fixed[1] } : { title: p.title, text: p.text };
}

export function phase(s) {
  const {roll,ex,pendingUpgrade}=s;
  if (roll) return phaseOf(roll.attacker,"rolling","Rolling…","Wait for the result. No other roll is needed.");
  if (pendingUpgrade) return phaseOf(pendingUpgrade.player,"upgrade","Complete Captain Upgrade","Resolve the Fire check below.");
  if (ex?.step==="queue") return phaseOf(ex.group.pending[0].player,"queue","Choose the responding robot","Resolve each group reply in order.");
  if (ex?.step==="choose") return phaseOf(ex.cur.defender,"choose",ex.cur.outcome==="absorb"?"Choose one response":"Choose a counter or decline","The defender decides. Check the physical board.");
  if (ex?.step==="reply") return phaseOf(ex.cur.defender,"reply","Roll the counterattack","Choose a legal Attack or Fire roll. No AP.");
  if (ex?.step==="collect") return phaseOf(ex.cur.defender,"collect","Roll to collect power","Tap the Special Powers die. No AP.");
  if (ex?.step==="done") return phaseOf(s.result?.attacker??s.active,"done","Resolve the result","Apply the result on the board, then confirm below.");
  if (winner(s)) return phaseOf(s.active,"complete","Battle complete","Check the final result below.");
  if (s.skipping) return phaseOf(s.active,"skip","EMP: skip this turn","Reset marks and expire own field powers. End the skipped turn.");
  if(s.group) return phaseOf(s.active,"group","Group ready","One shared Attack or Fire roll. For a legal Group Charge, use the group controls.");
  return phaseOf(s.active,"action","Choose your action","Move on the board, or tap Attack for close combat / Fire for shooting.");
}
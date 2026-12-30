import { useState } from "react";
import { rollBlock } from "../../game/combat.js";
import { enemies, targetOf } from "../../game/state.js";
import { phase, phaseText } from "./phase.js";
import Die from "./Die.jsx";
import { kickRoll } from "./useAudio.js";
import { useLang } from "../../i18n/index.js";

export default function DiceTray({ state, ready, onRoll, dispatch, learnLevel = 3 }) {
  const { t, lang } = useLang();
  const [hint, setHint] = useState(null);
  const foes = enemies(state, state.active);
  const showTargets = !state.ex && !state.roll && !state.group && !state.skipping && foes.length > 1;
  const current = phase(state);
  const guide = phaseText(current, lang);
  const ids = learnLevel < 2 ? ["attack","fire"] : ["attack","fire","special"];
  const tap = (die) => {
    const reason = ready ? rollBlock(state, die) : t("dice.loading");
    setHint(reason ? {key:state,reason} : null);
    if (!reason) { kickRoll(); onRoll(die); }
  };
  return (
    <section className="ts-panel ts-tray" aria-label={t("dice.title")}>
      <div className="ts-action-guide" aria-live="polite">
        <span className="ts-label">{t("setup.player", { n: current.who })}</span>
        <h2>{guide.title}</h2>
        <p>{guide.text}</p>
      </div>
      {showTargets && (
        <div className="ts-row ts-targets">
          <span className="ts-label">{t("dice.defender")}</span>
          {foes.map((p) => (
            <button key={p.id} className="ts-chip" aria-pressed={targetOf(state) === p.id} onClick={() => dispatch({ type: "TARGET", id: p.id })}>
              {t("setup.player", { n: p.id })}
            </button>
          ))}
        </div>
      )}
      <div className={`ts-dice ${ids.length===2?"ts-two-dice":""}`}>
        {ids.map((die) => (
          <Die key={die} die={die} face={state.faces[die]} roll={state.roll}
            disabled={!ready || Boolean(rollBlock(state, die))}
            reason={rollBlock(state, die)} onRoll={() => tap(die)} />
        ))}
      </div>
      {learnLevel < 2 ? <p className="ts-hint">{t("dice.specialLocked")}</p> :
        <p className="ts-hint">{state.ex?.step==="collect"?t("dice.specialReady"):!state.ex&&!state.roll?t("dice.collectHint"):""}</p>}
      {hint?.key===state&&<p className="ts-hint" role="status">{hint.reason}</p>}
    </section>
  );
}
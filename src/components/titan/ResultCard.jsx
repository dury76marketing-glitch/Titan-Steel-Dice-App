import { DICE } from "../../game/data.js";
import { finalized, player } from "../../game/state.js";
import { dieArt } from "./assets.js";
import Choices from "./Choices.jsx";
import Queue from "./Queue.jsx";

function guidance(state, outcome) {
  const { die, attacker } = state.result;
  const elite = player(state, attacker).tier === "elite";
  if (!state.ex) return "Exchange resolved.";
  const group = state.ex.step === "done" && state.ex.group && state.ex.cur.attacker === state.ex.attacker;
  if (outcome === "evade") return "No damage, no movement. The exchange ends.";
  if (outcome === "counter") return "No damage. The defender may make a free legal counter or decline.";
  if (outcome === "absorb") return "No damage. The defender chooses exactly one option.";
  const shield = "Active Shield subtracts 1; red Damage field doubles attack damage.";
  if (group) {
    return die === "attack"
      ? "Each member chooses Damage or a legal Push. Add damage per target, apply Shield once, then resolve Pushes. Skip an illegal Push."
      : "Add each member’s damage per target, then apply Shield once per target.";
  }
  const dmg = `${elite ? "Captain 2 HP (Combat Robot 1 HP)" : "1 HP"} damage`;
  return die === "attack"
    ? `Choose ${dmg} OR a legal one-square Push, not both. ${shield} No defence roll.`
    : `Apply ${dmg}. ${shield} No Push, no defence roll.`;
}

const STEP_TEXT = {
  reply: "Counter in progress: tap the Attack or Fire die. No AP, no planned-attack mark.",
  collect: "Tap the Special Powers die to collect. No AP.",
};

export default function ResultCard({ state, dispatch, learnLevel = 3 }) {
  const { result, ex, roll } = state;
  // Victory is announced only once nothing is still resolving, never while a roll is pending.
  const won = finalized(state);
  const face = result && DICE[result.die].faces[result.face];

  if (!roll && !face && !ex && !won && !state.group) return null;
  return (
    <section className={`ts-panel ts-result ${face ? `is-${face.outcome}` : ""}`} aria-live="polite">
      {won && !ex && <p className="ts-win">{won.length ? `Victory: Player ${won.join(" & ")}` : "Draw: no survivors"}</p>}
      {roll && <p className="ts-title">Rolling…</p>}
      {!roll && face && (
        <div className="ts-result-head">
          <img src={dieArt(face.id)} alt="" />
          <div>
            <span className="ts-label">{!ex ? "Last result · " : ""}Player {result.attacker} · {DICE[result.die].name}</span>
            <h2 className="ts-title">{face.label}</h2>
            <p>{result.text || (!ex ? "Completed on the board." : guidance(state, face.outcome))}</p>
          </div>
        </div>
      )}
      {!roll && !face && !ex && (
        <p className="ts-note">
          {state.group ? "Group declared: tap Attack or Fire for one shared roll." : "Results and next choices appear here."}
        </p>
      )}
      {!roll && ex?.step === "done" && (
        <button className="ts-btn is-primary" onClick={() => dispatch({ type: "RESOLVED" })}>Resolved on the board</button>
      )}
      {!roll && ex?.step === "choose" && <Choices state={state} dispatch={dispatch} learnLevel={learnLevel} />}
      {!roll && ex?.step === "queue" && <Queue state={state} dispatch={dispatch} />}
      {!roll && STEP_TEXT[ex?.step] && (
        <div className="ts-choices">
          <p className="ts-who">Player {ex.cur.defender}: {STEP_TEXT[ex.step]}</p>
          <button className="ts-btn is-quiet" onClick={() => dispatch({ type: "BACK" })}>Back to choices</button>
        </div>
      )}
    </section>
  );
}
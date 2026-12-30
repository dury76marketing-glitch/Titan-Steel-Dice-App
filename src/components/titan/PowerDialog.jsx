import { useState } from "react";
import { POWER_INFO, POWER_LABELS, ROBOTS } from "../../game/data.js";
import { enemies } from "../../game/state.js";
import { dieArt } from "./assets.js";
import Confirm from "./Confirm.jsx";

const EXTRA = {
  "nano-regeneration": " At least one own surviving robot is damaged.",
  "energy-warp": " A legal free destination exists (groups: legal linked formation).",
  "orbital-laser": " The chosen targets are distinct surviving enemies.",
};

export default function PowerDialog({ state, power, dispatch, onClose }) {
  const [targets, setTargets] = useState([]);
  const laser = power === "orbital-laser";
  const toggle = (t) =>
    setTargets((list) => (list.includes(t) ? list.filter((x) => x !== t) : list.length < 5 ? [...list, t] : list));

  return (
    <Confirm
      title={`Use ${POWER_LABELS[power]}?`}
      check={`At least 1 AP is available, I am between actions, and the board requirements are met.${EXTRA[power] || ""}`}
      action="Spend 1 token + 1 AP"
      disabled={laser && !targets.length}
      onConfirm={() => dispatch({ type: "ACTIVATE", power, targets })}
      onClose={onClose}
    >
      <div className="ts-result-head">
        <img src={dieArt(power)} alt="" />
        <p>{POWER_INFO[power].text} <em>p. {POWER_INFO[power].page}</em></p>
      </div>
      <p className="ts-note">Spend 1 AP on the physical dashboard.</p>
      {power === "nano-regeneration" && state.tracker === "digital" && (
        <p className="ts-note">Digital tracker: up to 2 HP to each living robot, applied once when you confirm. Removed robots stay out.</p>
      )}
      {laser && enemies(state, state.active).map((p) => (
        <div key={p.id} className="ts-row">
          <span className="ts-label">P{p.id}</span>
          {ROBOTS.map((r) => (
            <button key={r} type="button" className="ts-chip" aria-pressed={targets.includes(`P${p.id} ${r}`)} onClick={() => toggle(`P${p.id} ${r}`)}>
              {r}
            </button>
          ))}
        </div>
      ))}
    </Confirm>
  );
}
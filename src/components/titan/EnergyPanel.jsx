import { useState } from "react";
import { ORDINARY, POWER_LABELS } from "../../game/data.js";
import { powerBlock, activationBlock } from "../../game/powers.js";
import { capacity, ordinaryTotal, player } from "../../game/state.js";
import { dieArt } from "./assets.js";
import PowerDialog from "./PowerDialog.jsx";
import UpgradeSection from "./UpgradeSection.jsx";
import PinsDrain from "./PinsDrain.jsx";

export default function EnergyPanel({ state, dispatch, defaultOpen = false }) {
  const [power, setPower] = useState(null);
  const [all, setAll] = useState(false);
  const p = player(state, state.active);
  const blocked = activationBlock(state);

  return (
    <details className="ts-panel ts-energy-panel" open={defaultOpen ? true : undefined}>
      <summary>Energy &amp; upgrades · Player {p.id}<span className="ts-summary-count">{ordinaryTotal(p)} power / {p.upgrade} upgrade</span></summary>
      <p className="ts-label">Ordinary tokens {ordinaryTotal(p)} of {capacity(p)}</p>
      {blocked && <p className="ts-note">{blocked}</p>}
      <ul className="ts-tokens">
        {ORDINARY.filter(id=>all||p.ordinary[id]>0).map((id) => (
          <li key={id}>
            <img src={dieArt(id)} alt="" />
            <span><strong>{POWER_LABELS[id]}</strong><small>× {p.ordinary[id]}</small></span>
            <button className="ts-btn" disabled={Boolean(powerBlock(state, id))} title={powerBlock(state, id) || undefined} onClick={() => setPower(id)}>Use</button>
          </li>
        ))}
      </ul>
      {!ordinaryTotal(p) && <p className="ts-note">No saved powers yet. Collect after Energy Absorption.</p>}
      <button className="ts-btn is-quiet" onClick={()=>setAll(a=>!a)}>{all?"Show owned powers":"Show all powers"}</button>
      <UpgradeSection state={state} dispatch={dispatch} />
      <PinsDrain state={state} dispatch={dispatch} />
      {power && <PowerDialog state={state} power={power} dispatch={dispatch} onClose={() => setPower(null)} />}
    </details>
  );
}
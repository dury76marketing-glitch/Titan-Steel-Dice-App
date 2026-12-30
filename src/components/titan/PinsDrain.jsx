import { useState } from "react";
import { ORDINARY, POWER_LABELS } from "../../game/data.js";
import { turnBlock } from "../../game/turn.js";
import { player } from "../../game/state.js";
import { terrainArt } from "./assets.js";
import Confirm from "./Confirm.jsx";

export default function PinsDrain({ state, dispatch }) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const p = player(state, state.active);
  const choices = [
    ...ORDINARY.filter((id) => p.ordinary[id]).map((id) => [id, POWER_LABELS[id]]),
    ...(p.upgrade ? [["upgrade", "Captain Upgrade token"]] : []),
  ];
  const off = Boolean(turnBlock(state)) || state.skipping || !choices.length;

  return (
    <div>
      <button className="ts-btn is-quiet" disabled={off} onClick={() => { setToken(""); setOpen(true); }}>
        <img className="ts-icon" src={terrainArt("energy-steal-pins")} alt="" /> Pins drain
      </button>
      {open && (
        <Confirm
          title="Energy Steal Pins (p. 36)"
          text="Once per surviving activated robot that ends its AP on Pins. Uses no AP and is not a Special Power."
          check="My activated robot survived and ends this AP standing on Pins."
          action="Remove 1 token"
          disabled={!token}
          onConfirm={() => dispatch({ type: "PINS", token })}
          onClose={() => setOpen(false)}
        >
          <div className="ts-row">
            {choices.map(([id, label]) => (
              <button key={id} className="ts-chip" aria-pressed={token === id} onClick={() => setToken(id)}>{label}</button>
            ))}
          </div>
        </Confirm>
      )}
    </div>
  );
}
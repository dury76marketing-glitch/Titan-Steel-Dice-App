import { useState } from "react";
import { turnBlock } from "../../game/turn.js";
import { finalized } from "../../game/state.js";
import Confirm from "./Confirm.jsx";

export default function PlayersPanel({ state, dispatch, defaultOpen = false }) {
  const [ask, setAsk] = useState(null);
  // A final battle is read-only for gameplay: no further losses or surrenders.
  const off = Boolean(turnBlock(state)) || finalized(state);
  const captain = ask?.type === "CAPTAIN_LOST";

  return (
    <details className="ts-panel" open={defaultOpen ? true : undefined}>
      <summary>Losses and surrender</summary>
      {state.players.filter((p) => !p.eliminated).map((p) => (
        <div key={p.id} className="ts-row">
          <span className="ts-label">Player {p.id}</span>
          <button className="ts-btn" disabled={off || !p.captainAlive} onClick={() => setAsk({ type: "CAPTAIN_LOST", id: p.id })}>
            Captain destroyed
          </button>
          <button className="ts-btn is-danger" disabled={off} onClick={() => setAsk({ type: "ELIMINATE", id: p.id })}>
            Eliminated
          </button>
        </div>
      ))}
      {ask && (
        <Confirm
          title={captain ? `Player ${ask.id}: Captain destroyed?` : `Eliminate Player ${ask.id}?`}
          text={captain ? "Saved tokens stay. Ordinary powers remain usable." : "Both reserves are cleared and this player takes no more turns."}
          check={captain ? "The Captain was removed from the board." : "All of this player’s robots are removed, or the player surrenders."}
          onConfirm={() => dispatch(ask)}
          onClose={() => setAsk(null)}
        />
      )}
    </details>
  );
}
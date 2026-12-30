import { useState } from "react";
import { turnBlock } from "../../game/turn.js";
import { winner } from "../../game/state.js";
import Confirm from "./Confirm.jsx";

export default function TurnBar({ state, dispatch }) {
  const [asking, setAsking] = useState(false);
  const { roll, ex } = state;
  const responder = roll?.context === "reply" || roll?.context === "collect" ? roll.attacker : ex?.cur?.defender;

  return (
    <section className="ts-turn">
      <div>
        <span className="ts-label">{state.skipping ? "EMP: skipped turn" : "Current turn"}</span>
        <h1>Player {state.active}</h1>
        
        {state.skipping && <p>Reset marks and expire own field powers. No Repair, no activation.</p>}
      </div>
      <button className="ts-btn is-quiet" disabled={Boolean(turnBlock(state)) || Boolean(winner(state))} onClick={() => setAsking(true)}>
        {state.skipping ? "End skip" : "End turn"}
      </button>
      {asking && (
        <Confirm
          title={`End Player ${state.active}’s turn?`}
          text="Unused AP are discarded and play moves clockwise."
          check="All physical actions for this turn are complete."
          action="End turn"
          onConfirm={() => dispatch({ type: "NEXT_TURN" })}
          onClose={() => setAsking(false)}
        />
      )}
    </section>
  );
}
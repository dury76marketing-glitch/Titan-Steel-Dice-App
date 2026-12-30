import { mayCollect, sourcesOf } from "../../game/combat.js";
import { canCollect, player } from "../../game/state.js";

/** Defender options after a Counterattack or Energy Absorption. */
export default function Choices({ state, dispatch, learnLevel = 3 }) {
  const cur = state.ex.cur;
  const me = player(state, cur.defender);
  const absorb = cur.outcome === "absorb";
  const sources = sourcesOf(cur);
  const shared = sources.length > 1;
  const collectNote = mayCollect(state)
    ? null
    : !canCollect(me)
      ? "Collection unavailable: neither reserve can accept a reward."
      : "Collection already used by this player for this shared roll.";

  return (
    <div className="ts-choices">
      <p className="ts-who">
        Player {cur.defender}{cur.robot ? ` · ${cur.robot}` : ""} decides (vs Player {cur.attacker})
      </p>
      <p className="ts-note">Confirm range, line and targets on the board before choosing.</p>
      {absorb && (
        <>
          {learnLevel >= 2 && <button className="ts-btn is-primary" disabled={!mayCollect(state)} onClick={() => dispatch({ type: "COLLECT" })}>
            Collect power (free)
          </button>}
          {learnLevel < 2 && <p className="ts-note">Power collection unlocks in Level 3.</p>}
          {learnLevel >= 2 && collectNote && <p className="ts-note">{collectNote}</p>}
          <button className="ts-btn" disabled={!me.captainAlive} onClick={() => dispatch({ type: "REPAIR" })}>
            {me.captainAlive ? "Repair 1 HP (damaged robot)" : "Repair unavailable: Captain destroyed"}
          </button>
        </>
      )}
      {shared && <p className="ts-note">Several robots made this attack: choose which one the counter is against.</p>}
      {sources.map((source) => (
        <div className="ts-replies" key={source ?? "single"}>
          <button className="ts-btn" onClick={() => dispatch({ type: "COUNTER", source })}>
            Free counter: roll Attack / Fire{source ? ` at ${source}` : ""}
          </button>
          <button className="ts-btn" onClick={() => dispatch({ type: "CHARGE", source })}>
            Free counter Charge{source ? ` at ${source}` : ""} (no die)
          </button>
        </div>
      ))}
      <button className="ts-btn is-quiet" onClick={() => dispatch({ type: "DECLINE" })}>Decline / no legal reply</button>
    </div>
  );
}
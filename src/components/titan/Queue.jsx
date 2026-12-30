/** Group replies: the next defending player (clockwise) picks which robot answers. */
export default function Queue({ state, dispatch }) {
  const { pending } = state.ex.group;
  const defender = pending[0].player;

  return (
    <div className="ts-choices">
      <p className="ts-who">Player {defender}: choose which robot replies next</p>
      <p className="ts-note">
        {pending.length} initial {pending.length === 1 ? "reply" : "replies"} waiting. Recheck survival, range, line and links on the board.
      </p>
      {pending.filter((t) => t.player === defender).map((t) => (
        <button key={t.key} className="ts-btn" onClick={() => dispatch({ type: "PICK", key: t.key })}>
          {t.robot === "C" ? "Captain" : t.robot} (attacked by {t.sources.join(", ")})
        </button>
      ))}
    </div>
  );
}
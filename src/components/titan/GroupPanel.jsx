import { useState } from "react";
import { ROBOTS } from "../../game/data.js";
import { enemies, player, winner } from "../../game/state.js";
import { turnBlock } from "../../game/turn.js";

export default function GroupPanel({ state, dispatch, defaultOpen = false }) {
  const [picks, setPicks] = useState({});
  const [ok, setOk] = useState(false);
  const foes = enemies(state, state.active);
  const targets = foes.flatMap((p) => ROBOTS.map((r) => `${p.id}:${r}`));
  // Digital facts already known: a robot that is out or has spent its attack cannot join.
  const army = player(state, state.active).army;
  const usable = (r) => {
    if (!army) return true;
    const u = army.units.find((x) => x.slot === r);
    return Boolean(u) && u.hp > 0 && !u.attackUsed;
  };
  const chosen = ROBOTS.filter((r) => targets.includes(picks[r]) && usable(r));
  const off = Boolean(turnBlock(state)) || state.skipping || Boolean(winner(state)) || !player(state, state.active).captainAlive;
  const valid = ok && !off && chosen.length >= 2 && chosen.length <= 4;

  const declare = () => {
    const members = chosen.map((robot) => {
      const [p, target] = picks[robot].split(":");
      return { robot, player: Number(p), target };
    });
    dispatch({ type: "GROUP", members });
    setPicks({});
    setOk(false);
  };

  return (
    <details className="ts-panel" open={defaultOpen || state.group ? true : undefined}>
      <summary>Group attack{state.group ? " (declared)" : ""}</summary>
      {state.group ? (
        <>
          <ul>{state.group.members.map((m) => <li key={m.robot}>{m.robot} → P{m.player} {m.target}</li>)}</ul>
          <p>Tap Attack or Fire: one shared roll for all members.</p>
          <button className="ts-btn" disabled={off} onClick={() => dispatch({ type: "GROUP_CHARGE" })}>
            Group Charge (no dice)
          </button>
          <button className="ts-btn is-quiet" onClick={() => dispatch({ type: "GROUP_CANCEL" })}>Cancel group</button>
          <p className="ts-note">Group Charge: each charger 1 HP (even Elite Captain), Shield once per target, no red boost, die or reply (p. 27).</p>
        </>
      ) : (
        <>
          <p className="ts-note">Pick 2–4 linked attackers and one target each (C = Captain). Pages 22–28.</p>
          {ROBOTS.map((r) => (
            <label key={r} className="ts-field">
              <span>{r}</span>
              <select value={picks[r] || ""} onChange={(e) => setPicks({ ...picks, [r]: e.target.value })}>
                <option value="">Not attacking</option>
                {targets.map((t) => <option key={t} value={t}>Player {t.replace(":", " · ")}</option>)}
              </select>
            </label>
          ))}
          <label className="ts-check">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            <span>Legal formation, living Captain, field anchor, unused attacks and a legal target for every member.</span>
          </label>
          <button className="ts-btn is-primary" disabled={!valid} onClick={declare}>Declare shared attack</button>
        </>
      )}
    </details>
  );
}
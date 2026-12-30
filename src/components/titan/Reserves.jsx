import { EDITIONS, UPGRADE_CAP } from "../../game/data.js";
import { capacity, ordinaryTotal } from "../../game/state.js";

export default function Reserves({ state }) {
  return (
    <section className="ts-reserves" aria-label="Energy reserves of all players">
      {state.players.map((p) => (
        <article key={p.id} className={`ts-reserve ${p.id === state.active ? "is-active" : ""} ${p.eliminated ? "is-out" : ""}`}>
          <header>
            <strong>Player {p.id}</strong>
            <span>
              {p.eliminated ? "Eliminated" : p.emp ? "EMP skip" : state.mode === "2v2" ? `Team ${p.id % 2 ? "1+3" : "2+4"}` : ""}
            </span>
          </header>
          <dl>
            <div><dt>Energy</dt><dd>{ordinaryTotal(p)}<small>/{capacity(p)}</small></dd></div>
            <div><dt>Upgrade</dt><dd>{p.upgrade}<small>/{UPGRADE_CAP}</small></dd></div>
          </dl>
          <p>{p.captainAlive ? `${EDITIONS[p.tier].label} Captain` : "Captain destroyed"}</p>
        </article>
      ))}
    </section>
  );
}
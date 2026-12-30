// Digital army panel: five robot cards for the player whose army is tracked.
// Damage and repair are recorded outcomes from the physical board, never inferred.
import { useEffect, useState } from "react";
import { ORDER, STATS, artUrl, logoUrl, unitName, factionById, summary } from "../../game/army.js";
import { canUndo } from "../../game/armyActions.js";
import { finalized } from "../../game/state.js";
import { useLang } from "../../i18n/index.js";
import { armyText } from "../../i18n/content/army.js";

export default function ArmyPanel({ state, dispatch }) {
  const { lang } = useLang();
  const [selected, setSelected] = useState("C");
  const [viewPlayer, setViewPlayer] = useState(state.active);
  useEffect(() => { setViewPlayer(state.active); setSelected("C"); }, [state.active]);
  const players = state.players.filter((p) => p.army);
  if (!players.length) return null;
  const owner = players.find((p) => p.id === viewPlayer) || players.find((p) => p.id === state.active) || players[0];
  const army = owner.army;
  const faction = factionById(army.factionId);
  const label = (key) => armyText(lang, key);
  const totals = summary(army);
  const chosen = army.units.find((u) => u.slot === selected) || army.units[2];
  const send = (type, extra = {}) => dispatch({ type, player: owner.id, slot: chosen.slot, ...extra });
  // A roll in flight has no recorded outcome yet, and a final battle is read-only for gameplay.
  const frozen = Boolean(state.roll) || finalized(state);
  const hpPct = (u) => `${Math.round((u.hp / u.maxHP) * 100)}%`;

  return (
    <section className="ts-panel ts-army" aria-label={label("army")}>
      <div className="ts-army-player-switch" role="group" aria-label={label("player")}>
        {players.map((p) => <button key={p.id} type="button" className="ts-chip" aria-pressed={p.id === owner.id}
          onClick={() => { setViewPlayer(p.id); setSelected("C"); }}>
          <img src={logoUrl(p.army.factionId)} alt="" />
          <span>{label("player")} {p.id} · {factionById(p.army.factionId).name}</span>
        </button>)}
      </div>
      <header className="ts-army-head">
        <img src={logoUrl(faction.id)} alt="" width="64" height="38" />
        <div>
          <span className="ts-label">{label("army")} · {label("player")} {owner.id}</span>
          <h2 className="ts-army-name">{faction.name}</h2>
          <p className="ts-note">{label(army.originalEdition)} · {totals.remainingHP}/{totals.maxHP} HP · {label("survivors")}: {totals.survivors}/5</p>
        </div>
        <button type="button" className="ts-chip" onClick={() => dispatch({ type: "ARMY_UNDO", player: owner.id })} disabled={!canUndo(state) || state.undo?.player !== owner.id}>{label("undo")}</button>
      </header>

      <div className="ts-army-strip" role="list">
        {ORDER.map((slot) => {
          const u = army.units.find((x) => x.slot === slot);
          const out = u.hp === 0;
          const [name, status] = faction.units[slot];
          return (
            <button
              key={slot}
              type="button"
              role="listitem"
              className={`ts-unit ${slot === "C" ? "is-captain" : ""} ${out ? "is-out" : ""} ${slot === selected ? "is-selected" : ""}`}
              aria-pressed={slot === selected}
              aria-label={`${slot === "C" ? label("captain") : slot} ${name} ${u.hp}/${u.maxHP} HP${out ? ` ${label("out")}` : ""}`}
              onClick={() => setSelected(slot)}
            >
              <img src={artUrl(army.factionId, slot, u.tier)} alt="" loading="lazy" />
              <span className="ts-unit-slot">{slot === "C" ? label("captain") : slot}</span>
              <strong className="ts-unit-name">{name}</strong>
              {status === "proposed" && <span className="ts-unit-note">{label("proposed")}</span>}
              {slot === "C" && u.tier !== army.originalEdition && <span className="ts-unit-note">{label(u.tier)}</span>}
              <span className="ts-unit-hp">{u.hp}/{u.maxHP} {label("hp")}</span>
              <span className="ts-hp-bar" aria-hidden="true"><i style={{ width: hpPct(u) }} /></span>
              <span className="ts-unit-marks" aria-hidden="true">
                {Array.from({ length: u.maxHP - u.hp }, (_, i) => <i key={i} />)}
              </span>
              {out && <span className="ts-unit-out">{label("out")}</span>}
              {u.attackUsed && <span className="ts-unit-flag">{label("attackUsed")}</span>}
              {u.field && <span className="ts-unit-flag">{label(u.field)}</span>}
            </button>
          );
        })}
      </div>

      <div className="ts-army-tray">
        <span className="ts-label">{chosen.slot === "C" ? label("captain") : chosen.slot} · {unitName(army.factionId, chosen.slot)}</span>
        <div className="ts-row">
          <button type="button" className="ts-btn is-primary" onClick={() => send("ARMY_DAMAGE", { amount: 1 })} disabled={frozen || chosen.hp === 0}>{label("damage")} 1</button>
          <button type="button" className="ts-btn" onClick={() => send("ARMY_DAMAGE", { amount: 2 })} disabled={frozen || chosen.hp === 0}>{label("damage")} 2</button>
          <button type="button" className="ts-btn" onClick={() => send("ARMY_HEAL", { amount: 1, confirmed: true })} disabled={frozen || chosen.hp === 0 || chosen.hp >= chosen.maxHP || !totals.captainAlive}>{label("repair")}</button>
          <button type="button" className="ts-btn is-quiet" onClick={() => send("ARMY_REMOVE", { reason: "ringOut", confirmed: true })} disabled={frozen || chosen.hp === 0}>{label("ringOut")}</button>
          <button type="button" className="ts-btn is-quiet" onClick={() => send("ARMY_REMOVE", { reason: "blackHole", confirmed: true })} disabled={frozen || chosen.hp === 0}>{label("blackHole")}</button>
          <button type="button" className="ts-chip" aria-pressed={chosen.attackUsed} onClick={() => send("ARMY_MARK", { ownTurn: true })} disabled={frozen || chosen.hp === 0 || chosen.attackUsed || owner.id !== state.active || state.skipping}>{label("attackUsed")}</button>
          {["attackBoost", "shield", "repair", "targeting"].map((field) => (
            <button
              key={field}
              type="button"
              className="ts-chip"
              aria-pressed={chosen.field === field}
              disabled={frozen || chosen.hp === 0}
              onClick={() => (chosen.field === field ? send("ARMY_LEAVE", { confirmed: true }) : send("ARMY_FIELD", { field, confirmed: true }))}
            >
              {label("field_" + field)}
            </button>
          ))}
        </div>
        {!totals.captainAlive && <p className="ts-note">{label("captainLost")}</p>}
        <p className="ts-note">{label("hint")}</p>
      </div>
    </section>
  );
}
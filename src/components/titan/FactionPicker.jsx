// Official faction choice: one logo card per faction, exactly the four published armies.
import { FACTIONS, logoUrl } from "../../game/army.js";

export default function FactionPicker({ value, onChange, legend }) {
  return (
    <fieldset className="ts-choice-set">
      <legend>{legend}</legend>
      <div className="ts-faction-grid" role="radiogroup" aria-label={legend}>
        {FACTIONS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={value === f.id}
            className={`ts-faction-card${value === f.id ? " is-on" : ""}`}
            onClick={() => onChange(f.id)}
          >
            <img src={logoUrl(f.id)} alt="" width="64" height="64" />
            <span>{f.name.toUpperCase()}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
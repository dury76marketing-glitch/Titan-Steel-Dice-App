// One player's army in the setup: faction first, then edition, both visible before the battle starts.
import { EDITIONS } from "../../game/data.js";
import { armyText } from "../../i18n/content/army.js";
import { useLang } from "../../i18n/index.js";
import FactionPicker from "./FactionPicker.jsx";

export default function PlayerSetup({ n, digital, faction, edition, onFaction, onEdition }) {
  const { t, lang } = useLang();
  const label = (key) => armyText(lang, key);
  return (
    <section className="ts-player-setup" aria-label={t("setup.playerArmy", { n })}>
      <p className="ts-label">{t("setup.playerArmy", { n })}</p>
      {digital && <FactionPicker value={faction} onChange={onFaction} legend={label("faction")} />}
      <fieldset className="ts-choice-set">
        <legend>{t("setup.edition")}</legend>
        <div className="ts-choice-row">
          {Object.keys(EDITIONS).map((id) => (
            <button
              key={id}
              type="button"
              className="ts-chip"
              aria-pressed={edition === id}
              onClick={() => onEdition(id)}
            >
              {label(id)}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
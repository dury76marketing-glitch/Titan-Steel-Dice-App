// Battle setup. The tracker choice reveals the faction logos, and every player picks a faction
// before an edition. Purely a draft: nothing is committed until the caller confirms.
import { MODES } from "../../game/data.js";
import { seatCount } from "../../game/setup.js";
import { armyText } from "../../i18n/content/army.js";
import SoundSwitch from "./SoundSwitch.jsx";
import LanguageSelect from "./LanguageSelect.jsx";
import PlayerSetup from "./PlayerSetup.jsx";
import { useLang } from "../../i18n/index.js";

export default function SetupFields({ setup, onChange, sound }) {
  const { t, lang } = useLang();
  const label = (key) => armyText(lang, key);
  const count = seatCount(setup.mode);
  const set = (patch) => onChange({ ...setup, ...patch });
  const factions = setup.factions || [];
  const editions = setup.editions || [];
  const digital = setup.tracker === "digital";
  const pick = (i, key, value, fallback) =>
    Array.from({ length: 4 }, (_, j) => (j === i ? value : (key === "factions" ? factions[j] : editions[j]) || fallback));
  return (
    <div>
      <LanguageSelect />
      <label className="ts-field">
        <span>{t("setup.mode")}</span>
        <select value={setup.mode} onChange={(e) => set({ mode: e.target.value, start: 1 })}>
          {Object.entries(MODES).map(([id, mode]) => <option key={id} value={id}>{mode}</option>)}
        </select>
      </label>
      <fieldset className="ts-choice-set">
        <legend>{label("tracking")}</legend>
        <div className="ts-choice-row is-two">
          <button type="button" className="ts-chip" aria-pressed={!digital} onClick={() => set({ tracker: "physical" })}>
            {label("physical")}
          </button>
          <button type="button" className="ts-chip" aria-pressed={digital} onClick={() => set({ tracker: "digital" })}>
            {label("digital")}
          </button>
        </div>
      </fieldset>
      {Array.from({ length: count }, (_, i) => (
        <PlayerSetup
          key={i}
          n={i + 1}
          digital={digital}
          faction={factions[i] || null}
          edition={editions[i] || "standard"}
          onFaction={(id) => set({ factions: pick(i, "factions", id, null) })}
          onEdition={(id) => set({ editions: pick(i, "editions", id, "standard") })}
        />
      ))}
      <label className="ts-field">
        <span>{t("setup.startSeat")}</span>
        <select value={setup.start} onChange={(e) => set({ start: Number(e.target.value) })}>
          {Array.from({ length: count }, (_, i) => <option key={i} value={i + 1}>{t("setup.player", { n: i + 1 })}</option>)}
        </select>
      </label>
      {setup.mode === "2v2" && <p className="ts-note">{t("setup.allies")}</p>}
      {sound && <SoundSwitch enabled={sound.enabled} blocked={sound.blocked} onToggle={sound.onToggle} />}
    </div>
  );
}

export { setupOf } from "../../game/setup.js";

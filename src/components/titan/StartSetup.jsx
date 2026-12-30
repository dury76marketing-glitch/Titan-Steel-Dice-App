// Identical full-page setup for fresh and replacement battles. No writes while choosing.
import { useState } from "react";
import SetupFields from "./SetupFields.jsx";
import { setupOf, validSetup } from "../../game/setup.js";
import { armyText } from "../../i18n/content/army.js";
import { useLang } from "../../i18n/index.js";

export default function StartSetup({ state, dispatch, sound, replacing = false, onClose, disabled = false }) {
  const { t, lang } = useLang();
  const [draft, setDraft] = useState(() => setupOf(state));
  const complete = validSetup(draft);
  const begin = async () => {
    if (disabled || !complete) return;
    const action = replacing
      ? { type: "NEW_GAME", setup: { ...draft, battleId: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) }, begin: true }
      : { type: "SETUP", setup: draft, begin: true };
    if (await dispatch(action)) onClose?.(true);
  };
  return (
    <section className="ts-panel ts-start" aria-label={t("setup.title")}>
      <h2 className="ts-title">{t("setup.title")}</h2>
      {replacing && <p className="ts-note ts-replace-warning">{t("setup.replaceWarning")}</p>}
      <SetupFields setup={draft} onChange={setDraft} sound={sound} />
      {draft.tracker === "digital" && <p className="ts-note" role="status">{complete ? armyText(lang, "hint") : t("setup.chooseFactions")}</p>}
      <button type="button" className="ts-btn is-primary ts-start-go" disabled={disabled || !complete} onClick={begin}>
        {t("setup.start")}
      </button>
      {replacing && <button type="button" className="ts-btn is-quiet ts-start-go" disabled={disabled} onClick={() => onClose?.(false)}>{t("atom.cancel")}</button>}
    </section>
  );
}

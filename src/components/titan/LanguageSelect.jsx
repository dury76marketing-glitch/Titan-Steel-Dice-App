// LANG-01 language selector: globe icon, native language names, every registered language.
import { LANGUAGES, byCode, selectable } from "../../i18n/languages.js";
import { useLang } from "../../i18n/index.js";

export default function LanguageSelect({ id = "ts-language" }) {
  const { lang, t, setLanguage } = useLang();
  const current = byCode(lang);
  const ready = selectable();

  return (
    <label className="ts-field ts-lang" htmlFor={id}>
      <span className="ts-lang-label">
        <svg className="ts-lang-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <span>{t("language.label")}</span>
      </span>
      <select id={id} value={lang} onChange={(event) => setLanguage(event.target.value)}>
        <optgroup label={t("language.label")}>
          {ready.map((language) => (
            <option key={language.code} value={language.code}>
              {language.native}{language.status === "generated" ? ` · ${t("language.preview")}` : ""}
            </option>
          ))}
        </optgroup>
      </select>
      {current?.status !== "full" && <small className="ts-note">{t("language.note")}</small>}
    </label>
  );
}
/** Robotic ON/OFF switch for gameplay sound. Cyan when enabled, recessed when off. */
import { useLang } from "../../i18n/index.js";

export default function SoundSwitch({ enabled, blocked = false, onToggle }) {
  const { t } = useLang();
  return (
    <>
      <div className="ts-sound">
        <span className="ts-sound-label">
          <svg className="ts-sound-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {enabled ? (
              <>
                <path d="M16 8.5a4.5 4.5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </>
            ) : (
              <path d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </svg>
          <span>{t("sound.label")}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={t("sound.label")}
          className="ts-switch"
          onClick={onToggle}
        >
          <span className="ts-switch-track" aria-hidden="true"><span className="ts-switch-knob" /></span>
          <span className="ts-switch-state">{enabled ? t("sound.on") : t("sound.off")}</span>
        </button>
      </div>
      {enabled && blocked && (
        <p className="ts-sound-hint" role="status">{t("sound.blocked")}</p>
      )}
    </>
  );
}
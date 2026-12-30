const TEXT = {
  loading: "Loading the saved battle…",
  corrupt: "The saved battle on this device is damaged and cannot be loaded. The saved data has not been deleted.",
  unavailable: "Storage did not respond, so the battle could not be saved.",
  locked: "This battle is already open in another tab.",
  conflict: "Another tab changed this battle after this tab last read it.",
  quota: "Storage is full, so the last action could not be saved.",
  memory: "Isolated play: this battle is not saved and is lost when the tab closes.",
};

const ACTIONS = {
  corrupt: [["Start a new battle", "fresh", true], ["Try loading again", "reload"]],
  locked: [["Play isolated in this tab", "isolate", true]],
  conflict: [["Load the newer battle", "reload", true], ["Play isolated in this tab", "isolate"]],
  quota: [["Load the last saved battle", "reload"], ["Play isolated in this tab", "isolate"]],
  unavailable: [["Try storage again", "reload"], ["Play isolated in this tab", "isolate"]],
  memory: [["Load the saved battle instead", "reload"]],
};

export default function Notices({ status, busy, assetsFailed, onFresh, onReload, onIsolate }) {
  const handlers = { fresh: onFresh, reload: onReload, isolate: onIsolate };
  const actions = ACTIONS[status] || [];
  return (
    <>
      {TEXT[status] && (
        <section
          className={`ts-panel ts-alert ts-wide ${status === "memory" ? "is-warn" : ""}`}
          role={status === "loading" ? "status" : "alert"}
        >
          <p>{TEXT[status]}</p>
          {actions.length > 0 && (
            <div className="ts-row">
              {actions.map(([label, key, primary]) => (
                <button key={key + label} className={`ts-btn ${primary ? "is-primary" : ""}`} disabled={busy} onClick={handlers[key]}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {assetsFailed && (
        <p className="ts-panel ts-alert ts-wide" role="alert">
          Release blocker: some dice artwork failed to load. Text labels are shown instead; odds are unaffected. Reload to retry.
        </p>
      )}
    </>
  );
}
import { EDITIONS } from "../../game/data.js";

/** Persisted Fire start-of-activation check; refresh cannot charge twice. */
export default function PendingUpgrade({ pending, dispatch }) {
  return (
    <section className="ts-panel ts-alert" role="alert">
      <h2 className="ts-title">Fire check: Player {pending.player}</h2>
      <p>If the Captain starts this activation on Fire, apply 1 HP damage now. Did Fire destroy the Captain?</p>
      <button className="ts-btn is-primary" onClick={() => dispatch({ type: "UPGRADE_FIRE", died: false })}>
        No: Captain survives, complete {EDITIONS[pending.to].label}
      </button>
      <button className="ts-btn is-danger" onClick={() => dispatch({ type: "UPGRADE_FIRE", died: true })}>
        Yes: Fire destroyed the Captain
      </button>
      <p className="ts-note">
        After a successful upgrade: full HP, remove Damage Markers, optional move and legal attack in the same AP (p. 35).
      </p>
    </section>
  );
}
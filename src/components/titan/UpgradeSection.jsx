import { useState } from "react";
import { EDITIONS, UPGRADE_CAP, UPGRADE_COSTS } from "../../game/data.js";
import { upgradeBlock } from "../../game/powers.js";
import { player } from "../../game/state.js";
import { dieArt } from "./assets.js";
import Confirm from "./Confirm.jsx";

export default function UpgradeSection({ state, dispatch }) {
  const [to, setTo] = useState(null);
  const p = player(state, state.active);
  const paths = Object.entries(UPGRADE_COSTS[p.tier]);

  return (
    <div className="ts-upgrade">
      <div className="ts-row">
        <img className="ts-icon" src={dieArt("captain-upgrade")} alt="" />
        <div>
          <span className="ts-label">Captain Upgrade meter</span>
          <div className="ts-meter" role="img" aria-label={`${p.upgrade} of ${UPGRADE_CAP} Upgrade tokens`}>
            {Array.from({ length: UPGRADE_CAP }, (_, i) => <i key={i} className={i < p.upgrade ? "is-on" : ""} />)}
          </div>
          <span className="ts-note">
            {p.captainAlive ? `${EDITIONS[p.tier].label} Captain` : "Captain destroyed"} · {EDITIONS[p.edition].label} army
          </span>
          {state.tracker === "digital" && (
            <span className="ts-note">Digital tracker: the Captain card takes the new tier at full HP once you confirm the Fire result. Tokens are spent only here.</span>
          )}
        </div>
      </div>
      {paths.map(([tier, cost]) => {
        const reason = upgradeBlock(state, tier);
        return (
          <div key={tier}>
            <button className="ts-btn" disabled={Boolean(reason)} onClick={() => setTo(tier)}>
              Upgrade to {EDITIONS[tier].label} ({cost} tokens + 1 AP)
            </button>
            {reason && <p className="ts-note">{reason}</p>}
          </div>
        );
      })}
      {!paths.length && <p className="ts-note">Elite Captain: no further upgrade.</p>}
      {to && (
        <Confirm
          title={`Upgrade to ${EDITIONS[to].label}?`}
          text="Spend 1 AP on the physical dashboard."
          check="At least 1 AP is available, I am between actions, and a legal free square on my own baseline exists."
          action="Commit upgrade"
          onConfirm={() => dispatch({ type: "UPGRADE", to })}
          onClose={() => setTo(null)}
        />
      )}
    </div>
  );
}
import { useEffect, useRef } from "react";
import { DICE, ROLL_MS } from "../../game/data.js";
import { ORIENT, SIDES, turn } from "../../game/faces.js";
import { dieArt } from "./assets.js";

export default function Die({ die, face, roll, disabled, reason, onRoll }) {
  const cube = useRef(null);
  const info = DICE[die];
  const rolling = roll?.die === die;

  useEffect(() => {
    const el = cube.current;
    if (!rolling || !el?.animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [ax, ay] = ORIENT[face];
    const [bx, by] = ORIENT[roll.face];
    const end = [bx + 1080, by + 1440, 360];
    const at = (p) => turn(ax + (end[0] - ax) * p, ay + (end[1] - ay) * p, end[2] * p);
    const anim = el.animate(
      [
        { transform: at(0), offset: 0, easing: "linear" },
        { transform: at(0.72), offset: 0.5, easing: "cubic-bezier(.3,.75,.55,1)" },
        { transform: at(1), offset: 1 },
      ],
      { duration: ROLL_MS, fill: "forwards" },
    );
    anim.currentTime = Math.min(ROLL_MS, Math.max(0, Date.now() - roll.startedAt));
    return () => anim.cancel();
  }, [rolling, roll?.id]);

  const [x, y] = ORIENT[face];
  return (
    <button
      type="button"
      className={`ts-die ts-die-${die} ${rolling ? "is-rolling" : ""} ${disabled ? "is-off" : ""}`}
      onClick={onRoll}
      aria-disabled={disabled}
      aria-label={`Roll ${info.name} die, ${info.action}. ${reason || ""}`}
    >
      <span className="ts-scene" aria-hidden="true">
        <span className="ts-tilt">
          <span className="ts-cube" ref={cube} style={{ transform: turn(x, y, 0) }}>
            {info.faces.map((f, i) => (
              <span key={i} className={`ts-face ts-face-${SIDES[i]}`}>
                <img
                  src={dieArt(f.id)}
                  alt={f.label}
                  draggable="false"
                  onError={(e) => e.currentTarget.parentElement.classList.add("is-broken")}
                />
                <span className="ts-face-text">{f.label}</span>
              </span>
            ))}
          </span>
        </span>
      </span>
      <span className="ts-die-name">{info.name}</span>
      <span className="ts-die-action">{rolling ? "Rolling…" : info.action}</span>
    </button>
  );
}
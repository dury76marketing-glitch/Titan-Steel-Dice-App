import { useEffect, useRef, useState } from "react";
import { createBattleSession } from "../../game/session.js";
import { canAct, KEY } from "../../game/storage.js";
import { newGame } from "../../game/state.js";
import { DICE } from "../../game/data.js";
import { remainingMs } from "../../game/combat.js";
import { dieArt } from "./assets.js";

export function useBattle() {
  const [snapshot, setSnapshot] = useState(() => ({ state: newGame(), status: "loading", busy: false }));
  const [assets, setAssets] = useState({ ready: false, failed: false });
  const session = useRef(null);
  useEffect(() => {
    let channel;
    const active = createBattleSession({
      onChange: setSnapshot,
      broadcast: (rev) => channel?.postMessage({ rev }),
    });
    session.current = active;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(KEY);
        channel.onmessage = (event) => active.invalidate(event?.data?.rev);
      }
    } catch { /* IndexedDB CAS is sufficient */ }
    active.reload();
    return () => {
      active.dispose();
      channel?.close();
      if (session.current === active) session.current = null;
    };
  }, []);

  useEffect(() => {
    let gone = false;
    const ids = [...new Set(Object.values(DICE).flatMap((d) => d.faces.map((f) => f.id)))];
    let failed = false;
    Promise.all(ids.map((id) => new Promise((done) => {
      const img = new Image();
      img.onload = done;
      img.onerror = () => { failed = true; done(); };
      img.src = dieArt(id);
    }))).then(() => { if (!gone) setAssets({ ready: true, failed }); });
    return () => { gone = true; };
  }, []);

  const { state, status, busy } = snapshot;
  const roll = state.roll;
  useEffect(() => {
    if (!roll || !canAct(status) || busy) return;
    const left = () => remainingMs(roll, Date.now());
    const settle = () => session.current?.dispatch({ type: "SETTLE", rollId: roll.id });
    const timer = setTimeout(settle, left());
    const onVisible = () => { if (!document.hidden && left() === 0) settle(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [roll, status, busy]);

  return {
    ...snapshot, assets,
    dispatch: (action) => session.current?.dispatch(action),
    throwDie: (die) => session.current?.throwDie(die),
    startFresh: () => session.current?.startFresh(),
    reload: () => session.current?.reload(),
    isolate: () => session.current?.isolate(),
  };
}

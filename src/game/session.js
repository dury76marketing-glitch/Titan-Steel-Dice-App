import {canonicalBattleId,rekeyBattle,newBattleId} from "./battleIdentity.js";
import { reducer } from "./reducer.js";
import { isValidState, newGame } from "./state.js";
import { canAct, createStore } from "./storage.js";
import { rollFace } from "./random.js";
import { rollBlock } from "./combat.js";

// The controller owns lifecycle and write admission synchronously, independent of React renders.
export function createBattleSession({
  open = (signal) => createStore(undefined, { signal }),
  onChange = () => {}, broadcast = () => {}, timeoutMs = 4000,
  random = rollFace, now = Date.now,
} = {}) {
  let snapshot = { state: newGame(), status: "loading", busy: false };
  let epoch = 0, store = null, controller = null, timer = null, seenRev = 0, recoveryRev = null;
  let disposed = false;
  const publish = (patch) => {
    snapshot = { ...snapshot, ...patch };
    if (!disposed) onChange(snapshot);
  };
  const cancel = () => {
    epoch++;
    clearTimeout(timer);
    controller?.abort();
    controller = null;
    store?.close();
    store = null;
    recoveryRev = null;
  };
  const current = (generation) => !disposed && generation === epoch;
  const fail = (reason) => publish({ status: reason === "conflict" ? "conflict" : reason === "quota" ? "quota" : "unavailable", busy: false });
  async function reload() {
    if (disposed || snapshot.busy) return false;
    cancel();
    const generation = epoch;
    seenRev = 0;
    controller = new AbortController();
    const { signal } = controller;
    publish({ status: "loading", busy: false });
    // Covers opening, reading and migration as one deadline. Late completions cannot commit.
    timer = setTimeout(() => {
      if (!current(generation)) return;
      cancel();
      fail("unavailable");
    }, timeoutMs);
    try {
      const opened = await open(signal);
      if (!current(generation)) { opened.close(); return false; }
      store = opened;
      if (opened.kind !== "idb") { cancel(); fail("unavailable"); return false; }
      const loaded = await opened.load(signal);
      if (!current(generation)) return false;
      if (loaded.problem === "corrupt") {
        clearTimeout(timer);recoveryRev = loaded.rev;
        publish({ status: "corrupt" });
        return false;
      }
      if (loaded.problem) { cancel(); fail(loaded.problem); return false; }
      let state = loaded.state ?? newGame();
      // One CAS migration of an existing legacy battle; no gameplay fields change.
      const migrationId=loaded.state?.started&&!canonicalBattleId(state.battleId)?newBattleId():null;
      if(migrationId && seenRev<=state.rev){
        const upgraded={...rekeyBattle(state,migrationId),rev:state.rev+1};
        if(!isValidState(upgraded))throw new Error("Invalid battle identity migration");
        const saved=await opened.write(upgraded,signal);
        if(!current(generation))return false;
        if(!saved.ok){cancel();fail(saved.reason);return false;}
        state=upgraded;
        try{broadcast(state.rev);}catch{/* CAS remains authoritative */}
      }
      clearTimeout(timer);
      publish({ state, status: seenRev > state.rev ? "conflict" : "ready" });
      return snapshot.status === "ready";
    } catch {
      if (current(generation)) { cancel(); fail("unavailable"); }
      return false;
    }
  }
  function isolate() {
    if (disposed || snapshot.busy) return false;
    cancel();
    publish({ status: "memory", busy: false });
    return true;
  }
  async function write(next, expectedRev) {
    const generation = epoch;
    const updated = { ...next, rev: expectedRev + 1 };
    if (snapshot.status === "memory") {
      publish({ state: updated });
      return true;
    }
    // Admission precedes any asynchronous operation; simultaneous intents cannot race.
    publish({ busy: true });
    try {
      const result = await store.write(updated, controller?.signal);
      if (!current(generation)) return false;
      if (!result.ok) { fail(result.reason); return false; }
      publish({ state: updated, busy: false, status: seenRev > updated.rev ? "conflict" : "ready" });
      try { broadcast(updated.rev); } catch { /* CAS remains authoritative */ }
      return true;
    } catch {
      if (current(generation)) fail("unavailable");
      return false;
    }
  }
  function dispatch(action) {
    if (disposed || snapshot.busy || !canAct(snapshot.status)) return Promise.resolve(false);
    const before = snapshot.state;
    const id=action.begin&&["SETUP","NEW_GAME"].includes(action.type)?newBattleId():null;
    const next = reducer(before,id?{...action,setup:{...action.setup,battleId:id}}:action);
    if (next === before) return Promise.resolve(false);
    // Persistence invariant: a transition that would fail validation is refused, so the last
    // valid save stays authoritative and nothing is ever silently corrupted.
    if (!isValidState(next)) {
      console.error("Titan Steel: refused an invalid transition", action?.type);
      return Promise.resolve(false);
    }
    return write(next, before.rev);
  }
  function throwDie(die) {
    const s = snapshot.state;
    if (disposed || snapshot.busy || !canAct(snapshot.status) || rollBlock(s, die)) return Promise.resolve(false);
    const t = now();
    return dispatch({ type: "ROLL", die, face: random(), id: `${t.toString(36)}-${s.seq}`, now: t });
  }
  function startFresh() {
    // Recovery replaces only the exact damaged revision observed, never a newer save.
    if (disposed || snapshot.busy || snapshot.status !== "corrupt" || recoveryRev === null) return Promise.resolve(false);
    return write(newGame({ battleId: now().toString(36) }), recoveryRev);
  }
  function invalidate(rev) {
    if (disposed || snapshot.status === "memory" || !Number.isSafeInteger(rev) || rev < 0) return;
    seenRev = Math.max(seenRev, rev);
    if (snapshot.status === "ready" && !snapshot.busy && seenRev > snapshot.state.rev) publish({ status: "conflict" });
  }
  return {
    get: () => snapshot, reload, isolate, dispatch, throwDie, startFresh, invalidate,
    dispose() { disposed = true; cancel(); },
  };
}
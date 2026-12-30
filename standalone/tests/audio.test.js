import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  AUDIO_CUES, AUDIO_PREF, AUDIO_VOLUME, OUTCOME_CUES, audioFile, cueFor,
  createAudio, readPref, writePref,
} from "../../src/game/audio.js";
import { DICE } from "../../src/game/data.js";
import { newGame, player, ordinaryTotal } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";

const root = fileURLToPath(new URL("../../public/titan/audio/", import.meta.url));

const fakeMedia = () => {
  const made = [];
  const load = (url) => {
    const el = {
      url, plays: 0, pauses: 0, currentTime: 0, volume: 1, loop: false, muted: false,
      play() { this.plays++; return Promise.resolve(); },
      pause() { this.pauses++; },
    };
    made.push(el);
    return el;
  };
  const silent = { plays: 0, pauses: 0, currentTime: 0, loop: false, volume: 1, muted: false };
  return { load, made, byName: (name) => made.find((el) => el.url.endsWith(audioFile(name).split("/").pop())) ?? silent };
};

const memStore = () => {
  const map = new Map();
  return () => ({
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  });
};

const manualClock = () => {
  const jobs = new Map();
  let n = 0;
  return {
    set(fn) { const id = ++n; jobs.set(id, fn); return id; },
    clear(id) { jobs.delete(id); },
    run() { const fns = [...jobs.values()]; jobs.clear(); fns.forEach((fn) => fn()); },
    size: () => jobs.size,
  };
};

const make = (extra = {}) => {
  const media = fakeMedia();
  const clock = manualClock();
  const audio = createAudio({
    sources: Object.fromEntries(AUDIO_CUES.map((id) => [id, audioFile(id)])),
    load: media.load,
    store: memStore(),
    clock,
    ...extra,
  });
  return { audio, media, clock };
};

test("A01 all eight audio cues exist as local, non-empty files", () => {
  assert.deepEqual(AUDIO_CUES, ["roll", "settle", "hit", "counter", "evade", "absorb", "energy-earned", "upgrade-earned"]);
  AUDIO_CUES.forEach((id) => {
    const path = `${root}${audioFile(id).split("/").pop()}`;
    assert.ok(existsSync(path), `${id} missing`);
    assert.ok(statSync(path).size > 500, `${id} empty`);
    const head = readFileSync(path).subarray(0, 4).toString("latin1");
    assert.ok(head.startsWith("RIFF") || head.startsWith("ID3") || head.startsWith("\xff"), `${id} is not audio`);
  });
  assert.equal(audioFile("roll").endsWith(".wav"), true, "the tumble cue is the soft synthesized whoosh");
});

test("A02 assets are local paths, never external URLs", () => {
  AUDIO_CUES.forEach((id) => {
    const url = audioFile(id);
    assert.ok(url.startsWith("/titan/audio/"), url);
    assert.ok(!/https?:|^\/\//.test(url), url);
    assert.ok(/\.(mp3|wav)$/.test(url), url);
  });
  assert.equal(new Set(AUDIO_CUES.map(audioFile)).size, 8);
});

test("A03 sound is enabled by default and assets load lazily", () => {
  const { audio, media } = make();
  assert.equal(audio.isEnabled(), true);
  assert.equal(media.made.length, 0, "no media created before first play");
  assert.equal(readPref(memStore()), true);
});

test("A04 an accepted roll starts the rolling cue once, looping", () => {
  const { audio, media } = make();
  assert.equal(audio.startRoll("r1"), true);
  const roll = media.byName("roll");
  assert.equal(roll.plays, 1);
  assert.equal(roll.loop, true);
  assert.equal(roll.volume, AUDIO_VOLUME);
  assert.equal(roll.currentTime, 0);
});

test("A05 rapid taps and rerenders never duplicate the rolling cue", () => {
  const { audio, media } = make();
  audio.startRoll("r1");
  audio.startRoll("r1");
  audio.startRoll("r1");
  assert.equal(media.byName("roll").plays, 1);
  assert.equal(media.made.length, 1);
});

test("A06 settlement stops the roll, clicks, then plays one outcome cue", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  assert.equal(audio.settle("r1", "hit"), true);
  assert.equal(media.byName("roll").pauses, 1);
  assert.equal(media.byName("roll").currentTime, 0);
  assert.equal(media.byName("settle").plays, 1);
  assert.equal(media.byName("hit").plays, 0, "outcome waits for the settle click");
  clock.run();
  assert.equal(media.byName("hit").plays, 1);
  assert.equal(clock.size(), 0);
});

test("A07 a special power settles with the click only", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "settle");
  clock.run();
  assert.equal(media.byName("settle").plays, 1);
  OUTCOME_CUES.forEach((cue) => assert.equal(media.byName(cue).plays, 0, cue));
});

test("A08 settlement is exactly once per roll id", () => {
  const { audio, media } = make();
  audio.startRoll("r1");
  assert.equal(audio.settle("r1", "counter"), true);
  assert.equal(audio.settle("r1", "counter"), false);
  assert.equal(media.byName("settle").plays, 1);
  assert.equal(media.byName("counter").plays, 0);
});

test("A09 stale or recovered results stay silent", () => {
  const { audio, media } = make();
  assert.equal(audio.settle("recovered", "hit"), false, "no roll was started here");
  assert.equal(media.made.length, 0);
  audio.startRoll("r1");
  assert.equal(audio.settle("r2", "hit"), false, "a different id cannot settle");
  assert.equal(media.byName("settle").plays, 0);
  assert.equal(media.byName("roll").plays, 1);
});

test("A10 blocked rolls never start a cue", () => {
  const { audio, media } = make();
  assert.equal(audio.startRoll(null), false);
  assert.equal(audio.startRoll(""), false);
  assert.equal(media.made.length, 0);
});

test("A11 disabling stops sound immediately and clears queued cues", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "hit");
  assert.equal(clock.size(), 1);
  audio.setEnabled(false);
  assert.equal(clock.size(), 0, "queued outcome cue cleared");
  assert.equal(media.byName("roll").pauses >= 1, true);
  clock.run();
  assert.equal(media.byName("hit").plays, 0);
  assert.equal(audio.startRoll("r2"), false, "no playback while off");
});

test("A12 re-enabling resumes from the next event without replay", () => {
  const { audio, media } = make();
  audio.startRoll("r1");
  audio.setEnabled(false);
  audio.setEnabled(true);
  assert.equal(media.byName("hit").plays, 0);
  assert.equal(media.byName("settle").plays, 0);
  audio.startRoll("r2");
  assert.equal(media.byName("roll").plays, 2);
});

test("A13 the preference is stored separately from the battle and reloaded", () => {
  const store = memStore();
  writePref(store, false);
  assert.equal(readPref(store), false);
  const audio = createAudio({ sources: {}, load: () => null, store, clock: manualClock() });
  assert.equal(audio.isEnabled(), false);
  assert.equal(store().getItem(AUDIO_PREF), JSON.stringify({ enabled: false }));
});

test("A14 unavailable storage keeps the preference for the session", () => {
  const store = () => { throw new Error("blocked"); };
  const audio = createAudio({ sources: {}, load: () => null, store, clock: manualClock() });
  assert.equal(audio.isEnabled(), true, "defaults to on");
  assert.equal(audio.setEnabled(false), false);
  assert.equal(audio.isEnabled(), false, "kept in memory");
  assert.equal(audio.setEnabled(true), true);
});

test("A15 a rejected play() never throws and is reported", async () => {
  const clock = manualClock();
  const audio = createAudio({
    sources: { roll: audioFile("roll") },
    load: () => ({ play: () => Promise.reject(new Error("blocked")), pause() {}, currentTime: 0, volume: 1 }),
    store: memStore(),
    clock,
  });
  assert.equal(audio.startRoll("r1"), true);
  await Promise.resolve();
  assert.equal(audio.isBlocked(), true);
});

test("A16 a missing asset keeps gameplay running silently", () => {
  let created = 0;
  const audio = createAudio({
    sources: Object.fromEntries(AUDIO_CUES.map((id) => [id, audioFile(id)])),
    load: () => { created++; return null; },
    store: memStore(),
    clock: manualClock(),
  });
  assert.equal(audio.startRoll("r1"), false, "no cue when the element cannot load");
  assert.doesNotThrow(() => audio.settle("r1", "hit"));
  assert.doesNotThrow(() => audio.stopAll());
  assert.ok(created <= 6, "at most one attempt per cue");
});

test("A17 stopAll silences everything, including background returns", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "evade");
  audio.stopAll();
  assert.equal(clock.size(), 0);
  clock.run();
  assert.equal(media.byName("evade").plays, 0);
  assert.equal(audio.settle("r1", "evade"), false, "roll id cleared");
});

test("A18 a new roll during the settle sequence drops the stale cue", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "absorb");
  audio.startRoll("r2");
  clock.run();
  assert.equal(media.byName("absorb").plays, 0);
  assert.equal(media.byName("roll").plays, 2);
});

test("A19 unlock primes every element silently inside the gesture", () => {
  const { audio, media } = make();
  audio.unlock();
  assert.equal(media.made.length, 8);
  media.made.forEach((el) => { assert.equal(el.plays, 1); assert.equal(el.muted, true); });
  audio.unlock();
  media.made.forEach((el) => assert.equal(el.plays, 1, "unlock runs once"));
});

test("A20 every die face maps to the intended cue", () => {
  for (const die of ["attack", "fire"]) {
    DICE[die].faces.forEach((face, index) => {
      const cue = cueFor({ die, face: index });
      assert.equal(cue, OUTCOME_CUES.includes(face.outcome) ? face.outcome : "settle", `${die} ${index}`);
    });
  }
  for (let face = 0; face < 6; face++) assert.equal(cueFor({ die: "special", face }), "settle");
  assert.equal(cueFor(null), "settle");
});

test("A21 audio never changes gameplay, randomness or energy", () => {
  const play = (audio) => {
    let s = newGame();
    const id = "same-id";
    s = reducer(s, { type: "ROLL", die: "attack", face: 2, id, now: 1000 });
    audio?.startRoll(id);
    s = reducer(s, { type: "SETTLE", rollId: id });
    audio?.settle(id, cueFor(s.result));
    return { faces: s.faces, ex: s.ex, ordinary: ordinaryTotal(player(s, 2)) };
  };
  const silent = play(null);
  const { audio } = make();
  const loud = play(audio);
  assert.deepEqual(loud, silent);
});

test("A22 separate controllers never share a roll id", () => {
  const a = make();
  const b = make();
  a.audio.startRoll("expert-1");
  assert.equal(b.audio.settle("expert-1", "hit"), false, "practice session stays silent");
  assert.equal(b.media.made.length, 0);
});

test("A23 cueFor covers the six special faces and settle fallback", () => {
  assert.equal(cueFor({ die: "attack", face: 0 }), "hit");
  assert.equal(cueFor({ die: "attack", face: 3 }), "counter");
  assert.equal(cueFor({ die: "fire", face: 4 }), "absorb");
  assert.equal(cueFor({ die: "fire", face: 5 }), "evade");
  assert.equal(cueFor({ die: "unknown", face: 0 }), "settle");
});

test("A24 a tap starts the tumble at once and the admitted roll adopts it", () => {
  const { audio, media } = make();
  assert.equal(audio.kickRoll(), true);
  assert.equal(media.byName("roll").plays, 1);
  assert.equal(audio.kickRoll(), false, "a second tap never restarts the cue");
  assert.equal(audio.startRoll("r1"), true);
  assert.equal(media.byName("roll").plays, 1, "the admitted roll adopts the running cue");
  assert.equal(audio.settle("r1", "hit"), true);
  assert.equal(media.byName("roll").pauses >= 1, true, "settlement still stops the tumble");
});

test("A25 turning the switch on gives one confirmation click", () => {
  const { audio, media } = make();
  audio.setEnabled(false);
  assert.equal(audio.preview(), false, "no click while sound is off");
  audio.setEnabled(true);
  assert.equal(audio.preview(), true);
  assert.equal(media.byName("settle").plays, 1);
  assert.equal(media.byName("roll").plays, 0, "a confirmation never starts the tumble");
});

test("A26 a refused prime never leaves the cues muted", async () => {
  const made = [];
  const load = (url) => {
    const el = {
      url, plays: 0, pauses: 0, muted: false, volume: 1, loop: false, currentTime: 0,
      play() { this.plays++; return Promise.reject(new Error("blocked")); },
      pause() { this.pauses++; },
    };
    made.push(el);
    return el;
  };
  const audio = createAudio({
    sources: Object.fromEntries(AUDIO_CUES.map((id) => [id, audioFile(id)])),
    load, store: memStore(), clock: manualClock(),
  });
  audio.unlock();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(audio.isBlocked(), true, "a refused prime is reported");
  const roll = made.find((el) => el.url.endsWith(audioFile("roll").split("/").pop()));
  assert.equal(roll.muted, false, "the cue must not stay muted after a refused prime");
  audio.startRoll("r1");
  assert.equal(roll.plays, 2);
  assert.equal(roll.muted, false);
});

test("A27 a reward alert plays once, after the settlement click", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  assert.equal(audio.settle("r1", "settle"), true);
  assert.equal(audio.alert("energy-earned"), true);
  assert.equal(media.byName("energy-earned").plays, 0, "no chime before the click finishes");
  assert.equal(media.byName("settle").plays, 1);
  clock.run();
  assert.equal(media.byName("energy-earned").plays, 1);
});

test("A28 a newer roll cancels a queued alert", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "settle");
  audio.alert("upgrade-earned");
  audio.startRoll("r2");
  clock.run();
  assert.equal(media.byName("upgrade-earned").plays, 0, "the stale chime is dropped");
  assert.equal(media.byName("roll").plays, 2);
});

test("A29 an older settlement never sounds after a newer roll settled", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "hit");
  audio.startRoll("r2");
  audio.settle("r2", "evade");
  clock.run();
  assert.equal(media.byName("hit").plays, 0, "stale outcome cue dropped");
  assert.equal(media.byName("evade").plays, 1);
});

test("A30 disabling drops a queued alert and blocks new ones", () => {
  const { audio, media, clock } = make();
  audio.startRoll("r1");
  audio.settle("r1", "settle");
  audio.alert("energy-earned");
  audio.setEnabled(false);
  assert.equal(clock.size(), 0);
  clock.run();
  assert.equal(media.byName("energy-earned").plays, 0);
  assert.equal(audio.alert("upgrade-earned"), false);
});

test("A31 priming never plays while sound is off", () => {
  const { audio, media } = make();
  audio.setEnabled(false);
  assert.equal(audio.unlock(), false);
  assert.equal(media.made.length, 0, "no elements created, no priming playback");
  audio.setEnabled(true);
  assert.equal(audio.unlock(), true);
  assert.equal(media.made.length, 8);
});

test("A32 only the two reward alerts are accepted", () => {
  const { audio, media, clock } = make();
  assert.equal(audio.alert("roll"), false);
  assert.equal(audio.alert("nope"), false);
  assert.equal(clock.size(), 0);
  assert.equal(media.made.length, 0);
});
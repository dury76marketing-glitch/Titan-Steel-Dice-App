// Source: TITAN STEEL Customer Rulebook V1.24 / game-rules-v1.24.json. Pure data, no UI.
// One authoritative edition label: every active surface reads it from here.
export const RULEBOOK = "1.24";
/** Earlier editions whose saves stay compatible. Normalized on load, never discarded. */
export const LEGACY_RULEBOOKS = ["1.23"];
export const ROLL_MS = 2000;

const f = (id, outcome, label) => ({ id, outcome, label });
const counter = f("counterattack", "counter", "Counterattack");
const absorb = f("energy-absorption", "absorb", "Energy Absorption");
const evade = f("evasion", "evade", "Evasion");

export const POWER_LABELS = {
  "emp-blackout": "EMP Blackout",
  "orbital-laser": "Orbital Laser",
  "nano-regeneration": "Nano Regeneration",
  "turbo-drive": "Turbo Drive",
  "energy-warp": "Energy Warp",
  "captain-upgrade": "Captain Upgrade",
};
export const ORDINARY = ["emp-blackout", "orbital-laser", "nano-regeneration", "turbo-drive", "energy-warp"];

const combat = (hitId) => [
  f(hitId, "hit", "Hit"), f(hitId, "hit", "Hit"), f(hitId, "hit", "Hit"), counter, absorb, evade,
];

export const DICE = {
  attack: { name: "Attack", action: "Close Combat", faces: combat("attack-hit") },
  fire: { name: "Fire", action: "Shooting", faces: combat("fire-hit") },
  special: {
    name: "Special Powers",
    action: "Collect Power",
    faces: [...ORDINARY, "captain-upgrade"].map((id) => f(id, id, POWER_LABELS[id])),
  },
};

export const EDITIONS = {
  standard: { label: "Standard", capacity: 3 },
  advanced: { label: "Advanced", capacity: 4 },
  elite: { label: "Elite", capacity: 6 },
};
export const UPGRADE_CAP = 6;
export const UPGRADE_COSTS = { standard: { advanced: 2, elite: 4 }, advanced: { elite: 4 }, elite: {} };
export const ROBOTS = ["C", "R1", "R2", "R3", "R4"];
export const MODES = { "1v1": "1 vs 1", "2v2": "2 vs 2", ffa: "Free-for-all" };

export const POWER_INFO = {
  "emp-blackout": { page: 30, text: "Every surviving unmarked opponent skips their next own turn. Allies are unaffected and skips never stack." },
  "orbital-laser": { page: 31, text: "Deal 1 HP to 1–5 different enemy robots anywhere, all together. An active Shield blocks it. No die, reply or damage boost." },
  "nano-regeneration": { page: 32, text: "Restore up to 2 HP to each surviving own robot including the Captain (never above max, no resurrection). At least one must be damaged." },
  "turbo-drive": { page: 33, text: "Spend 1 AP and gain 2 AP this turn (net +1). No extra planned attack and no carryover." },
  "energy-warp": { page: 34, text: "Warp one robot to a free Energy Field, or a linked group of 2–4 to empty legal squares. A legal follow-up attack may be made in the same AP. Group follow-up needs a valid anchored line and uses one shared die. No Group Charge." },
  "captain-upgrade": { page: 35, text: "Living non-Elite Captain only. Redeploy on a legal own baseline square at full HP." },
};
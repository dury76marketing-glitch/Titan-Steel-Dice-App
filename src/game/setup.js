// One draft contract shared by fresh and replacement battle setup.
// A digital battle must have an explicit, valid faction for every participating seat.
import { EDITIONS, MODES } from "./data.js";
import { isFaction } from "./army.js";

export const seatCount = (mode) => mode === "1v1" ? 2 : 4;
const own = (map, key) => Object.hasOwn(map, key);
export function setupOf(state) {
  return {
    mode: state.mode,
    start: 1,
    tracker: state.tracker === "digital" ? "digital" : "physical",
    editions: Array.from({ length: 4 }, (_, i) => state.players[i]?.edition || "standard"),
    factions: Array.from({ length: 4 }, (_, i) => state.players[i]?.army?.factionId || null),
  };
}
export function validSetup(setup) {
  if (!setup || !own(MODES, setup.mode) || !["physical", "digital"].includes(setup.tracker)) return false;
  const count = seatCount(setup.mode);
  if (!Number.isInteger(setup.start) || setup.start < 1 || setup.start > count) return false;
  if (!Array.isArray(setup.editions) || !Array.isArray(setup.factions)) return false;
  for (let i = 0; i < count; i++) {
    if (!own(EDITIONS, setup.editions[i])) return false;
    if (setup.tracker === "digital" && !isFaction(setup.factions[i])) return false;
  }
  return true;
}

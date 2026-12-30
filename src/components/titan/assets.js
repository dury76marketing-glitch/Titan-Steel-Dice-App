// Local, relative-safe asset URLs (works at a domain root or a sub-path).
const base = `${import.meta.env.BASE_URL || "/"}titan/`;

export const dieArt = (id) => `${base}dice/${id}.webp`;
export const fieldArt = (id) => `${base}fields/${id}.webp`;
export const terrainArt = (id) => `${base}terrain/${id}.webp`;
export const logo = `${base}brand/logo-ts.png`;
// Official V1.24 Ring-Out teaching figures (unmodified rulebook artwork).
export const illustrationArt = (id) => `${base}illustrations/${id}.webp`;

// AUDIO-01 / AUDIO-02 cues, served from the app's own public directory.
import { audioFile } from "../../game/audio.js";
export { AUDIO_CUES } from "../../game/audio.js";
export const audioArt = (id) => audioFile(id, `${base}audio/`);
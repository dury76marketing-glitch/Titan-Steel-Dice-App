/* global URL, console, process */
// Rendered-interface check for V1.9.2: the setup step must show faction logos and editions,
// and the started battle must show five robot cards with the correct starting HP.
// Run from the app root: node standalone/tests/verify-setup-render.mjs
import { createServer } from "vite";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import { fileURLToPath } from "node:url";

const server = await createServer({
  configFile: false, css:{postcss:{plugins:[]}}, root: fileURLToPath(new URL("../../", import.meta.url)), logLevel: "error", appType: "custom",
  server: { middlewareMode: true },
  esbuild: { jsx: "automatic", jsxImportSource: "react" },
});

const load = async (path) => (await server.ssrLoadModule(path)).default;
const SetupFields = await load("/src/components/titan/SetupFields.jsx");
const ArmyPanel = await load("/src/components/titan/ArmyPanel.jsx");
const StartSetup = await load("/src/components/titan/StartSetup.jsx");
const NewGame = await load("/src/components/titan/NewGame.jsx");
await server.ssrLoadModule("/src/components/titan/TitanApp.jsx");

const { reducer } = await server.ssrLoadModule("/src/game/reducer.js");
const { newGame } = await server.ssrLoadModule("/src/game/state.js");

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok, detail });
const count = (html, needle) => html.split(needle).length - 1;

const base = { mode: "1v1", editions: ["standard", "advanced"], start: 1, factions: ["titan", "scorpion"] };

const opening = renderToStaticMarkup(React.createElement(StartSetup, { state: newGame(), dispatch() {} }));
check("startup shows the setup step open", opening.includes("Start battle") && !opening.includes("<details"));
check("startup offers the tracker choice", opening.includes("Physical markers") && opening.includes("Digital robot tracker"));

const physical = renderToStaticMarkup(React.createElement(SetupFields, { setup: { ...base, tracker: "physical" }, onChange() {} }));
check("physical hides faction logos", count(physical, "ts-faction-card") === 0);
check("physical still offers editions", count(physical, "ts-choice-row") >= 2);

const digital = renderToStaticMarkup(React.createElement(SetupFields, { setup: { ...base, tracker: "digital" }, onChange() {} }));
check("digital shows four logo cards per player", count(digital, "ts-faction-card") === 8, `${count(digital, "ts-faction-card")} cards`);
for (const name of ["TITAN", "SCORPION", "COLOSSUS", "INFERNUS"]) {
  check(`${name} logo card rendered`, digital.includes(name) && digital.includes(`/titan/factions/${name.toLowerCase()}/logo.webp`));
}
check("faction choice precedes edition", digital.indexOf(">Faction<") < digital.indexOf(">Edition<"), `${digital.indexOf(">Faction<")} < ${digital.indexOf(">Edition<")}`);
check("edition chips rendered", count(digital, "Standard") >= 1 && count(digital, "Advanced") >= 1 && count(digital, "Elite") >= 1);
check("selected faction is marked", count(digital, "is-on") === 2, `${count(digital, "is-on")} selected`);

// The start step commits the whole draft and marks the battle begun.
const started = reducer(newGame(), { type: "SETUP", begin: true, setup: { ...base, tracker: "digital" } });
check("SETUP begins the battle", started.started === true);
check("SETUP keeps the chosen factions", started.players.map((p) => p.army.factionId).join(",") === "titan,scorpion");
check("SETUP keeps the chosen editions", started.players.map((p) => p.army.originalEdition).join(",") === "standard,advanced");

const panel = renderToStaticMarkup(React.createElement(ArmyPanel, { state: started, dispatch() {} }));
check("five robot cards under the dice", count(panel, 'class="ts-unit ') === 5, `${count(panel, 'class="ts-unit ')} cards`);
check("captain starts at 5 HP (standard)", panel.includes("5/5"));
check("robots start at 4 HP (standard)", count(panel, 'ts-unit-hp">4/4') === 4, `${count(panel, 'ts-unit-hp">4/4')} robots`);
check("official artwork used", panel.includes("/titan/factions/titan/c-standard.webp"));

const advanced = reducer(newGame(), { type: "SETUP", begin: true, setup: { mode: "1v1", editions: ["advanced", "elite"], start: 1, factions: ["colossus", "infernus"], tracker: "digital" } });
const advancedPanel = renderToStaticMarkup(React.createElement(ArmyPanel, { state: advanced, dispatch() {} }));
check("advanced robots start at 5 HP", count(advancedPanel, "5/5") >= 4, `${count(advancedPanel, "5/5")} cards at 5/5`);

const missing = renderToStaticMarkup(React.createElement(StartSetup, { state: newGame({tracker:"digital"}), dispatch() {} }));
// A migrated digital draft may have a valid retained choice. A fresh physical draft never assumes one.
const four = renderToStaticMarkup(React.createElement(SetupFields, { setup: { ...base, mode:"ffa", factions:["titan","scorpion","colossus","infernus"], editions:["standard","advanced","elite","standard"], tracker:"digital" }, onChange() {} }));
check("four player setup displays 16 logo choices", count(four,"ts-faction-card") === 16);
const replaced = renderToStaticMarkup(React.createElement(NewGame, {state:started,dispatch() {},onClose() {}}));
check("replacement uses full shared setup, not dialog",replaced.includes("ts-start") && !replaced.includes("<dialog") && replaced.includes("Starting a new battle"));
check("replacement preserves chosen factions in draft",count(replaced,"is-on") === 2);
check("all player armies are selectable below dice",count(panel,"ts-army-player-switch") === 1 && panel.includes("Player 2"));
check("digital draft uses official faction registry",missing.includes("ts-faction-card"));
await server.close();
let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}${r.detail ? ` (${r.detail})` : ""}`);
}
console.log(`\n${results.length - failed}/${results.length} rendered checks pass`);
process.exit(failed ? 1 : 0);
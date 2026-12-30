import {useState} from "react";
import { POWER_INFO, POWER_LABELS, RULEBOOK } from "../../game/data.js";
import { dieArt, fieldArt, terrainArt } from "./assets.js";
import { RULES, FIELDS, HAZARDS } from "./rulesText.js";
export default function RulesPanel() {
  const [query,setQuery]=useState("");
  const q=query.trim().toLowerCase();
  const match=(...words)=>!q||words.join(" ").toLowerCase().includes(q);
  const rules=[["Setup & army editions (pp. 3–9, 40–42)",["Each player has one Captain and four Combat Robots. Start with two Standard armies on Pattern X. Choose 1 vs 1, 2 vs 2 (seats 1+3 vs 2+4), or four-player free-for-all. Choose a starting player randomly and deploy clockwise on legal free baseline squares. Both token reserves start empty.","Standard Captain/robot HP 5/4; Advanced 5/5; Elite 6/6. Only Elite Captain base damage is 2 HP; all other base damage is 1 HP. Group Charge always 1 HP per member. Original army power slots 3/4/6.","Track HP, movement, AP, used attacks, fields, links and rounds on the physical board. The app tracks dice, energy reserves, Captain evolution and player status."]],["Movement & AP (pp. 11–15)",["Normally 3 AP per turn. Move up to 3 steps in any of 8 directions, one square at a time. Move only, attack only, move then attack or attack then move; no move–attack–move.","Close Combat range 1–2; Shooting range 3 (5 with active Targeting). Both require a clear straight horizontal, vertical or diagonal line. Mark one planned attack per robot per own turn."]],...RULES].filter(([title,lines])=>match(title,...lines));
  const fields=FIELDS.filter(x=>match("energy fields",...x));
  const hazards=HAZARDS.filter(x=>match("hazards",...x));
  const powers=Object.entries(POWER_INFO).filter(([id,info])=>match("special powers",POWER_LABELS[id],info.text));
  return <section className="ts-panel ts-rulebook">
    <h1>Rules reference</h1><p className="ts-note">Customer Rulebook V{RULEBOOK} · page references</p>
    <label className="ts-search">Find a rule<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. Charge, Shield, Upgrade"/></label>
    {rules.map(([title,lines])=><details key={title} className="ts-panel" open={q?true:undefined}><summary>{title}</summary><ul>{lines.map(l=><li key={l}>{l}</li>)}</ul></details>)}
    {fields.length>0&&<details className="ts-panel" open={q?true:undefined}><summary>Energy Fields (pp. 19–21)</summary><ul className="ts-tokens">{fields.map(([id,name,text])=><li key={id}><img src={fieldArt(id)} alt="" loading="lazy"/><span><strong>{name}</strong><small>{text}</small></span></li>)}</ul><p className="ts-note">Only the occupant benefits. Power expires at next own turn; a used field cannot recharge the same turn.</p></details>}
    {hazards.length>0&&<details className="ts-panel" open={q?true:undefined}><summary>Hazard artwork (pp. 36–39)</summary><div className="ts-hazards">{hazards.map(([id,name])=><figure key={id}><img src={terrainArt(id)} alt="" loading="lazy"/><figcaption>{name}</figcaption></figure>)}</div></details>}
    {powers.length>0&&<details className="ts-panel" open={q?true:undefined}><summary>Special Powers (pp. 29–35)</summary><ul className="ts-tokens">{powers.map(([id,info])=><li key={id}><img src={dieArt(id)} alt="" loading="lazy"/><span><strong>{POWER_LABELS[id]} (p. {info.page})</strong><small>{info.text}</small></span></li>)}</ul></details>}
    {!rules.length&&!fields.length&&!hazards.length&&!powers.length&&<p>No matching rule. Try another word.</p>}
  </section>;
}
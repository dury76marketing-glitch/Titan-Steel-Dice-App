import test from "node:test";
import assert from "node:assert/strict";
import { newGame, player, isValidState } from "../../src/game/state.js";
import { reducer } from "../../src/game/reducer.js";
import { setupOf, validSetup, seatCount } from "../../src/game/setup.js";
import { summary } from "../../src/game/army.js";
import { migrate } from "../../src/game/storage.js";
import { LANGUAGES } from "../../src/i18n/languages.js";

test("S01 fresh setup defaults to physical, no implicit digital faction", () => {
  const draft = setupOf(newGame());
  assert.equal(draft.tracker, "physical");
  assert.deepEqual(draft.factions, [null,null,null,null]);
  assert(validSetup(draft));
  assert(!validSetup({...draft,tracker:"digital"}));
});
test("S02 digital start requires all relevant factions and exact valid inputs", () => {
  const s = newGame(), draft = {...setupOf(s),tracker:"digital",factions:["scorpion",null]};
  for (const bad of [draft,{...draft,factions:["scorpion","fake"]},{...draft,factions:["titan","scorpion"],start:3},{...draft,factions:["titan","scorpion"],editions:["standard","fake"]}]) {
    assert.equal(reducer(s,{type:"SETUP",setup:bad,begin:true}),s);
  }
  assert.equal(s.started,false);
});
for (const mode of ["1v1","2v2","ffa"]) test("S03 correct rosters and editions for "+mode,()=>{
  const s=newGame(), count=seatCount(mode);
  const draft={...setupOf(s),mode,tracker:"digital",factions:["infernus","colossus","scorpion","titan"],editions:["elite","advanced","standard","elite"],start:count};
  const next=reducer(s,{type:"SETUP",setup:draft,begin:true});
  assert(next.started); assert.equal(next.active,count); assert.equal(next.players.length,count);
  for(const p of next.players){assert.equal(p.army.factionId,draft.factions[p.id-1]);assert.equal(summary(p.army).remainingHP,p.edition==="elite"?30:p.edition==="advanced"?25:21)}
  assert(isValidState(next));assert.equal(migrate(next),next);
});
test("S04 saved physical battle cannot be modified by opening setup or invalid replacement",()=>{
  const s={...newGame(),started:true,rev:3};
  const draft={...setupOf(s),tracker:"digital",factions:["titan",null]};
  assert.equal(reducer(s,{type:"SETUP",setup:draft,begin:true}),s);
  assert.equal(reducer(s,{type:"NEW_GAME",setup:draft,begin:true}),s);
  assert.equal(s.started,true);assert.equal(s.rev,3);
  assert.equal(migrate(s),s);
});
test("S05 confirmed new game switches old physical save to digital with chosen artwork",()=>{
  const s={...newGame(),started:true,rev:5};
  const draft={...setupOf(s),tracker:"digital",factions:["scorpion","infernus"],editions:["advanced","elite"],battleId:"replacement"};
  const next=reducer(s,{type:"NEW_GAME",setup:draft,begin:true});
  assert(next.started);assert.equal(next.battleId,"replacement");assert.equal(player(next,1).army.factionId,"scorpion");assert.equal(player(next,2).army.factionId,"infernus");
  assert.equal(player(s,1).army,null);
});
test("S06 physical start still valid and has no robot ledger",()=>{
  const s=newGame();
  const next=reducer(s,{type:"SETUP",setup:setupOf(s),begin:true});
  assert(next.started);assert(next.players.every(p=>p.army===null));
});
test("S07 saved faction draft preserves selections and does not change original state",()=>{
  const s=newGame({mode:"1v1",tracker:"digital",factions:["colossus","infernus"],editions:["elite","standard"]});
  const d=setupOf(s);d.factions[0]="titan";d.editions[0]="standard";
  assert.equal(player(s,1).army.factionId,"colossus");assert.equal(player(s,1).edition,"elite");
});
test("S08 all 29 locales have the new setup labels",async()=>{
  for(const {code} of LANGUAGES) {
    const {default:d}=await import("../../src/i18n/dictionaries/"+code+".js");
    for(const k of ["setup.resume","setup.chooseFactions","setup.replaceWarning"]) assert.equal(typeof d[k],"string",code+":"+k);
  }
});
test("S09 opponent damage is recorded immediately but planned attacks cannot be marked out of turn",()=>{
  const s=newGame({mode:"1v1",tracker:"digital",factions:["scorpion","infernus"]});
  const next=reducer(s,{type:"ARMY_DAMAGE",player:2,slot:"R1",amount:1});
  assert.equal(player(next,2).army.units[0].hp,3);
  assert.equal(player(next,1).army.units[0].hp,4);
  assert.equal(reducer(next,{type:"ARMY_MARK",player:2,slot:"R1",ownTurn:true}),next);
  assert.equal(reducer({...next,skipping:true},{type:"ARMY_MARK",player:1,slot:"R1",ownTurn:true}).players[0].army.units[0].attackUsed,false);
});

import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS, LESSONS, practiceStart, practiceAction, matchesStep, readProgress, saveProgress } from "../../src/game/learn.js";
import { reducer } from "../../src/game/reducer.js";
import { isValidState, newGame } from "../../src/game/state.js";
import { phase } from "../../src/components/titan/phase.js";
import { ROLL_MS } from "../../src/game/data.js";

const actionOf = step => {
  const a={...step};
  if(a.type==="GROUP"&&!a.members)a.members=[{robot:"R1",player:2,target:"R1"},{robot:"R2",player:2,target:"R2"}];
  return a;
};
test("four ordered rulebook learning levels, every lesson valid",()=>{
 assert.equal(LEVELS.length,4);assert.equal(LESSONS.length,12);
 assert.deepEqual(LEVELS.map(x=>x.range),["pp. 9–18","pp. 19–28","pp. 29–35","pp. 9–11, 36–39"]);
 for(const l of LESSONS){assert.ok(l.steps.length);for(const step of l.steps.filter(x=>x.kind==="quiz"))assert.ok(step.options[step.correct]);}
});
for (const [i,lesson] of LESSONS.entries()) test("Practice scenario: "+lesson.title,()=>{
  let state=practiceStart(i);const live=newGame();
  for(const step of lesson.steps){
    if(step.kind!=="action")continue;
    assert.equal(practiceAction(state,step,{type:"INVALID"},0),state);
    const next=practiceAction(state,step,actionOf(step),10000+state.seq);
    assert.notEqual(next,state,step.prompt);
    assert.ok(isValidState(next),step.prompt);
    if(step.type==="ROLL"){assert.equal(next.roll.face,step.face);assert.equal(ROLL_MS,2000);state=reducer(next,{type:"SETTLE",rollId:next.roll.id});}
    else state=next;
    assert.ok(isValidState(state));
  }
  assert.deepEqual(live,newGame());assert.equal(state.roll,null);
});
test("progress is monotonic, bounded, and survives optional storage",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 assert.equal(readProgress(storage),0);saveProgress(storage,3);saveProgress(storage,2);assert.equal(readProgress(storage),3);
 saveProgress(storage,999);assert.equal(readProgress(storage),LESSONS.length);assert.equal(readProgress(null),0);
});
test("live phase highlights defender and correct special die",()=>{
 let s=reducer(newGame(),{type:"ROLL",die:"attack",face:4,id:"r",now:10});
 assert.equal(phase(s).who,1);
 s=reducer(s,{type:"SETTLE",rollId:"r"});assert.equal(phase(s).who,2);
 s=reducer(s,{type:"COLLECT"});assert.equal(phase(s).title,"Roll to collect power");assert.equal(phase(s).who,2);
});
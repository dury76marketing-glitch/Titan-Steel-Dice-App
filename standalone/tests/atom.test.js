import test from "node:test";
import assert from "node:assert/strict";
import {RULEBOOK} from "../../src/atom/rulebook.js";
import {FAQ} from "../../src/atom/faq.js";
import {lookup,searchPages,pageByNumber} from "../../src/atom/knowledge.js";
import {answerAtom,buildRequest,validateAnswer} from "../../src/atom/answerServer.js";
test("all 43 physical pages present, source evidence retained",()=>{
 assert.equal(RULEBOOK.version,"1.24");assert.equal(RULEBOOK.pages.length,43);
 assert.deepEqual(RULEBOOK.pages.map(p=>p.page),Array.from({length:43},(_,i)=>i+1));
 assert.ok(RULEBOOK.pages.every(p=>p.title&&p.text.length>100));
 assert.match(pageByNumber(35).text,/2 tokens/);assert.match(pageByNumber(35).text,/4 tokens/);
});
for(const f of FAQ)test("reviewed question and valid references: "+f.id,()=>{
 const r=lookup(f.question);assert.equal(r.kind,"verified");assert.equal(r.answer,f.answer);
 assert.deepEqual(r.pages,f.pages);assert.ok(r.pages.every(n=>pageByNumber(n)));
 for(const a of f.aliases)assert.equal(lookup(a).answer,f.answer);
});
test("reject empty and oversized",()=>{for(const q of ["","   ",null,"a".repeat(501)])assert.equal(lookup(q).kind,"invalid");});
test("unrelated query refuses invented rules",()=>assert.equal(lookup("xyzzy quux") .kind,"unknown"));
test("free form searches matching source pages without pretending certainty",()=>{
 const r=lookup("When a robot enters a Black Hole, what happens to it?");
 assert.equal(r.kind,"reference");assert.ok(r.pages.length>0);
 assert.ok(searchPages("Black Hole fall").some(p=>[36,37,38].includes(p.page)));
});
test("tested English quick answer bypasses provider",async()=>{
 assert.equal((await answerAtom("captain upgrade",()=>{throw new Error("must not call");})).kind,"verified");
});
test("valid provider answer requires actual exact evidence",async()=>{
 const q="What is the maximum reach of a shot on a Targeting field?";
 const r=await answerAtom(q,({sources})=>{
  const p=sources.find(p=>p.page===19); assert.ok(p);
  return {supported:true,answer:"Five squares.",evidence:[{page:19,quote:"Extend the occupant’s Shooting range from 3"}]};
 });
 assert.equal(r.kind,"ai");assert.deepEqual(r.pages,[19]);
});
test("invented citation rejected",()=>{
 const r=buildRequest("targeting field");
 assert.equal(validateAnswer({supported:true,answer:"Ten squares.",evidence:[{page:19,quote:"Targeting gives ten squares."}]},r.sources),null);
});
test("missing and unsupported citations rejected",()=>{
 const r=buildRequest("targeting field");
 for(const bad of [{supported:true,answer:"yes",evidence:[]},{supported:false,answer:"no",evidence:[{page:19,quote:"Extend the occupant’s Shooting range from 3"}]},{supported:true,answer:"yes",evidence:[{page:1000,quote:"Extend the occupant’s Shooting range from 3"}]}])assert.equal(validateAnswer(bad,r.sources),null);
});
test("provider failure, bad JSON and unsupported output return local source results",async()=>{
 const q="Can I shoot across a hole?";
 for(const generate of [()=>{throw new Error("offline");},()=>"{bad",()=>({supported:false})])assert.deepEqual(await answerAtom(q,generate),lookup(q));
});
test("server sends only rule context and question, no battle data",()=>{
 const r=buildRequest("Can I use a group warp?");
 assert.deepEqual(Object.keys(r).sort(),["question","sources","system"]);
 assert.ok(r.sources.length>0);assert.match(r.system,/Never change game state/);
});

import {handleAtomRequest} from "../../src/atom/endpoint.js";
const req=(body,extra={})=>new Request("https://example.test/api/atom",{method:"POST",headers:{"Origin":"https://example.test","Content-Type":"application/json"},body:JSON.stringify(body),...extra});
test("public endpoint without configured trusted quota falls back, never calls provider",async()=>{
 let called=0;
 const r=await handleAtomRequest(req({question:"Can I shoot across a hole?"}),{generate:()=>{called++;}});
 assert.equal(r.status,200);assert.equal(called,0);assert.equal((await r.json()).kind,"reference");
});
test("denied or failing admission never spends AI credits",async()=>{
 for(const admit of [()=>false,()=>{throw new Error("quota offline");}]){
  let called=0;await handleAtomRequest(req({question:"Can I shoot across a hole?"}),{admit,generate:()=>{called++;}});assert.equal(called,0);
 }
});
test("same-origin validated, request body restricted",async()=>{
 assert.equal((await handleAtomRequest(req({question:"hi"},{headers:{"Origin":"https://other.invalid","Content-Type":"application/json"}}))).status,403);
 assert.equal((await handleAtomRequest(req({question:"a".repeat(501)}))).status,400);
 assert.equal((await handleAtomRequest(req({question:"hit",state:{player:1}}))).status,400);
 assert.equal((await handleAtomRequest(req({question:"a".repeat(8000)}))).status,400);
});
test("admitted provider answer returns verified source page; no-cache",async()=>{
 const r=await handleAtomRequest(req({question:"What is the maximum reach of a shot on a Targeting field?"}),{
 admit:()=>true,generate:()=>({supported:true,answer:"Five squares.",evidence:[{page:19,quote:"Extend the occupant’s Shooting range from 3"}]})
 });
 assert.equal(r.headers.get("cache-control"),"no-store");assert.equal((await r.json()).kind,"ai");
});
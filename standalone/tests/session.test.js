import test from "node:test";
import assert from "node:assert/strict";
import { createBattleSession } from "../../src/game/session.js";
import { newGame } from "../../src/game/state.js";

const defer = () => { let resolve, reject; const promise = new Promise((a,b) => {resolve=a; reject=b;}); return {promise,resolve,reject}; };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const state = (rev = 0) => ({...newGame(),rev});
const loaded = (s = state()) => ({state:s,problem:null,rev:s.rev});
const store = (patch = {}) => ({kind:"idb",load:async()=>loaded(),write:async()=>({ok:true}),close(){},...patch});
const make = (patch = {}) => createBattleSession({open:async()=>store(),random:()=>2,now:()=>1000,...patch});
const round = {type:"ROLL",die:"attack",id:"r",face:2,now:1000};

test("R01 timeout covers opening; late open closes without interrupting isolated play", async () => {
  const opening = defer(); let closed = 0;
  const s = make({open:()=>opening.promise,timeoutMs:10});
  const boot = s.reload(); await pause(25);
  assert.equal(s.get().status,"unavailable");
  s.isolate(); await s.dispatch(round);
  opening.resolve(store({close(){closed++;}})); await boot;
  assert.equal(closed,1); assert.equal(s.get().status,"memory"); assert.equal(s.get().state.roll.id,"r");
  s.dispose();
});
test("R02 timeout covers loading; late load cannot replace any isolated actions", async () => {
  const reading = defer(); let signal;
  const s = make({open:async()=>store({load(x){signal=x;return reading.promise;}}),timeoutMs:10});
  const boot=s.reload(); await pause(25);
  assert.ok(signal.aborted); s.isolate(); await s.dispatch(round); await s.dispatch({type:"SETTLE",rollId:"r"});
  reading.resolve(loaded(state(8))); await boot;
  assert.equal(s.get().status,"memory"); assert.equal(s.get().state.rev,2); assert.equal(s.get().state.faces.attack,2);
  s.dispose();
});
test("R03 stale reload completion cannot overwrite a successful retry", async () => {
  const reading=defer(); let count=0;
  const s=make({open:async()=>++count===1?store({load:()=>reading.promise}):store({load:async()=>loaded(state(7))})});
  const a=s.reload(); await Promise.resolve(); await s.reload(); reading.resolve(loaded(state(2))); await a;
  assert.equal(s.get().state.rev,7); assert.equal(s.get().status,"ready"); s.dispose();
});
test("R04 BroadcastChannel never interrupts an isolated battle",async()=>{
  const s=make(); await s.reload(); s.isolate(); await s.dispatch(round); s.invalidate(999);
  assert.equal(s.get().status,"memory"); await s.dispatch({type:"SETTLE",rollId:"r"});
  assert.equal(s.get().state.faces.attack,2); s.dispose();
});
test("R05 simultaneous roll taps perform one random draw and one write",async()=>{
  const writing=defer(); let draws=0,writes=0;
  const s=make({random:()=>{draws++;return 2;},open:async()=>store({write(){writes++;return writing.promise;}})});
  await s.reload(); const a=s.throwDie("attack"); assert.equal(s.get().busy,true);
  assert.equal(await s.throwDie("fire"),false); assert.equal(await s.dispatch({type:"NEXT_TURN"}),false);
  assert.equal(draws,1); assert.equal(writes,1); writing.resolve({ok:true}); assert.equal(await a,true);
  assert.equal(s.get().state.roll.face,2); assert.equal(s.get().state.rev,1); s.dispose();
});
test("R06 duplicate settlement cannot charge or award twice",async()=>{
  const writing=defer();let n=0;
  const s=make({open:async()=>store({write:()=>++n===1?Promise.resolve({ok:true}):writing.promise})});
  await s.reload(); await s.dispatch(round);
  const a=s.dispatch({type:"SETTLE",rollId:"r"}); assert.equal(await s.dispatch({type:"SETTLE",rollId:"r"}),false);
  writing.resolve({ok:true}); await a;
  assert.equal(await s.dispatch({type:"SETTLE",rollId:"r"}),false); assert.equal(n,2); assert.equal(s.get().state.rev,2);s.dispose();
});
test("R07 external invalidation during a write cannot clear a newer conflict",async()=>{
  const writing=defer();const s=make({open:async()=>store({write:()=>writing.promise})});
  await s.reload(); const a=s.dispatch(round); s.invalidate(3); writing.resolve({ok:true}); await a;
  assert.equal(s.get().status,"conflict"); assert.equal(s.get().state.rev,1);s.dispose();
});
test("R08 conflict or quota leaves last committed state intact",async()=>{
  for(const reason of ["conflict","quota","unavailable"]){
    const s=make({open:async()=>store({write:async()=>({ok:false,reason})})}); await s.reload();
    const before=s.get().state; assert.equal(await s.dispatch(round),false); assert.equal(s.get().state,before);
    assert.equal(s.get().status,reason); assert.equal(s.get().busy,false);s.dispose();
  }
});
test("R09 failed reads do not manufacture a new saved battle",async()=>{
  const s=make({open:async()=>store({load:async()=>({state:null,problem:"unavailable",rev:0})})});
  await s.reload(); assert.equal(s.get().status,"unavailable");assert.equal(await s.dispatch(round),false);s.dispose();
});
test("R10 damaged recovery is revision-bound and rejects a concurrent repair",async()=>{
  let rev;
  const s=make({open:async()=>store({load:async()=>({state:null,problem:"corrupt",rev:4}),write:async(n)=>{rev=n.rev;return {ok:false,reason:"conflict"};}})});
  await s.reload(); assert.equal(s.get().status,"corrupt");await s.startFresh();
  assert.equal(rev,5);assert.equal(s.get().status,"conflict");s.dispose();
});
test("R11 storage unavailable requires explicit isolated choice; no fallback write",async()=>{
  const s=make({open:async()=>({kind:"none",close(){}})});await s.reload();assert.equal(s.get().status,"unavailable");
  assert.equal(await s.dispatch(round),false);s.isolate();assert.equal(await s.dispatch(round),true);s.dispose();
});
test("R12 reload/isolate cannot race an admitted write",async()=>{
  const writing=defer();const s=make({open:async()=>store({write:()=>writing.promise})});
  await s.reload();const a=s.dispatch(round);assert.equal(s.isolate(),false);assert.equal(await s.reload(),false);
  writing.resolve({ok:true});await a;assert.equal(s.get().status,"ready");s.dispose();
});
test("R13 external invalidation during load cannot publish stale battle as ready",async()=>{
  const reading=defer();const s=make({open:async()=>store({load:()=>reading.promise})});
  const a=s.reload();s.invalidate(4);reading.resolve(loaded(state(3)));await a;assert.equal(s.get().status,"conflict");s.dispose();
});
test("R14 dispose aborts boot and prevents further publication",async()=>{
  const reading=defer();let updates=0, signal;
  const s=make({onChange:()=>updates++,open:async()=>store({load(x){signal=x;return reading.promise;}})});
  const a=s.reload();await Promise.resolve();s.dispose();assert.ok(signal.aborted);const before=updates;
  reading.resolve(loaded(state(5)));await a;assert.equal(updates,before);
});

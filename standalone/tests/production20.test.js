import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openAnalyticsStore} from "../sqlite-store.js";
import {handleViews} from "../../src/analytics/server.js";
import {newGame,isValidState} from "../../src/game/state.js";
import {rekeyBattle,canonicalBattleId} from "../../src/game/battleIdentity.js";
import {createBattleSession} from "../../src/game/session.js";
const setup={mode:"1v1",editions:["standard","standard"],start:1,tracker:"digital",factions:["titan","scorpion"]};
test("Rekey preserves ledger gameplay and validates a legacy digital save",()=>{
 const original={...newGame(setup),started:true};const next=rekeyBattle(original,crypto.randomUUID());assert.ok(isValidState(next));assert.ok(canonicalBattleId(next.battleId));assert.deepEqual(next.players.map(p=>p.army.units),original.players.map(p=>p.army.units));
});
test("Legacy battle migration commits once through CAS; reload retains identity",async()=>{
 let saved={...newGame(setup),started:true,rev:3};const open=async()=>({kind:"idb",load:async()=>({state:saved}),write:async s=>{assert.equal(s.rev,saved.rev+1);saved=s;return {ok:true};},close(){}});
 const s=createBattleSession({open});assert.equal(await s.reload(),true);assert.ok(canonicalBattleId(saved.battleId));const id=saved.battleId;assert.equal(saved.rev,4);assert.equal(await s.reload(),true);assert.equal(saved.battleId,id);assert.equal(saved.rev,4);s.dispose();
});
test("Fresh physical setup receives a globally unique persisted battle ID",async()=>{
 let saved=newGame();const open=async()=>({kind:"idb",load:async()=>({state:saved}),write:async s=>{saved=s;return {ok:true};},close(){}});
 const s=createBattleSession({open});await s.reload();assert.equal(await s.dispatch({type:"SETUP",setup:{...setup,tracker:"physical"},begin:true}),true);assert.ok(canonicalBattleId(saved.battleId));s.dispose();
});
test("SQLite data and signing key survive actual database close and reopen; PIN changes and expenses persist",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"titan-views-"));let db=openAnalyticsStore(dir);const secret=db.secret;
 const ask=(value,cookie="")=>handleViews(new Request("https://titan.test/api/public-routes/views",{method:"POST",headers:{origin:"https://titan.test","content-type":"application/json",cookie},body:JSON.stringify(value)}),{secret:db.secret,initialPin:"1976",store:()=>db.store,scope:"sqlite-test-"+dir});
 const login=await ask({action:"login",pin:"1976"});assert.equal(login.status,200);const old=login.headers.get("set-cookie").split(";")[0];
 assert.equal((await ask({action:"expense",op:"create",expense:{date:"2026-12-30",category:"Hosting",cents:1000,note:"test"}},old)).status,200);
 const v="visitor0001",session="session0001";const token=(await (await ask({action:"token",visitor:v,session})).json()).token;
 assert.equal((await ask({action:"ingest",token,batch:{visitor:v,session,batch:"batch00001",events:[{id:"event00001",type:"presence",at:Date.now()}]}})).status,200);
 const pin=await ask({action:"changePin",pin:"1976",next:"4321"},old);assert.equal(pin.status,200);const fresh=pin.headers.get("set-cookie").split(";")[0];db.store.close();db=openAnalyticsStore(dir);assert.equal(db.secret,secret);
 assert.equal((await ask({action:"status"},old)).status,401);assert.equal((await ask({action:"status"},fresh)).status,200);assert.equal(db.store.scan("ViewsExpense").length,1);assert.equal(db.store.scan("ViewsBatch").length,1);assert.equal((await ask({action:"login",pin:"4321"})).status,200);db.store.close();rmSync(dir,{recursive:true,force:true});
});

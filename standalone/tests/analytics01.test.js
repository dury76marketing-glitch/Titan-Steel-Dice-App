import test from "node:test";
import assert from "node:assert/strict";
import {report,rangeFor,day,sanitizeBatch,csv,validId} from "../../src/analytics/model.js";
import {handleViews,entityStore} from "../../src/analytics/server.js";
const now=Date.parse("2026-12-30T12:00:00Z");
const battle={id:"battle0001",mode:"1v1",tracker:"digital",editions:["standard","elite"],factions:["titan","scorpion"]};
const item=(id,type,at=now,b=battle)=>({id,type,at,...(b?{battle:b}:{})});
const batch=(events,visitor="visitor0001",session="session0001")=>({visitor,session,batch:"batch00001",lang:"nl",device:"mobile",browser:"Safari",os:"iOS",events});
const row=(events,v,s)=>({payload:JSON.stringify(batch(events,v,s))});
test("Amsterdam calendar boundaries, DST and Monday weeks",()=>{
 assert.equal(day(Date.parse("2026-03-29T22:30:00Z")),"2026-03-30");
 assert.deepEqual(rangeFor("thisWeek",now),{from:"2026-12-28",to:"2026-12-30",prevFrom:"2026-12-21",prevTo:"2026-12-23"});
 assert.equal(rangeFor("lastMonth",now).from,"2026-11-01");
 assert.equal(rangeFor("monthToDate",now).prevFrom,"2026-11-01");assert.equal(rangeFor("monthToDate",now).prevTo,"2026-11-30");
 assert.equal(rangeFor("thisMonth",now).to,"2026-12-30");
 assert.throws(()=>rangeFor("custom",now,"2026-02-31","2026-03-01"));
});
test("Deduplicated visitors, visits, starts, completed battles and expenses",()=>{
 const events=[item("event00001","battle_start",now-600000),item("event00002","presence",now-120000),item("event00003","battle_complete",now-30000)];
 const r=report([row(events),row(events),row([item("event00004","presence",now,null)],"visitor0002","session0002")],[{id:"expense001",date:"2026-12-30",category:"Hosting",cents:1000,note:"actual"}],"today",now);
 assert.equal(r.current.users,2);assert.equal(r.current.visits,2);assert.equal(r.current.starts,1);assert.equal(r.current.completed,1);assert.equal(r.live.visitors,2);assert.equal(r.live.battles,0);assert.equal(r.current.costPerBattle,1000);assert.equal(r.changes.users,undefined);
});
test("Live presence expires after five minutes and latest non-battle presence supersedes battle",()=>{
 const r=report([row([item("event00001","battle_start",now-100000),item("event00002","presence",now-90000),item("event00003","presence",now,null)]),row([item("event00004","presence",now-300001,null)],"visitor0002","session0002")],[],"today",now);
 assert.equal(r.live.visitors,1);assert.equal(r.live.battles,0);
});
test("Cookieless reporting does not invent returning visitors or retention",()=>{
 const r=report([row([item("event00001","presence",now-86400000,null)]),row([item("event00002","presence",now,null)],"visitor0001","session0002")],[],"today",now);
 assert.equal(r.current.newVisitors,null);assert.equal(r.current.returning,null);assert.equal(r.current.visits,1);assert.deepEqual(r.retention,[]);
});
test("Four-player battle and estimated participants; physical faction unknown",()=>{
 const b={id:"battle0002",mode:"ffa",tracker:"physical",editions:Array(4).fill("advanced"),factions:Array(4).fill("unknown")};
 const r=report([row([item("event00001","battle_start",now-60000,b),item("event00002","presence",now,b)])],[],"today",now);
 assert.equal(r.live.participants,4);assert.equal(r.current.participants,4);assert.equal(r.current.breakdown.factions.unknown,4);
});
test("Valid telemetry excludes arbitrary data, rejects absent ids and invalid battle",()=>{
 assert.equal(validId(undefined),false);assert.equal(validId(null),false);
 const x=batch([item("event00001","presence",now,null)]);x.email="secret";x.events[0].arbitrary="secret";
 assert.equal(Object.hasOwn(sanitizeBatch(x,now),"email"),false);assert.equal(Object.hasOwn(sanitizeBatch(x,now).events[0],"arbitrary"),false);
 assert.throws(()=>sanitizeBatch({...x,visitor:undefined},now));assert.throws(()=>sanitizeBatch(batch([{id:"event00002",type:"atom_question",at:now,key:"private-text"}]),now));assert.throws(()=>sanitizeBatch(batch([item("event00001","battle_start",now,{...battle,mode:"fake"})]),now));
});
test("CSV protects formulas and quotes",()=>{assert.equal(csv([["=cmd","a,b",'a"b']]),'"\'=cmd","a,b","a""b"');});
const match=(r,q)=>Object.entries(q).every(([k,v])=>typeof v==="object"?("$gte" in v?r[k]>=v.$gte:r[k]<v.$lt):r[k]===v);
function fake(){const tables={};let counter=0;const t=n=>tables[n]??=[];return {tables,scan:async(n,q={})=>t(n).filter(r=>match(r,q)),create:async(n,v)=>{const x={...v,id:"record"+String(++counter).padStart(6,"0")};t(n).push(x);return x;},update:async(n,id,v)=>Object.assign(t(n).find(x=>x.id===id),v),remove:async(n,id)=>{tables[n]=t(n).filter(x=>x.id!==id);}};}
const secret="test-secret-32-characters-at-least-012345";
let counter=0;
function setup(){const db=fake(),scope="test-"+(++counter);const request=(data,cookie="",time=now,origin="https://test.example")=>handleViews(new Request("https://test.example/api/public-routes/views",{method:"POST",headers:{origin,"content-type":"application/json",cookie},body:JSON.stringify(data)}),{secret,initialPin:"1976",store:()=>db,now:time,scope});return {db,request};}
const ck=res=>res.headers.get("set-cookie").split(";")[0];
test("PIN only, signed HttpOnly cookie, no unauthenticated data or expense mutations",async()=>{
 const {request}=setup();assert.equal((await request({action:"report",period:"today"})).status,401);
 assert.equal((await request({action:"expense",op:"delete",id:"record0001"})).status,401);
 assert.equal((await request({action:"login",pin:"0000"})).status,401);
 const login=await request({action:"login",pin:"1976"});assert.equal(login.status,200);assert.match(login.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Strict/);
 assert.equal((await request({action:"report",period:"today"},ck(login))).status,200);
 assert.equal((await request({action:"report",period:"today"},ck(login)+"tampered")).status,401);
});
test("Change PIN persists; old authenticated session revoked; new PIN works; logout revokes",async()=>{
 const {request}=setup();const old=ck(await request({action:"login",pin:"1976"}));
 const changed=await request({action:"changePin",pin:"1976",next:"4321"},old,now+1);assert.equal(changed.status,200);
 assert.equal((await request({action:"status"},old,now+2)).status,401);
 assert.equal((await request({action:"login",pin:"1976"},"",now+3)).status,401);
 const login=await request({action:"login",pin:"4321"},"",now+4);assert.equal(login.status,200);const c=ck(login);
 assert.equal((await request({action:"logout"},c,now+5)).status,200);assert.equal((await request({action:"status"},c,now+6)).status,401);
});
test("Failed PIN attempts are durably throttled, including concurrent callers",async()=>{
 const {request}=setup();const rs=await Promise.all(Array.from({length:6},()=>request({action:"login",pin:"0000"})));
 assert.equal(rs.filter(r=>r.status===401).length,5);assert.equal(rs.filter(r=>r.status===429).length,1);
 assert.equal((await request({action:"login",pin:"1976"},"",now+900001)).status,200);
});
test("Cross-origin is rejected, unsigned ingestion rejected, signed visitor cannot read reports",async()=>{
 const {request,db}=setup();assert.equal((await request({action:"login",pin:"1976"},"",now,"https://other.example")).status,403);
 assert.equal((await request({action:"ingest",batch:batch([])})).status,401);
 const token=(await (await request({action:"token",visitor:"visitor0001",session:"session0001"})).json()).token;
 const b=batch([item("event00001","presence",now,null)]);
 assert.equal((await request({action:"ingest",batch:b,token})).status,200);
 assert.equal(db.tables.ViewsBatch.length,1);assert.equal((await request({action:"ingest",batch:{...b,visitor:"visitor0002"},token})).status,401);
 assert.equal((await request({action:"report",period:"today",token})).status,401);
});
test("Expense CRUD persists, invalid amount rejected, report shows cost",async()=>{
 const {request}=setup();const c=ck(await request({action:"login",pin:"1976"}));
 const expense={date:"2026-12-30",category:"Hosting",cents:1200,note:"invoice"};
 assert.equal((await request({action:"expense",op:"create",expense:{...expense,cents:-1}},c)).status,400);
 assert.equal((await request({action:"expense",op:"create",expense},c)).status,200);
 let r=await (await request({action:"report",period:"today"},c)).json();assert.equal(r.current.cents,1200);const id=r.expenses[0].id;
 assert.equal((await request({action:"expense",op:"update",id,expense:{...expense,cents:1500}},c)).status,200);
 r=await (await request({action:"report",period:"today"},c)).json();assert.equal(r.current.cents,1500);
 assert.equal((await request({action:"expense",op:"delete",id},c)).status,200);
 r=await (await request({action:"report",period:"today"},c)).json();assert.equal(r.current.cents,0);
});
test("Base44 cursor adapter traverses pages and fails on missing cursor",async()=>{
 const items=[{id:"first"},{id:"second"}];const e={Test:{filter:async(q,o)=>o.cursor?{items:[items[1]],next_cursor:null,has_more:false}:{items:[items[0]],next_cursor:"next",has_more:true}}};
 assert.deepEqual(await entityStore(e).scan("Test"),items);
 e.Test.filter=async()=>({items:[],has_more:true,next_cursor:null});await assert.rejects(entityStore(e).scan("Test"));
});
test("Canonical battle survives different page loads and finishes with correct duration",()=>{
 const b={...battle,id:"12345678-1234-4234-8234-123456789abc"};
 const r=report([row([item("event00001","battle_start",now-120000,b),item("event00002","presence",now-110000,b)]),row([item("event00003","battle_resume",now-60000,b),item("event00004","presence",now-50000,b),item("event00005","battle_complete",now-10000,b)],"visitor0002","session0002")],[],"today",now);
 assert.equal(r.current.starts,1);assert.equal(r.current.completed,1);assert.equal(r.current.avgBattleSeconds,110);assert.equal(r.live.battles,0);assert.equal(r.current.resumed,1);
});
test("Legacy ambiguous aliases do not merge unrelated battles",()=>{
 const b={...battle,id:"localbattle"};
 const r=report([row([item("event00001","battle_start",now-120000,b)]),row([item("event00003","battle_start",now-60000,b)],"visitor0002","session0002")],[],"today",now);
 assert.equal(r.current.starts,2);
});
test("Today compares only same elapsed Amsterdam wall-clock time yesterday",()=>{
 const r=report([row([item("event00001","presence",now-86400000-1000,null)],"visitor0002","session0002"),row([item("event00002","presence",now-86400000+3600000,null)],"visitor0003","session0003"),row([item("event00003","presence",now,null)])],[],"today",now);
 assert.equal(r.previous.visits,1);assert.equal(r.current.visits,1);assert.equal(r.changes.visits.absolute,0);
});
test("All available history never presents invented period growth",()=>{
 const r=report([row([item("event00001","presence",now,null)])],[],"all",now);
 assert.equal(r.range.comparable,false);assert.deepEqual(r.changes,{});
});
test("Unequal elapsed month lengths do not produce misleading growth",()=>{
 const t=Date.parse("2026-03-31T12:00:00Z");
 const r=report([row([item("early0001","presence",Date.parse("2026-02-01T10:00:00Z"),null)])],[],"monthToDate",t);
 assert.equal(r.range.comparable,false);assert.deepEqual(r.changes,{});
});
test("Historical inactive battle status is evaluated as of the selected period, not today",()=>{
 const b={...battle,id:"a1234567-1234-4123-a123-123456789012"};
 const r=report([row([item("starts0001","battle_start",Date.parse("2026-12-26T08:00:00Z"),b),item("complete01","battle_complete",Date.parse("2026-12-30T09:00:00Z"),b)])],[],"custom",now,"2026-12-26","2026-12-28");
 assert.equal(r.current.starts,1);assert.equal(r.current.completed,0);assert.equal(r.current.abandoned,1);
});

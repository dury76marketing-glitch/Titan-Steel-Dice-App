import test from "node:test";
import assert from "node:assert/strict";
import {identifySource,makeCountryLookup,normalizeCountry} from "../country.js";
import {handleViews} from "../../src/analytics/server.js";
const now=Date.now(),secret="synthetic-secret-at-least-32-characters";
const setup=()=>{const scope=crypto.randomUUID(),batches=[],store={ingest:async b=>batches.push(b)};
 const ask=(body,country="ZZ",time=now)=>handleViews(new Request("https://test.local/api/public-routes/views",{method:"POST",headers:{origin:"https://test.local","content-type":"application/json","cf-connecting-ip":"shared-source"},body:JSON.stringify(body)}),{secret,store:()=>store,scope,now:time,country});return {ask,batches};};
test("SCAL21 rejects untrusted forwarded headers and resolves offline IP geography",async()=>{
 const req={headers:{"x-real-ip":"8.8.8.8","cf-connecting-ip":"1.1.1.1"},socket:{remoteAddress:"127.0.0.1"}};
 assert.deepEqual(identifySource(req),{ip:"127.0.0.1",trusted:false});
 assert.deepEqual(identifySource(req,{trustRailway:true}),{ip:"8.8.8.8",trusted:true});
 const lookup=await makeCountryLookup();assert.equal(lookup("8.8.8.8"),"US");assert.equal(lookup("127.0.0.1"),"ZZ");assert.equal(lookup("invalid"),"ZZ");assert.equal(normalizeCountry("NL"),"NL");
});
test("SCAL21 shared proxy no longer causes the old 180-request ceiling",async()=>{
 const {ask}=setup();const results=await Promise.all(Array.from({length:220},(_,i)=>ask({action:"token",visitor:"visitor"+i.toString().padStart(6,"0"),session:"session"+i.toString().padStart(6,"0")})));
 assert.ok(results.every(x=>x.status===200));
});
test("SCAL21 per-identity token budget persists and resets on time window",async()=>{
 const {ask}=setup();const payload={action:"token",visitor:"visitor0001",session:"session0001"};
 for(let i=0;i<6;i++)assert.equal((await ask(payload)).status,200);
 assert.equal((await ask(payload)).status,429);assert.equal((await ask(payload,"ZZ",now+60001)).status,200);
});
test("SCAL21 country set server-side only; validated ingestion preserves event and ignores raw IP",async()=>{
 const {ask,batches}=setup();const visitor="visitor0001",session="session0001";const token=(await (await ask({action:"token",visitor,session})).json()).token;
 const batch={visitor,session,batch:"batch0001",country:"FR",ip:"8.8.8.8",events:[{id:"event0001",type:"presence",at:now}]};
 assert.equal((await ask({action:"ingest",token,batch},"NL")).status,200);
 assert.equal(batches[0].country,"NL");assert.equal(Object.hasOwn(batches[0],"ip"),false);
});

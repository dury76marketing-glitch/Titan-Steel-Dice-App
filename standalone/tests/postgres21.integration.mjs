import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openAnalyticsStore} from "../sqlite-store.js";
import {openPostgresStore} from "../postgres-store.js";
import {report,sanitizeBatch} from "../../src/analytics/model.js";
import {handleViews} from "../../src/analytics/server.js";
import {makeCountryLookup,identifySource} from "../country.js";
import pg from "pg";
const source=process.env.TITAN_TEST_DATABASE_URL;
if(!source||!["localhost","127.0.0.1","::1"].includes(new URL(source).hostname))throw Error("Isolated loopback database required");
const admin=new pg.Client({connectionString:source});await admin.connect();const name="ts_test_"+crypto.randomUUID().replaceAll("-","");await admin.query("CREATE DATABASE "+name);
const url=new URL(source);url.pathname="/"+name;
const dir=mkdtempSync(join(tmpdir(),"ts21-migrate-"));let db,old;
const now=Date.parse("2026-12-30T12:00:00Z");
const battle={id:"12345678-1234-4234-8234-123456789abc",mode:"1v1",tracker:"digital",editions:["standard","elite"],factions:["titan","scorpion"]};
const event=(id,type,at,b,key)=>({id,type,at,...(b?{battle:b}:{}),...(key?{key}:{})});
const batch=(id,v,s,events,country)=>({...sanitizeBatch({visitor:v,session:s,batch:id,lang:"nl",device:"mobile",browser:"Safari",os:"iOS",events},Math.max(...events.map(x=>x.at))),country});
const batches=[
 batch("batch0001","visitor001","session001",[event("event00001","presence",now-86400000-1000),event("event00002","lesson_start",now-86400000-1000,null,"lesson-1")]),
 batch("batch0002","visitor002","session002",[event("event00003","battle_start",now-120000,battle),event("event00004","presence",now-110000,battle)]),
 batch("batch0003","visitor003","session003",[event("event00005","battle_resume",now-60000,battle),event("event00006","presence",now-50000,battle),event("event00007","battle_complete",now-10000,battle),event("event00008","atom_question",now-5000,null,"build")]),
 batch("batch0004","visitor004","session004",[event("event00009","presence",now-86400000+3600000)])
];
const ask=(payload,cookie="",time=now,country="ZZ")=>handleViews(new Request("https://titan.test/api/public-routes/views",{method:"POST",headers:{origin:"https://titan.test","content-type":"application/json",cookie},body:JSON.stringify(payload)}),{secret:db.secret,initialPin:"1976",store:()=>db.store,now:time,scope:name,country});
try{
 old=openAnalyticsStore(dir);const secret=old.secret;
 const fixture=batches.map(b=>old.store.create("ViewsBatch",{at:now,visitor:b.visitor,session:b.session,payload:JSON.stringify(b)}));
 old.store.create("ViewsBatch",{at:now,visitor:batches[0].visitor,session:batches[0].session,payload:JSON.stringify(batches[0])});
 const expense=old.store.create("ViewsExpense",{date:"2026-12-30",category:"Hosting",cents:1000,note:"synthetic"});
 const oldAsk=(payload,cookie="")=>handleViews(new Request("https://titan.test/api/public-routes/views",{method:"POST",headers:{origin:"https://titan.test","content-type":"application/json",cookie},body:JSON.stringify(payload)}),{secret:old.secret,initialPin:"1976",store:()=>old.store,now,scope:name+":sqlite"});
 const oldLogin=await oldAsk({action:"login",pin:"1976"});assert.equal(oldLogin.status,200);const oldCookie=oldLogin.headers.get("set-cookie").split(";")[0];
 const oldChange=await oldAsk({action:"changePin",pin:"1976",next:"8765"},oldCookie);assert.equal(oldChange.status,200);const migratedCookie=oldChange.headers.get("set-cookie").split(";")[0];
 old.store.close();old=null;
 db=await openPostgresStore({connectionString:url.href,dataDir:dir,migrateSQLite:true});assert.equal(db.secret,secret);
 const r=await db.store.report("today",now);const legacy=report(fixture,[expense],"today",now);
 for(const k of ["users","visits","starts","completed","resumed","abandoned","participants","avgSessionSeconds","avgBattleSeconds","peak","cents","costPerBattle"])assert.deepEqual(r.current[k],legacy.current[k],k);
 for(const k of ["daily","monthly","monthlyUsers","monthlyBattleStarts","monthlyBattleCompleted","hours","heat","breakdown"])assert.deepEqual(r.current[k],legacy.current[k],k);
 assert.deepEqual(r.changes,legacy.changes);assert.deepEqual(r.range,legacy.range);assert.deepEqual(r.live.countries,{ZZ:2});
 assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM ts_views_events")).rows[0].n,9);
 for(const [period,from,to] of [["yesterday"],["rolling7"],["monthToDate"],["all"],["custom","2026-12-29","2026-12-29"]]){
  const a=await db.store.report(period,now,from,to),b=report(fixture,[expense],period,now,from,to);
  for(const field of ["range","changes"])assert.deepEqual(a[field],b[field],period+" "+field);
  for(const k of ["current","previous"])for(const f of ["users","visits","starts","completed","resumed","abandoned","participants","avgSessionSeconds","avgBattleSeconds","peak","daily","monthly","monthlyUsers","monthlyBattleStarts","monthlyBattleCompleted","hours","heat","breakdown"])assert.deepEqual(a[k][f],b[k][f],period+" "+k+" "+f);
 }
 console.log("PASS migration, duplicate dedupe, signing key, expense, six period reports and comparison parity");
 const denied=await ask({action:"report",period:"today"});assert.equal(denied.status,401);assert.equal((await ask({action:"status"},migratedCookie)).status,200);
 const login=await ask({action:"login",pin:"8765"});assert.equal(login.status,200);const cookie=login.headers.get("set-cookie").split(";")[0];
 const v="visitor005",s="session005";const token=(await (await ask({action:"token",visitor:v,session:s})).json()).token;
 const body={action:"ingest",token,batch:{visitor:v,session:s,batch:"batch0005",country:"FR",events:[{id:"event00010",type:"presence",at:now}]}};
 assert.equal((await ask(body,"",now,"NL")).status,200);assert.equal((await ask(body,"",now+1000,"NL")).status,200);
 const rr=await db.store.report("today",now+1000);assert.equal(rr.current.breakdown.country.NL,1);assert.equal(rr.current.breakdown.country.FR,undefined);assert.equal(rr.live.countries.NL,1);
 assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM ts_views_events")).rows[0].n,10);
 const changed=await ask({action:"changePin",pin:"8765",next:"4321"},cookie,now+2000);assert.equal(changed.status,200);const newCookie=changed.headers.get("set-cookie").split(";")[0];
 await db.store.close();db=await openPostgresStore({connectionString:url.href,dataDir:dir,migrateSQLite:true});assert.equal(db.secret,secret);assert.equal((await ask({action:"status"},newCookie,now+3000)).status,200);assert.equal((await ask({action:"status"},cookie,now+3000)).status,401);assert.equal((await db.pool.query("SELECT count(*)::int AS n FROM ts_views_events")).rows[0].n,10);
 console.log("PASS server-only country attribution, idempotent retry, PIN change, restart and idempotent migration");
 const lookup=await makeCountryLookup();assert.equal(lookup("127.0.0.1"),"ZZ");assert.equal(lookup("8.8.8.8"),"US");assert.equal(lookup("not-ip"),"ZZ");
 const req={headers:{"x-real-ip":"8.8.8.8","cf-connecting-ip":"1.1.1.1"},socket:{remoteAddress:"127.0.0.1"}};
 assert.deepEqual(identifySource(req),{ip:"127.0.0.1",trusted:false});assert.deepEqual(identifySource(req,{trustRailway:true}),{ip:"8.8.8.8",trusted:true});
 console.log("PASS offline country lookup and explicit proxy trust boundary");
 const purged=await db.store.purge(now-1);assert.equal(purged.deleted,9);assert.equal(purged.remaining,0);const after=await db.store.report("today",now+3000);assert.equal(after.current.users,1);assert.equal(after.current.breakdown.country.NL,1);assert.equal(after.live.visitors,1);
 console.log("PASS old-record purge recomputes incremental rollups and preserves remaining country");
 const dstNow=Date.parse("2026-10-25T01:30:00Z");
 await db.store.ingest(batch("dstbatch001","dstvisitor1","dstsession1",[event("dstevent001","presence",Date.parse("2026-10-25T00:45:00Z"))],"NL"));
 await db.store.ingest(batch("dstbatch002","dstvisitor2","dstsession2",[event("dstevent002","presence",Date.parse("2026-10-25T01:20:00Z"))],"DE"));
 const dst=await db.store.report("today",dstNow);assert.equal(dst.current.users,2);assert.equal(dst.range.comparable,false);assert.deepEqual(dst.changes,{});
 console.log("PASS DST repeated hour preserves current counts and withholds misleading growth comparison");
 await db.store.close();db=null;old=openAnalyticsStore(dir);old.store.update("ViewsExpense",expense.id,{note:"changed after migration"});old.store.close();old=null;
 await assert.rejects(openPostgresStore({connectionString:url.href,dataDir:dir,migrateSQLite:true}),/SQLite changed after migration/);
 console.log("PASS migration fails closed when original SQLite snapshot changes");
}finally{if(old)old.store.close();if(db)await db.store.close();await admin.query("DROP DATABASE "+name+" WITH (FORCE)");await admin.end();rmSync(dir,{recursive:true,force:true});}

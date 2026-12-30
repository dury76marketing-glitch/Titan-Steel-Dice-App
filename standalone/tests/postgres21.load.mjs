import pg from "pg";
import {openPostgresStore} from "../postgres-store.js";
import {handleViews} from "../../src/analytics/server.js";
import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
const source=process.env.TITAN_TEST_DATABASE_URL;
if(!source||!["localhost","127.0.0.1","::1"].includes(new URL(source).hostname))throw Error("Isolated loopback database required");
const admin=new pg.Client({connectionString:source});await admin.connect();
const name="ts_load_"+crypto.randomUUID().replaceAll("-","");await admin.query("CREATE DATABASE "+name);
const url=new URL(source);url.pathname="/"+name;
const db=await openPostgresStore({connectionString:url.href});
const id=(i,s)=>s+String(i).padStart(15,'0');
const base=Date.parse("2026-12-30T12:00:00Z");
async function run(n){const scope=name+":"+n,counts={},tokens=[],lat=[],cpu=process.cpuUsage(),started=performance.now();
 const call=async(body,now,i)=>{const t=performance.now();const r=await handleViews(new Request("http://localhost/api/public-routes/views",{method:"POST",headers:{origin:"http://localhost","content-type":"application/json","cf-connecting-ip":"synthetic-shared"},body:JSON.stringify(body)}),{secret:db.secret,store:()=>db.store,now,scope,country:["NL","US","DE","FR","GB"][i%5]});lat.push(performance.now()-t);counts[body.action+"_"+r.status]=(counts[body.action+"_"+r.status]||0)+1;return r;};
 const ingest=(i,round,now)=>call({action:"ingest",token:tokens[i],batch:{visitor:id(i,"v"),session:id(i,"s"),batch:id(i,"b")+round,lang:"en",events:[{id:id(i,"e")+round,type:"presence",at:now}]}},now,i);
 // Real calls, SQL commits, bounded 128-worker cohorts. Virtual wall time
 // staggered across 60 seconds (cold) and 120 s (steady) to exercise quotas.
 for(let start=0;start<n;start+=128){const now=base+Math.floor(start/n*60000);await Promise.all(Array.from({length:Math.min(128,n-start)},async(_,k)=>{const i=start+k;const r=await call({action:"token",visitor:id(i,"v"),session:id(i,"s")},now,i);if(r.ok){tokens[i]=(await r.json()).token;await ingest(i,0,now);}}));}
 for(let start=0;start<n;start+=128){const now=base+120000+Math.floor(start/n*120000);await Promise.all(Array.from({length:Math.min(128,n-start)},(_,k)=>tokens[start+k]?ingest(start+k,1,now):Promise.resolve()));}
 // Additional genuine event crosses V2.0's 100k report limit at the largest tier.
 if(n===50000)await ingest(0,2,base+240001);
 const elapsed=(performance.now()-started)/1000,c=process.cpuUsage(cpu);
 const t=performance.now();const r=await db.store.report("today",base+240002);const reportMs=performance.now()-t;
 const rows=Number((await db.pool.query("SELECT count(*) AS n FROM ts_views_events")).rows[0].n);
 lat.sort((a,b)=>a-b);console.log(JSON.stringify({users:n,counts,rows,seconds:+elapsed.toFixed(2),p95ms:+lat[Math.floor(lat.length*.95)].toFixed(2),cpuSeconds:+((c.user+c.system)/1e6).toFixed(2),peakRSSMiB:+(process.resourceUsage().maxRSS/1024).toFixed(1),reportMs:+reportMs.toFixed(1),reportUsers:r.current.users,live:r.live.visitors,countries:r.current.breakdown.country,pgSizeBytes:Number((await db.pool.query("SELECT pg_database_size(current_database()) AS n")).rows[0].n)}));
 assert.equal(counts.token_200,n);assert.equal(counts.ingest_200,n*2+(n===50000?1:0));assert.equal(r.current.users,n);assert.equal(rows,n*2+(n===50000?1:0));assert.equal(r.live.visitors,n);
 await db.pool.query("TRUNCATE ts_views_events,ts_views_sessions,ts_views_battles,ts_views_presence,ts_views_visitor_days,ts_views_presence_buckets");
}
try{for(const n of [1000,5000,10000,50000])await run(n);}finally{await db.store.close();await admin.query("DROP DATABASE "+name+" WITH (FORCE)");await admin.end();}

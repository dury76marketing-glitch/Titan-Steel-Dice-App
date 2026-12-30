import pg from "pg";import {openPostgresStore} from "../postgres-store.js";import assert from "node:assert/strict";import {performance} from "node:perf_hooks";
const source=process.env.TITAN_TEST_DATABASE_URL;if(!source||!["localhost","127.0.0.1","::1"].includes(new URL(source).hostname))throw Error("Isolated loopback database required");
const admin=new pg.Client({connectionString:source});await admin.connect();const name="ts_history_"+crypto.randomUUID().replaceAll("-","");await admin.query("CREATE DATABASE "+name);
const url=new URL(source);url.pathname="/"+name;const db=await openPostgresStore({connectionString:url.href});const b=Date.parse("2026-12-30T12:00:00Z");
try{
 const t=performance.now();
 // History-size stress only: direct synthetic normalized seed; no claim of
 // one million public API submissions. Same incremental tables as ingest.
 await db.pool.query(`INSERT INTO ts_views_events SELECT 'visitor'||v,'event'||e,'session'||v,$1::bigint+e*120000,'presence','','en','mobile','Chrome','Android',(ARRAY['NL','US','DE','FR','GB'])[(v%5)+1],null,null FROM generate_series(1,50000) v CROSS JOIN generate_series(0,19) e`,[b]);
 await db.pool.query("INSERT INTO ts_views_sessions SELECT visitor,session,min(at),max(at) FROM ts_views_events GROUP BY visitor,session");
 await db.pool.query("INSERT INTO ts_views_presence SELECT DISTINCT ON(visitor,session) visitor,session,at,battle_key,country FROM ts_views_events ORDER BY visitor,session,at DESC");
 await db.pool.query("INSERT INTO ts_views_visitor_days SELECT DISTINCT ON(d,visitor) d,visitor,at,event_id,lang,device,browser,os,country FROM (SELECT *,(to_timestamp(at/1000.0) AT TIME ZONE 'Europe/Amsterdam')::date AS d FROM ts_views_events) s ORDER BY d,visitor,at,event_id");
 await db.pool.query("INSERT INTO ts_views_presence_buckets SELECT at/300000,visitor,min(at) FROM ts_views_events GROUP BY at/300000,visitor");
 await db.pool.query("ANALYZE");
 const seedSeconds=(performance.now()-t)/1000,now=b+19*120000+1000,started=performance.now(),r=await db.store.report("today",now),ms=performance.now()-started;
 assert.equal(r.current.users,50000);assert.equal(r.current.visits,50000);assert.equal(r.current.avgSessionSeconds,2280);assert.equal(r.current.peak,50000);assert.equal(r.live.visitors,50000);assert.equal(r.current.breakdown.country.NL,10000);
 console.log(JSON.stringify({rawEvents:1000000,syntheticSeedSeconds:+seedSeconds.toFixed(2),reportMs:+ms.toFixed(1),users:r.current.users,peak:r.current.peak,pgSizeBytes:Number((await db.pool.query("SELECT pg_database_size(current_database()) AS n")).rows[0].n)}));
}finally{await db.store.close();await admin.query("DROP DATABASE "+name+" WITH (FORCE)");await admin.end();}

import pg from "pg";
import {randomBytes,randomUUID,createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {canonicalBattleId} from "../src/game/battleIdentity.js";
import {postgresReport} from "./postgres-report.js";
const tables=new Set(["ViewsPin","ViewsAttempt","ViewsExpense","ViewsRevocation","ViewsConfig"]);
const fields=new Set(["at","visitor","session","id","key","nonce"]);
const ddl=`
CREATE TABLE IF NOT EXISTS ts_manual_downloads (
 d date NOT NULL, country text NOT NULL, downloads bigint NOT NULL, PRIMARY KEY(d,country)
);
CREATE TABLE IF NOT EXISTS ts_views_records(kind text NOT NULL,id text NOT NULL,at bigint NOT NULL,body jsonb NOT NULL, PRIMARY KEY(kind,id));
CREATE INDEX IF NOT EXISTS ts_views_records_at ON ts_views_records(kind,at);
CREATE INDEX IF NOT EXISTS ts_views_records_nonce ON ts_views_records(kind,(body->>'nonce'));
CREATE TABLE IF NOT EXISTS ts_views_events(visitor text NOT NULL,event_id text NOT NULL,session text NOT NULL,at bigint NOT NULL,type text NOT NULL,key text NOT NULL,lang text NOT NULL,device text NOT NULL,browser text NOT NULL,os text NOT NULL,country text NOT NULL,battle_key text,battle jsonb,PRIMARY KEY(visitor,event_id));
CREATE INDEX IF NOT EXISTS ts_views_events_at ON ts_views_events(at);
CREATE INDEX IF NOT EXISTS ts_views_events_battle_at ON ts_views_events(battle_key,at) WHERE battle_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS ts_views_events_session ON ts_views_events(visitor,session,at);
CREATE INDEX IF NOT EXISTS ts_views_events_type_at ON ts_views_events(type,at);
CREATE INDEX IF NOT EXISTS ts_views_events_usage_at ON ts_views_events(at) WHERE type LIKE 'atom%' OR type LIKE 'lesson%' OR type LIKE 'learn%' OR type='basics';
CREATE TABLE IF NOT EXISTS ts_views_sessions(visitor text NOT NULL,session text NOT NULL,first_at bigint NOT NULL,last_at bigint NOT NULL,PRIMARY KEY(visitor,session));
CREATE INDEX IF NOT EXISTS ts_views_sessions_first ON ts_views_sessions(first_at);
CREATE TABLE IF NOT EXISTS ts_views_battles(battle_key text PRIMARY KEY,first_at bigint NOT NULL,last_at bigint NOT NULL,battle jsonb NOT NULL,start_at bigint,complete_at bigint,replaced_at bigint);
CREATE INDEX IF NOT EXISTS ts_views_battles_start ON ts_views_battles(start_at);
CREATE INDEX IF NOT EXISTS ts_views_battles_complete ON ts_views_battles(complete_at);
CREATE TABLE IF NOT EXISTS ts_views_presence(visitor text NOT NULL,session text NOT NULL,at bigint NOT NULL,battle_key text,country text NOT NULL,PRIMARY KEY(visitor,session));
CREATE INDEX IF NOT EXISTS ts_views_presence_at ON ts_views_presence(at);
CREATE TABLE IF NOT EXISTS ts_views_visitor_days(d date NOT NULL,visitor text NOT NULL,first_at bigint NOT NULL,first_id text NOT NULL,lang text NOT NULL,device text NOT NULL,browser text NOT NULL,os text NOT NULL,country text NOT NULL,PRIMARY KEY(d,visitor));
CREATE INDEX IF NOT EXISTS ts_views_visitor_days_first ON ts_views_visitor_days(first_at);
CREATE TABLE IF NOT EXISTS ts_views_presence_buckets(bucket bigint NOT NULL,visitor text NOT NULL,first_at bigint NOT NULL,PRIMARY KEY(bucket,visitor));
CREATE INDEX IF NOT EXISTS ts_views_presence_buckets_first ON ts_views_presence_buckets(first_at);
CREATE INDEX IF NOT EXISTS ts_views_events_visitor_at ON ts_views_events(visitor,at);
CREATE TABLE IF NOT EXISTS ts_views_migration(id text PRIMARY KEY,body jsonb NOT NULL);
`;
const check=n=>{if(!tables.has(n))throw Error("Unknown collection");};
const battleKey=(b,v)=>canonicalBattleId(b.id)?b.id.toLowerCase():v+":"+b.id;
const validCountry=c=>typeof c==="string"&&/^[A-Z]{2}$/.test(c)?c:"ZZ";
function flatten(b){
 return b.events.map(e=>({visitor:b.visitor,event_id:e.id,session:b.session,at:Math.trunc(e.at),type:e.type,key:e.key||"",lang:b.lang,device:b.device,browser:b.browser,os:b.os,country:validCountry(b.country),battle_key:e.battle?battleKey(e.battle,b.visitor):null,battle:e.battle||null}));
}
const appendSQL=`
WITH inserted AS (
 INSERT INTO ts_views_events SELECT * FROM jsonb_to_recordset($1::jsonb) AS e(visitor text,event_id text,session text,at bigint,type text,key text,lang text,device text,browser text,os text,country text,battle_key text,battle jsonb)
 ON CONFLICT(visitor,event_id) DO NOTHING RETURNING *
), sessions AS (
 INSERT INTO ts_views_sessions SELECT visitor,session,min(at),max(at) FROM inserted GROUP BY visitor,session
 ON CONFLICT(visitor,session) DO UPDATE SET first_at=least(ts_views_sessions.first_at,excluded.first_at),last_at=greatest(ts_views_sessions.last_at,excluded.last_at)
), battles AS (
 INSERT INTO ts_views_battles SELECT battle_key,min(at),max(at),(array_agg(battle ORDER BY at,event_id))[1],min(at) FILTER(WHERE type='battle_start'),min(at) FILTER(WHERE type='battle_complete'),min(at) FILTER(WHERE type='battle_replace') FROM inserted WHERE battle_key IS NOT NULL GROUP BY battle_key ORDER BY battle_key
 ON CONFLICT(battle_key) DO UPDATE SET battle=CASE WHEN excluded.first_at<ts_views_battles.first_at THEN excluded.battle ELSE ts_views_battles.battle END,first_at=least(ts_views_battles.first_at,excluded.first_at),last_at=greatest(ts_views_battles.last_at,excluded.last_at),start_at=least(ts_views_battles.start_at,excluded.start_at),complete_at=least(ts_views_battles.complete_at,excluded.complete_at),replaced_at=least(ts_views_battles.replaced_at,excluded.replaced_at)
), presence AS (
 INSERT INTO ts_views_presence SELECT DISTINCT ON(visitor,session) visitor,session,at,battle_key,country FROM inserted WHERE type='presence' ORDER BY visitor,session,at DESC,event_id DESC
 ON CONFLICT(visitor,session) DO UPDATE SET at=excluded.at,battle_key=excluded.battle_key,country=excluded.country WHERE excluded.at>=ts_views_presence.at
), visitor_days AS (
 INSERT INTO ts_views_visitor_days SELECT DISTINCT ON(d,visitor) d,visitor,at,event_id,lang,device,browser,os,country FROM (SELECT *, (to_timestamp(at/1000.0) AT TIME ZONE 'Europe/Amsterdam')::date AS d FROM inserted) t ORDER BY d,visitor,at,event_id
 ON CONFLICT(d,visitor) DO UPDATE SET first_at=excluded.first_at,first_id=excluded.first_id,lang=excluded.lang,device=excluded.device,browser=excluded.browser,os=excluded.os,country=excluded.country WHERE (excluded.first_at,excluded.first_id)<(ts_views_visitor_days.first_at,ts_views_visitor_days.first_id)
), presence_buckets AS (
 INSERT INTO ts_views_presence_buckets SELECT at/300000,visitor,min(at) FROM inserted WHERE type='presence' GROUP BY at/300000,visitor
 ON CONFLICT(bucket,visitor) DO UPDATE SET first_at=least(ts_views_presence_buckets.first_at,excluded.first_at)
) SELECT count(*)::int AS count FROM inserted`;
async function append(client,batches){const rows=batches.flatMap(flatten);if(!rows.length)return 0;return (await client.query(appendSQL,[JSON.stringify(rows)])).rows[0].count;}
async function put(db,n,v,id=randomUUID()){check(n);const row={...v,id};await db.query("INSERT INTO ts_views_records(kind,id,at,body) VALUES($1,$2,$3,$4)",[n,id,Number.isFinite(v.at)?v.at:Date.now(),row]);return row;}
async function migrate(pool,dir){
 const filename=resolve(dir,"views.sqlite");
 if(!existsSync(filename))throw Error("SQLite migration requested but source database is missing");
 // Read-consistent snapshot; run during maintenance with V2.0 stopped.
 const sqlite=new DatabaseSync(filename,{readOnly:true});const client=await pool.connect();
 try{
  sqlite.exec("BEGIN");await client.query("SELECT pg_advisory_lock(20912024)");
  const meta=sqlite.prepare("SELECT count(*) AS count,coalesce(max(rowid),0) AS max FROM records").get();
  const hash=createHash("sha256");for(const row of sqlite.prepare("SELECT kind,id,at,body FROM records ORDER BY rowid").iterate())hash.update(JSON.stringify(row)+"\n");const fingerprint=hash.digest("hex");
  const signing=sqlite.prepare("SELECT body FROM records WHERE kind='ViewsConfig' AND id='signing'").get();
  if(!signing)throw Error("Missing SQLite signing key");const secret=JSON.parse(signing.body).value;
  const previous=(await client.query("SELECT body FROM ts_views_migration WHERE id='sqlite-v2.0'")).rows[0]?.body;
  if(previous){if(previous.count!==meta.count||previous.max!==meta.max||previous.fingerprint!==fingerprint)throw Error("SQLite changed after migration; manual reconciliation required");return previous;}
  const progress=(await client.query("SELECT body FROM ts_views_migration WHERE id='sqlite-v2.0-progress'")).rows[0]?.body;
  if(progress&&progress.fingerprint!==fingerprint)throw Error("SQLite source changed during interrupted migration; reconcile before restarting");
  await client.query("INSERT INTO ts_views_migration VALUES('sqlite-v2.0-progress',$1) ON CONFLICT(id) DO NOTHING",[{fingerprint}]);
  const existing=(await client.query("SELECT body FROM ts_views_records WHERE kind='ViewsConfig' AND id='signing'")).rows[0]?.body;
  if(existing&&existing.value!==secret)throw Error("Destination signing key mismatch");
  let cursor=0,batches=0,records=0;
  while(true){
   const rows=sqlite.prepare("SELECT rowid,kind,id,at,body FROM records WHERE rowid>? ORDER BY rowid LIMIT 500").all(cursor);if(!rows.length)break;
   await client.query("BEGIN");try{
    const telemetry=[];
    for(const row of rows){const body=JSON.parse(row.body);if(row.kind==="ViewsBatch"){const b=JSON.parse(body.payload);telemetry.push({...b,country:"ZZ"});batches++;}else{check(row.kind);await client.query("INSERT INTO ts_views_records(kind,id,at,body) VALUES($1,$2,$3,$4) ON CONFLICT(kind,id) DO NOTHING",[row.kind,row.id,row.at,body]);records++;}}
    await append(client,telemetry);await client.query("COMMIT");
   }catch(e){await client.query("ROLLBACK");throw e;}cursor=rows.at(-1).rowid;
  }
  if(batches+records!==meta.count)throw Error("Migration count mismatch");
  const result={count:meta.count,max:meta.max,fingerprint,batches,records,events:(await client.query("SELECT count(*)::int AS n FROM ts_views_events")).rows[0].n};
  await client.query("INSERT INTO ts_views_migration VALUES('sqlite-v2.0',$1)",[result]);return result;
 }finally{try{await client.query("SELECT pg_advisory_unlock(20912024)");}finally{client.release();sqlite.close();}}
}
export async function openPostgresStore({connectionString, dataDir, migrateSQLite=false, max=16}){
 const pool=new pg.Pool({connectionString,max,connectionTimeoutMillis:5000,statement_timeout:30000,idleTimeoutMillis:30000});pool.on("error",()=>{});
 try{
  await pool.query(ddl);
  if(migrateSQLite)await migrate(pool,dataDir);
  else if(dataDir&&existsSync(resolve(dataDir,"views.sqlite"))&&!(await pool.query("SELECT 1 FROM ts_views_migration WHERE id='sqlite-v2.0'")).rowCount)throw Error("Existing SQLite history detected; migrate explicitly before startup");
  const existing=await pool.query("INSERT INTO ts_views_records(kind,id,at,body) VALUES('ViewsConfig','signing',$1,$2) ON CONFLICT(kind,id) DO NOTHING RETURNING body",[Date.now(),{id:"signing",key:"signing",value:randomBytes(32).toString("hex"),at:Date.now()}]);
  const secret=(existing.rows[0]??(await pool.query("SELECT body FROM ts_views_records WHERE kind='ViewsConfig' AND id='signing'")).rows[0]).body.value;
  if(typeof secret!=="string"||secret.length<32)throw Error("Invalid signing configuration");
  let queue=[],timer=null,writing=false,closed=false;
  async function flush(){
   if(writing||!queue.length)return;writing=true;const group=queue.splice(0,200);if(timer){clearTimeout(timer);timer=null;}
   try{await append(pool,group.map(x=>x.batch));group.forEach(x=>x.resolve());}catch(e){group.forEach(x=>x.reject(e));}finally{writing=false;if(queue.length)void flush();}
  }
  const store={
   async scan(n,q={}){check(n);let sql="SELECT body FROM ts_views_records WHERE kind=$1",args=[n];for(const [k,v] of Object.entries(q)){if(!fields.has(k))throw Error("Invalid filter");const field=k==="at"?"at":k==="id"?"id":`body->>'${k}'`;if(v&&typeof v==="object"){for(const [op,x] of Object.entries(v)){const cmp={"$gte":">=","$lt":"<"}[op];if(!cmp)throw Error("Invalid query");args.push(x);sql+=` AND ${field}${cmp}$${args.length}`;}}else{args.push(v);sql+=` AND ${field}=$${args.length}`;}}return (await pool.query(sql+" ORDER BY at,id",args)).rows.map(x=>x.body);},
   create:(n,v)=>put(pool,n,v),
   async update(n,id,v){check(n);const r=await pool.query("UPDATE ts_views_records SET body=body||$3::jsonb WHERE kind=$1 AND id=$2 RETURNING body",[n,id,JSON.stringify(v)]);if(!r.rowCount)throw Error("Missing record");return r.rows[0].body;},
   async remove(n,id){check(n);await pool.query("DELETE FROM ts_views_records WHERE kind=$1 AND id=$2",[n,id]);},
   ingest(batch){if(closed||queue.length>=2000)throw Error("Analytics queue busy");return new Promise((resolve,reject)=>{queue.push({batch,resolve,reject});if(queue.length>=200)void flush();else if(!timer&&!writing)timer=setTimeout(()=>{timer=null;void flush();},20);});},
   async report(period,now,from,to){const client=await pool.connect();try{await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");const expenses=(await client.query("SELECT body FROM ts_views_records WHERE kind='ViewsExpense' ORDER BY at,id")).rows.map(x=>x.body);const r=await postgresReport(client,expenses,period,now,from,to);await client.query("COMMIT");return r;}catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}},
   async purge(cutoff){const c=await pool.connect();try{await c.query("BEGIN");await c.query("LOCK TABLE ts_views_events IN SHARE ROW EXCLUSIVE MODE");const deleted=(await c.query("DELETE FROM ts_views_events WHERE (visitor,event_id) IN (SELECT visitor,event_id FROM ts_views_events WHERE at<$1 ORDER BY at LIMIT 200) RETURNING visitor,session,battle_key,at,type",[cutoff])).rows;
    for(const v of new Map(deleted.map(x=>[x.visitor+":"+x.session,x])).values()){await c.query("DELETE FROM ts_views_sessions WHERE visitor=$1 AND session=$2",[v.visitor,v.session]);await c.query("INSERT INTO ts_views_sessions SELECT visitor,session,min(at),max(at) FROM ts_views_events WHERE visitor=$1 AND session=$2 GROUP BY visitor,session",[v.visitor,v.session]);await c.query("DELETE FROM ts_views_presence WHERE visitor=$1 AND session=$2",[v.visitor,v.session]);await c.query("INSERT INTO ts_views_presence SELECT visitor,session,at,battle_key,country FROM ts_views_events WHERE visitor=$1 AND session=$2 AND type='presence' ORDER BY at DESC,event_id DESC LIMIT 1",[v.visitor,v.session]);}
    for(const k of new Set(deleted.map(x=>x.battle_key).filter(Boolean))){await c.query("DELETE FROM ts_views_battles WHERE battle_key=$1",[k]);await c.query("INSERT INTO ts_views_battles SELECT battle_key,min(at),max(at),(array_agg(battle ORDER BY at,event_id))[1],min(at) FILTER(WHERE type='battle_start'),min(at) FILTER(WHERE type='battle_complete'),min(at) FILTER(WHERE type='battle_replace') FROM ts_views_events WHERE battle_key=$1 GROUP BY battle_key",[k]);}
    for(const v of deleted){
     const day=(await c.query("SELECT (to_timestamp($1::bigint/1000.0) AT TIME ZONE 'Europe/Amsterdam')::date::text AS d",[v.at])).rows[0].d;
     await c.query("DELETE FROM ts_views_visitor_days WHERE d=$1::date AND visitor=$2",[day,v.visitor]);
     await c.query(`INSERT INTO ts_views_visitor_days SELECT $1::date,visitor,at,event_id,lang,device,browser,os,country FROM ts_views_events WHERE visitor=$2 AND at>=extract(epoch from ($1::date::timestamp AT TIME ZONE 'Europe/Amsterdam'))*1000 AND at<extract(epoch from (($1::date+1)::timestamp AT TIME ZONE 'Europe/Amsterdam'))*1000 ORDER BY at,event_id LIMIT 1`,[day,v.visitor]);
     if(v.type==="presence"){const bucket=Math.floor(Number(v.at)/300000);await c.query("DELETE FROM ts_views_presence_buckets WHERE bucket=$1 AND visitor=$2",[bucket,v.visitor]);await c.query("INSERT INTO ts_views_presence_buckets SELECT $1::bigint,visitor,min(at) FROM ts_views_events WHERE visitor=$2 AND type='presence' AND at>=$1::bigint*300000 AND at<($1::bigint+1)*300000 GROUP BY visitor",[bucket,v.visitor]);}
    }
    const remaining=Number((await c.query("SELECT count(*) FROM ts_views_events WHERE at<$1",[cutoff])).rows[0].count);await c.query("COMMIT");return {deleted:deleted.length,remaining};
   }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}},
   recordDownload:country=>pool.query(`INSERT INTO ts_manual_downloads(d,country,downloads)
    VALUES ((now() AT TIME ZONE 'Europe/Amsterdam')::date,$1,1)
    ON CONFLICT(d,country) DO UPDATE SET downloads=ts_manual_downloads.downloads+1`,[country]),
   health:()=>pool.query("SELECT 1"),
   async cleanAuth(now=Date.now()){await pool.query("DELETE FROM ts_views_records WHERE kind IN ('ViewsAttempt','ViewsRevocation') AND at<$1",[now-86400000]);await pool.query("DELETE FROM ts_views_presence WHERE at<$1",[now-86400000]);},
   async close(){closed=true;if(timer){clearTimeout(timer);timer=null;}while(writing||queue.length){if(!writing)await flush();else await new Promise(r=>setTimeout(r,10));}await pool.end();}
  };
  return {store,secret,pool};
 }catch(e){await pool.end();throw e;}
}

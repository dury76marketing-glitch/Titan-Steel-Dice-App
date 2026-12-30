import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID,randomBytes } from "node:crypto";
const TABLES=new Set(["ViewsBatch","ViewsPin","ViewsAttempt","ViewsExpense","ViewsRevocation","ViewsConfig"]);
const FIELDS=new Set(["at","visitor","session","id","key","nonce"]);
export function openAnalyticsStore(directory){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const db=new DatabaseSync(resolve(directory,"views.sqlite"));
 db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL,id TEXT NOT NULL,at INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE INDEX IF NOT EXISTS records_at ON records(kind,at); CREATE INDEX IF NOT EXISTS records_nonce ON records(kind,json_extract(body,'$.nonce'));");
 const check=n=>{if(!TABLES.has(n))throw new Error("Unknown collection");};
 const insert=db.prepare("INSERT INTO records(kind,id,at,body) VALUES(?,?,?,?)");
 const put=(n,v,id=randomUUID())=>{check(n);const row={...v,id};insert.run(n,id,Number.isFinite(v.at)?v.at:Date.now(),JSON.stringify(row));return row;};
 // Stable signing key initialized atomically and never exposed to the client.
 db.exec("BEGIN IMMEDIATE");
 let secret;
 try{const row=db.prepare("SELECT body FROM records WHERE kind='ViewsConfig' AND id='signing'").get();if(row)secret=JSON.parse(row.body).value;else{secret=randomBytes(32).toString("hex");put("ViewsConfig",{key:"signing",value:secret,at:Date.now()},"signing");}db.exec("COMMIT");}catch(e){db.exec("ROLLBACK");db.close();throw e;}
 if(typeof secret!=="string"||secret.length<32)throw new Error("Invalid signing configuration");
 const store={
  scan(n,q={}){check(n);let sql="SELECT body FROM records WHERE kind=?",args=[n];for(const [k,v] of Object.entries(q)){if(!FIELDS.has(k))throw new Error("Invalid filter");const field=k==="at"?"at":k==="id"?"id":`json_extract(body,'$.${k}')`;if(v&&typeof v==="object"){for(const [op,x] of Object.entries(v)){const cmp={"$gte":">=","$lt":"<"}[op];if(!cmp)throw new Error("Invalid query");sql+=` AND ${field} ${cmp} ?`;args.push(x);}}else{sql+=` AND ${field} = ?`;args.push(v);}}sql+=" ORDER BY at,id LIMIT 100001";const rows=db.prepare(sql).all(...args);if(rows.length>100000)throw new Error("Report capacity exceeded");return rows.map(r=>JSON.parse(r.body));},
  create(n,v){return put(n,v);},
  update(n,id,v){check(n);const old=db.prepare("SELECT body FROM records WHERE kind=? AND id=?").get(n,id);if(!old)throw new Error("Missing record");const next={...JSON.parse(old.body),...v,id};db.prepare("UPDATE records SET body=? WHERE kind=? AND id=?").run(JSON.stringify(next),n,id);return next;},
  remove(n,id){check(n);db.prepare("DELETE FROM records WHERE kind=? AND id=?").run(n,id);},
  close(){db.close();},
  // Safe startup cleanup for expired authentication artifacts only; never removes game analytics or expenses.
  cleanAuth(now=Date.now()){db.prepare("DELETE FROM records WHERE kind IN ('ViewsAttempt','ViewsRevocation') AND at<?").run(now-86400000);}
 };
 return {store,secret};
}

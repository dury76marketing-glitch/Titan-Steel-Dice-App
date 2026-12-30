import {sanitizeBatch, report, PERIODS, validId, dateOk, EXPENSE_CATEGORIES} from "./model.js";
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,"0")).join("");
const secureEq=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;};
const random=()=>crypto.randomUUID().replaceAll("-","");
export async function hmac(secret,value){const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(value)));}
const sign=async(secret,payload)=>{const s=JSON.stringify(payload);const raw=Array.from(enc.encode(s),b=>b.toString(16).padStart(2,"0")).join("");return raw+"."+await hmac(secret,raw);};
async function verify(secret,token,now){try{if(typeof token!=="string"||token.length>2048)return null;const [raw,mac,extra]=token.split(".");if(extra||!raw||!secureEq(mac,await hmac(secret,raw)))return null;const p=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw.match(/../g),x=>parseInt(x,16))));return p.exp>now?p:null;}catch{return null;}}
const cookie=(token,max)=>"ts_views="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+max;
const getCookie=r=>(r.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith("ts_views="))?.slice(9);
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...headers}});
const pinOk=x=>typeof x==="string"&&/^\d{4}$/.test(x);
const MAX_ROWS=100000;
export function entityStore(entities){
 const table=n=>entities[n];
 async function scan(n,q={}){const out=[];let cursor;do{const page=await table(n).filter(q,{sort:"created_date",limit:500,...(cursor?{cursor}:{})});if(!Array.isArray(page?.data)&&!Array.isArray(page?.items)&&!Array.isArray(page?.records)) { // SDK also supports positional arrays; avoid silently incomplete reports.
   if(!Array.isArray(page))throw new Error("Unknown entity pagination response");
   if(cursor)throw new Error("Unexpected positional pagination");
   for(let skip=0;;skip+=500){const batch=await table(n).filter(q,"created_date",500,skip);if(!Array.isArray(batch))throw new Error("Unexpected entity response");out.push(...batch);if(out.length>MAX_ROWS)throw new Error("Report capacity exceeded");if(batch.length<500)return out;}
 }
 const items=page.data||page.items||page.records;out.push(...items);if(out.length>MAX_ROWS)throw new Error("Report capacity exceeded");const next=page.next_cursor;if(page.has_more&&!next)throw new Error("Missing cursor");if(next&&next===cursor)throw new Error("Repeated cursor");cursor=next;
 }while(cursor);return out;}
 return {scan,create:(n,v)=>table(n).create(v),update:(n,id,v)=>table(n).update(id,v),remove:(n,id)=>table(n).delete(id)};
}
// Session signing key: created once on the server and kept in a private entity, so the
// dashboard works with no manual secret configuration. A supplied secret still wins.
const autoSecrets=new Map();
async function signingSecret(db,scope){
 if(autoSecrets.has(scope))return autoSecrets.get(scope);
 const pick=rows=>rows.slice().sort((a,b)=>(a.at||0)-(b.at||0)||String(a.id).localeCompare(String(b.id)))[0];
 const found=pick(await db.scan("ViewsConfig",{key:"signing"}));
 if(found?.value&&found.value.length>=32){autoSecrets.set(scope,found.value);return found.value;}
 const value=hex(crypto.getRandomValues(new Uint8Array(32)));
 await db.create("ViewsConfig",{key:"signing",value,at:Date.now()});
 const chosen=pick(await db.scan("ViewsConfig",{key:"signing"}))?.value||value;autoSecrets.set(scope,chosen);return chosen;
}
// This custom PIN gate uses no Base44 user accounts. Private entity access is confined
// to this server module, and a signed visitor token grants only validated append access.
const locks=new Map(), throttle=new Map(), bursts=new Map(), cache=new Map();
const scalable=new Map();
function admit(scope,key,now,window,max){
 let m=scalable.get(scope);if(!m){m={keys:new Map(),sweep:now};scalable.set(scope,m);}
 if(now-m.sweep>=60000){for(const [k,v] of m.keys)if(now>=v.end)m.keys.delete(k);m.sweep=now;}
 let v=m.keys.get(key);
 if(!v||now>=v.end){if(!v&&m.keys.size>=300000)return false;v={end:now+window,count:0};m.keys.set(key,v);}
 return ++v.count<=max;
}
async function locked(key,fn){const previous=locks.get(key)||Promise.resolve();let release;const tail=new Promise(r=>{release=r;});locks.set(key,tail);await previous;try{return await fn();}finally{release();if(locks.get(key)===tail)locks.delete(key);}}
function limited(key,now,interval){if(throttle.size>10000){for(const [k,v] of throttle)if(v<now-900000)throttle.delete(k);if(throttle.size>10000)return true;}if(throttle.has(key)&&now-throttle.get(key)<interval)return true;throttle.set(key,now);return false;}
function burst(key,now,max){let b=bursts.get(key);if(!b||now-b.at>=60000){if(bursts.size>5000){for(const [k,v] of bursts)if(now-v.at>=60000)bursts.delete(k);if(bursts.size>5000)return true;}b={at:now,n:0};bursts.set(key,b);}return ++b.n>max;}
function validExpense(x){return x&&dateOk(x.date)&&EXPENSE_CATEGORIES.includes(x.category)&&Number.isSafeInteger(x.cents)&&x.cents>0&&x.cents<=100000000&&typeof x.note==="string"&&x.note.length<=300;}
export async function handleViews(request,{secret,initialPin,store,now=Date.now(),scope="default",country="ZZ",trustedSource=false}){
 const db=()=>store();
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
 if(!request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid content type"},415);
 let body;try{const reader=request.body.getReader(), chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>32768){await reader.cancel();return json({error:"Request too large"},413);}chunks.push(value);}const all=new Uint8Array(size);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.length;}body=JSON.parse(new TextDecoder().decode(all));}catch{return json({error:"Invalid request"},400);}
 if(!body||typeof body.action!=="string")return json({error:"Invalid request"},400);
 try{if(typeof secret!=="string"||secret.length<32)secret=await locked(scope+":signing",()=>signingSecret(db(),scope));}catch{return json({error:"Analytics storage unavailable"},503);}
 if(!pinOk(initialPin))initialPin="1976";
 if(typeof secret!=="string"||secret.length<32)return json({error:"Views is not configured"},503);
 const current=async()=>{const rows=await db().scan("ViewsPin",{});const last=rows.sort((a,b)=>b.at-a.at||String(b.id).localeCompare(String(a.id)))[0];return last||{revision:"initial",digest:await hmac(secret,"pin:"+initialPin)};};
 const admin=async()=>{const p=await verify(secret,getCookie(request),now);if(p?.kind!=="admin")return null;const cfg=await current();if(p.rev!==cfg.revision)return null;const revoked=await db().scan("ViewsRevocation",{nonce:p.nonce});return revoked.length?null:p;};
 const session=async(cfg)=>cookie(await sign(secret,{kind:"admin",rev:cfg.revision,exp:now+8*3600000,nonce:random()}),28800);
 try{
 if((body.action==="token"||body.action==="ingest")&&!db().ingest){
  const source=await hmac(secret,"telemetry-source:"+(request.headers.get("cf-connecting-ip")||"unknown"));
  if(burst(scope+":telemetry-global",now,5000)||burst(scope+":telemetry:"+source,now,180))return json({error:"Slow down"},429);
 }
 if(body.action==="token"){
  if(!validId(body.visitor)||!validId(body.session))return json({error:"Invalid visitor"},400);
  if(db().ingest){
   if(!admit(scope,"token-global",now,60000,100000)||!admit(scope,"token-rate",now,1000,2000)||!admit(scope,"token:"+body.visitor+":"+body.session,now,60000,6))return json({error:"Slow down"},429,{"Retry-After":"10"});
   if(trustedSource){const source=await hmac(secret,"telemetry-source:"+(request.headers.get("cf-connecting-ip")||"unknown"));if(!admit(scope,"source:"+source,now,60000,12000))return json({error:"Slow down"},429,{"Retry-After":"10"});}
  }
  const a=await verify(secret,getCookie(request),now);if(a?.kind==="admin")return json({excluded:true});
  return json({token:await sign(secret,{kind:"visitor",visitor:body.visitor,session:body.session,exp:now+86400000})});
 }
 if(body.action==="ingest"){
  if(db().ingest&&(!admit(scope,"ingest-global",now,60000,120000)||!admit(scope,"ingest-rate",now,1000,2000)))return json({error:"Slow down"},429,{"Retry-After":"10"});
  const a=await verify(secret,getCookie(request),now);if(a?.kind==="admin")return json({ok:true,excluded:true});
  const token=await verify(secret,body.token,now);if(token?.kind!=="visitor")return json({error:"Invalid token"},401);
  let batch;try{batch=sanitizeBatch(body.batch,now);}catch{return json({error:"Invalid telemetry"},400);}
  if(token.visitor!==batch.visitor||token.session!==batch.session)return json({error:"Invalid token"},401);
  if(db().ingest){
   if(!admit(scope,"ingest:"+batch.visitor+":"+batch.session,now,1000,2))return json({error:"Slow down"},429,{"Retry-After":"10"});
   // Country comes only from the server at the trusted ingress, never the body.
   batch.country=typeof country==="string"&&/^[A-Z]{2}$/.test(country)?country:"ZZ";
   await db().ingest(batch);return json({ok:true});
  }
  if(limited(scope+":ingest:"+batch.visitor+":"+batch.session,now,5000))return json({error:"Slow down"},429);
  // Append-only batches: reporting deduplicates all event identifiers, including retried batches.
  await db().create("ViewsBatch",{at:now,visitor:batch.visitor,session:batch.session,payload:JSON.stringify(batch)});
  return json({ok:true});
 }
 if(body.action==="login")return await locked(scope+":login",async()=>{
  if(!pinOk(body.pin))return json({error:"Enter four digits"},400);
  const cfg=await current();
  const source=await hmac(secret,"source:"+(request.headers.get("cf-connecting-ip")||"unknown"));
  const recent=await db().scan("ViewsAttempt",{at:{$gte:now-900000}});
  if(recent.length>=20||recent.filter(x=>x.source===source).length>=5)return json({error:"Too many attempts. Try again in 15 minutes."},429);
  await db().create("ViewsAttempt",{at:now,source});
  // Recheck after the durable admission write; local serialization plus durable global cap.
  const admitted=await db().scan("ViewsAttempt",{at:{$gte:now-900000}});
  if(admitted.length>20||admitted.filter(x=>x.source===source).length>5)return json({error:"Too many attempts. Try again in 15 minutes."},429);
  if(!secureEq(cfg.digest,await hmac(secret,"pin:"+body.pin)))return json({error:"Incorrect PIN"},401);
  return json({ok:true},200,{"Set-Cookie":await session(cfg)});
 });
 if(body.action==="logout"){const p=await admin();if(p)await db().create("ViewsRevocation",{nonce:p.nonce,at:now});return json({ok:true},200,{"Set-Cookie":cookie("",0)});}
 const auth=await admin();if(!auth)return json({error:"PIN login required"},401);
 if(body.action==="status")return json({ok:true});
 if(body.action==="changePin")return await locked(scope+":login",async()=>{
  if(!pinOk(body.pin)||!pinOk(body.next)||body.pin===body.next)return json({error:"Enter a different four-digit PIN"},400);
  const cfg=await current();if(auth.rev!==cfg.revision)return json({error:"Log in again"},401);
  const recent=await db().scan("ViewsAttempt",{at:{$gte:now-900000}});
  if(recent.length>=20)return json({error:"Too many attempts. Try again later."},429);
  await db().create("ViewsAttempt",{at:now});
  if(!secureEq(cfg.digest,await hmac(secret,"pin:"+body.pin)))return json({error:"Incorrect current PIN"},403);
  const next={revision:random(),digest:await hmac(secret,"pin:"+body.next),at:now};
  await db().create("ViewsPin",next);return json({ok:true},200,{"Set-Cookie":await session(next)});
 });
 if(body.action==="expense"){
  if(body.op==="delete"||body.op==="update"){if(!validId(body.id))return json({error:"Invalid expense"},400);const found=await db().scan("ViewsExpense",{id:body.id});if(!found.some(x=>x.id===body.id))return json({error:"Expense not found"},404);}
  if(body.op==="delete")await db().remove("ViewsExpense",body.id);
  else if((body.op==="create"||body.op==="update")&&validExpense(body.expense)){const {date,category,cents,note}=body.expense;const v={date,category,cents,note};if(body.op==="create")await db().create("ViewsExpense",v);else await db().update("ViewsExpense",body.id,v);}
  else return json({error:"Invalid expense"},400);
  cache.delete(scope);for(const k of cache.keys())if(k.startsWith(scope+":pg:"))cache.delete(k);return json({ok:true});
 }
 if(body.action==="report"){
  if(!PERIODS.includes(body.period)||(body.period==="custom"&&(!dateOk(body.from)||!dateOk(body.to)||body.from>body.to||body.to>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).format(now))))return json({error:"Invalid period"},400);
  if(db().report)return await locked(scope+":report",async()=>{
   const key=scope+":pg:"+body.period+":"+(body.from||"")+":"+(body.to||"");
   const saved=cache.get(key);if(saved&&now-saved.at<30000)return json(saved.report);
   const report=await db().report(body.period,now,body.from,body.to);
   // Limit cache to one report per scope, avoid accumulating custom ranges.
   for(const k of cache.keys())if(k.startsWith(scope+":pg:"))cache.delete(k);
   cache.set(key,{at:now,report});return json(report);
  });
  const saved=await locked(scope+":report",async()=>{let saved=cache.get(scope);
  if(!saved||now-saved.at>30000){
   // Refresh immutable telemetry incrementally, with overlap for delayed writes.
   const warm=saved&&now-saved.fullAt<600000;
   const [delta,expenses]=await Promise.all([db().scan("ViewsBatch",warm?{at:{$gte:saved.at-60000}}:{}),db().scan("ViewsExpense")]);
   const rows=warm?[...new Map([...saved.rows,...delta].map(r=>[r.id,r])).values()]:delta;
   if(rows.length>MAX_ROWS)throw new Error("Report capacity exceeded");
   saved={at:now,fullAt:warm?saved.fullAt:now,rows,expenses};cache.set(scope,saved);
  }return saved;});
  return json(report(saved.rows,saved.expenses,body.period,now,body.from,body.to));
 }
 if(body.action==="purge"){
  if(body.confirm!=="PURGE"||!dateOk(body.before))return json({error:"Confirmation required"},400);
  const cutoff=Date.parse(body.before+"T00:00:00Z");
  if(cutoff>now-400*86400000)return json({error:"Only telemetry older than 400 days can be removed"},400);
  if(db().purge){const r=await db().purge(cutoff);for(const k of cache.keys())if(k.startsWith(scope+":pg:"))cache.delete(k);return json(r);}
  const old=await db().scan("ViewsBatch",{at:{$lt:cutoff}});for(const r of old.slice(0,200))await db().remove("ViewsBatch",r.id);
  cache.delete(scope);return json({deleted:Math.min(old.length,200),remaining:Math.max(0,old.length-200)});
 }
 return json({error:"Unknown operation"},400);
 }catch(error){return json({error:error?.message==="Report capacity exceeded"?"Analytics history exceeds this release’s reporting capacity; export and request a storage review.":"Analytics storage unavailable. Try again."},503);}
}
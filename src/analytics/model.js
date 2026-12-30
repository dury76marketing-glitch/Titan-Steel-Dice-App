import {canonicalBattleId} from "../game/battleIdentity.js";
export const ZONE = "Europe/Amsterdam";
export const LIVE_MS = 5 * 60_000;
export const ID = /^[a-zA-Z0-9_-]{8,100}$/;
export const validId=x=>typeof x==="string"&&ID.test(x);
export const LANGS = ["en","nl","de","fr","es","it","pt","pl","sv","da","nb","tr","el","ar"];
export const EXPENSE_CATEGORIES = ["Hosting","Database","Domain","External services","AI","Translations","Other"];
export const TYPES = ["presence","battle_start","battle_resume","battle_complete","battle_replace","learn_open","basics","lesson_start","lesson_complete","lesson_review","learn_expert","atom_open","atom_chapter","atom_sub","atom_question","atom_page"];
const iso = new Intl.DateTimeFormat("en-CA",{timeZone:ZONE,year:"numeric",month:"2-digit",day:"2-digit"});
const clock = new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hour:"2-digit",hourCycle:"h23",weekday:"short"});
export const day = ms => iso.format(new Date(ms));
export const dateOk = s => typeof s==="string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
export function shift(d,n){const dt=new Date(d+"T12:00:00Z");dt.setUTCDate(dt.getUTCDate()+n);return dt.toISOString().slice(0,10);}
const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
const monthStart=d=>d.slice(0,7)+"-01";
function monthShift(d,n){const dt=new Date(monthStart(d)+"T12:00:00Z");dt.setUTCMonth(dt.getUTCMonth()+n);return dt.toISOString().slice(0,10);}
export const PERIODS=["today","yesterday","thisWeek","lastWeek","monthToDate","thisMonth","lastMonth","yearToDate","lastYear","rolling7","rolling30","rolling90","all","custom"];
export function rangeFor(period,now,from,to,first){
 const d=day(now), w=shift(d,-((new Date(d).getUTCDay()+6)%7)), m=monthStart(d), y=d.slice(0,4)+"-01-01";
 let a=d,b=d;
 switch(period){
 case "yesterday":a=b=shift(d,-1);break;
 case "thisWeek":a=w;break;
 case "lastWeek":a=shift(w,-7);b=shift(w,-1);break;
 case "thisMonth":a=m;break;
 case "monthToDate":a=m;break;
 case "lastMonth":a=monthShift(m,-1);b=shift(m,-1);break;
 case "yearToDate":a=y;break;
 case "lastYear":a=(Number(y.slice(0,4))-1)+"-01-01";b=shift(y,-1);break;
 case "rolling7":a=shift(d,-6);break;case "rolling30":a=shift(d,-29);break;case "rolling90":a=shift(d,-89);break;
 case "all":a=first||d;break;
 case "custom":if(!dateOk(from)||!dateOk(to)||from>to||to>d||diff(to,from)>3660)throw new Error("Invalid date range");a=from;b=to;break;
 case "today":break;default:throw new Error("Invalid period");
 }
 let prevEnd=shift(a,-1);const span=diff(b,a)+1;
 let prevStart=shift(a,-span);
 if(period==="lastMonth")prevStart=monthShift(a,-1);
 if(period==="thisWeek"){prevStart=shift(a,-7);prevEnd=shift(b,-7);}
 if(period==="monthToDate"||period==="thisMonth"){prevStart=monthShift(a,-1);prevEnd=[shift(prevStart,span-1),shift(a,-1)].sort()[0];}
 if(period==="yearToDate"){prevStart=(Number(a.slice(0,4))-1)+"-01-01";const target=prevStart.slice(0,4)+b.slice(4);prevEnd=dateOk(target)?target:target.slice(0,7)+"-28";}
 if(period==="lastYear")prevStart=(Number(a.slice(0,4))-1)+"-01-01";
 return {from:a,to:b,prevFrom:prevStart,prevTo:prevEnd};
}
const QIDS=new Set(["start","build","build-fold","build-markers","build-equipment","build-print","build-tiles","build-grid","edition","ap","move","dice","hit","charge","counter","evade","absorb","push","ringout","fields","fieldtime","link","group","groupcharge","power","storage","emp","laser","nano","turbo","warp","upgrade","terrain","obstacles","damage","build-track","build-digital","captainlost","eliminate","win"]);
const SUBS=[1,3,2,2,4,3,2,1,2,2];
function keyValid(type,key){
 if(type==="atom_question")return QIDS.has(key);
 if(type==="atom_page")return /^(?:[1-9]|[1-3][0-9]|4[0-3])$/.test(key);
 if(type==="atom_chapter")return /^(?:[1-9]|10)$/.test(key);
 if(type==="atom_sub"){const [a,b]=key.split(":").map(Number);return /^\d+:\d+$/.test(key)&&a>=1&&a<=10&&b>=1&&b<=SUBS[a-1];}
 if(type.startsWith("lesson_"))return /^lesson-(?:[1-9]|1[0-2])$/.test(key);
 return !key;
}
const oneOf=(x,values,fallback)=>values.includes(x)?x:fallback;
const str=(v,max=100)=>typeof v==="string"&&v.length<=max&&/^[\w.:-]+$/.test(v)?v:"";
export function sanitizeBatch(x,now){
 if(!x||!validId(x.visitor)||!validId(x.session)||!validId(x.batch)||!Array.isArray(x.events)||x.events.length<1||x.events.length>30)throw new Error("Invalid batch");
 const events=x.events.map(e=>{
 if(!e||!validId(e.id)||!TYPES.includes(e.type))throw new Error("Invalid event");
 const at=Number(e.at);if(!Number.isFinite(at)||at<now-86400000||at>now+60000)throw new Error("Invalid timestamp");
 const out={id:e.id,type:e.type,at:Math.min(at,now)};
 if(e.battle){
  if(e.type!=="presence"&&!e.type.startsWith("battle_"))throw new Error("Unexpected battle data");
  const b=e.battle;if(!validId(b.id)||!["1v1","2v2","ffa"].includes(b.mode)||!["physical","digital"].includes(b.tracker))throw new Error("Invalid battle");
  const count=b.mode==="1v1"?2:4;
  if(!Array.isArray(b.editions)||b.editions.length!==count||b.editions.some(v=>!["standard","advanced","elite"].includes(v)))throw new Error("Invalid editions");
  if(!Array.isArray(b.factions)||b.factions.length!==count||b.factions.some(v=>!["titan","scorpion","colossus","infernus","unknown"].includes(v)))throw new Error("Invalid factions");
  out.battle={id:b.id,mode:b.mode,tracker:b.tracker,editions:b.editions,factions:b.factions};
 }
 if(e.type.startsWith("battle_")&&!out.battle)throw new Error("Missing battle");
 const key=e.key===undefined?"":str(e.key);if(!keyValid(e.type,key))throw new Error("Invalid event key");if(key)out.key=key;
 return out;
 });
 return {visitor:x.visitor,session:x.session,batch:x.batch,lang:oneOf(x.lang,LANGS,"en"),device:oneOf(x.device,["mobile","tablet","desktop"],"desktop"),browser:oneOf(x.browser,["Chrome","Safari","Firefox","Edge","Other"],"Other"),os:oneOf(x.os,["Android","iOS","Windows","macOS","Linux","Other"],"Other"),events};
}
export function normalizeRows(rows){
 const seen=new Set(),out=[];
 for(const row of rows){let batch;try{batch=JSON.parse(row.payload);}catch{continue;}
 for(const e of batch.events||[]){const key=batch.visitor+":"+e.id;if(seen.has(key))continue;seen.add(key);out.push({...e,visitor:batch.visitor,session:batch.session,lang:batch.lang,device:batch.device,browser:batch.browser,os:batch.os,country:"ZZ"});}}
 return out.sort((a,b)=>a.at-b.at);
}
const bump=(obj,key,n=1)=>{obj[key]=(Object.hasOwn(obj,key)?obj[key]:0)+n;};
const battleKey=e=>canonicalBattleId(e.battle.id)?e.battle.id.toLowerCase():e.visitor+":"+e.battle.id;
const unique=(xs,fn)=>new Set(xs.map(fn)).size;
const avg=xs=>xs.length?Math.round(xs.reduce((a,b)=>a+b,0)/xs.length):0;
export function report(rows,expenses,period,now,from,to){
 const es=normalizeRows(rows), firstSession=new Map(), sessions=new Map(), battles=new Map();
 for(const e of es){
  
  const sk=e.visitor+":"+e.session;
  if(!firstSession.has(sk))firstSession.set(sk,e.at);
  const s=sessions.get(sk)||{first:e.at,last:e.at};s.last=e.at;sessions.set(sk,s);
  if(e.battle){const k=battleKey(e),b=battles.get(k)||{key:k,first:e.at,last:e.at,...e.battle};
   b.last=e.at;if(e.type==="battle_start")b.start??=e.at;if(e.type==="battle_complete")b.complete??=e.at;if(e.type==="battle_replace")b.replaced??=e.at;
   battles.set(k,b);}
 }
 const earliest=[day(now),...(es.length?[day(es[0].at)]:[]),...expenses.map(e=>e.date)].sort()[0];
 const range=rangeFor(period,now,from,to,earliest);
 const latest=new Map();for(const e of es)if(e.type==="presence"&&e.at>=now-LIVE_MS)latest.set(e.visitor+":"+e.session,e);
 const active=[...latest.values()];
 const activeVisitors=unique(active,e=>e.visitor);
 const activeKeys=new Set(active.filter(e=>e.battle).map(battleKey));
 const activeBattles=[...battles.values()].filter(b=>!b.complete&&!b.replaced&&activeKeys.has(b.key));
 const wall=new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
 const localEnd=d=>{let t=Date.parse(shift(d,1)+"T00:00:00Z");while(day(t)>=shift(d,1))t-=60000;return t+59999;};
 const metrics=(a,b,cutoff=null)=>{
 const within=ms=>ms!=null&&day(ms)>=a&&day(ms)<=b&&(!cutoff||day(ms)!==b||wall.format(ms)<=cutoff);
 const subset=es.filter(e=>within(e.at)), people=new Set(subset.map(e=>e.visitor));
 const includedSessionLast=new Map();for(const e of subset)includedSessionLast.set(e.visitor+":"+e.session,e.at);
 const starts=[...battles.values()].filter(x=>within(x.start)), ends=[...battles.values()].filter(x=>within(x.complete)), resumed=subset.filter(e=>e.type==="battle_resume");
 const visits=[...firstSession].filter(([,at])=>within(at));
 const breakdown={lang:{},device:{},browser:{},os:{},country:{},factions:{},editions:{},mode:{},tracker:{},learn:{},atom:{},expense:{}};
 const daily={},monthly={},monthlyUsers={},monthlyBattleStarts={},monthlyBattleCompleted={},monthVisitors=new Map(),peopleFirst=new Map(),dayVisitors=new Map(),hours=Array(24).fill(0),heat=Array.from({length:7},()=>Array(24).fill(0)), buckets=new Map();
 for(const e of subset)if(!peopleFirst.has(e.visitor))peopleFirst.set(e.visitor,e);
 for(const e of peopleFirst.values())for(const k of ["lang","device","browser","os","country"])bump(breakdown[k],e[k]);
 for(const [k,at] of visits){const d=day(at),p=clock.formatToParts(new Date(at)),h=Number(p.find(x=>x.type==="hour").value),w=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(p.find(x=>x.type==="weekday").value);hours[h]++;if(w>=0)heat[w][h]++;const item=daily[d]??={visits:0,users:0,new:null,starts:0,completed:0,peak:0};item.visits++;bump(monthly,d.slice(0,7));}
 for(const e of subset){const d=day(e.at),ds=dayVisitors.get(d)||new Set();ds.add(e.visitor);dayVisitors.set(d,ds);const month=d.slice(0,7),ms=monthVisitors.get(month)||new Set();ms.add(e.visitor);monthVisitors.set(month,ms);const item=daily[d]??={visits:0,users:0,new:null,starts:0,completed:0,peak:0};if(e.type==="presence"){const k=d+":"+Math.floor(e.at/LIVE_MS);const s=buckets.get(k)||new Set();s.add(e.visitor);buckets.set(k,s);}
 if(e.type.startsWith("lesson")||e.type.startsWith("learn")||e.type==="basics")bump(breakdown.learn,e.type+(e.key?":"+e.key:""));
 if(e.type.startsWith("atom")){bump(breakdown.atom,e.type+(e.key?":"+e.key:""));if(e.type==="atom_question")bump(breakdown.atom,e.key==="build"||e.key?.startsWith("build-")?"construction questions":"gameplay questions");if(e.type==="atom_page")bump(breakdown.atom,[5,6,7,8].includes(Number(e.key))?"construction page views":"gameplay page views");}}
 for(const [k,s] of buckets){const d=k.slice(0,10);daily[d].peak=Math.max(daily[d].peak,s.size);}
 for(const d of Object.keys(daily)){const v=dayVisitors.get(d)||new Set();daily[d].users=v.size;daily[d].new=null;}
 for(const x of starts){daily[day(x.start)].starts++;bump(monthlyBattleStarts,day(x.start).slice(0,7));bump(breakdown.mode,x.mode);bump(breakdown.tracker,x.tracker);x.editions.forEach(v=>bump(breakdown.editions,v));x.factions.forEach(v=>bump(breakdown.factions,v));}
 for(const x of ends){daily[day(x.complete)].completed++;bump(monthlyBattleCompleted,day(x.complete).slice(0,7));}
 for(const [m,vs] of monthVisitors)monthlyUsers[m]=vs.size;
 if(diff(b,a)<=3660){for(let d=a;d<=b&&d<=day(now);d=shift(d,1)){daily[d]??={visits:0,users:0,new:null,starts:0,completed:0,peak:0};const m=d.slice(0,7);monthly[m]??=0;monthlyUsers[m]??=0;monthlyBattleStarts[m]??=0;monthlyBattleCompleted[m]??=0;}}
 const costs=expenses.filter(e=>e.date>=a&&e.date<=b);let cents=0;for(const e of costs){cents+=e.cents;bump(breakdown.expense,e.category,e.cents);}
 let endAt=Math.min(now,localEnd(b));
 if(cutoff&&b!==day(now)){while(wall.format(endAt)>cutoff&&day(endAt)===b)endAt-=60000;}
 const lastAt=new Map();for(const e of es)if(e.battle&&e.at<=endAt)lastAt.set(battleKey(e),e.at);
 const abandoned=starts.filter(x=>(x.complete==null||x.complete>endAt)&&((x.replaced!=null&&x.replaced<=endAt)||(lastAt.get(x.key)??x.start)<endAt-86400000)).length;
 return {users:people.size,newVisitors:null,returning:null,visits:visits.length,starts:starts.length,completed:ends.length,resumed:unique(resumed,e=>battleKey(e)),abandoned,participants:starts.reduce((n,x)=>n+x.editions.length,0),avgSessionSeconds:avg(visits.map(([k])=>Math.min(86400,((includedSessionLast.get(k)??sessions.get(k).first)-sessions.get(k).first)/1000))),avgBattleSeconds:ends.some(x=>x.start!=null&&x.complete>=x.start)?avg(ends.filter(x=>x.start!=null&&x.complete>=x.start).map(x=>(x.complete-x.start)/1000)):null,peak:Math.max(0,...Object.values(daily).map(x=>x.peak)),cents,costPerVisit:visits.length?cents/visits.length:null,costPerUser:people.size?cents/people.size:null,costPerBattle:ends.length?cents/ends.length:null,breakdown,daily,monthly,monthlyUsers,monthlyBattleStarts,monthlyBattleCompleted,hours,heat};
 };
 const partial=range.to===day(now)&&period!=="all";
 const aligned=diff(range.to,range.from)===diff(range.prevTo,range.prevFrom);
 const cutoff=partial&&aligned?wall.format(now):null;
 const current=metrics(range.from,range.to,partial?wall.format(now):null),previous=metrics(range.prevFrom,range.prevTo,cutoff);
 range.previousCutoff=cutoff;
 range.comparable=period!=="all"&&range.prevFrom>=earliest&&(!partial||aligned);
 const changes={};for(const k of ["users","visits","starts","completed","cents"])if(range.comparable&&(k==="cents"||es.length&&day(es[0].at)<=range.prevFrom))changes[k]={absolute:current[k]-previous[k],percent:previous[k]?(current[k]-previous[k])/previous[k]*100:null};
 const last=n=>unique(es.filter(e=>day(e.at)>=shift(day(now),1-n)),e=>e.visitor);
 const today=metrics(day(now),day(now));
 return {range,current,previous,changes,today,live:{visitors:activeVisitors,battles:activeBattles.length,participants:activeBattles.reduce((n,b)=>n+b.editions.length,0),dau:last(1),wau:last(7),mau:last(30)},retention:[],expenses:expenses.filter(e=>e.date>=range.from&&e.date<=range.to).map(({id,date,category,cents,note})=>({id,date,category,cents,note})),since:earliest,asOf:now};
}
export function csv(rows){return rows.map(r=>r.map(v=>{let s=String(v??"");if(/^[=+\-@\t\r\n]/.test(s)||/^[=+\-@]/.test(s.trimStart()))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(",")).join("\r\n");}

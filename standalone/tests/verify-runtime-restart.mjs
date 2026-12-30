/* global process, fetch, setTimeout, console */
import {spawn} from "node:child_process";
import {mkdtempSync,rmSync,cpSync,mkdirSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";
const root=resolve(import.meta.dirname,"../.."), stage=mkdtempSync(join(tmpdir(),"titan-runtime-")), dir=join(stage,"data"), port=18891, origin="http://127.0.0.1:"+port;
for(const f of ["standalone/dist","standalone/server.js","standalone/sqlite-store.js","standalone/package.json","src/analytics/model.js","src/analytics/server.js","src/game/battleIdentity.js"]){mkdirSync(join(stage,f,".."),{recursive:true});cpSync(join(root,f),join(stage,f),{recursive:true});}
writeFileSync(join(stage,"package.json"),'{"type":"module"}');
let proc;
async function start(){proc=spawn(process.execPath,["standalone/server.js"],{cwd:stage,env:{...process.env,PORT:String(port),VIEWS_DATA_DIR:dir},stdio:"ignore"});for(let n=0;n<50;n++){try{if((await fetch(origin+"/health")).ok)return;}catch{/* wait for server */}await new Promise(r=>setTimeout(r,100));}throw Error("Health check failed");}
async function stop(){if(proc&&proc.exitCode===null){proc.kill("SIGTERM");await once(proc,"exit");}proc=null;}
async function ask(data,cookie=""){return fetch(origin+"/api/public-routes/views",{method:"POST",headers:{origin,"content-type":"application/json",cookie},body:JSON.stringify(data)});}
try{await start();assert.equal((await fetch(origin+"/")).status,200);assert.equal((await fetch(origin+"/views")).headers.get("x-robots-tag"),"noindex, nofollow");
 const v="visitor0001",s="session0001",token=(await(await ask({action:"token",visitor:v,session:s})).json()).token;
 assert.equal((await ask({action:"ingest",token,batch:{visitor:v,session:s,batch:"batch00001",events:[{id:"event00001",type:"presence",at:Date.now()}]}})).status,200);
 const login=await ask({action:"login",pin:"1976"});assert.equal(login.status,200);const cookie=login.headers.get("set-cookie").split(";")[0];
 const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 assert.equal((await ask({action:"expense",op:"create",expense:{date,category:"Hosting",cents:1000,note:"restart proof"}},cookie)).status,200);
 await stop();await start();assert.equal((await ask({action:"status"},cookie)).status,200);
 const r=await(await ask({action:"report",period:"today"},cookie)).json();assert.equal(r.current.users,1);assert.equal(r.current.cents,1000);assert.equal(r.expenses[0].note,"restart proof");
 console.log("PASS staged dependency-free runtime, /health, /views, telemetry, expense, signed session and report survive actual process restart");
}finally{await stop();rmSync(stage,{recursive:true,force:true});}

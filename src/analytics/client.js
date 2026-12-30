const URL="/api/public-routes/views";
const uuid=()=>crypto.randomUUID().replaceAll("-","");
// Cookieless aggregate analytics: the identifiers below exist only in memory for this
// page load. Nothing is written to the device, no cookie is set and no fingerprint is
// derived, so no persistent visitor tracking takes place and no consent prompt is needed.
let enabled=false, visitor="", session="", sessionAt=Date.now(), language="en", battle=null, queue=[], token="", sending=false, timer=null, lastActivity=Date.now(), backoff=10000;
function ensureSession(){
 const now=Date.now();
 if(now-sessionAt>1800000){session=uuid();token="";queue=[];}
 sessionAt=now;
}
export function setLanguage(lang){language=lang;}
export function setBattle(b){battle=b;}
export function track(type,key,b){
 if(!enabled)return;
 try{if(type!=="presence")lastActivity=Date.now();ensureSession();const e={id:uuid(),type,at:Date.now()};if(key!==undefined)e.key=String(key);if(b)e.battle=b;
 queue.push(e);if(queue.length>150)queue.shift();schedule();}catch{/* never block gameplay */}
}
function schedule(){if(timer!==null)return;timer=setTimeout(()=>{timer=null;void flush();},backoff>10000?backoff+Math.random()*2000:1500+Math.random()*1500);}
function environment(){
 const ua=navigator.userAgent||"";
 return {device:/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))?"tablet":/Mobile|iPhone|Android/i.test(ua)?"mobile":"desktop",browser:/Edg/i.test(ua)?"Edge":/Firefox|FxiOS/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"Other",os:/iPhone|iPad/i.test(ua)?"iOS":/Android/i.test(ua)?"Android":/Windows/i.test(ua)?"Windows":/Mac/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Other"};
}
export async function viewsRequest(payload){
 const res=await fetch(URL,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"});
 let data;try{data=await res.json();}catch{throw Object.assign(new Error("Analytics service unavailable"),{status:res.status});}
 if(!res.ok)throw Object.assign(new Error(data.error||"Request failed"),{status:res.status});
 return data;
}
async function flush(){
 if(!enabled||sending||!queue.length)return;
 sending=true;const v=visitor,s=session;
 try{
  if(!token){const result=await viewsRequest({action:"token",visitor:v,session:s});if(result.excluded){queue=[];enabled=false;return;}if(!enabled||session!==s)return;token=result.token;}
  const events=queue.slice(0,30),batch={batch:uuid(),visitor:v,session:s,lang:language,...environment(),events};
  const result=await viewsRequest({action:"ingest",token,batch});if(result.excluded){queue=[];enabled=false;return;}backoff=10000;
  if(enabled&&session===s){const ids=new Set(events.map(e=>e.id));queue=queue.filter(e=>!ids.has(e.id));}
 }catch(error){if(error.status===401)token="";if(error.status===400)queue=queue.slice(30);backoff=Math.min(backoff*2,300000);}
 finally{sending=false;if(enabled&&queue.length&&timer===null)timer=setTimeout(()=>{timer=null;void flush();},backoff+Math.random()*Math.min(10000,backoff));}
}
export function heartbeat(){
 if(!enabled||typeof document==="undefined"||document.hidden)return;
 if(Date.now()-lastActivity>1800000)return;
 track("presence",undefined,battle||undefined);
}
export function activateAnalytics(){
 if(typeof window==="undefined"||navigator.webdriver||navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||!globalThis.crypto?.randomUUID||import.meta.env?.VITE_ANALYTICS_ENABLED==="false")return ()=>{};
 enabled=true;visitor=uuid();session=uuid();sessionAt=lastActivity=Date.now();
 const activity=()=>{lastActivity=Date.now();};
 const visible=()=>{if(!document.hidden){activity();heartbeat();}};
 document.addEventListener("visibilitychange",visible);window.addEventListener("pointerdown",activity,{passive:true});window.addEventListener("keydown",activity,{passive:true});
 const iv=setInterval(heartbeat,120000);heartbeat();
 return ()=>{enabled=false;queue=[];token="";if(timer!==null){clearTimeout(timer);timer=null;}clearInterval(iv);document.removeEventListener("visibilitychange",visible);window.removeEventListener("pointerdown",activity);window.removeEventListener("keydown",activity);};
}
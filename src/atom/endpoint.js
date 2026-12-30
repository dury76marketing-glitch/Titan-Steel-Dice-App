import {answerAtom} from "./answerServer.js";
import {lookup,MAX_QUESTION} from "./knowledge.js";
import {byCode} from "../i18n/languages.js";
const response=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function smallBody(request){
 const reader=request.body?.getReader();
 if(!reader)throw new Error("empty");
 const decoder=new TextDecoder();
 let size=0,text="";
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>4096){await reader.cancel();throw new Error("oversize");}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 }finally{reader.releaseLock();}
}
// admit must implement trusted identity + distributed quota/budget; missing or failed gate = offline fallback.
// No client identity, tokens, state or prompt supplied by request may be passed to the provider.
export async function handleAtomRequest(request,{admit,generate,cache}={}){
 if(request.method!=="POST")return response({error:"POST required"},405);
 // Browsers always send Origin on a POST; a proxy that drops it must not disable Atom,
 // while a genuinely foreign origin is still refused.
 const origin=request.headers.get("origin");
 if(origin&&origin!==new URL(request.url).origin)return response({error:"Same-origin requests only"},403);
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return response({error:"JSON required"},415);
 let body;try{body=await smallBody(request);}catch{return response({error:"Invalid or oversized question"},400);}
 if(!body||typeof body.question!=="string"||!body.question.trim()||body.question.length>MAX_QUESTION||Object.keys(body).some(k=>k!=="question"&&k!=="language"))return response({error:"Invalid question"},400);
 const question=body.question.trim();
 const language=byCode(body.language)?.code||"en";
 const local=lookup(question,language);
 if(local.kind==="verified"||typeof admit!=="function"||typeof generate!=="function")return response(local);
 let cached=null;
 if(typeof cache?.get==="function"){try{cached=await cache.get(question,language);}catch{cached=null;}}
 if(cached)return response(cached);
 let admitted=false;
 try{admitted=await admit(request)===true;}catch{/* admission failure leaves local fallback active */}
 if(!admitted||request.signal.aborted)return response(local);
 const controller=new AbortController();
 const abort=()=>controller.abort();
 request.signal.addEventListener("abort",abort,{once:true});
 if(request.signal.aborted)abort();
 let timer;
 try{
  const result=await Promise.race([
   answerAtom(question,ctx=>generate(ctx,controller),language),
   new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(local);},10000);})
  ]);
  if(typeof cache?.set==="function"&&result?.kind==="ai"){try{await cache.set(question,language,result);}catch{/* cache is best effort */}}
  return response(result);
 }finally{clearTimeout(timer);request.signal.removeEventListener("abort",abort);}
}
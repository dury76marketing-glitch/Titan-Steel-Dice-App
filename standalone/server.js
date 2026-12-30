import { createServer } from "node:http";
import { readFile,stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {handleViews} from "../src/analytics/server.js";
import {openAnalyticsStore} from "./sqlite-store.js";
const root=fileURLToPath(new URL("./dist/",import.meta.url));
const port=Number(process.env.PORT||3000);
const dataDir=resolve(process.env.VIEWS_DATA_DIR||"./data");
if(process.env.RAILWAY_ENVIRONMENT_ID&&(!process.env.RAILWAY_VOLUME_MOUNT_PATH||resolve(process.env.RAILWAY_VOLUME_MOUNT_PATH)!==dataDir))throw new Error("Mount a persistent Railway volume at VIEWS_DATA_DIR before starting.");
const {store,secret}=openAnalyticsStore(dataDir);
store.cleanAuth();const cleaner=setInterval(()=>store.cleanAuth(),3600000);cleaner.unref();
const enabled=process.env.ANALYTICS_ENABLED!=="false";
const publicOrigin=process.env.PUBLIC_ORIGIN?new URL(process.env.PUBLIC_ORIGIN).origin:null;
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".json":"application/json",".ico":"image/x-icon",".mp3":"audio/mpeg",".wav":"audio/wav"};
const send=(res,status,type,body,cache="no-store")=>{res.writeHead(status,{"content-type":type,"cache-control":cache,"x-content-type-options":"nosniff","referrer-policy":"same-origin"});res.end(body);};
const reply=(res,status,error)=>send(res,status,"application/json",JSON.stringify({error}));
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://local").pathname);
  if(path==="/health"){if(req.method!=="GET")return reply(res,405,"Method not allowed");await stat(resolve(root,"index.html"));store.scan("ViewsConfig",{key:"signing"});return send(res,200,"text/plain","ok");}
  if(path==="/api/public-routes/views"){
   if(req.method!=="POST")return reply(res,405,"Method not allowed");
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32768){reply(res,413,"Request too large");return;}chunks.push(chunk);}
   const body=Buffer.concat(chunks);let payload;try{payload=JSON.parse(body);}catch{return reply(res,400,"Invalid request");}
   if(!enabled&&["token","ingest"].includes(payload?.action))return send(res,200,"application/json",JSON.stringify({ok:true,excluded:true}));
   // Railway terminates TLS. Explicit PUBLIC_ORIGIN pins the canonical host when configured.
   const proto=req.headers["x-forwarded-proto"]==="https"?"https":"http";
   const origin=publicOrigin||new URL(proto+"://"+req.headers.host).origin;
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(", "):v);
   // Use only the immediate socket address for non-persistent admission throttling. Behind a shared proxy, this may be conservative.
   headers.set("cf-connecting-ip",req.socket.remoteAddress||"unknown");
   const result=await handleViews(new Request(origin+path,{method:"POST",headers,body}),{secret,initialPin:process.env.VIEWS_INITIAL_PIN||"1976",store:()=>store,scope:"railway"});
   res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(Buffer.from(await result.arrayBuffer()));
  }
  if(path.startsWith("/api/"))return reply(res,404,"Not found");
  if(!["GET","HEAD"].includes(req.method))return reply(res,405,"Method not allowed");
  let file;if(path==="/"||path==="/views"||path==="/views/")file=resolve(root,"index.html");else file=resolve(root,"."+path);
  if(!file.startsWith(resolve(root)+sep))return reply(res,403,"Forbidden");
  const body=await readFile(file),type=types[extname(file)]||"application/octet-stream";
  if(path==="/views"||path==="/views/")res.setHeader("X-Robots-Tag","noindex, nofollow");
  send(res,200,type,req.method==="HEAD"?undefined:body,path.startsWith("/assets/")?"public, max-age=31536000, immutable":"no-cache");
 }catch(e){if(!res.headersSent)reply(res,e?.code==="ENOENT"?404:503,e?.code==="ENOENT"?"Not found":"Service unavailable");else res.end();}
});
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(port,"0.0.0.0",()=>console.log("TITAN STEEL V2.0 on port "+port));
for(const signal of ["SIGTERM","SIGINT"])process.once(signal,()=>{clearInterval(cleaner);server.close(()=>{store.close();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();});

import {createServer} from "node:http";
import {createReadStream} from "node:fs";
import {readFile,stat} from "node:fs/promises";
import {pipeline} from "node:stream/promises";
import {extname,resolve,sep,relative} from "node:path";
import {fileURLToPath} from "node:url";
import {handleViews} from "../src/analytics/server.js";
import {openAnalyticsStore} from "./sqlite-store.js";
import {openPostgresStore} from "./postgres-store.js";
import {identifySource,makeCountryLookup} from "./country.js";
const root=fileURLToPath(new URL("./dist/",import.meta.url)),port=Number(process.env.PORT||3000),dataDir=resolve(process.env.VIEWS_DATA_DIR||"./data");
const migration=process.env.VIEWS_MIGRATE_SQLITE==="true";
if(process.env.RAILWAY_ENVIRONMENT_ID&&!process.env.DATABASE_URL)throw Error("V2.1 Railway requires private DATABASE_URL; do not silently create an empty store.");
if(migration&&(!process.env.DATABASE_URL||process.env.RAILWAY_ENVIRONMENT_ID&&resolve(process.env.RAILWAY_VOLUME_MOUNT_PATH||"invalid")!==dataDir))throw Error("SQLite import requires mounted original /data and PostgreSQL");
const {store,secret}=process.env.DATABASE_URL?await openPostgresStore({connectionString:process.env.DATABASE_URL,dataDir,migrateSQLite:migration}):openAnalyticsStore(dataDir);
await store.cleanAuth();const cleaner=setInterval(()=>Promise.resolve(store.cleanAuth()).catch(()=>{}),3600000);cleaner.unref();
const enabled=process.env.ANALYTICS_ENABLED!=="false",publicOrigin=process.env.PUBLIC_ORIGIN?new URL(process.env.PUBLIC_ORIGIN).origin:null;
const trustRailway=Boolean(process.env.RAILWAY_ENVIRONMENT_ID)&&process.env.VIEWS_TRUST_RAILWAY_PROXY==="true";
const lookup=await makeCountryLookup().catch(()=>{console.warn("Country database unavailable; recording Unknown");return ()=>"ZZ";});
const manifest=JSON.parse(await readFile(resolve(root,"static-manifest.json"),"utf8"));
const types={".pdf":"application/pdf",".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".json":"application/json",".ico":"image/x-icon",".mp3":"audio/mpeg",".wav":"audio/wav"};
const send=(res,status,type,body,cache="no-store")=>{res.writeHead(status,{"content-type":type,"cache-control":cache,"x-content-type-options":"nosniff","referrer-policy":"same-origin"});res.end(body);};
const reply=(res,status,error)=>send(res,status,"application/json",JSON.stringify({error}));
function accepts(header,encoding){const values=String(header||"").split(",").map(x=>x.trim().split(";"));const one=values.find(([k])=>k===encoding)||values.find(([k])=>k==="*");return Boolean(one)&&!(one.slice(1).some(x=>/^\s*q\s*=\s*0(?:\.0*)?\s*$/.test(x)));}
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://local").pathname);
  if(path==="/health"){if(req.method!=="GET")return reply(res,405,"Method not allowed");await stat(resolve(root,"index.html"));if(store.health)await store.health();else store.scan("ViewsConfig",{key:"signing"});return send(res,200,"text/plain","ok");}
  if(path==="/api/public-routes/views"){
   if(req.method!=="POST")return reply(res,405,"Method not allowed");
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32768){reply(res,413,"Request too large");return;}chunks.push(chunk);}
   const body=Buffer.concat(chunks);let payload;try{payload=JSON.parse(body);}catch{return reply(res,400,"Invalid request");}
   if(!enabled&&["token","ingest"].includes(payload?.action))return send(res,200,"application/json",JSON.stringify({ok:true,excluded:true}));
   const proto=req.headers["x-forwarded-proto"]==="https"?"https":"http";
   const origin=publicOrigin||new URL(proto+"://"+req.headers.host).origin;
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(", "):v);
   const source=identifySource(req,{trustRailway});
   headers.set("cf-connecting-ip",source.ip||"unknown");
   const country=source.trusted||!process.env.RAILWAY_ENVIRONMENT_ID?lookup(source.ip):"ZZ";
   const result=await handleViews(new Request(origin+path,{method:"POST",headers,body}),{secret,initialPin:process.env.VIEWS_INITIAL_PIN||"1976",store:()=>store,scope:"railway",country,trustedSource:source.trusted});
   res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(Buffer.from(await result.arrayBuffer()));
  }
  if(path.startsWith("/api/"))return reply(res,404,"Not found");
  if(!["GET","HEAD"].includes(req.method))return reply(res,405,"Method not allowed");
  const isViews=path==="/views"||path==="/views/",html=path==="/"||path==="/index.html"||isViews;
  const file=html?resolve(root,"index.html"):resolve(root,"."+path);
  if(!file.startsWith(resolve(root)+sep))return reply(res,403,"Forbidden");
  const entry=manifest[relative(root,file)];if(!entry||!Object.hasOwn(manifest,relative(root,file)))return reply(res,404,"Not found");
  const encoding=entry.br&&accepts(req.headers["accept-encoding"],"br")?"br":entry.gzip&&accepts(req.headers["accept-encoding"],"gzip")?"gzip":null;
  const suffix=encoding==="br"?".br":encoding==="gzip"?".gz":"";
  const etag=encoding?entry.etag.slice(0,-1)+"-"+encoding+'"':entry.etag;
  const manual=path==="/Titan_Steel_Player_Rulebook_v1.24_EN.pdf";
  const cache=manual?"private, no-store":html?"no-store":path.startsWith("/assets/")?"public, max-age=31536000, immutable":"public, max-age=86400, s-maxage=604800, stale-while-revalidate=3600";
  const headers={"content-type":types[extname(file)]||"application/octet-stream","cache-control":cache,"x-content-type-options":"nosniff","referrer-policy":"same-origin",etag,"vary":"Accept-Encoding"};
  if(manual)headers["Content-Disposition"]='attachment; filename="Titan_Steel_Player_Rulebook_v1.24_EN.pdf"';
  if(isViews)headers["X-Robots-Tag"]="noindex, nofollow";
  if(!manual&&!html&&String(req.headers["if-none-match"]||"").split(",").map(x=>x.trim()).includes(etag)){res.writeHead(304,headers);return res.end();}
  if(encoding)headers["content-encoding"]=encoding;
  headers["content-length"]=encoding==="br"?entry.br:encoding==="gzip"?entry.gzip:entry.size;
  res.writeHead(200,headers);if(req.method==="HEAD")return res.end();await pipeline(createReadStream(file+suffix),res);
  if(manual && enabled && res.writableFinished && store.recordDownload &&
     !/prefetch|prerender/i.test([req.headers.purpose,req.headers["sec-purpose"]].join(" "))){
    try {
      const source=identifySource(req,{trustRailway});
      await store.recordDownload(source.trusted||!process.env.RAILWAY_ENVIRONMENT_ID?lookup(source.ip):"ZZ");
    } catch { console.warn("Manual download counter unavailable"); }
  }
 }catch(e){if(!res.headersSent)reply(res,e?.code==="ENOENT"?404:503,e?.code==="ENOENT"?"Not found":"Service unavailable");else res.destroy();}
});
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(port,"0.0.0.0",()=>console.log("TITAN STEEL V2.1 on port "+port));
for(const signal of ["SIGTERM","SIGINT"])process.once(signal,()=>{clearInterval(cleaner);server.close(async()=>{await store.close();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();});

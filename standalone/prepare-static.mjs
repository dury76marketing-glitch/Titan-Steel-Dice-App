import {readdir,readFile,writeFile} from "node:fs/promises";
import {join,relative} from "node:path";
import {createHash} from "node:crypto";
import {gzipSync,brotliCompressSync,constants} from "node:zlib";
const root=new URL("./dist/",import.meta.url).pathname,manifest={};
async function walk(dir){for(const x of await readdir(dir,{withFileTypes:true})){const p=join(dir,x.name);if(x.isDirectory())await walk(p);else if(!x.name.endsWith(".gz")&&!x.name.endsWith(".br")&&x.name!=="static-manifest.json"){const b=await readFile(p);const rel=relative(root,p);manifest[rel]={etag:'"'+createHash("sha256").update(b).digest("hex")+'"',size:b.length};if(/\.(js|css|html|json|svg)$/.test(p)&&b.length>512){const gzip=gzipSync(b,{level:9}),br=brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:9}});await writeFile(p+".gz",gzip);await writeFile(p+".br",br);manifest[rel].gzip=gzip.length;manifest[rel].br=br.length;}}}}
await walk(root);await writeFile(join(root,"static-manifest.json"),JSON.stringify(manifest));console.log("Prepared "+Object.keys(manifest).length+" content-hashed static assets");

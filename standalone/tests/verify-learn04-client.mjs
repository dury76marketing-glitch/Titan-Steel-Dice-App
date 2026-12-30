/* global URL, console, process, queueMicrotask, setTimeout */
// Execute the actual minified standalone production bundle using React DOM, with
// a minimal DOM implementation. No network, no browser/preview credentials.
// Requires npm run build in standalone and the root lockfile dependencies.
import { DOMParser } from "@oozcitak/dom";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import { resolve } from "node:path";
const dist=process.argv[2]||fileURLToPath(new URL("../dist/",import.meta.url));
const html=readFileSync(resolve(dist,"index.html"),"utf8");
const script=html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
assert.ok(script,"production entry missing");
const doc=new DOMParser().parseFromString('<html xmlns="http://www.w3.org/1999/xhtml"><body><div id="root"></div></body></html>',"text/xml");
const base=Object.getPrototypeOf(doc.documentElement);
// The lightweight XML DOM does not implement CSS selectors. Cover the simple
// tag/class/data-attribute/descendant selectors used by this test only.
function matches(node,selector){
 if(node.nodeType!==1)return false;
 if(selector.startsWith("."))return (node.getAttribute("class")||"").split(/\s+/).includes(selector.slice(1));
 if(selector.startsWith("[")){
  const [key,value]=selector.slice(1,-1).split("=");
  return value===undefined?node.hasAttribute(key):node.getAttribute(key)===value.replace(/^"|"$/g,"");
 }
 return node.localName===selector;
}
function queryAll(root,selector){
 const terms=selector.split(" "),out=[];
 function walk(node){
  for(const child of Array.from(node.childNodes||[])){
   if(matches(child,terms.at(-1))){
    let ancestor=child.parentNode,valid=true;
    for(let i=terms.length-2;i>=0;i--){
      while(ancestor&&!matches(ancestor,terms[i]))ancestor=ancestor.parentNode;
      if(!ancestor){valid=false;break;}ancestor=ancestor.parentNode;
    }
    if(valid)out.push(child);
   }
   walk(child);
  }
 }
 walk(root);return out;
}
for(const proto of [base,Object.getPrototypeOf(doc)]){
 proto.querySelectorAll=function(selector){return queryAll(this,selector);};
 proto.querySelector=function(selector){return queryAll(this,selector)[0]||null;};
}

Object.defineProperty(base,"style",{get(){return this._style??=({setProperty(k,v){this[k]=v}});}});
Object.defineProperty(base,"relList",{get(){return {supports:()=>true};}});
Object.defineProperty(doc,"activeElement",{get(){return doc.getElementById("root");}});
const data=new Map(),session=new Map();
const storage=(map)=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)});
const win={document:doc,localStorage:storage(data),sessionStorage:storage(session),HTMLElement:base.constructor,HTMLIFrameElement:class{},addEventListener(){},removeEventListener(){},location:{href:"http://localhost/"}};
Object.defineProperty(doc,"defaultView",{get:()=>win}); globalThis.window=win;globalThis.document=doc;
globalThis.localStorage=win.localStorage;globalThis.sessionStorage=win.sessionStorage;
globalThis.MutationObserver=class{observe(){} disconnect(){}};
globalThis.Image=class{set src(v){this.url=v;queueMicrotask(()=>this.onload?.());}};
globalThis.BroadcastChannel=undefined;
let scrollCalls=0,mode="promise";
base.scrollIntoView=function(){
 scrollCalls++;
 if(mode==="promise")return Promise.resolve();
 if(mode==="reject")return Promise.reject(Error("optional scroll rejected"));
 if(mode==="value")return 42;
 if(mode==="throw")throw Error("optional scroll unavailable");
};
const errors=[];
process.on("uncaughtException",e=>{errors.push(e);console.log(e.stack);process.exitCode=1;});
process.on("unhandledRejection",e=>{errors.push(e);console.log(e?.stack||e);process.exitCode=1;});
const originalError=console.error;
console.error=(...args)=>{errors.push(args[0]);originalError(...args);};
const tick=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label){
 for(let trial=0;trial<100;trial++){
  if(errors.length)throw Error("client error: "+String(errors[0]));
  const result=fn(); if(result)return result;
  await tick(10);
 }
 throw Error("not rendered: "+label+" / "+doc.getElementById("root").textContent.slice(0,200));
}
const byText=(label,scope=doc)=>Array.from(scope.querySelectorAll("button")).find(el=>el.textContent.trim()===label);
const view=route=>doc.querySelector('[data-learn04="'+route+'"]');
// This XML DOM does not implement browser event delegation. Invoke React's
// actual bound click handler on the rendered element, not a copied callback.
const click=async(el)=>{
 assert.ok(el,"missing button");
 const key=Object.keys(el).find(k=>k.startsWith("__reactProps$"));
 assert.equal(typeof el[key]?.onClick,"function","React click handler missing");
 el[key].onClick({target:el,currentTarget:el,preventDefault(){},stopPropagation(){}});
 await tick(100);
};
const {curriculumFor}=await import("../../src/game/learn04.js");
await import(pathToFileURL(resolve(dist,script)).href);
const welcome=await waitFor(()=>doc.querySelector(".ts-welcome"),"welcome");
const learningCard=Array.from(welcome.querySelectorAll("button")).find(b=>b.textContent.includes("Game basics"));
await click(learningCard);
const basics=await waitFor(()=>view("basics"),"basics");
assert.equal(basics.querySelectorAll("[data-basic]").length,10);
await click(byText("Learn to play",basics));
await waitFor(()=>view("list"),"list");
const lessons=curriculumFor("en");
await click(byText(lessons[0].title,view("list")));
for(const [i,lesson] of lessons.entries()){
 await waitFor(()=>view("reading"),"reading "+i);
 // Exercise both non-void results and failure modes through actual route changes.
 mode=["promise","reject","value","throw","void"][i%5];
 await click(byText("Start questions",view("reading")));
 for(const [j,q] of lesson.questions.entries()){
  const screen=await waitFor(()=>view("question"),"question "+i+":"+j);
  assert.equal(screen.getAttribute("data-question"),q.id);
  const buttons=Array.from(screen.querySelectorAll(".ts-choices button"));
  if(i===0&&j===0){await click(buttons[(q.correct+1)%buttons.length]);assert.equal(byText("Continue",view("question")),undefined);}
  await click(Array.from(view("question").querySelectorAll(".ts-choices button"))[q.correct]);
  await click(byText("Continue",view("question")));
 }
 const complete=await waitFor(()=>view("complete"),"completion "+i);
 assert.ok(complete.textContent.includes((i+1)+" of 12 completed"));
 if(i<11)await click(byText("Next lesson",complete));
}
assert.deepEqual(JSON.parse(data.get("titan-steel-learn-v2")),Array.from({length:12},(_,i)=>i));
await click(byText("Review lessons",view("complete")));
await waitFor(()=>view("list"),"review");
await click(byText("Back",view("list")));
await waitFor(()=>view("home"),"home");
await click(byText("Play in Expert mode",view("home")));
await waitFor(()=>doc.querySelector(".ts-main"),"Expert Mode");
await click(Array.from(doc.querySelectorAll(".ts-nav button"))[1]);
await waitFor(()=>view("home"),"reopened Learn Mode");
assert.ok(scrollCalls>30);
assert.deepEqual(errors,[]);
console.error=originalError;
console.log("PASS minified production bundle: basics, all 12 lessons/36 questions, wrong answer, completion, review, Expert exit and reopening; "+scrollCalls+" scroll attempts across promise/rejection/value/throw/void modes; zero client errors");
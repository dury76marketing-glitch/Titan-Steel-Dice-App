/* global URL, console */
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const server=await createServer({configFile:false,css:{postcss:{plugins:[]}},root:fileURLToPath(new URL("../../",import.meta.url)),logLevel:"error",appType:"custom",server:{middlewareMode:true,hmr:false,ws:false},esbuild:{jsx:"automatic",jsxImportSource:"react"}});
let n=0;
const noop=()=>{};
try{
 const {BasicsView,LessonReading,QuestionView,LearningHome}=await server.ssrLoadModule("/src/components/titan/LearnMode.jsx");
 const {basicsFor,curriculumFor,visualAsset}=await server.ssrLoadModule("/src/game/learn04.js");
 const {LAUNCH_LOCALES}=await server.ssrLoadModule("/src/i18n/languages.js");
 const {learn04Copy}=await server.ssrLoadModule("/src/i18n/learn04-copy.js");
 const render=(C,props)=>renderToStaticMarkup(React.createElement(C,props));
 const count=(h,re)=>(h.match(re)||[]).length;
 const {default:TitanApp}=await server.ssrLoadModule("/src/components/titan/TitanApp.jsx");
 const welcome=render(TitanApp,{});
 assert.ok(welcome.includes("Game basics")&&welcome.includes("Learn mode")&&welcome.includes("Expert mode"));n++;
 for(const lang of LAUNCH_LOCALES){
  const copy=learn04Copy(lang),intro=basicsFor(lang);
  const home=render(LearningHome,{lang,onBasics:noop,onLessons:noop,onExpert:noop});
  assert.ok(home.includes(copy.ui[0])&&home.includes(copy.ui[2]));assert.ok(!home.includes("ts-choices"));n++;
  const basics=render(BasicsView,{lang,onStart:noop,onBack:noop});
  assert.equal(count(basics,/data-basic=/g),10);
  assert.equal(count(basics,/data-rulebook-page=/g),intro.filter(b=>b.visual).length);
  assert.ok(!basics.includes("ts-choices"));n++;
  for(const lesson of curriculumFor(lang)){
   const reading=render(LessonReading,{lang,lesson,onStart:noop,onBack:noop});
   assert.equal(count(reading,/data-topic=/g),lesson.reading.length);
   assert.equal(count(reading,/data-rulebook-page=/g),lesson.reading.filter(b=>b.visual).length);
   assert.ok(!reading.includes("ts-choices"));n++;
   for(const [index,q] of lesson.questions.entries()){
    for(const answer of [null,(q.correct+1)%q.options.length,q.correct]){
     const h=render(QuestionView,{lang,lesson,index,answer,onAnswer:noop,onContinue:noop,onBack:noop});
     assert.equal(count(h,/data-rulebook-page=/g),q.visual?1:0);
     assert.equal(count(h,/aria-haspopup="dialog"/g),q.visual?1:0);
     if(q.visual)assert.ok(h.includes(visualAsset(q.visual).id+".webp"));
     assert.equal(count(h,/role="status"/g),answer===null?0:1);
     assert.equal(count(h,/disabled=""/g),answer===q.correct?q.options.length:0);
     assert.ok(!h.includes("ts-die-")&&!h.includes("build_page_"));
     assert.equal(count(h,/is-correct/g),answer===q.correct?1:0);
     n++;
    }
   }
  }
  console.log("PASS LEARN-04 all views and answer states: "+lang);
 }
}finally{await server.close();}
console.log(n+"/"+n+" LEARN-04 rendered checks pass");

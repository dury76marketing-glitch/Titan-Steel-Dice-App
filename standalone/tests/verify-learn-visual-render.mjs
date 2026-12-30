/* global URL, console */
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const server=await createServer({configFile:false,css:{postcss:{plugins:[]}},root:fileURLToPath(new URL("../../",import.meta.url)),logLevel:"error",appType:"custom",server:{middlewareMode:true,hmr:false},esbuild:{jsx:"automatic",jsxImportSource:"react"}});
let n=0;
try {
  const {default:LearnReferences,referenceCaption}=await server.ssrLoadModule("/src/components/titan/LearnReferences.jsx");
  const {default:LearnMode}=await server.ssrLoadModule("/src/components/titan/LearnMode.jsx");
  const {LESSONS}=await server.ssrLoadModule("/src/game/learn.js");
  const {referencesFor}=await server.ssrLoadModule("/src/game/learn-visuals.js");
  const {LAUNCH_LOCALES}=await server.ssrLoadModule("/src/i18n/languages.js");
  const {lessonsFor}=await server.ssrLoadModule("/src/i18n/lessons.js");
  const {visualCopy}=await server.ssrLoadModule("/src/i18n/learn-visuals.js");
  for(const lang of LAUNCH_LOCALES){
    const localized=lessonsFor(lang);
    for(const [i,l] of LESSONS.entries())for(const [j,s] of l.steps.entries()){
      const html=renderToStaticMarkup(React.createElement(LearnReferences,{lessonIndex:i,stepIndex:j,lang,figureCaption:s.kind==="figure"?localized[i].steps[j].caption:null}));
      const refs=referencesFor(i,j);
      assert.equal(refs.length,1);
      assert.ok(!html.includes("ts-learn-reference-more"));
      assert.equal((html.match(/data-rulebook-page=/g)||[]).length,refs.length);
      assert.equal((html.match(/aria-haspopup="dialog"/g)||[]).length,refs.length);
      assert.equal((html.match(/<dialog /g)||[]).length,refs.length);
      assert.equal((html.match(/loading="lazy"/g)||[]).length,refs.length);
      assert.ok(html.includes(visualCopy(lang).enlarge));
      assert.ok(html.includes(visualCopy(lang).close));
      for(const a of refs){
        assert.ok(html.includes("/titan/illustrations/"+a.id+".webp"));
        const caption=referenceCaption(lang,a);
        assert.ok(caption.endsWith(String(a.page)));
      }
      n++;
    }
    console.log("PASS all 63 reference steps rendered: "+lang);
  }
  const main=renderToStaticMarkup(React.createElement(LearnMode,{assets:{ready:true},onExpert(){}}));
  assert.ok(main.includes('data-learn04="home"')&&main.includes("Game basics")&&!main.includes("ts-choices"));
  n++;
  console.log("PASS actual LearnMode initial screen opens the reading-first menu");
} finally{await server.close();}
console.log(n+"/"+n+" visual rendered checks pass");

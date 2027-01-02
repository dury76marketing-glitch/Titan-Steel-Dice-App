import test from "node:test";
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {LAUNCH_LOCALES} from "../../src/i18n/languages.js";
import {FAQ} from "../../src/atom/faq.js";
import {lookup} from "../../src/atom/knowledge.js";
import {faqQuestion, faqAnswer} from "../../src/i18n/content/faq.js";
import {constructionItems,constructionCoverage,constructionIllustration, CONSTRUCTION_IDS} from "../../src/i18n/content/construction.js";
import {manifest} from "../../src/i18n/content/manifest.js";
import {RULEBOOK} from "../../src/atom/rulebook.js";
import {pageFor,pageCopy,pageCoverage} from "../../src/i18n/pages.js";

test("ATOM04 8 separate construction topics × 14 locales, source citations retained",()=>{
  assert.equal(CONSTRUCTION_IDS.length,8);
  assert.deepEqual(Object.keys(constructionCoverage()).sort(),[...LAUNCH_LOCALES].sort());
  for(const lang of LAUNCH_LOCALES){
    assert.equal(constructionCoverage()[lang],8);
    for(const f of constructionItems(lang)){
      assert.ok(f.question.length>5 && f.answer.length>40 && f.aliases.length>=3);
      assert.ok(f.pages.every(n=>[3,5,6,7,8].includes(n)));
      assert.equal(lookup(f.question,lang).faqId,f.id,lang+":"+f.id);
      assert.equal(lookup(f.question,lang).answer,f.answer);
      for(const alias of f.aliases) assert.equal(lookup(alias,lang).faqId,f.id,lang+":"+alias);
    }
  }
});
test("ATOM04 typed existing local FAQ labels now retrieve their own verified answers",()=>{
  for(const lang of LAUNCH_LOCALES.filter(l=>l!=="en")){
    for(const f of FAQ){
      const res=lookup(faqQuestion(lang,f.id),lang);
      assert.equal(res.faqId,f.id,lang+":"+f.id);
      assert.equal(res.answer,faqAnswer(lang,f.id));
    }
  }
});
test("ATOM04 key measurements retained, no identical English placeholders",()=>{
  const numberTokens=s=>s.match(/\d+/g)||[];
  for(const lang of LAUNCH_LOCALES.filter(l=>l!=="en")){
    for(const f of constructionItems(lang)){
      const en=constructionItems("en").find(x=>x.id===f.id);
      for(const n of numberTokens(en.answer)) assert.ok(f.answer.includes(n),lang+":"+f.id+":"+n);
      assert.notEqual(f.question,en.question);
      assert.notEqual(f.answer,en.answer);
    }
  }
});
test("ATOM04 natural localized phrases resolve when uniquely matched",()=>{
  for(const [lang,q,id] of [
    ["nl","Kun je mij helpen met mijn robot vouwen?","build-fold"],
    ["de","Ich möchte die Karte drucken.","build-print"],
    ["fr","Je veux imprimer la carte.","build-print"],
    ["ar","أريد طي الروبوت من فضلك","build-fold"],
    ["en","Can you explain how to fold damage markers?","build-markers"],
  ]) assert.equal(lookup(q,lang).faqId,id);
});
test("ATOM04 conflicting topic aliases do not claim a verified construction answer",()=>{
  assert.notEqual(lookup("print map and fold robot","en").kind,"verified");
});
test("ATOM04 illustrations point to shipped original customer rulebook pages",()=>{
  for(const n of [5,6,7,8]){
    const file=new URL("../../public/"+constructionIllustration(n),import.meta.url);
    assert.ok(existsSync(file));
    assert.equal(readFileSync(file).subarray(8,12).toString(),"WEBP");
  }
  assert.equal(constructionIllustration(9),null);
});
test("ATOM04 manifest counts construction separately without false page coverage",()=>{
  const m=manifest();
  assert.equal(m.construction.delivered,112);
  assert.equal(m.construction.required,112);
  assert.equal(m.rulebook.delivered,pageCoverage().reduce((sum,r)=>sum+r.pages,0));
  assert.equal(m.rulebook.required,572);
  assert.equal(m.atomQuestions.required,416);
});
test("ATOM04 no network path is introduced and input remains bounded",()=>{
  for(const f of ["src/i18n/content/construction.js","src/components/titan/AskAtom.jsx","src/atom/knowledge.js"]){
    assert.doesNotMatch(readFileSync(new URL("../../"+f,import.meta.url),"utf8"),/\b(fetch|XMLHttpRequest|speechSynthesis|SpeechRecognition)\s*\(/);
  }
  assert.equal(lookup("x".repeat(501),"nl").kind,"invalid");
});

test("ATOM04 Dutch reader construction pages preserve every printed numeric token",()=>{
  for (const n of [5,6,7,8]) {
    const source=RULEBOOK.pages[n-1].text;
    const translated=pageFor("nl",n).text;
    assert.ok(translated);
    const original=source.match(/\d+/g)||[];
    const actual=translated.match(/\d+/g)||[];
    for (const x of new Set(original)) {
      assert.ok(actual.filter(v=>v===x).length>=original.filter(v=>v===x).length,"page "+n+" numeric token "+x);
    }
  }
});

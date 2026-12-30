import {test} from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BASICS_PAGES, basicsFor, curriculumFor, visualAsset, loadLearning, completeLearning, unlocked, answerQuestion, LEGACY_KEY, LEARN04_KEY } from "../../src/game/learn04.js";
import { LAUNCH_LOCALES } from "../../src/i18n/languages.js";
import { LEARN04_COPY } from "../../src/i18n/learn04-copy.js";
import { lessonsFor } from "../../src/i18n/lessons.js";
import { faqAnswer, faqQuestion } from "../../src/i18n/content/faq.js";
const memory=initial=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test("exact launch language coverage",()=>assert.deepEqual(Object.keys(LEARN04_COPY).sort(),[...LAUNCH_LOCALES].sort()));
for(const lang of LAUNCH_LOCALES)test("LEARN-04 all reading and question content: "+lang,()=>{
  const copy=LEARN04_COPY[lang],intro=basicsFor(lang),lessons=curriculumFor(lang);
  assert.equal(copy.ui.length,10);assert.equal(copy.checks.length,10);
  assert.ok([...copy.ui,...copy.checks].every(x=>x.trim()));
  assert.equal(intro.length,10);assert.equal(lessons.length,12);
  for(const [i,b] of intro.entries()){assert.ok(b.title.trim()&&b.text.trim());assert.deepEqual(b.pages,BASICS_PAGES[i]);}
  const legacy=lessonsFor(lang);
  for(const [i,l] of lessons.entries()){
    assert.equal(l.id,"lesson-"+(i+1));assert.equal(l.level,legacy[i].level);
    assert.ok(l.reading.length&&l.questions.length);
    assert.equal(l.title,legacy[i].title);
    for(const block of l.reading){
      assert.ok(block.text.trim()&&block.pages.length);
      if(lang!=="en"&&block.id!=="captain-link"){if(block.id==="push")assert.equal(block.text,legacy[i].steps[0].caption+" "+legacy[i].steps[5].why);else assert.equal(block.text,faqAnswer(lang,block.id));assert.equal(block.title,faqQuestion(lang,block.id));}
    }
    const original=legacy[i].steps.filter(s=>s.kind==="quiz");
    assert.deepEqual(l.questions.slice(0,original.length).map(({prompt,options,correct,why})=>({prompt,options,correct,why})),original.map(({prompt,options,correct,why})=>({prompt,options,correct,why})));
    for(const q of l.questions){assert.ok(q.prompt.trim()&&q.why.trim());assert.ok(q.options.every(o=>o.trim()));assert.equal(q.options.filter((_,i)=>answerQuestion(q,i)).length,1);assert.equal(answerQuestion(q,null),false);assert.equal(answerQuestion(q,-1),false);}
  }
  assert.equal(lessons.flatMap(l=>l.questions).length,36);
  if(lang!=="en")assert.notDeepEqual(copy,LEARN04_COPY.en);
});
test("visual selection is explicit and never imports construction or group charge damage figure",()=>{
  const intro=basicsFor("en"),ls=curriculumFor("en");
  assert.equal(intro[1].visual,"team");assert.equal(intro[2].visual,"setup");assert.equal(intro[4].visual,"movement");
  const questions=ls.flatMap(l=>l.questions);
  assert.equal(questions.find(q=>q.id==="1:4").visual,"individual_ring_out");
  assert.equal(questions.find(q=>q.id==="1:5").visual,"blocked_push");
  assert.equal(questions.find(q=>q.id==="6:2").visual,null);assert.equal(questions.find(q=>q.id==="5:6").visual,null);
  assert.equal(questions.find(q=>q.id==="11:4").visual,null);
  assert.ok(questions.some(q=>!q.visual));
  for(const item of [...intro,...ls.flatMap(l=>l.reading),...questions]){if(item.visual){const a=visualAsset(item.visual);assert.ok(a&&!a.id.startsWith("build_page"));assert.ok(a.page>=3&&a.page<=39);if(item.pages)assert.ok(item.pages.includes(a.page));}}
});
test("old progress retains unlocks, not new completion claims; isolated persistence",()=>{
  const storage=memory({[LEGACY_KEY]:"7",battle:"unchanged"});
  let p=loadLearning(storage);assert.deepEqual(p,{legacy:7,completed:[]});assert.ok(unlocked(p,7));assert.ok(!unlocked(p,8));assert.equal(completeLearning(p,8,storage),p);
  p=completeLearning(p,7,storage);assert.ok(unlocked(p,8));assert.deepEqual(loadLearning(storage),p);
  assert.equal(storage.getItem(LEGACY_KEY),"7");assert.equal(storage.getItem("battle"),"unchanged");assert.equal(storage.getItem(LEARN04_KEY),"[7]");
  assert.deepEqual(completeLearning(p,7,storage),p);
});
test("new learner unlocks in sequence; malformed data preserves legacy unlocks",()=>{
  const storage=memory({});let p=loadLearning(storage);assert.ok(unlocked(p,0));assert.ok(!unlocked(p,1));
  for(let i=0;i<12;i++){assert.ok(unlocked(p,i));p=completeLearning(p,i,storage);}
  assert.equal(p.completed.length,12);assert.deepEqual(loadLearning(storage),p);
  assert.deepEqual(loadLearning(memory({[LEGACY_KEY]:"4",[LEARN04_KEY]:"{"})),{legacy:4,completed:[]});
});
test("active component contains no simulation/roll dispatch or timers",()=>{
 const source=readFileSync(new URL("../../src/components/titan/LearnMode.jsx",import.meta.url),"utf8");
 assert.doesNotMatch(source,/practiceAction|practiceStart|DiceTray|ResultCard|setTimeout|reducer|dispatch\(/);
});

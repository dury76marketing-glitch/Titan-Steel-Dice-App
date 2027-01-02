import test from "node:test";
import assert from "node:assert/strict";
import {RULEBOOK} from "../../src/atom/rulebook.js";
import {LAUNCH_LOCALES, dirOf} from "../../src/i18n/languages.js";
import {pageFor, pageCopy, pageCoverage} from "../../src/i18n/pages.js";
import {manifest} from "../../src/i18n/content/manifest.js";
import {lookup,searchPages} from "../../src/atom/knowledge.js";
import {atomMessage} from "../../src/i18n/content/atom-messages.js";
const sortedNumbers=s=>[...s.matchAll(/\d+/g)].map(m=>m[0]).sort();
const coords=s=>new Set(s.match(/\b[A-P](?:1[0-6]|[1-9])\b/g)||[]);
const langs=LAUNCH_LOCALES.filter(l=>l!=="en");

test("LANG-02 FINAL: all 13 translation packs contain 35 unchanged pages plus 9 current English pages",()=>{
  assert.equal(LAUNCH_LOCALES.length,14);
  assert.equal(manifest().rulebook.delivered,455);
  assert.equal(manifest().rulebook.records.delivered,499);
  assert.equal(manifest().rulebook.records.required,616);
  assert.equal(manifest().rulebook.perLocale.length,13);
  assert.equal(pageCoverage().every(r=>r.pages===35 && !r.complete),true);
  assert.deepEqual(pageCoverage().map(r=>r.lang).sort(),langs.slice().sort());
  for(const lang of langs) for(const page of RULEBOOK.pages){
    const copy=pageCopy(lang,page.page), resolved=pageFor(lang,page.page);
    if([2,3,4,5,6,7,9,40,44].includes(page.page)){assert.equal(copy,null);assert.equal(resolved.text,page.text);continue;}
    assert.ok(copy?.title&&copy?.text,lang+"/"+page.page);
    assert.notEqual(copy.text.trim(),page.text.trim(),lang+"/"+page.page+" still English");
    assert.equal(resolved.page_id,page.page_id);
    assert.equal(resolved.page,page.page);
  }
  for(const p of RULEBOOK.pages)assert.deepEqual(pageFor("en",p.page),p);
});
test("LANG-02 FINAL: every localized body preserves exact numeric token counts, coordinates and URLs",()=>{
  for(const lang of langs) for(const p of RULEBOOK.pages){
    const text=pageCopy(lang,p.page)?.text;if(!text)continue;
    assert.deepEqual(sortedNumbers(text.replace(/1[.]24/g,"")),sortedNumbers(p.text),lang+"/"+p.page+" numbers");
    for(const c of coords(p.text))assert.ok(text.includes(c),lang+"/"+p.page+" coordinate "+c);
    for(const u of p.text.match(/(?:https?:\/\/|www\.)[^\s<>()]+/g)||[])assert.ok(text.includes(u),lang+"/"+p.page+" URL");
  }
});
test("LANG-02 FINAL: all launch-language Atom statuses are local and unmatched input is never fabricated",()=>{
  for(const lang of LAUNCH_LOCALES){
    for(const kind of ["invalid","unknown","reference"]){
      assert.ok(atomMessage(lang,kind).trim().length>20);
      if(lang!=="en")assert.notEqual(atomMessage(lang,kind),atomMessage("en",kind));
    }
    assert.equal(lookup("",lang).answer,atomMessage(lang,"invalid"));
    const unknown=lookup("xyzzzyquuuuxabcdef",lang);
    assert.equal(unknown.kind,"unknown");
    assert.equal(unknown.answer,atomMessage(lang,"unknown"));
    assert.deepEqual(unknown.pages,[]);
  }
  assert.equal(dirOf("ar"),"rtl");
});
test("LANG-02 FINAL: translated page text is indexed for non-English search with official source references",()=>{
  for(const [lang,q] of [["nl","schade registreren"],["fr","imprimeur professionnel"],["de","Druckerei"],["es","imprenta profesional"],["ar","حامل الروبوت"]]){
    const results=searchPages(q,6,lang);
    assert.ok(results.length>0,lang);
    assert.ok(results.some(p=>[5,6,7,8].includes(p.page)),lang);
    for(const result of results)assert.equal(result.text,RULEBOOK.pages.find(p=>p.page===result.page).text);
  }
});
test("LANG-02 FINAL: lesson, FAQ and construction datasets remain complete for launch",()=>{
  const m=manifest();
  assert.equal(m.lessons.records.delivered,m.lessons.records.required);
  assert.equal(m.atomQuestions.delivered,m.atomQuestions.required);
  assert.equal(m.atomQuestions.answers,m.atomQuestions.required);
  assert.equal(m.construction.delivered,m.construction.required);
});

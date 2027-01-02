import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { LESSONS, PROGRESS_KEY } from "../../src/game/learn.js";
import { MANUAL_SHA256, REFERENCE_ASSETS, STEP_REFERENCES, referencesFor } from "../../src/game/learn-visuals.js";
import { LAUNCH_LOCALES } from "../../src/i18n/languages.js";
import { visualCopy, visualFieldCopy } from "../../src/i18n/learn-visuals.js";
import { searchCopy, pageCopy, pageFor } from "../../src/i18n/pages.js";
import { lessonsFor } from "../../src/i18n/lessons.js";

const sha = data => createHash("sha256").update(data).digest("hex");
test("LEARN-03 freezes all 12 lessons and 63 steps including quiz indexes and scripted dice",()=>{
  assert.equal(sha(JSON.stringify(LESSONS)), "b7164e794cdb68b1906da73820cda4a6f8a4ebcbe7eeb7e7626c6087b122e78d");
  assert.equal(PROGRESS_KEY,"titan-steel-learn-v1");
  assert.equal(LESSONS.length,12);
  assert.equal(LESSONS.reduce((n,l)=>n+l.steps.length,0),63);
  assert.equal(STEP_REFERENCES.length,12);
});
for (const [i,lesson] of LESSONS.entries()) test("LEARN-03 references all steps: "+lesson.title,()=>{
  assert.equal(STEP_REFERENCES[i].length,lesson.steps.length);
  lesson.steps.forEach((s,j)=>{
    const refs = referencesFor(i,j);
    assert.equal(refs.length, 1, s.prompt);
    assert.equal(new Set(refs.map(a=>a.id)).size,refs.length);
    assert.ok(refs.every(a=>a.page>=1&&a.page<=43));
    if(s.kind==="figure") assert.ok(refs.some(a=>a.id===s.img));
  });
  assert.deepEqual(referencesFor(i,lesson.steps.length),[]);
});
test("LEARN-03 all 53 referenced assets are local, correctly fingerprinted WebP files",()=>{
  const keys=STEP_REFERENCES.flat(2);
  assert.ok(keys.every(key=>Object.hasOwn(REFERENCE_ASSETS,key)));
  assert.equal(Object.keys(REFERENCE_ASSETS).length,53);
  assert.equal(MANUAL_SHA256,"172aab406108c596e24ea5a6fb79af9d128be0c8ff2bfb8365beec5e01f3f1cd");
  for (const a of Object.values(REFERENCE_ASSETS)){
    assert.match(a.id,/^[a-z0-9_]+$/);
    const bytes=readFileSync(new URL("../../public/titan/illustrations/"+a.id+".webp",import.meta.url));
    assert.equal(bytes.toString("ascii",0,4),"RIFF");
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
    assert.equal(bytes.length,a.bytes);
    assert.equal(sha(bytes),a.sha256);
    assert.ok(a.width>=1000&&a.height>100);
  }
  assert.ok(Object.values(REFERENCE_ASSETS).reduce((n,a)=>n+a.bytes,0)<5_000_000);
});
test("LEARN-03 focused setup and Ring-Out references",()=>{
  assert.deepEqual(referencesFor(0,0).map(a=>a.id),["learn03_team"]);
  assert.deepEqual(referencesFor(0,1).map(a=>a.id),["learn03_setup"]);
  assert.deepEqual(referencesFor(1,0).map(a=>a.id),["individual_ring_out"]);
  assert.deepEqual(referencesFor(5,0).map(a=>a.id),["group_ring_out"]);
  assert.ok(STEP_REFERENCES.flat(2).every(id=>!id.startsWith("build_page")));
});
for(const lang of LAUNCH_LOCALES) test("LEARN-03 complete caption and control coverage: "+lang,()=>{
  assert.equal(Object.keys(visualCopy(lang)).length,8);
  assert.ok(Object.values(visualCopy(lang)).every(x=>typeof x==="string"&&x.trim()));
  if(lang!=="en") assert.notDeepEqual(visualCopy(lang),visualCopy("en"));
  for(const a of Object.values(REFERENCE_ASSETS)){
    assert.ok(pageFor(lang,a.page)?.title);
    if(lang!=="en") assert.equal(pageFor(lang,a.page).title,searchCopy(lang,a.page).title);
  }
  for(let i=0;i<4;i++)assert.ok(visualFieldCopy(lang,i).every(x=>x?.trim()));
  const localized=lessonsFor(lang);
  assert.deepEqual(localized.map(l=>l.steps.length),STEP_REFERENCES.map(s=>s.length));
});
test("focused visual mapping excludes misleading individual charge damage and obsolete Push wording",()=>{
  assert.equal(referencesFor(6,2)[0].id,"learn03_group_charge");
  assert.equal(referencesFor(8,5)[0].id,"learn03_fire");
  for(const lang of LAUNCH_LOCALES){
    const step=lessonsFor(lang)[1].steps[5];
    assert.equal(step.correct,0);
    assert.match(step.why,/Ring-Out/);
  }
});

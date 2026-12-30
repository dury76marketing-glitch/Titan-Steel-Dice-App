// Active reading-first curriculum. The original simulator remains as an archival
// regression fixture; no simulated battle, randomizer, timers or action dispatch here.
import { FAQ } from "../atom/faq.js";
import { faqAnswer, faqQuestion } from "../i18n/content/faq.js";
import { learn04Copy } from "../i18n/learn04-copy.js";
import { lessonsFor } from "../i18n/lessons.js";
import { REFERENCE_ASSETS } from "./learn-visuals.js";

export const BASICS_PAGES=[[2,10],[3,4,7],[8,9],[11],[12],[13,18],[13,15],[16,17],[19,29,35],[10,28]];
export const BASICS_VISUALS=[null,"team","setup",null,"movement","damage_or_push","ranges",null,"four_fields",null];
const faqById=Object.fromEntries(FAQ.map(f=>[f.id,f]));
export function localRule(lang,id) {
  const rule=faqById[id];
  return {title:faqQuestion(lang,id)||rule.question, text:faqAnswer(lang,id)||rule.answer, pages:rule.pages};
}
const READ=[
  ["start","edition","ap","move","damage"],
  ["hit","push","ringout"],
  ["dice","charge","evade"],
  ["counter","absorb"],
  ["fields","fieldtime"],
  ["link","group"],
  ["groupcharge"],
  ["power","storage","nano"],
  ["upgrade"],
  ["turbo","emp","laser","warp","nano"],
  ["terrain","obstacles"],
  ["captainlost","eliminate","win"],
];
// Visuals apply only to the exact explanatory block. Never use a construction or
// merely adjacent-page illustration. Text-only is intentional when no figure fits.
const READ_VISUALS={start:"setup",move:"movement",push:"damage_or_push",dice:"ranges",counter:"counter",absorb:"absorption",fields:"four_fields",link:"formation",group:"group_ring_out",groupcharge:"group_charge",storage:"power_store",upgrade:"upgrade"};
const QUIZ_VISUALS={"0:2":"movement","1:4":"individual_ring_out","1:5":"blocked_push","2:2":"charge","4:1":"targeting","4:2":"repair","5:4":"group_order","8:6":"upgrade","10:0":"fire","10:2":"hole"};
const EXTRA=[
  {lesson:0,correct:0,basic:1},{lesson:0,correct:1,basic:2},{lesson:0,correct:0,basic:3},
  {lesson:1,correct:1,basic:5},{lesson:2,correct:1,faq:"evade"},
  {lesson:3,correct:0,faq:"counter"},{lesson:5,correct:0,faq:"link"},
  {lesson:9,correct:0,faq:"nano"},{lesson:3,correct:1,faq:"absorb"},{lesson:10,correct:1,faq:"terrain"},
];
export function basicsFor(lang) {
  return learn04Copy(lang).basics.map(([title,text],i)=>({id:"basic-"+(i+1),title,text,pages:BASICS_PAGES[i],visual:BASICS_VISUALS[i]}));
}
export function curriculumFor(lang) {
  const copy=learn04Copy(lang), basics=basicsFor(lang);
  return lessonsFor(lang).map((lesson,i)=>{
    const reading=READ[i].map(id=>({...localRule(lang,id),id,visual:READ_VISUALS[id]||null}));
    if(i===1){
      const push=reading.find(block=>block.id==="push");
      // The original figure caption and blocked-Push explanation explicitly include off-board Ring-Out.
      push.text=lesson.steps[0].caption+" "+lesson.steps[5].why;
    }
    // Clarify that the Captain need not be in the actual formation (p.22).
    if(i===5) reading.splice(1,0,{id:"captain-link",title:null,text:copy.checks[6],pages:[22],visual:null});
    const questions=lesson.steps.flatMap((step,j)=>step.kind==="quiz"?[{id:i+":"+j,prompt:step.prompt,options:step.options,correct:step.correct,why:step.why,visual:QUIZ_VISUALS[i+":"+j]||null}]:[]);
    for(const [j,extra] of EXTRA.entries()) if(extra.lesson===i){
      const reason=extra.faq?localRule(lang,extra.faq):basics[extra.basic];
      questions.push({id:"extra-"+j,prompt:copy.checks[j],options:copy.ui.slice(7,9),correct:extra.correct,why:j===6?copy.checks[6]:reason.text,visual:null});
    }
    // Preserve original lesson order and quiz indexes; only expose reading and questions.
    return {id:"lesson-"+(i+1),title:lesson.title,level:lesson.level,reading,questions};
  });
}
export const visualAsset=(id)=>id?REFERENCE_ASSETS[id]||null:null;

// Preserve the old unlocked lesson count without claiming those old practical
// exercises are the new knowledge checks. New completions are stored separately.
export const LEGACY_KEY="titan-steel-learn-v1";
export const LEARN04_KEY="titan-steel-learn-v2";
const validCount=n=>Number.isInteger(n)&&n>=0&&n<=12?n:0;
export function loadLearning(storage){
  let legacy=0;
  try{legacy=validCount(Number(storage.getItem(LEGACY_KEY)));}catch{/* optional */}
  try{
    const raw=JSON.parse(storage.getItem(LEARN04_KEY)||"[]");
    const completed=Array.isArray(raw)?[...new Set(raw.filter(n=>Number.isInteger(n)&&n>=0&&n<12))].sort((a,b)=>a-b):[];
    return {legacy,completed};
  }catch{return {legacy,completed:[]};}
}
export const unlocked=(progress,index)=>index>=0&&index<12&&(index<=progress.legacy||index===0||progress.completed.includes(index)||progress.completed.includes(index-1));
export function completeLearning(progress,index,storage){
  if(!unlocked(progress,index))return progress;
  const next={...progress,completed:[...new Set([...progress.completed,index])].sort((a,b)=>a-b)};
  try{storage?.setItem(LEARN04_KEY,JSON.stringify(next.completed));}catch{/* optional local storage */}
  return next;
}
export function answerQuestion(question,index){
  return Number.isInteger(index)&&index>=0&&index<question.options.length&&index===question.correct;
}

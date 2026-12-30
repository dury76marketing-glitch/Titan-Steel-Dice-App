import {track} from "../../analytics/client.js";
import { useEffect, useRef, useState } from "react";
import { useLang } from "../../i18n/index.js";
import { learnText, localizeLessons } from "../../i18n/lessons.js";
import { learn04Copy } from "../../i18n/learn04-copy.js";
import { visualCopy } from "../../i18n/learn-visuals.js";
import { dirOf } from "../../i18n/languages.js";
import { basicsFor, curriculumFor, visualAsset, loadLearning, completeLearning, unlocked, answerQuestion } from "../../game/learn04.js";
import { LearningIllustration } from "./LearnReferences.jsx";

const storage=()=>{try{return window.localStorage;}catch{return null;}};
const empty={legacy:0,completed:[]};
// Scroll is optional UI behavior. Some browsers/embeds return a promise or
// another value; never expose that value to React as an effect cleanup.
function scrollTop(ref) {
  try {
    const node=ref.current;
    if(typeof node?.scrollIntoView!=="function")return;
    const result=node.scrollIntoView({block:"start",behavior:"auto"});
    if(typeof result?.catch==="function")result.catch(()=>{});
  }catch{/* scrolling must never prevent access to Learn Mode */}
}
const Action=({children,onClick,primary=false,disabled=false})=><button type="button" className={`ts-btn ${primary?"is-primary":"is-quiet"}`} onClick={onClick} disabled={disabled}>{children}</button>;
const Cite=({lang,pages})=><small className="ts-note">V1.24 · {visualCopy(lang).page} {pages.join(", ")}</small>;

export function BasicsView({lang,onStart,onBack}){
  const copy=learn04Copy(lang), ui=copy.ui;
  return <section className="ts-panel ts-learn04-basics" data-learn04="basics">
    <h1>{ui[0]}</h1><p className="ts-note">{ui[1]}</p>
    {basicsFor(lang).map((item,i)=><article key={item.id} data-basic={item.id} className="ts-learn04-topic">
      <h2>{i+1}. {item.title}</h2><p>{item.text}</p>
      <LearningIllustration asset={visualAsset(item.visual)} lang={lang}/><Cite lang={lang} pages={item.pages}/>
    </article>)}
    <Action primary onClick={onStart}>{ui[2]}</Action><Action onClick={onBack}>{ui[5]}</Action>
  </section>;
}

export function LessonReading({lesson,lang,onStart,onBack}){
  const ui=learn04Copy(lang).ui;
  return <section className="ts-panel ts-learn04-reading" data-learn04="reading">
    <h1>{lesson.title}</h1>
    {lesson.reading.map(block=><article key={block.id} className="ts-learn04-topic" data-topic={block.id}>
      {block.title&&<h2>{block.title}</h2>}<p>{block.text}</p>
      <LearningIllustration asset={visualAsset(block.visual)} lang={lang}/><Cite lang={lang} pages={block.pages}/>
    </article>)}
    <Action primary onClick={onStart}>{ui[4]}</Action><Action onClick={onBack}>{ui[5]}</Action>
  </section>;
}

export function QuestionView({lesson,lang,index,answer,onAnswer,onContinue,onBack}){
  const ui=learn04Copy(lang).ui,tx=(k,p)=>learnText(lang,k,p),q=lesson.questions[index];
  const correct=answerQuestion(q,answer);
  return <section className="ts-panel ts-coach ts-learn04-quiz" data-learn04="question" data-question={q.id}>
    <span className="ts-label">{lesson.title}</span>
    <div className="ts-progress" role="progressbar" aria-label={tx("learn.lessons")} aria-valuenow={index} aria-valuemax={lesson.questions.length} aria-valuemin={0}><span style={{width:index/lesson.questions.length*100+"%"}}/></div>
    <p className="ts-note">{tx("learn.step",{n:index+1,total:lesson.questions.length})}</p><h2>{q.prompt}</h2>
    <LearningIllustration asset={visualAsset(q.visual)} lang={lang}/>
    <div className="ts-choices">{q.options.map((option,i)=><button type="button" key={i} className={`ts-btn ${answer===i?(correct?"is-primary":"ts-learn04-incorrect"):""}`} aria-pressed={answer===i} disabled={correct} onClick={()=>onAnswer(i)}>{option}</button>)}</div>
    {answer!==null&&<p role="status" className={`ts-coach-feedback ${correct?"is-correct":""}`}>{correct?ui[6]:tx("learn.wrong")} {q.why}</p>}
    {correct&&<Action primary onClick={onContinue}>{tx("learn.continue")}</Action>}
    <Action onClick={onBack}>{ui[5]}</Action>
  </section>;
}

export function LearningHome({lang,onBasics,onLessons,onExpert}){
  const ui=learn04Copy(lang).ui;
  return <section className="ts-panel ts-learn04-home" data-learn04="home">
    <h1>{ui[2]}</h1><div className="ts-learn04-entry"><h2>{ui[0]}</h2><p>{ui[1]}</p><Action primary onClick={onBasics}>{ui[0]}</Action></div>
    <div className="ts-learn04-entry"><h2>{ui[2]}</h2><p>{ui[3]}</p><Action onClick={onLessons}>{ui[2]}</Action></div>
    <Action onClick={onExpert}>{learnText(lang,"learn.expert")}</Action>
  </section>;
}

export default function LearnMode({onExpert,entry="home"}){
  const {lang}=useLang(),ui=learn04Copy(lang).ui,tx=(k,p)=>learnText(lang,k,p);
  const lessons=curriculumFor(lang),levels=localizeLessons(lang);
  const [progress,setProgress]=useState(empty),[route,setRoute]=useState(entry),[index,setIndex]=useState(0),[question,setQuestion]=useState(0),[answer,setAnswer]=useState(null);
  const top=useRef(null);
  useEffect(()=>{setProgress(loadLearning(storage()));},[]);
  useEffect(()=>{setRoute(entry);},[entry]);
  useEffect(()=>{scrollTop(top);},[route,index,question]);
  useEffect(()=>{if(route==="basics")track("basics");},[route]);
  const open=(i)=>{if(!unlocked(progress,i))return;track(progress.completed.includes(i)?"lesson_review":"lesson_start",lessons[i].id);setIndex(i);setQuestion(0);setAnswer(null);setRoute("reading");};
  const begin=()=>{setQuestion(0);setAnswer(null);setRoute("question");};
  const advance=()=>{
    if(!answerQuestion(lessons[index].questions[question],answer))return;
    if(question+1<lessons[index].questions.length){setQuestion(question+1);setAnswer(null);}
    else {track("lesson_complete",lessons[index].id);setProgress(completeLearning(progress,index,storage()));setRoute("complete");}
  };
  return <main className="ts-training ts-learn04" lang={lang} dir={dirOf(lang)} ref={top}>
    {route==="home"&&<LearningHome lang={lang} onBasics={()=>setRoute("basics")} onLessons={()=>setRoute("list")} onExpert={onExpert}/>}
    {route==="basics"&&<BasicsView lang={lang} onStart={()=>setRoute("list")} onBack={()=>setRoute("home")}/>}
    {route==="list"&&<section className="ts-panel ts-learn04-list" data-learn04="list">
      <h1>{ui[2]}</h1><p>{tx("learn.progress",{done:progress.completed.length,total:lessons.length})}</p>{progress.legacy>0&&<p className="ts-note">{ui[9]}</p>}
      {levels.map((level,l)=><div className="ts-learn04-topic" key={l}><h2>{tx("learn.level",{n:l+1})} · {level.title}</h2>
        {lessons.map((lesson,i)=>lesson.level===l&&<Action key={lesson.id} disabled={!unlocked(progress,i)} primary={unlocked(progress,i)&&!progress.completed.includes(i)} onClick={()=>open(i)}>{progress.completed.includes(i)?"✓ ":""}{lesson.title}{!unlocked(progress,i)?" · "+tx("learn.locked"):""}</Action>)}
      </div>)}
      <Action onClick={()=>setRoute("basics")}>{ui[0]}</Action><Action onClick={()=>setRoute("home")}>{ui[5]}</Action>
    </section>}
    {route==="reading"&&<LessonReading lesson={lessons[index]} lang={lang} onStart={begin} onBack={()=>setRoute("list")}/>}
    {route==="question"&&<QuestionView lesson={lessons[index]} lang={lang} index={question} answer={answer} onAnswer={setAnswer} onContinue={advance} onBack={()=>setRoute("reading")}/>}
    {route==="complete"&&<section className="ts-panel ts-coach" data-learn04="complete"><h1>{progress.completed.length===lessons.length?tx("learn.doneTitle"):tx("learn.completeTitle")}</h1><p>{tx("learn.progress",{done:progress.completed.length,total:lessons.length})}</p>
      {index+1<lessons.length&&<Action primary onClick={()=>open(index+1)}>{tx("learn.next")}</Action>}
      <Action onClick={()=>setRoute("list")}>{tx("learn.review")}</Action><Action onClick={onExpert}>{tx("learn.expert")}</Action>
    </section>}
  </main>;
}
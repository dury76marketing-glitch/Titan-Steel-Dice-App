import { useEffect, useMemo, useRef, useState } from "react";
import { practiceStart, practiceAction, readProgress, saveProgress } from "../../game/learn.js";
import { reducer } from "../../game/reducer.js";
import { remainingMs } from "../../game/combat.js";
import { fieldArt } from "./assets.js";
import LearnReferences from "./LearnReferences.jsx";
import { visualFieldCopy } from "../../i18n/learn-visuals.js";
import DiceTray from "./DiceTray.jsx";
import ResultCard from "./ResultCard.jsx";
import Reserves from "./Reserves.jsx";
import TurnBar from "./TurnBar.jsx";
import GroupPanel from "./GroupPanel.jsx";
import EnergyPanel from "./EnergyPanel.jsx";
import PendingUpgrade from "./PendingUpgrade.jsx";
import SetupFields, { setupOf } from "./SetupFields.jsx";
import { validSetup } from "../../game/setup.js";
import { useLang } from "../../i18n/index.js";
import { lessonsFor, localizeLessons, learnText } from "../../i18n/lessons.js";
import PlayersPanel from "./PlayersPanel.jsx";
import { FIELDS } from "./rulesText.js";
import { useRollSounds } from "./useAudio.js";
import SoundSwitch from "./SoundSwitch.jsx";

const getStorage=()=>{try{return window.localStorage;}catch{return null;}};
const initialProgress=()=>readProgress(getStorage());

function Practice({index,lessons,onComplete,onNext,assets,sound}) {
  const lesson=lessons[index];
  const { t, lang }=useLang();
  const tx=(key,params)=>learnText(lang,key,params);
  const [view,setView]=useState(()=>({state:practiceStart(index),step:0}));
  const ref=useRef(view);
  const coachRef=useRef(null);
  const [feedback,setFeedback]=useState("");
  const [answer,setAnswer]=useState(null);
  const [setup,setSetup]=useState(()=>setupOf(view.state));
  const {state,step}=view;
  const task=lesson.steps[step];
  const finished=!task;
  useRollSounds(state);
  useEffect(()=>{if(step>0)coachRef.current?.scrollIntoView({block:"start",behavior:"auto"});},[step]);
  const commit=(next)=>{ref.current=next;setView(next);};
  const advance=(nextState)=>{
    const next={state:nextState,step:ref.current.step+1};
    setAnswer(null);setFeedback("");commit(next);
    if(next.step===lesson.steps.length)onComplete(index+1);
  };
  const dispatch=(a)=>{
    const before=ref.current;
    const goal=lesson.steps[before.step];
    const next=practiceAction(before.state,goal,a);
    if(next===before.state){if(!before.state.roll)setFeedback(tx("learn.followFirst"));return false;}
    setFeedback("");
    if(next.roll){commit({...before,state:next});}else advance(next);
    return true;
  };
  useEffect(()=>{
    if(!state.roll)return;
    const id=state.roll.id;
    const t=setTimeout(()=>{
      if(ref.current.state.roll?.id!==id)return;
      const next=reducer(ref.current.state,{type:"SETTLE",rollId:id});
      advance(next);
    },remainingMs(state.roll,Date.now()));
    return ()=>clearTimeout(t);
  },[state.roll?.id]);
  const choose=(i)=>{
    setAnswer(i);
    setFeedback(i===task.correct?task.why:tx("learn.wrong"));
  };
  const type=task?.type;
  const showDice=state.roll||["ROLL","RESOLVED","COUNTER","COLLECT","REPAIR","CHARGE","DECLINE","PICK"].includes(type)||(type==="NEXT_TURN"&&state.result?.die==="special");
  const showGroup=["GROUP","GROUP_CHARGE"].includes(type);
  const showEnergy=["ACTIVATE","UPGRADE","PINS"].includes(type);
  return (
    <div className="ts-learn-practice">
      <section className="ts-panel ts-coach" ref={coachRef}>
        <span className="ts-label">{tx("learn.level",{n:lesson.level+1})} · {lesson.title}</span>
        <div className="ts-progress" role="progressbar" aria-label={tx("learn.lessons")} aria-valuenow={step} aria-valuemax={lesson.steps.length} aria-valuemin={0}><span style={{width:step/lesson.steps.length*100+"%"}}/></div>
        <h2>{finished?tx("learn.completeTitle"):state.roll?tx("learn.rolling"):task.prompt}</h2>
        <p className="ts-note">{finished?tx("learn.completeText"):state.roll?tx("learn.rollingNote"):tx("learn.step",{n:step+1,total:lesson.steps.length})}</p>
        {task&&<LearnReferences key={index+"-"+step} lessonIndex={index} stepIndex={step} lang={lang} figureCaption={task.kind==="figure"?task.caption:null}/>}
        {task?.kind==="figure"&&<button className="ts-btn is-primary" onClick={()=>advance(state)}>{tx("learn.continue")}</button>}
        {task?.kind==="quiz"&&lesson.level===1&&lesson.number===0&&<div className="ts-field-guide">{FIELDS.map(([id],i)=>{const [label,desc]=visualFieldCopy(lang,i);return <div key={id}><img src={fieldArt(id)} alt=""/><strong>{label}</strong><small>{desc}</small></div>;})}</div>}
        {task?.kind==="quiz"&&<div className="ts-choices">{task.options.map((option,i)=><button key={i} className={`ts-btn ${answer===i&&i===task.correct?"is-primary":""}`} disabled={answer===task.correct} onClick={()=>choose(i)}>{option}</button>)}</div>}
        {feedback&&<p role="status" className={`ts-coach-feedback ${task?.kind==="quiz"&&answer===task.correct?"is-correct":""}`}>{feedback}</p>}
        {task?.kind==="quiz"&&answer===task.correct&&<button className="ts-btn is-primary" onClick={()=>advance(state)}>{tx("learn.continue")}</button>}
        {finished&&<button className="ts-btn is-primary" onClick={onNext}>{index===lessons.length-1?tx("learn.finish"):tx("learn.next")}</button>}
      </section>
      {sound&&<details className="ts-panel ts-practice-settings"><summary>{tx("learn.settings")}</summary><SoundSwitch enabled={sound.enabled} blocked={sound.blocked} onToggle={sound.onToggle}/></details>}
      {!finished&&task.kind==="action"&&<>
        {type==="SETUP"&&<section className="ts-panel"><h2 className="ts-title">{t("setup.title")}</h2><SetupFields setup={setup} onChange={setSetup} sound={sound}/>{setup.tracker==="digital"&&!validSetup(setup)&&<p className="ts-note">{t("setup.chooseFactions")}</p>}<button className="ts-btn is-primary" disabled={!validSetup(setup)} onClick={()=>dispatch({type:"SETUP",setup})}>{t("setup.confirm")}</button></section>}
        {showDice&&<><DiceTray state={state} ready={assets.ready} onRoll={(die)=>dispatch({type:"ROLL",die})} dispatch={dispatch} learnLevel={lesson.level}/><ResultCard state={state} dispatch={dispatch} learnLevel={lesson.level}/></>}
        {type==="NEXT_TURN"&&<TurnBar state={state} dispatch={dispatch}/>}
        {showGroup&&<GroupPanel state={state} dispatch={dispatch} defaultOpen/>}
        {showEnergy&&<EnergyPanel state={state} dispatch={dispatch} defaultOpen/>}
        {type==="UPGRADE_FIRE"&&state.pendingUpgrade&&<PendingUpgrade pending={state.pendingUpgrade} dispatch={dispatch}/>}
        {["CAPTAIN_LOST","ELIMINATE"].includes(type)&&<PlayersPanel state={state} dispatch={dispatch} defaultOpen/>}
        {lesson.level>=2&&<Reserves state={state}/>}
      </>}
    </div>
  );
}

export default function LearnMode({assets,onExpert,sound}) {
  const { lang }=useLang();
  const tx=(key,params)=>learnText(lang,key,params);
  const LEVELS=useMemo(()=>localizeLessons(lang),[lang]);
  const LESSONS=useMemo(()=>lessonsFor(lang),[lang]);
  const [completed,setCompleted]=useState(initialProgress);
  const [index,setIndex]=useState(()=>Math.min(initialProgress(),LESSONS.length-1));
  const [run,setRun]=useState(0);
  const [done,setDone]=useState(()=>initialProgress()===LESSONS.length);
  const finish=(n)=>{setCompleted(c=>Math.max(c,n));saveProgress(getStorage(),n);};
  const open=(i)=>{if(i>completed)return;setIndex(i);setRun(r=>r+1);setDone(false);};
  const next=()=>{if(index===LESSONS.length-1)setDone(true);else open(index+1);};
  return <main className="ts-training">
    <section className="ts-panel ts-training-head">
      <div className="ts-row ts-between"><div><h1>{tx("learn.title")}</h1><p className="ts-note">{tx("learn.sub")}</p></div></div>
      <div className="ts-levels">{LEVELS.map((l,i)=>{
        const start=LESSONS.findIndex(x=>x.level===i);
        const end=start+l.lessons.length;
        const locked=completed<start;
        return <button key={l.title} className={`ts-level ${LESSONS[index].level===i?"is-current":""}`} disabled={locked} onClick={()=>open(Math.min(Math.max(completed,start),end-1))}>
          <span>{completed>=end?"✓":locked?tx("learn.locked"):tx("learn.level",{n:i+1})}</span><strong>{l.title}</strong><small>{l.unlock}</small>
        </button>;
      })}</div>
    </section>
    {done?<section className="ts-panel ts-coach"><h2>{tx("learn.doneTitle")}</h2><p>{tx("learn.doneText")}</p><button className="ts-btn is-primary" onClick={onExpert}>{tx("learn.expert")}</button><button className="ts-btn is-quiet" onClick={()=>open(0)}>{tx("learn.review")}</button></section>:<div className="ts-training-grid">
      <Practice key={index+"-"+run} index={index} lessons={LESSONS} assets={assets} sound={sound} onComplete={finish} onNext={next}/>
      <section className="ts-panel ts-lesson-list">
        <h2 className="ts-title">{tx("learn.lessons")}</h2>
        <p className="ts-note">{tx("learn.progress",{done:completed,total:LESSONS.length})}</p>
        {LESSONS.map((l,i)=>l.level===LESSONS[index].level&&<button key={i} className={`ts-btn ${i===index?"is-primary":"is-quiet"}`} disabled={i>completed} onClick={()=>open(i)}>{i<completed?"✓ ":i>completed?`${tx("learn.locked")} · `:""}{l.title}</button>)}
        <button className="ts-btn is-quiet" onClick={()=>open(index)}>{tx("learn.restart")}</button>
      </section>
    </div>}
  </main>;
}
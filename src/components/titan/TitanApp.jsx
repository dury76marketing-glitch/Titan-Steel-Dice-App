import {activateAnalytics} from "../../analytics/client.js";
import {useBattleAnalytics} from "../../analytics/battle.js";
import { useEffect, useState } from "react";
import { useBattle } from "./useBattle.js";
import { canAct } from "../../game/storage.js";
import { logo } from "./assets.js";
import TurnBar from "./TurnBar.jsx";
import Reserves from "./Reserves.jsx";
import DiceTray from "./DiceTray.jsx";
import ResultCard from "./ResultCard.jsx";
import ArmyPanel from "./ArmyPanel.jsx";
import PendingUpgrade from "./PendingUpgrade.jsx";
import EnergyPanel from "./EnergyPanel.jsx";
import GroupPanel from "./GroupPanel.jsx";
import PlayersPanel from "./PlayersPanel.jsx";
import LogPanel from "./LogPanel.jsx";
import RulesPanel from "./RulesPanel.jsx";
import NewGame from "./NewGame.jsx";
import StartSetup from "./StartSetup.jsx";
import Notices from "./Notices.jsx";
import LearnMode from "./LearnMode.jsx";
import { learn04Copy } from "../../i18n/learn04-copy.js";
import SoundSwitch from "./SoundSwitch.jsx";
import AskAtom from "./AskAtom.jsx";
import { useLang } from "../../i18n/index.js";
import { stopAudio, useAudio, useRollSounds } from "./useAudio.js";
const manualLabels = {
  en: "Download player manual", nl: "Spelershandleiding downloaden",
  de: "Spielanleitung herunterladen", fr: "Télécharger le manuel du joueur",
  es: "Descargar el manual del jugador", it: "Scarica il manuale del giocatore",
  pt: "Descarregar o manual do jogador", pl: "Pobierz instrukcję gry",
  sv: "Ladda ner spelreglerna", da: "Hent spillereglerne",
  nb: "Last ned spillereglene", tr: "Oyuncu kılavuzunu indir",
  el: "Λήψη εγχειριδίου παίκτη", ar: "تنزيل دليل اللاعب"
};

function ManualDownload({lang}) {
  return (
    <a className="ts-btn" href={`${import.meta.env.BASE_URL || "/"}Titan_Steel_Player_Rulebook_v1.24_EN.pdf`} download
       style={{textDecoration:"none", flexWrap:"wrap", textAlign:"center", minHeight:52}}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#76e6ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>
      </svg>
      <span>{manualLabels[lang] || manualLabels.en}</span>
      <small dir="ltr" style={{color:"#a7eaff"}}>English PDF · v1.24 · 11.1 MB</small>
    </a>
  );
}

const MODE_KEY="titan-steel-view";
function initialMode(){try{const m=sessionStorage.getItem(MODE_KEY);return ["expert","learn","rules"].includes(m)?m:"choose";}catch{return "choose";}}
export default function TitanApp() {
  const { state, status, busy, assets, dispatch, throwDie, startFresh, reload, isolate } = useBattle();
  const { t, lang } = useLang();
  const learningCopy=learn04Copy(lang).ui;
  const { enabled: soundOn, blocked: soundBlocked, toggle: toggleSound } = useAudio();
  useRollSounds(state);
  const sound = { enabled: soundOn, blocked: soundBlocked, onToggle: toggleSound };
  // Read the stored mode after mount: the server always renders the opening choice.
  const [mode,setMode]=useState("choose");
  const [learnEntry,setLearnEntry]=useState("home");
  useEffect(()=>{setMode(initialMode());},[]);
  // Cookieless aggregate statistics: no prompt, no stored identifier.
  useEffect(()=>activateAnalytics(),[]);
  const [asking, setAsking] = useState(false);
  const [resumeConfirmed, setResumeConfirmed] = useState(false);
  const storageReady = canAct(status);
  const ready = storageReady && assets.ready;
  const resumeGate = state.started && !resumeConfirmed && !state.roll && !asking;
  const showSetup = !state.started || asking;
  const showBattle = state.started && !asking && !resumeGate;
  useEffect(() => { if (state.roll) setResumeConfirmed(true); }, [state.roll]);
  useBattleAnalytics({state,status,mode,showBattle,lang});
  const key = ready ? "play" : "hold";
  const switchMode=(next,entry="home")=>{
    if(mode==="expert"&&(busy||state.roll))return;
    stopAudio();
    setAsking(false);setMode(next);
    if(next==="learn")setLearnEntry(entry);
    try{sessionStorage.setItem(MODE_KEY,next);}catch{/* preference only */}
  };
  const navBlocked=mode==="expert"&&(busy||Boolean(state.roll));
  return (
    <div className="ts-app">
      <header className="ts-header">
        <img src={logo} alt="Titan Steel, Print Build Play" />
        {mode!=="choose"&&<nav aria-label="App mode" className="ts-nav">
          <button className="ts-btn" aria-pressed={mode==="expert"} disabled={navBlocked} onClick={()=>switchMode("expert")}>{t("nav.play")}</button>
          <button className="ts-btn" aria-pressed={mode==="learn"} disabled={navBlocked} onClick={()=>switchMode("learn")}>{t("nav.learn")}</button>
          <button className="ts-btn" aria-pressed={mode==="rules"} disabled={navBlocked} onClick={()=>switchMode("rules")}>{t("nav.rules")}</button>
        </nav>}
        {mode==="expert"&&state.started&&!asking&&!resumeGate&&<button className="ts-btn is-primary ts-new-game" disabled={!storageReady||busy||Boolean(state.roll)} onClick={()=>setAsking(true)}>{t("nav.newGame")}</button>}
      </header>
      {mode==="choose"&&<main className="ts-welcome">
        <h1>{t("welcome.title")}</h1>
        <p>{t("welcome.sub")}</p>
        <button className="ts-panel ts-mode-card" onClick={()=>switchMode("learn","basics")}><strong>{learningCopy[0]}</strong><span>{learningCopy[1]}</span><span className="ts-btn is-primary">{learningCopy[0]}</span></button>
        <button className="ts-panel ts-mode-card" onClick={()=>switchMode("learn","list")}><strong>{t("welcome.learnTitle")}</strong><span>{learningCopy[3]}</span><span className="ts-btn">{t("welcome.learnCta")}</span></button>
        <button className="ts-panel ts-mode-card" onClick={()=>switchMode("expert")}><span className="ts-label">{t("welcome.expertLabel")}</span><strong>{t("welcome.expertTitle")}</strong><span>{t("welcome.expertText")}</span><span className="ts-btn">{t("welcome.expertCta")}</span></button>
        <button className="ts-btn is-quiet" onClick={()=>switchMode("rules")}>{t("welcome.rulesCta")}</button>
        <ManualDownload lang={lang}/>
      </main>}
      {mode==="learn"&&<LearnMode entry={learnEntry} onExpert={()=>switchMode("expert")}/>}
      {mode==="rules"&&<main className="ts-training"><ManualDownload lang={lang}/><RulesPanel/></main>}
      {mode==="expert"&&<main className="ts-main">
        <Notices status={status} busy={busy} assetsFailed={assets.failed} onFresh={startFresh} onReload={reload} onIsolate={isolate} />
        {resumeGate && storageReady && <section className="ts-panel ts-wide ts-resume-gate" aria-label={t("setup.title")}>
          <h2 className="ts-title">{t("setup.title")}</h2>
          <button type="button" className="ts-btn is-primary ts-start-go" disabled={busy} onClick={()=>setResumeConfirmed(true)}>{t("setup.resume")}</button>
          <button type="button" className="ts-btn ts-start-go" disabled={busy} onClick={()=>setAsking(true)}>{t("nav.newGame")}</button>
        </section>}
        {showSetup && !state.roll && storageReady && <div className="ts-col ts-wide">
          {asking
            ? <NewGame state={state} dispatch={dispatch} sound={sound} disabled={busy} onClose={(started)=>{setAsking(false);if(started)setResumeConfirmed(true);}}/>
            : <StartSetup state={state} dispatch={dispatch} sound={sound} disabled={busy} onClose={()=>setResumeConfirmed(true)}/>}
        </div>}
        {showBattle && <div className="ts-col">
          <div className="ts-stack" key={`left-${key}`} inert={!ready || busy}>
            <TurnBar state={state} dispatch={dispatch} />
            <DiceTray state={state} ready={ready} onRoll={throwDie} dispatch={dispatch} />
            {state.pendingUpgrade && <PendingUpgrade pending={state.pendingUpgrade} dispatch={dispatch} />}
            <ResultCard state={state} dispatch={dispatch} />
            {state.tracker==="digital"&&<ArmyPanel state={state} dispatch={dispatch} />}
          </div>
          <Reserves state={state} />
        </div>}
        {showBattle && <div className="ts-col">
          <div className="ts-stack" key={`right-${key}`} inert={!ready || busy}>
            <EnergyPanel state={state} dispatch={dispatch} />
            <GroupPanel key={state.active} state={state} dispatch={dispatch} />
            <PlayersPanel state={state} dispatch={dispatch} />
            <LogPanel log={state.log} />
          </div>
          <details className="ts-panel">
            <summary>{t("setup.settings")}</summary>
            <SoundSwitch enabled={soundOn} blocked={soundBlocked} onToggle={toggleSound} />
          </details>
          <p className="ts-note">Track movement, HP, AP, range, fields and rounds on your physical board. {status==="memory"?t("setup.isolated"):t("setup.saved")}</p>
        </div>}
      </main>}
      <AskAtom />
    </div>
  );
}
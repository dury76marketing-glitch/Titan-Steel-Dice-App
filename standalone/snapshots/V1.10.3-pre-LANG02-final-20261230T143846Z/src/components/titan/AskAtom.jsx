import {useEffect,useRef,useState} from "react";
import {FAQ,QUICK_IDS} from "../../atom/faq.js";
import {lookup,pageByNumber,MAX_QUESTION} from "../../atom/knowledge.js";
import {RULEBOOK} from "../../atom/rulebook.js";
import {faqAnswer,faqQuestion} from "../../i18n/content/faq.js";
import {pageFor} from "../../i18n/pages.js";
import {useLang} from "../../i18n/index.js";
import "./atom.css";

const head = `${import.meta.env.BASE_URL || "/"}titan/atom/atom-head.webp`;
// Dictionaries still spell the old edition in their label; the registry decides the version shown.
const ver = s => s.replace(/1\.23/g, RULEBOOK.version);

/**
 * ATOM-03 free text edition. Atom answers from the local V1.24 rulebook, the reviewed
 * answers and page search only: no microphone, no speech playback, no live AI request.
 */
export default function AskAtom(){
  const {lang,t}=useLang();
  const [open,setOpen]=useState(false);
  const [question,setQuestion]=useState("");
  const [reply,setReply]=useState(null);
  const [asked,setAsked]=useState("");
  const [manual,setManual]=useState(false);
  const [manualPage,setManualPage]=useState(2);
  const field=useRef(null);
  const toggle=()=>setOpen(o=>!o);
  useEffect(()=>{if(open)field.current?.focus({preventScroll:true});},[open]);
  function submit(raw){
    const q=raw.trim();
    if(!q||q.length>MAX_QUESTION)return;
    setQuestion(q); setAsked(q); setReply(lookup(q));
  }
  const localSource=reply&&(reply.kind==="reference"||reply.kind==="unknown")&&lang!=="en";
  // Reviewed answers ship as fixed local translations; anything else stays English.
  const shown = reply?.kind==="verified" ? (faqAnswer(lang, reply.faqId) || reply.answer) : reply?.answer;
  const fallback = Boolean(reply) && reply.kind!=="verified";
  return <section className="ts-atom ts-panel" aria-label={t("atom.title")}>
    <button className="ts-atom-trigger" type="button" aria-expanded={open} aria-controls="ts-atom-content" onClick={toggle}>
      <span className="ts-atom-portrait"><img src={head} alt="" width="256" height="256" /></span>
      <span className="ts-atom-label"><strong>{t("atom.title")}</strong><small>{t("atom.subtitle")}</small></span>
      <span aria-hidden="true" className="ts-atom-chevron">{open?"−":"+"}</span>
    </button>
    {open&&<div id="ts-atom-content" className="ts-atom-content">
      <form className="ts-atom-form" onSubmit={e=>{e.preventDefault();submit(question);}}>
        <label htmlFor="ts-atom-question">{t("atom.subtitle")}</label>
        <textarea id="ts-atom-question" ref={field} rows="2" maxLength={MAX_QUESTION} value={question} onChange={e=>setQuestion(e.target.value)} placeholder={t("atom.placeholder")} />
        <div className="ts-atom-actions">
          <button type="submit" className="ts-btn is-primary" disabled={!question.trim()}>{t("atom.ask")}</button>
        </div>
      </form>
      {/* The English question stays the matching source; only the label is localized. */}
      {!reply&&<div className="ts-atom-quick">{QUICK_IDS.map(id=>{const f=FAQ.find(x=>x.id===id);return <button key={id} type="button" className="ts-btn" onClick={()=>submit(f.question)}>{faqQuestion(lang,id)||f.question}</button>;})}</div>}
      <div aria-live="polite">
        {reply&&<div className="ts-atom-answer">
          <p className="ts-atom-asked">{asked}</p>
          <p>{shown}</p>
          {fallback&&<p className="ts-note">{t("atom.fallback")}</p>}
          {localSource&&<p className="ts-note">{t("atom.englishSource")}</p>}
          {/* A localized page body is used where one ships; the English V1.24 page is the fallback. */}
          {reply.pages.length>0&&<div className="ts-atom-sources"><strong>{ver(t("atom.sources"))}</strong>{reply.pages.map(n=>{const p=pageFor(lang,n)||pageByNumber(n);return <details key={n}><summary>{t("atom.page",{n})} · {p.title}</summary><pre>{p.text}</pre></details>;})}</div>}
        </div>}
      </div>
      <details className="ts-atom-manual" onToggle={e=>setManual(e.currentTarget.open)}>
        <summary>{t("atom.browse")}</summary>
        {manual&&<><label htmlFor="ts-atom-page">{ver(t("atom.sources"))}</label><select id="ts-atom-page" value={manualPage} onChange={e=>setManualPage(Number(e.target.value))}>{Array.from({length:43},(_,i)=>pageFor(lang,i+1)||pageByNumber(i+1)).map(p=><option key={p.page} value={p.page}>{t("atom.page",{n:p.page})} · {p.title}</option>)}</select><pre>{(pageFor(lang,manualPage)||pageByNumber(manualPage)).text}</pre></>}
      </details>
      <p className="ts-note">{ver(t("atom.note"))}</p>
    </div>}
  </section>;
}
import {useEffect,useRef,useState} from "react";
import {FAQ,QUICK_IDS} from "../../atom/faq.js";
import {lookup,pageByNumber,MAX_QUESTION} from "../../atom/knowledge.js";
import {RULEBOOK} from "../../atom/rulebook.js";
import {faqAnswer,faqQuestion} from "../../i18n/content/faq.js";
import {pageFor,pageCopy} from "../../i18n/pages.js";
import {constructionItems,constructionItem,constructionLabel,constructionIllustration} from "../../i18n/content/construction.js";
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
    setQuestion(q); setAsked(q); setReply(lookup(q,lang));
  }
  const localSource=reply&&lang!=="en"&&reply.pages.some(n=>!pageCopy(lang,n));
  // Reviewed answers, local status messages and localized rulebook excerpts ship as fixed data.
  const shown = reply?.kind==="verified" ? (constructionItem(lang,reply.faqId)?.answer || faqAnswer(lang, reply.faqId) || FAQ.find(f=>f.id===reply.faqId)?.answer || reply.answer) : reply?.answer;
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
      {/* Use questions in the selected locale, also accepted when typed. */}
      {!reply&&<div className="ts-atom-quick">{QUICK_IDS.map(id=>{const f=FAQ.find(x=>x.id===id);return <button key={id} type="button" className="ts-btn" onClick={()=>submit(faqQuestion(lang,id)||f.question)}>{faqQuestion(lang,id)||f.question}</button>;})}</div>}
      <details className="ts-atom-manual">
        <summary>{constructionLabel(lang)}</summary>
        <div className="ts-atom-quick">{constructionItems(lang).map(f=><button key={f.id} type="button" className="ts-btn" onClick={()=>submit(f.question)}>{f.question}</button>)}</div>
      </details>
      <div aria-live="polite">
        {reply&&<div className="ts-atom-answer">
          <p className="ts-atom-asked">{asked}</p>
          <p>{shown}</p>
          {localSource&&<p className="ts-note">{t("atom.englishSource")}</p>}
          {/* A localized page body is used where one ships; the English V1.24 page is the fallback. */}
          {reply.pages.length>0&&<div className="ts-atom-sources"><strong>{ver(t("atom.sources"))}</strong>{reply.pages.map(n=>{const p=pageFor(lang,n)||pageByNumber(n);return <details key={n}><summary>{t("atom.page",{n})} · {p.title}</summary><pre dir="auto">{p.text}</pre>{constructionIllustration(n)&&<a href={`${import.meta.env.BASE_URL||"/"}${constructionIllustration(n)}`} target="_blank" rel="noopener noreferrer"><img className="ts-atom-build-figure" src={`${import.meta.env.BASE_URL||"/"}${constructionIllustration(n)}`} alt={`V1.24 · ${t("atom.page",{n})} · ${pageByNumber(n).title} (English)`} loading="lazy" width="1500" height="1942" /></a>}</details>;})}</div>}
        </div>}
      </div>
      <details className="ts-atom-manual" onToggle={e=>setManual(e.currentTarget.open)}>
        <summary>{t("atom.browse")}</summary>
        {manual&&<><label htmlFor="ts-atom-page">{ver(t("atom.sources"))}</label><select id="ts-atom-page" value={manualPage} onChange={e=>setManualPage(Number(e.target.value))}>{Array.from({length:43},(_,i)=>pageFor(lang,i+1)||pageByNumber(i+1)).map(p=><option key={p.page} value={p.page}>{t("atom.page",{n:p.page})} · {p.title}</option>)}</select><pre dir="auto">{(pageFor(lang,manualPage)||pageByNumber(manualPage)).text}</pre></>}
      </details>
      <p className="ts-note">{ver(t("atom.note"))}</p>
    </div>}
  </section>;
}
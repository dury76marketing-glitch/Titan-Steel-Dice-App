import {track} from "../../analytics/client.js";
import {useState} from 'react';
import {HELP_TREE,helpLabels,helpAnswer,helpPage,helpVersion,helpFigures} from '../../atom/helpTree.js';
import {pageCopy} from '../../i18n/pages.js';
import {visualCopy} from '../../i18n/learn-visuals.js';
import {useLang} from '../../i18n/index.js';
import './atom.css';
const base=import.meta.env.BASE_URL||'/';
function Page({lang,n,t}){
 const p=helpPage(lang,n);
 return <details className="ts-help-leaf" onToggle={e=>{if(e.currentTarget.open)track("atom_page",n);}}><summary>{t('atom.page',{n})} · {p.title}</summary>{lang!=='en'&&!pageCopy(lang,n)&&<p>{t('atom.englishSource')}</p>}<div className="ts-help-prose" dir="auto">{p.text}</div></details>;
}
function Question({lang,id,t}){
 const a=helpAnswer(lang,id), figure=helpFigures[id], v=visualCopy(lang);
 return <details className="ts-help-leaf" onToggle={e=>{if(e.currentTarget.open)track("atom_question",id);}}><summary>{a.question}</summary><div className="ts-atom-answer"><p dir="auto">{a.answer}</p>{figure&&<a href={`${base}titan/illustrations/${figure}.webp`} target="_blank" rel="noopener noreferrer" aria-label={v.enlarge}><img className="ts-atom-build-figure" src={`${base}titan/illustrations/${figure}.webp`} alt={a.question} loading="lazy"/><small>{v.original} · {v.enlarge}</small></a>}<div className="ts-atom-sources"><strong>{t('atom.sources').replace(/1\.23/g,helpVersion)}</strong>{a.pages.map(n=><Page key={n} lang={lang} n={n} t={t}/>)}</div></div></details>;
}
export default function AskAtom(){
 const {lang,t,dir}=useLang();const [open,setOpen]=useState(false);const [chapter,setChapter]=useState(-1);const [sub,setSub]=useState(-1);
 return <section className="ts-atom ts-panel" aria-label="ATOM HELPS" dir={dir}>
 <button className="ts-atom-trigger" type="button" aria-expanded={open} aria-controls="ts-atom-content" onClick={()=>{if(!open)track("atom_open");setOpen(!open);}}><span className="ts-atom-portrait"><img src={`${base}titan/atom/atom-head.webp`} alt="" width="256" height="256"/></span><span className="ts-atom-label"><strong>ATOM HELPS</strong><small>{t('atom.browse')}</small></span><span className="ts-atom-chevron" aria-hidden="true">{open?'−':'+'}</span></button>
 {open&&<div id="ts-atom-content" className="ts-atom-content">{HELP_TREE.map((sections,i)=><div className="ts-help-chapter" key={i}><button type="button" className="ts-help-toggle" aria-expanded={chapter===i} onClick={()=>{if(chapter!==i)track("atom_chapter",i+1);setChapter(chapter===i?-1:i);setSub(-1);}}><span>{String(i+1).padStart(2,'0')} · {helpLabels(lang)[i]}</span><span aria-hidden="true">{chapter===i?'−':'+'}</span></button>{chapter===i&&<div className="ts-help-children">{sections.map(([title,ids,pages],j)=><div key={title}><button type="button" className="ts-help-toggle ts-help-sub" aria-expanded={sub===j} onClick={()=>{if(sub!==j)track("atom_sub",(i+1)+":"+(j+1));setSub(sub===j?-1:j);}}><span>{helpPage(lang,title).title}</span><span aria-hidden="true">{sub===j?'−':'+'}</span></button>{sub===j&&<div className="ts-help-children">{ids.map(id=><Question key={id} lang={lang} id={id} t={t}/>)}{pages.map(n=><Page key={n} lang={lang} n={n} t={t}/>)}</div>}</div>)}</div>}</div>)}</div>}
 </section>;
}
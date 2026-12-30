import { useId, useRef, useState } from "react";
import { illustrationArt } from "./assets.js";
import { referencesFor } from "../../game/learn-visuals.js";
import { pageFor } from "../../i18n/pages.js";
import { visualCopy } from "../../i18n/learn-visuals.js";

export function referenceCaption(lang, asset) {
  const title = pageFor(lang, asset.page)?.title;
  return `${title || ""} · ${visualCopy(lang).page} ${asset.page}`;
}

function ReferenceCard({ asset, lang, ui }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [actual, setActual] = useState(false);
  const [opened, setOpened] = useState(false);
  const caption = referenceCaption(lang, asset);
  const src = illustrationArt(asset.id);
  const open = () => {
    setActual(false);
    setOpened(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  return <figure className="ts-figure ts-learn-reference-card" data-rulebook-page={asset.page} data-reference={asset.id}>
    <button className="ts-learn-image-button" type="button" onClick={open} aria-label={`${ui.enlarge}: ${caption}`} aria-haspopup="dialog">
      <img src={src} width={asset.width} height={asset.height} alt={caption} loading="lazy" decoding="async" />
      <span className="ts-learn-image-action">{ui.enlarge} <span aria-hidden="true">⤢</span></span>
    </button>
    <figcaption>{caption}</figcaption>
    <dialog ref={dialog} className="ts-learn-image-dialog" aria-labelledby={titleId}
      onClose={() => {setOpened(false);setActual(false);}}
      onClick={event => {if(event.target===event.currentTarget)close();}}>
      <div className="ts-learn-dialog-inner">
        <h3 id={titleId}>{caption}</h3>
        <div className="ts-learn-dialog-tools">
          <button type="button" className="ts-btn is-quiet" onClick={()=>setActual(value=>!value)} aria-pressed={actual}>{actual?ui.fit:ui.actual}</button>
          <button type="button" className="ts-btn is-primary" onClick={close}>{ui.close}</button>
        </div>
        <div className={`ts-learn-dialog-scroll${actual?" is-actual":""}`} dir="ltr">
          {opened&&<img src={src} width={asset.width} height={asset.height} alt={caption} decoding="async"/>}
        </div>
        <small>{ui.original} · V1.24</small>
      </div>
    </dialog>
  </figure>;
}

export default function LearnReferences({lessonIndex, stepIndex, lang, figureCaption}) {
  const refs = referencesFor(lessonIndex, stepIndex);
  const ui = visualCopy(lang);
  if (!refs.length) return null;
  const visible = figureCaption ? 2 : 1;
  return <section className="ts-learn-references" aria-label={ui.heading}>
    <h3 className="ts-label">{ui.heading} · V1.24</h3>
    {refs.slice(0,visible).map(asset=><ReferenceCard key={asset.id} asset={asset} lang={lang} ui={ui}/>)}
    {figureCaption&&<p className="ts-note">{figureCaption}</p>}
    {refs.length>visible&&<details className="ts-learn-reference-more">
      <summary>{ui.more} ({refs.length-visible})</summary>
      {refs.slice(visible).map(asset=><ReferenceCard key={asset.id} asset={asset} lang={lang} ui={ui}/>)}
    </details>}
    <small className="ts-note">{ui.original}</small>
  </section>;
}

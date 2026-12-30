import {finalized} from "../game/state.js";
import {useEffect,useRef} from "react";
import {track,setBattle,setLanguage,heartbeat} from "./client.js";
const info=s=>({id:s.battleId==="local"?"localbattle":s.battleId,mode:s.mode,tracker:s.tracker,editions:s.players.map(p=>p.edition),factions:s.players.map(p=>p.army?.factionId||"unknown")});
export function useBattleAnalytics({state,status,mode,showBattle,lang}){
 const previous=useRef(null), visible=useRef(false), lastMode=useRef(null);
 useEffect(()=>{setLanguage(lang);},[lang]);
 useEffect(()=>{
  if(!["ready","memory"].includes(status))return;
  const before=previous.current, next=state.started?info(state):null, ended=state.started&&finalized(state);
  if(before?.state.started&&(!state.started||before.state.battleId!==state.battleId)&&!finalized(before.state))track("battle_replace",undefined,info(before.state));
  const newBattle=next&&before&&(!before.state.started||before.state.battleId!==state.battleId);
  if(newBattle)track("battle_start",undefined,next);
  if(ended&&before&&before.state.started&&before.state.battleId===state.battleId&&!finalized(before.state))track("battle_complete",undefined,next);
  const showing=mode==="expert"&&showBattle&&next&&!ended;
  if(showing&&!visible.current&&!newBattle)track("battle_resume",undefined,next);
  setBattle(showing?next:null);if(Boolean(showing)!==visible.current||newBattle)heartbeat();visible.current=Boolean(showing);previous.current={state};
  if(mode==="learn"&&lastMode.current!=="learn")track("learn_open");
  if(mode==="expert"&&lastMode.current==="learn")track("learn_expert");
  lastMode.current=mode;
 },[state,status,mode,showBattle]);
 useEffect(()=>()=>{setBattle(null);},[]);
}

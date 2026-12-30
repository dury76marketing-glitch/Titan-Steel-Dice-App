// A game identity is not a visitor identity. It exists only for a saved battle.
export const canonicalBattleId=id=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export function rekeyBattle(s,id){
 return {...s,battleId:id,players:s.players.map(p=>p.army?{...p,army:{...p.army,battleId:id,...(p.army.undo?{undo:{...p.army.undo,battleId:id}}:{})}}:p)};
}

export function newBattleId(){
 try{if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const b=globalThis.crypto?.getRandomValues(new Uint8Array(16));if(!b)return null;
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b,v=>v.toString(16).padStart(2,"0")).join("");return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-");}catch{return null;}
}

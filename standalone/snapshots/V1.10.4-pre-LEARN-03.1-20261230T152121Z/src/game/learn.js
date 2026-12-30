// Training curriculum follows customer Rulebook V1.24. Never import into live session.
import { newGame, patchPlayer } from "./state.js";
import { reducer } from "./reducer.js";

const quiz = (prompt, options, correct, why) => ({ kind:"quiz", prompt, options, correct, why });
const figure = (img, caption, prompt) => ({ kind:"figure", img, caption, prompt });
const action = (type, prompt, extra={}) => ({kind:"action",type,prompt,...extra});
const roll = (die,face,prompt) => action("ROLL",prompt,{die,face});
const resolved = (prompt) => action("RESOLVED",prompt);
export const LEVELS = [
  { title:"Basic combat", range:"pp. 9–18", unlock:"Movement, Attack and Fire, Charge and turns", lessons:[
    {title:"Prepare and move", steps:[
      quiz("For a first battle, which setup does the manual recommend?",["Two Standard armies on Pattern X","Four Elite armies","Any team with unlimited AP"],0,"Start with two Standard armies. Choose 1 vs 1, select army editions and starting player in battle setup."),
      action("SETUP","Set up this practice battle: 1 vs 1, two Standard armies, Player 1 starts. Confirm setup.",{setup:{mode:"1v1",editions:["standard","standard"],start:1}}),
      quiz("Your robot has 1 AP. How far may it move normally?",["One square","Up to three steps in any direction","Five squares"],1,"Move one square at a time; direction can change. Occupied squares, holes and solid obstacles can block movement."),
      quiz("What can one AP include?",["Move, attack, then move again","Move or attack, or both in either order","Unlimited attacks"],1,"At most one movement block and one attack. Each robot may make only one planned attack per own turn. Track AP on the physical board."),
    ]},
    {title:"Close combat, Push & Ring-Out",steps:[
      figure("individual_ring_out","Official V1.24 figure, page 18: one Close Combat Hit lets the attacker choose Damage or Push. The pushed robot moves one square straight away; crossing the outer boundary removes it.","Damage or Push (p. 18)"),
      roll("attack",0,"Player 1 is 1–2 squares away in a clear straight line. Tap Attack."),
      resolved("Hit! Choose damage OR a legal one-square Push on the board, never both. Confirm the result."),
      quiz("Does the defender roll a defence die after a Hit?",["Yes","No"],1,"A Hit ends the exchange without a defence roll. Shield and Damage Fields modify damage, not Push."),
      quiz("The enemy stands on the outer edge and your Push would cross the boundary. What happens?",["It is eliminated immediately, whatever its HP","It stays and takes 1 damage instead","It loses 1 HP and is pushed next turn"],0,"A forced Push step over any outer edge or corner is a Ring-Out: remove the robot at once, even a full-health Elite or Captain. Outside space is never occupied."),
      quiz("Which squares block a legal Push?",["Occupied squares, solid obstacles, and any square outside the board","Only Black Holes","Nothing blocks a Push"],0,"The destination must be empty and in-board. Occupied or solid squares block the Push and there is no chain Push. A Black Hole is a legal forced destination and destroys the target."),
    ]},
    {title:"Shooting and evasion",steps:[
      roll("fire",5,"Player 1 is three squares away on a clear line. Tap Fire to shoot."),
      resolved("Evasion: no damage and neither robot moves because of the Evasion. Confirm."),
      quiz("What is Charge?",["Roll Fire at range 3","At exactly 3 squares on a clear line, move 2 and hit without a die","A free extra move"],1,"Charge uses two movement steps and is a guaranteed Hit. Shield applies; red boost does not. Track it on the board."),
      action("NEXT_TURN","Finish Player 1’s physical actions, then tap End turn and confirm."),
    ]},
    {title:"Counter and absorption",steps:[
      roll("attack",3,"Roll Attack to practice a Counterattack result."),
      action("COUNTER","Player 2 may attack back legally for free. Choose the free counter roll."),
      roll("fire",0,"Now Player 2 is the attacker. Tap Fire for the legal return attack."),
      resolved("The counter hits. Apply the damage on the board, then confirm."),
      roll("attack",4,"Roll Attack again to practice Energy Absorption."),
      action("REPAIR","Player 2 has a damaged robot and a living Captain. Choose Repair 1 HP. Collecting power will be taught in level 3."),
    ]},
  ]},
  {title:"Energy Fields & formations",range:"pp. 19–28",unlock:"Field combinations, linked group attacks and Group Charge",lessons:[
    {title:"Use the four fields",steps:[
      quiz("An ordinary 1 HP attack from an active red Damage Field hits an enemy on an active blue Shield. How much damage?",["0 HP","1 HP","2 HP"],1,"Damage doubles to 2, then Shield subtracts 1. Only each field’s occupant receives its power."),
      quiz("Which field extends Shooting range from 3 to 5?",["Green Repair","Yellow Targeting","Blue Shield"],1,"Targeting changes range, not damage or odds."),
      quiz("When does an active green Repair Field heal an eligible damaged robot?",["Immediately on entry","At the start of its next own turn, if still there and Captain lives","Every turn forever"],1,"After eligible healing, the power expires. A spent field can still anchor a link."),
    ]},
    {title:"One shared group roll",steps:[
      figure("group_ring_out","Official V1.24 figure, page 28: after one shared Hit each member declares Damage or Push, then damage is combined and Pushes resolve in attacker order.","Mixed Damage and Push (p. 28)"),
      action("GROUP","On the board, line up 2–4 own robots with no gaps, a living Captain and a member on a field. In Group attack choose 2–4 members and legal targets, then confirm."),
      roll("attack",0,"Tap Attack once for the whole linked group."),
      resolved("Apply each member’s damage or legal Push. Combine damage per target and subtract Shield once, then confirm."),
      quiz("When do the members choose Damage or Push?",["All declarations first, then resolve","One at a time as each resolves","Only after Pushes are done"],0,"Every participating member declares its own legal Damage or Push before anything resolves, and several may target one enemy. Combined damage applies that target's active Shield once."),
      quiz("A declared Push becomes illegal because the enemy was just destroyed or the square is now blocked. What happens?",["Skip it; never convert it to damage","Convert it to 1 damage","Re-roll the attack"],0,"Pushes are processed in attacker-chosen order, rechecking survival, range, line and destination. An invalidated Push is skipped, and there is no extra AP or defence roll."),
      quiz("Does a red field under one robot double every member’s damage?",["Yes","No"],1,"Only the field occupant gains its bonus. A shared die is not a shared field power."),
      action("GROUP","Now declare R1 and R2 both targeting Player 2 R1. Confirm the group on the board.",{members:[{robot:"R1",player:2,target:"R1"},{robot:"R2",player:2,target:"R1"}]}),
      roll("fire",3,"Roll Fire once for the group. The shared Counter result allows each distinct target one initial reply."),
      action("PICK","Player 2 chooses R1, the robot attacked by both members.",{key:"2-R1"}),
      action("CHARGE","Choose the legal free Counter Charge against original attacker R1. No die and no AP.",{source:"R1"}),
    ]},
    {title:"Group Charge",steps:[
      action("GROUP","Declare another legal 2–4 robot group with confirmed targets."),
      action("GROUP_CHARGE","Choose Group Charge (no dice). Only use this when the board requirements are met."),
      quiz("What is the damage per surviving Group charger?",["1 HP, even an Elite Captain","2 HP for everyone","Roll and see"],0,"A Group Charge needs no die or reply; Shield subtracts once per target, no red boost."),
    ]},
  ]},
  {title:"Special Powers & upgrades",range:"pp. 29–35",unlock:"Collect, store and spend powers; evolve Captains",lessons:[
    {title:"Collect your first power",steps:[
      roll("attack",4,"Tap Attack. The practice result is Energy Absorption."),
      action("COLLECT","Player 2 chooses Collect power (free)."),
      roll("special",2,"Tap the now available Special Powers die."),
      action("NEXT_TURN","Player 2 received one Nano Regeneration token. End Player 1’s turn to make Player 2 active."),
      action("ACTIVATE","Open Energy & upgrades and use Nano Regeneration. Confirm 1 token + 1 AP and eligible damaged robots.",{power:"nano-regeneration"}),
      quiz("When may you spend a saved power?",["Any time","On your own turn, between actions, at most one Special Power per turn","Only when you are defending"],1,"Ordinary powers cost 1 token + 1 AP. Tokens are separate from AP and remain until spent or drained."),
    ]},
    {title:"Captain evolution",steps:[
      roll("fire",4,"Tap Fire to practice another Energy Absorption."),
      action("COLLECT","Player 2 chooses free collection."),
      roll("special",5,"Roll the Power die. Captain Upgrade awards two tokens."),
      action("NEXT_TURN","End Player 1’s turn so Player 2 can upgrade."),
      action("UPGRADE","Open Energy & upgrades. Spend 2 Upgrade tokens + 1 AP for Advanced.",{to:"advanced"}),
      action("UPGRADE_FIRE","For this example the Captain survives the Fire check. Complete Advanced.",{died:false}),
      quiz("What is the Upgrade reserve maximum and Elite cost?",["6 maximum, 4 tokens + 1 AP","6 maximum, 6 tokens","Unlimited"],0,"The separate Upgrade reserve holds 6. Standard → Advanced costs 2; Standard or Advanced → Elite costs 4. Original army capacity stays unchanged."),
    ]},
    {title:"Know the five ordinary powers",steps:[
      quiz("Which power gives a net gain of one AP this turn?",["Energy Warp","Turbo Drive","EMP Blackout"],1,"Turbo spends 1 AP and adds 2 AP. It does not grant another planned attack."),
      quiz("Which power skips the next own turn of all unmarked enemies?",["EMP Blackout","Nano Regeneration","Orbital Laser"],0,"EMP never stacks and affects no allies. It causes no HP damage."),
      quiz("Which power deals 1 HP to 1–5 different surviving enemies, anywhere?",["Energy Warp","Orbital Laser","Turbo Drive"],1,"Orbital Laser uses no die or reply; active Shield blocks its 1 HP."),
      quiz("Which power teleports a robot or legal linked group, with optional legal attack?",["Energy Warp","Nano Regeneration","Orbital Laser"],0,"Warp lands on legal free destinations, with no Group Charge. Individual Warp works after Captain loss."),
      quiz("Your ordinary reserve is full and the die shows an ordinary power. What happens?",["Reroll","Forfeit the reward","Transfer the token"],1,"Standard/Advanced/Elite original army capacity is 3/4/6, with a separate 6-token Upgrade reserve. No rerolls or transfers."),
    ]},
  ]},
  {title:"Advanced battle management",range:"pp. 9–11, 36–39",unlock:"Optional hazards, losses, different battle formats and reference",lessons:[
    {title:"Hazards and energy drain",seed:()=>patchPlayer(newGame(),1,{ordinary:{"emp-blackout":1,"orbital-laser":0,"nano-regeneration":0,"turbo-drive":0,"energy-warp":0}}),steps:[
      quiz("A robot enters Fire or starts an AP activation there. What happens?",["Lose 1 HP; Shield does not help","Roll defence","Gain energy"],0,"Fire is terrain damage. Black Holes can destroy a pushed robot; solid obstacles block movement and normal attacks."),
      action("PINS","A surviving activated robot finishes its AP on Energy Steal Pins. Open Energy & upgrades and remove one token via Pins drain.",{token:"emp-blackout"}),
      quiz("Can movement cross a Black Hole voluntarily?",["Yes","No"],1,"No voluntary entry or crossing; a legal forced Push into a Black Hole destroys. Warp may not land there."),
    ]},
    {title:"Losses and end of battle",steps:[
      action("CAPTAIN_LOST","Open Losses and surrender. Mark Player 2’s Captain destroyed, after the physical Captain was removed.",{id:2}),
      quiz("Your Captain is destroyed while Upgrade tokens are stored. What happens to them?",["They stay until you are eliminated or another legal use or drain occurs","They are wiped immediately","They become ordinary tokens"],0,"Captain loss ends ordinary healing, links, Upgrade and Group Warp, but it never wipes the reserves. Survivors keep AP, individual attacks, counters and ordinary powers, and Nano still heals them."),
      action("ELIMINATE","When all Player 2 robots are gone (or they surrender), mark Player 2 Eliminated.",{id:2}),
      quiz("A player is eliminated. What happens to their tokens and turns?",["Both reserves are cleared and their future turns are skipped","They keep the tokens for an ally","They may still activate powers"],0,"Elimination clears both token reserves and skips that player's future turns. An ally who survives can still win the battle."),
      quiz("When do you check victory?",["Before committed replies","After all committed exchanges and targets are resolved"],1,"Win by eliminating all opponents. 2 vs 2 uses seats 1+3 vs 2+4; free-for-all is last surviving team. Draw after 10 rounds without HP loss, 40 rounds, unanimous agreement or no survivors."),
    ]},
  ]},
];
export const LESSONS = LEVELS.flatMap((level,i)=>level.lessons.map((lesson,j)=>({...lesson,level:i,number:j})));
export const practiceStart = (index) => (LESSONS[index]?.seed || newGame)();
export function matchesStep(step, a) {
  if (!step || step.kind!=="action" || step.type!==a.type) return false;
  return ["die","power","to","died","token","id","key","source"].every(k=>step[k]===undefined || step[k]===a[k]) && (!step.setup || (a.setup?.mode===step.setup.mode && a.setup.start===step.setup.start && step.setup.editions.every((ed,i)=>a.setup.editions[i]===ed))) && (!step.members || (a.members?.length===step.members.length && step.members.every(m=>a.members.some(n=>m.robot===n.robot&&m.player===n.player&&m.target===n.target))));
}
export function practiceAction(state,step,a,now=Date.now()) {
  if(!matchesStep(step,a) || state.roll) return state;
  return reducer(state, a.type==="ROLL"?{...a,face:step.face,id:"training-"+now+"-"+state.seq,now}:a);
}
export const PROGRESS_KEY="titan-steel-learn-v1";
export function readProgress(storage) {
  try {const n=Number(storage.getItem(PROGRESS_KEY)); return Number.isInteger(n)&&n>=0&&n<=LESSONS.length?n:0;}catch{return 0;}
}
export function saveProgress(storage,n) {
  try {storage.setItem(PROGRESS_KEY,String(Math.max(readProgress(storage),Math.min(LESSONS.length,n))));}catch{/* optional education progress only */}
}
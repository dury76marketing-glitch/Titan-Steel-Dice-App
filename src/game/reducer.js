import { newGame, addLog, player, eligibleMembers, winner } from "./state.js";
import { startRoll, settleRoll, respond, markCollected, groupCharge } from "./combat.js";
import { activate, startUpgrade, resolveUpgrade } from "./powers.js";
import { nextTurn, captainLost, eliminate, drainPins, turnBlock, reconcile } from "./turn.js";
import { validSetup } from "./setup.js";
import { armyAction, armyUndo, armyTurnStart, armyNano } from "./armyActions.js";

/** Ledger edits a player may take back; everything else is canonical and closes the window. */
const MANUAL = new Set(["ARMY_DAMAGE", "ARMY_HEAL", "ARMY_REMOVE", "ARMY_MARK", "ARMY_FIELD", "ARMY_LEAVE"]);

/** An explicit start marks the battle begun, so the setup step is never shown again. */
const begun = (s, a) => (a.begin ? { ...s, started: true } : s);

function setGroup(s, { members }) {
  if (turnBlock(s) || s.skipping || winner(s) || !player(s, s.active).captainAlive) return s;
  return eligibleMembers(s, members) ? { ...s, group: { members }, result: null } : s;
}

export function reducer(s, a) {
  const next = apply(s, a);
  if (next === s) return s;
  // One battle-wide correction window: only the newest manual ledger entry stays correctable,
  // and any later canonical change (roll, power, turn, loss) closes it. The window exists only
  // while a real snapshot is left to restore, so a successful Undo closes it for good.
  const owner = MANUAL.has(a.type) ? player(next, a.player) : null;
  const undo = owner?.army?.undo && !owner.eliminated ? { player: a.player } : null;
  return reconcile({ ...next, undo });
}

function apply(s, a) {
  switch (a.type) {
    case "ROLL": {
      const next = startRoll(s, a);
      return a.die === "special" ? markCollected(s, next) : next;
    }
    case "SETTLE": return settleRoll(s, a);
    case "RESOLVED": case "PICK": case "DECLINE": case "REPAIR":
    case "CHARGE": case "COUNTER": case "COLLECT": case "BACK": return respond(s, a);
    case "ACTIVATE": return activate(s, a);
    case "UPGRADE": return startUpgrade(s, a);
    case "UPGRADE_FIRE": return resolveUpgrade(s, a);
    case "NEXT_TURN": return nextTurn(s);
    case "CAPTAIN_LOST": return captainLost(s, a);
    case "ELIMINATE": return eliminate(s, a);
    case "PINS": return drainPins(s, a);
    case "TARGET": return s.roll || s.ex ? s : { ...s, target: a.id };
    case "GROUP": return setGroup(s, a);
    case "GROUP_CANCEL": return s.roll || s.ex ? s : { ...s, group: null };
    case "GROUP_CHARGE": return groupCharge(s);
    case "ARMY_DAMAGE": return armyAction(s, { ...a, type: "damage" });
    case "ARMY_HEAL": return armyAction(s, { ...a, type: "heal" });
    case "ARMY_REMOVE": return armyAction(s, { ...a, type: "remove" });
    case "ARMY_MARK": return armyAction(s, { ...a, type: "markAttack" });
    case "ARMY_FIELD": return armyAction(s, { ...a, type: "activateField" });
    case "ARMY_LEAVE": return armyAction(s, { ...a, type: "leaveField" });
    case "ARMY_UNDO": return armyUndo(s, a);
    case "ARMY_TURN_START": return armyTurnStart(s, a);
    case "ARMY_NANO": return armyNano(s, a);
    case "SETUP": return s.started || (a.begin && !validSetup(a.setup)) ? s : begun(newGame({ ...a.setup, battleId: a.begin && a.setup?.battleId ? a.setup.battleId : s.battleId }), a);
    case "NEW_GAME": return s.roll || (a.begin && !validSetup(a.setup)) ? s : begun(newGame(a.setup), a);
    default: return s;
  }
}

export { addLog };
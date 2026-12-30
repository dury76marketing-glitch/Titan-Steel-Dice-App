// Short static help with rulebook page references. The V1.24 rulebook is authoritative.
export const RULES = [
  ["Combat dice (pp. 13–18)", [
    "Attack and Fire: Hit 3 of 6, Counterattack, Energy Absorption and Evasion 1 of 6 each.",
    "Hit: no defence roll. Close Combat chooses damage OR a legal one-square Push, never both. Fire deals damage only.",
    "Base damage 1 HP (Elite Captain 2). Red field doubles attack damage, never Charge or Push. Shield subtracts 1 per strike.",
    "Counterattack: no damage. Defender may make a free legal counter or Charge, and a counter Hit may also Push for 0 AP. Counters cost no AP.",
    "Energy Absorption: no damage. Defender chooses one: repair 1 HP (living Captain), free counter, free Power die, or decline.",
    "Evasion: no damage, no movement, exchange ends.",
  ]],
  ["Push & Ring-Out (pp. 18, 28, 38, 43)", [
    "Every map, including Pattern X with no hazards: a legal Close Combat Hit at range 1–2 on a clear straight line allows Damage or Push.",
    "Push is one square directly away along the attack line, to an empty in-board square. Occupied or solid squares block it; there is no chain Push.",
    "A forced step across any outer edge or corner is a Ring-Out: remove the robot at once whatever its HP, including a full-health Elite or Captain. Outside space is never occupied.",
    "A Hit is not automatically a Ring-Out. Voluntary movement and Warp always stay inside; a Black Hole is a legal forced destination and destroys.",
    "Push costs no AP, rolls no defence, grants no new activation and deals no damage. Shield and Damage Fields never affect a Push. Shooting and Charge cannot Push.",
    "Group: after one shared Hit every member declares Damage or Push first, damage is combined with Shield once, then declared Pushes resolve in attacker order, revalidated and skipped if illegal.",
  ]],
  ["Charge (pp. 15–16)", [
    "From exactly 3 away, advance 2 empty squares and Hit. No die and no reply. 1 HP (Elite Captain 2), Shield applies, no red boost.",
  ]],
  ["Group attacks (pp. 22–28)", [
    "2–4 linked robots, living Captain, one member on a field. One shared Attack or Fire die.",
    "Shared Hit: declare each member’s Damage or Push, combine damage per target, apply that target’s Shield once, remove defeated robots and recheck links.",
    "Then resolve declared Pushes in attacker-chosen order, rechecking range, line and destination. Illegal Pushes are skipped, never changed to damage.",
    "Each distinct target may make one initial reply after a shared Counter or Absorption, defenders clockwise from the attacker.",
    "Shared Absorption: at most one Power die per defending player. Group Charge: 1 HP per member, no die, and it cannot Push.",
    "Finish all committed group results, replies and Orbital Laser targets before checking victory.",
  ]],
  ["Collecting power (p. 29)", [
    "Collection is free (no AP) and only follows an Energy Absorption choice. Using a saved power costs 1 token + 1 AP.",
    "Ordinary capacity 3 / 4 / 6 by original army. Separate Upgrade meter holds 6. Upgrade face gives 2. Overflow is forfeited, no rerolls.",
    "Losing your Captain stops Upgrade and ordinary healing but never wipes the tokens: they remain until that player is eliminated or another legal use or drain occurs.",
  ]],
  ["Turns and victory (pp. 9–11)", [
    "3 AP per turn, one Special Power per own turn, one planned attack per robot.",
    "Win by eliminating all enemies; finish committed exchanges first. Draw after 10 rounds in a row without HP loss, 40 rounds total, unanimous agreement, or no survivors. No HP tiebreak.",
  ]],
  ["Hazards, optional (pp. 36–39)", [
    "Fire: −1 HP on entry or at the start of an AP that activates the robot. Shield does not help.",
    "Black Hole: no voluntary entry, crossing or Warp landing. A legal Push into it destroys. Blocks Charge, not attacks.",
    "Solid obstacle: blocks movement, normal attacks, Push and Charge, not Orbital Laser. Warp may cross, not land.",
    "Pins: an activated robot ending its AP there loses its owner 1 token of choice.",
  ]],
];

export const FIELDS = [
  ["damage", "Damage (red)", "×2 Close Combat or Shooting damage."],
  ["shield", "Shield (blue)", "−1 damage per strike and target."],
  ["repair", "Repair (green)", "+1 HP at next own turn start."],
  ["targeting", "Targeting (yellow)", "Shooting range 5 instead of 3."],
];

export const HAZARDS = [["fire", "Fire"], ["black-hole", "Black Hole"], ["energy-steal-pins", "Energy Steal Pins"], ["damage-marker", "Damage Marker"]];
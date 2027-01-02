// GENERATED from rules/rule_amendments_v1.24.json (V1.7.2 package). Do not hand-edit.
export default {
 "source": {
  "title": "Titan Steel Player Rulebook Customer Edition",
  "version": "1.24",
  "filename": "Titan_Steel_Rulebook_v1.24_Customer_Edition_URL_Corrected.pdf",
  "pages": 43,
  "sha256": "20d9cc942d8bfe3885a898b3bba73b3ebc5179f2123e731a874050ac8a3ff5d0",
  "size_bytes": 59050404
 },
 "scope": "Authoritative V1.24 Ring-Out synchronization and dependent rules; not a verified line-by-line V1.23 diff.",
 "rules": [
  {
   "id": "RO-01",
   "source_pages": [
    8,
    12,
    13,
    16,
    18,
    38,
    43
   ],
   "normative_summary": "Every map; voluntary movement remains inside the actual playable board. A successful legal Close Combat Hit at range 1–2 on a clear straight horizontal, vertical or diagonal line permits Damage OR one-square Push directly away, no extra AP. If that forced step crosses any outer edge or corner, remove the target immediately regardless of HP. Outside area is never occupied."
  },
  {
   "id": "RO-02",
   "source_pages": [
    18,
    19,
    36,
    38,
    39
   ],
   "normative_summary": "An in-board Push destination must be empty and not solid; a Black Hole is a legal forced destination and destroys immediately. No chain pushing. Shield and Damage Fields modify damage only, never Push or Ring-Out. Shooting and Charge cannot Push. No defense roll or new activation; ordinary displacement loses no HP."
  },
  {
   "id": "RO-03",
   "source_pages": [
    17,
    18,
    25,
    26
   ],
   "normative_summary": "Successful individual Close Combat counterattacks (including selected Absorption counter) may choose Damage or Push for zero AP; a Hit ends the exchange. No reactive Group Attack."
  },
  {
   "id": "RO-04",
   "source_pages": [
    25,
    28
   ],
   "normative_summary": "After a shared Close Combat Hit, declare each member’s legal Damage or Push choice before resolution. Combine damage per target, subtract its active Shield once, remove defeated robots and recheck links. Then execute Pushes in attacker-chosen order, rechecking survival, range, line and destination each time; skip illegal Pushes, never convert them to damage. Multiple members may target the same enemy when legal. Finish all committed results before victory."
  },
  {
   "id": "RO-05",
   "source_pages": [
    3,
    7,
    10,
    24,
    28,
    37,
    43
   ],
   "normative_summary": "Remove the ringed-out robot and all damage markers immediately, end its field power and recheck links; Captain loss ends that player’s ordinary healing and links, prevents Upgrade and Group Warp, but does not stop survivors’ ordinary AP, individual attacks, counters or other ordinary powers. Nano still heals survivors. A player with zero surviving robots or surrender is eliminated, clear both reserves and skip their future turns."
  },
  {
   "id": "RO-06",
   "source_pages": [
    10,
    25,
    28,
    31,
    37
   ],
   "normative_summary": "Count all remaining HP lost on Ring-Out/Black Hole fall toward actual HP loss for the 10 damage-free-round draw rule. Plain displacement is not HP loss. Finish all committed group results, combat replies and Orbital Laser targets before victory. 40 total rounds or unanimous draw if no winner; no survivors after final exchange means draw; remaining HP is not a tiebreaker."
  },
  {
   "id": "RO-07",
   "source_pages": [
    19,
    20,
    24,
    36,
    37,
    38
   ],
   "normative_summary": "Forced relocation follows field entry/exit, used/spent field and link rules. Fire costs 1 HP on entry, Shield cannot mitigate; Pins do not drain from Push alone, only at the end of a surviving robot’s own activation on Pins. Black Hole falls are immediate regardless of HP."
  },
  {
   "id": "RO-08",
   "source_pages": [
    34,
    35
   ],
   "normative_summary": "Legal Warp or Captain Upgrade follow-up Close Combat attacks use the same Damage/Push rule; all existing attack limits and power/landing restrictions remain."
  },
  {
   "id": "SYNC-01",
   "source_pages": [
    6,
    16,
    29,
    35,
    43
   ],
   "normative_summary": "Attack and Fire dice each have 3 Hit, 1 Counter, 1 Absorption, 1 Evasion. Special Powers die has six equal faces; five ordinary rewards grant one token, Captain Upgrade grants two subject to independent max-six reserve and eligibility. Upgrade costs 2 Advanced or 4 Elite; no rerolls for forfeited rewards. Preserve existing behavior and verify against V1.24."
  },
  {
   "id": "SYNC-02",
   "source_pages": [
    4,
    9,
    10,
    11,
    29,
    30,
    32,
    33,
    35,
    40,
    41,
    42,
    43
   ],
   "normative_summary": "Preserve game modes, edition stats, AP, attack marks, power capacities, existing special powers, dice/animation/audio settings, existing data and language selection. Rulebook is authoritative for game behavior; do not introduce new board simulation or alter unrelated application behavior."
  }
 ],
 "application_boundary": {
  "physical_board": "Player confirms legal coordinates/line/occupancy/terrain and result; no automatic spatial inference without actual trusted coordinates.",
  "if_tracking_exists": "Use existing authoritative state; record ring-out elimination atomically and idempotently; do not add a new coordinate engine.",
  "precedence": "Official V1.24 pages override this summary and all earlier rules, examples, cached answers and translations."
 }
};

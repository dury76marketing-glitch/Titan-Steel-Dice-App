# LEARN-03 — Visual learning integration
**Source:** titan-steel-roll(10).zip, app release V1.10.4. SHA-256: `0fe296cfb8fc6b97ea7fcce7913e3ea811f0ede7b55630373a8ce9fdef060475`.  
**Authority:** Titan_Steel_Rulebook_v1.24_Customer_Edition.pdf, 43 pages, SHA-256 `172aab406108c596e24ea5a6fb79af9d128be0c8ff2bfb8365beec5e01f3f1cd`. The current attachment was unavailable; the earlier retained exact PDF copy was recovered and fingerprint checked.

## Implementation
- 12/12 existing lessons and 63/63 individual steps mapped to at least one subject-relevant original panel; 47 newly extracted WebP panels (approximately 3.1 MB) plus 6 unchanged existing originals (total 53 images; 3,910,778 bytes).
- Source-panel bounds are recorded in `src/game/learn-visuals.js`; extraction preserves original diagrams, linework, numbers, labels and colors. No invented illustrations. Inspection of contact sheets confirmed the panels are present and no content is clipped by extraction. English labels inside the art are deliberately unmodified.
- First reference visible inline; extra references are discoverable in a localized expandable list. Both introductory Ring-Out figure steps show their two original examples inline. Initial setup contains printing, folding, building the board, damage markers, Pattern X and deployment references.
- All reference captions are the localized official V1.24 page titles with page number; 14 locale-specific control/credit strings and existing field-guide labels and explanations are local. The app does not translate at runtime.
- Native dialog: tap/click, Escape, Close, fit and actual-size modes; local WebP, lazy loading, stable dimensions, focus indication, bounded mobile width, scrollable enlarged image. RTL supported through existing document direction; source art not mirrored.
- The curriculum, dice, quiz answer indexes, training state, progress key, expert battle engine, audio, assets outside new files, Atom, all existing locale resources, saves and settings are unchanged. Existing field-guide functionality and both old Ring-Out figures retained. No server/API changes. No AI or speech use. No new dependencies.
- Source paths are directly importable. No deploy/publish, GitHub or Base44 token/API usage.

## Verification
- 366/366 Node tests passed (337 baseline + 29 LEARN-03).
- 25/25 existing rendered checks passed; 883/883 new rendered checks passed (63 steps × 14 locales, plus the actual Learn Mode initial screen).
- ESLint quiet: exit 0. Existing standalone production build and actual Base44 Vite client + SSR production build: both exit 0; each contains all 53 referenced images. Base44 local build warned that platform-specific environment variables were not set; hosted authoritative build is still required. Existing large-bundle/sourcemap warnings are not new gameplay failures.
- Chromium executable and Playwright's cached browser are unavailable here. The supplied optional `standalone/tests/learn_visual_browser.py` is syntax-checked but not executed. Actual pointer/touch, focus return, Arabic RTL layout and 360/390px visual fit require preview confirmation; no claim of device or published-site verification.
- Existing app translations and new static captions/controls are not independently reviewed by native-language humans.

## Complete lesson-step audit
### 1. Prepare and move (4 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | For a first battle, which setup does the manual recommend? | learn03_setup (p. 9); learn03_arena (p. 8); learn03_team (p. 3) |
| 2 | Set up this practice battle: 1 vs 1, two Standard armies, Player 1 starts. Confirm setup. | build_page_05 (p. 5); build_page_06 (p. 6); build_page_07 (p. 7); build_page_08 (p. 8); learn03_setup (p. 9) |
| 3 | Your robot has 1 AP. How far may it move normally? | learn03_movement (p. 12); learn03_solid_obstacles (p. 39) |
| 4 | What can one AP include? | learn03_ap_examples (p. 11); learn03_move_attack (p. 14); learn03_turn (p. 11) |

### 2. Close combat, Push & Ring-Out (6 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Damage or Push (p. 18) | learn03_damage_or_push (p. 18); individual_ring_out (p. 18) |
| 2 | Player 1 is 1–2 squares away in a clear straight line. Tap Attack. | learn03_ranges (p. 13); learn03_attack_die (p. 16); learn03_clear_lines (p. 12) |
| 3 | Hit! Choose damage OR a legal one-square Push on the board, never both. Confirm the result. | learn03_damage_or_push (p. 18); individual_ring_out (p. 18) |
| 4 | Does the defender roll a defence die after a Hit? | learn03_attack_die (p. 16); learn03_combat_results (p. 16) |
| 5 | The enemy stands on the outer edge and your Push would cross the boundary. What happens? | individual_ring_out (p. 18) |
| 6 | Which squares block a legal Push? | learn03_blocked_push (p. 38); learn03_push_restrictions (p. 18); learn03_solid_obstacles (p. 39); learn03_hole (p. 36) |

### 3. Shooting and evasion (4 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Player 1 is three squares away on a clear line. Tap Fire to shoot. | learn03_ranges (p. 13); learn03_shooting_die (p. 16); learn03_clear_lines (p. 12) |
| 2 | Evasion: no damage and neither robot moves because of the Evasion. Confirm. | learn03_shooting_die (p. 16); learn03_combat_results (p. 16) |
| 3 | What is Charge? | learn03_charge (p. 15); learn03_charge_damage (p. 15) |
| 4 | Finish Player 1’s physical actions, then tap End turn and confirm. | learn03_turn (p. 11); learn03_ap_examples (p. 11) |

### 4. Counter and absorption (6 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Roll Attack to practice a Counterattack result. | learn03_attack_die (p. 16); learn03_counter (p. 17) |
| 2 | Player 2 may attack back legally for free. Choose the free counter roll. | learn03_counter (p. 17); learn03_ranges (p. 13) |
| 3 | Now Player 2 is the attacker. Tap Fire for the legal return attack. | learn03_shooting_die (p. 16); learn03_counter (p. 17) |
| 4 | The counter hits. Apply the damage on the board, then confirm. | learn03_counter (p. 17); learn03_combat_results (p. 16) |
| 5 | Roll Attack again to practice Energy Absorption. | learn03_absorption (p. 17); learn03_attack_die (p. 16) |
| 6 | Player 2 has a damaged robot and a living Captain. Choose Repair 1 HP. Collecting power will be taught in level 3. | learn03_absorption (p. 17); build_page_07 (p. 7) |

### 5. Use the four fields (3 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | An ordinary 1 HP attack from an active red Damage Field hits an enemy on an active blue Shield. How much damage? | learn03_shield_damage (p. 21); learn03_four_fields (p. 19) |
| 2 | Which field extends Shooting range from 3 to 5? | learn03_targeting (p. 21); learn03_four_fields (p. 19) |
| 3 | When does an active green Repair Field heal an eligible damaged robot? | learn03_repair (p. 21); learn03_four_fields (p. 19) |

### 6. One shared group roll (11 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Mixed Damage and Push (p. 28) | learn03_group_choices (p. 28); group_ring_out (p. 28) |
| 2 | On the board, line up 2–4 own robots with no gaps, a living Captain and a member on a field. In Group attack choose 2–4 members and legal targets, then confirm. | learn03_formation (p. 22); learn03_group_attack (p. 25) |
| 3 | Tap Attack once for the whole linked group. | learn03_group_attack (p. 25); learn03_attack_die (p. 16) |
| 4 | Apply each member’s damage or legal Push. Combine damage per target and subtract Shield once, then confirm. | learn03_group_choices (p. 28); learn03_group_order (p. 28); group_ring_out (p. 28) |
| 5 | When do the members choose Damage or Push? | learn03_group_choices (p. 28); learn03_group_order (p. 28) |
| 6 | A declared Push becomes illegal because the enemy was just destroyed or the square is now blocked. What happens? | learn03_blocked_push (p. 38); learn03_group_order (p. 28) |
| 7 | Does a red field under one robot double every member’s damage? | learn03_shield_damage (p. 21); learn03_four_fields (p. 19) |
| 8 | Now declare R1 and R2 both targeting Player 2 R1. Confirm the group on the board. | learn03_group_attack (p. 25); learn03_formation (p. 22) |
| 9 | Roll Fire once for the group. The shared Counter result allows each distinct target one initial reply. | learn03_group_counter (p. 26); learn03_shooting_die (p. 16) |
| 10 | Player 2 chooses R1, the robot attacked by both members. | learn03_group_counter (p. 26) |
| 11 | Choose the legal free Counter Charge against original attacker R1. No die and no AP. | learn03_charge (p. 15); learn03_group_counter (p. 26) |

### 7. Group Charge (3 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Declare another legal 2–4 robot group with confirmed targets. | learn03_formation (p. 22); learn03_group_charge (p. 27) |
| 2 | Choose Group Charge (no dice). Only use this when the board requirements are met. | learn03_group_charge (p. 27); learn03_charge (p. 15) |
| 3 | What is the damage per surviving Group charger? | learn03_group_charge (p. 27); learn03_charge_damage (p. 15) |

### 8. Collect your first power (6 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Tap Attack. The practice result is Energy Absorption. | learn03_absorption (p. 17); learn03_attack_die (p. 16) |
| 2 | Player 2 chooses Collect power (free). | learn03_power_collect (p. 29); learn03_absorption (p. 17) |
| 3 | Tap the now available Special Powers die. | learn03_power_die (p. 29) |
| 4 | Player 2 received one Nano Regeneration token. End Player 1’s turn to make Player 2 active. | learn03_nano (p. 32); learn03_turn (p. 11) |
| 5 | Open Energy & upgrades and use Nano Regeneration. Confirm 1 token + 1 AP and eligible damaged robots. | learn03_nano (p. 32) |
| 6 | When may you spend a saved power? | learn03_power_store (p. 29) |

### 9. Captain evolution (7 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Tap Fire to practice another Energy Absorption. | learn03_absorption (p. 17); learn03_shooting_die (p. 16) |
| 2 | Player 2 chooses free collection. | learn03_power_collect (p. 29) |
| 3 | Roll the Power die. Captain Upgrade awards two tokens. | learn03_power_die (p. 29); learn03_upgrade (p. 35) |
| 4 | End Player 1’s turn so Player 2 can upgrade. | learn03_turn (p. 11); learn03_upgrade (p. 35) |
| 5 | Open Energy & upgrades. Spend 2 Upgrade tokens + 1 AP for Advanced. | learn03_upgrade (p. 35); learn03_upgrade_move (p. 35) |
| 6 | For this example the Captain survives the Fire check. Complete Advanced. | learn03_upgrade_move (p. 35); learn03_fire (p. 36) |
| 7 | What is the Upgrade reserve maximum and Elite cost? | learn03_upgrade (p. 35); learn03_power_store (p. 29) |

### 10. Know the five ordinary powers (5 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Which power gives a net gain of one AP this turn? | learn03_turbo (p. 33) |
| 2 | Which power skips the next own turn of all unmarked enemies? | learn03_emp (p. 30) |
| 3 | Which power deals 1 HP to 1–5 different surviving enemies, anywhere? | learn03_laser (p. 31) |
| 4 | Which power teleports a robot or legal linked group, with optional legal attack? | learn03_warp (p. 34) |
| 5 | Your ordinary reserve is full and the die shows an ordinary power. What happens? | learn03_power_store (p. 29); learn03_power_die (p. 29) |

### 11. Hazards and energy drain (3 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | A robot enters Fire or starts an AP activation there. What happens? | learn03_fire (p. 36); learn03_hole (p. 36); learn03_solid_obstacles (p. 39) |
| 2 | A surviving activated robot finishes its AP on Energy Steal Pins. Open Energy & upgrades and remove one token via Pins drain. | learn03_pins (p. 36) |
| 3 | Can movement cross a Black Hole voluntarily? | learn03_hole (p. 36); learn03_hole_routes (p. 37) |

### 12. Losses and end of battle (5 steps)

| Step | Existing prompt | Reference IDs (V1.24 pages) |
|---|---|---|
| 1 | Open Losses and surrender. Mark Player 2’s Captain destroyed, after the physical Captain was removed. | learn03_team (p. 3); learn03_elimination (p. 10) |
| 2 | Your Captain is destroyed while Upgrade tokens are stored. What happens to them? | learn03_upgrade (p. 35); learn03_elimination (p. 10); learn03_nano (p. 32) |
| 3 | When all Player 2 robots are gone (or they surrender), mark Player 2 Eliminated. | learn03_victory (p. 10); learn03_elimination (p. 10) |
| 4 | A player is eliminated. What happens to their tokens and turns? | learn03_power_store (p. 29); learn03_elimination (p. 10) |
| 5 | When do you check victory? | learn03_victory (p. 10); learn03_draw (p. 10) |


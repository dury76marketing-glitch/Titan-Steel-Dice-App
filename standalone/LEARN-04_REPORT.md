# TITAN STEEL — LEARN-04 / V1.10.5
Date: 2026-12-30. Source: titan-steel-roll(20261230-154420).zip (SHA-256 64b3b9eaa8001fee1fe8503d33700712af9e46868114fb76fd73d29dda7f5ace).
Authority: Customer Rulebook V1.24, retained PDF SHA-256 172aab406108c596e24ea5a6fb79af9d128be0c8ff2bfb8365beec5e01f3f1cd, matching existing official illustration registry. No external provider or Base44 credits used.

## Findings and correction
The former 63-step course mixed reading, images, scripted die rolls, manual app controls and questions. Forced images repeated visual material even for questions without a relevant image; simulated rolls delayed knowledge acquisition and forced learners into an Expert-style interface before learning the rules. LEARN-04 replaces the active flow, not the live gameplay engine. Startup offers Game Basics, Learn Mode, Expert Mode, and the rulebook. Game Basics is a ten-point read-through, then learners can start the course. Each lesson explains the applicable rules before 1–6 questions (36 total); answers receive immediate feedback, incorrect answers can be retried, and lessons unlock in sequence. No simulated dice, timers, battle dispatch, artificial rolls, setup, energy or damage control in the learning screens. Keep the 26 prior quizzes and their translated text, options, correct indexes and explanations; add 10 localized true/false checks. The old 37 non-quiz steps are removed from the active experience and their relevant rules explained through 33 concise reading blocks. The old simulation definitions and tests remain archival, not active. All 14 launch locales are static, with Arabic RTL. Original 53 illustration assets are preserved, of which selected original panels are reused (no new art). Original embedded labels remain in English; surrounding localized explanations and captions carry the rules. No build or gameplay changes outside Learn Mode's startup navigation. Former unlocks are preserved via titan-steel-learn-v1, while completion of the new knowledge checks is tracked separately in titan-steel-learn-v2. No saved battle or game settings are migrated.

## Game Basics audit
- **basic-1: Objective**: V1.24 pp. 2, 10; visual none — Command your robot army and eliminate the opposing robots. Use the physical board; the app helps track and resolve battle actions.
- **basic-2: Your army**: V1.24 pp. 3, 4, 7; visual team — Each army has 1 Captain and 4 combat robots. Standard: Captain 5 HP, others 4 HP; Advanced: all 5 HP; Elite: all 6 HP. HP means health points. Track lost HP with physical markers or the digital tracker; remove a robot at 0 HP.
- **basic-3: Battlefield and deployment**: V1.24 pp. 8, 9; visual setup — Start with two Standard armies on Pattern X (16 × 16). In 1 vs 1 choose opposite sides. Randomly choose who starts; each player places all five robots on free legal squares of their own baseline, clockwise, at full HP and with empty reserves. Do not deploy on hazards or obstacles. In 2 vs 2, opposite seats are allies; in free-for-all all four armies are independent.
- **basic-4: Turns and AP**: V1.24 pp. 11; visual none — You normally have 3 Action Points (AP) each turn. Spend 1 AP to move, attack, or do both in either order. Each robot may make only one planned attack per own turn.
- **basic-5: Movement**: V1.24 pp. 12; visual movement — Move up to 3 squares in any of eight directions; you may change direction. Stay inside the board and avoid occupied squares, Black Holes and solid obstacles.
- **basic-6: Close Combat**: V1.24 pp. 13, 18; visual damage_or_push — Attack at range 1–2 on a clear straight line using the Attack Die. On Hit choose damage OR Push one square directly away. A forced step off the edge eliminates the target. Normal base damage is 1 HP (2 for the Elite Captain). Shooting and Charge cannot Push.
- **basic-7: Shooting and Charge**: V1.24 pp. 13, 15; visual ranges — Shoot at range 1–3 on a clear straight line using the Fire Die; active Targeting extends this to 5. Charge starts exactly 3 squares away: move 2 and hit directly without a die.
- **basic-8: Combat outcomes**: V1.24 pp. 16, 17; visual none — Both combat dice have 3 Hit, 1 Counter, 1 Absorption and 1 Evasion faces. Hit ends the exchange; no defence roll. Counter allows a free legal reply; Absorption offers healing, counter, power collection or decline when legal; Evasion ends without damage or movement.
- **basic-9: Fields and powers**: V1.24 pp. 19, 29, 35; visual four_fields — The four Energy Fields boost damage, shield, repair or targeting. Eligible Absorption can collect a power. Spend 1 AP plus the required tokens to activate a power, at most one per turn. A living Captain may evolve.
- **basic-10: Victory and draws**: V1.24 pp. 10, 28; visual none — Eliminate every opposing robot after committed exchanges finish. Losing only a Captain is not defeat. Draw after 10 consecutive rounds without actual HP loss, 40 completed rounds, unanimous agreement or no survivors.

## Lesson audit and every former step

### 1. Prepare and move
Reading: start (pp. 2, 3, 9; setup); edition (pp. 4, 40, 41, 42; text only); ap (pp. 11, 29; text only); move (pp. 11, 12; movement); damage (pp. 7, 36; text only).

- Former step 1 (quiz): For a first battle, which setup does the manual recommend? — Retained question; no illustration.
- Former step 2 (action): Set up this practice battle: 1 vs 1, two Standard armies, Player 1 starts. Confirm setup. — Replaced by reading: start, edition, ap, move, damage; no simulation.
- Former step 3 (quiz): Your robot has 1 AP. How far may it move normally? — Retained question; official movement.
- Former step 4 (quiz): What can one AP include? — Retained question; no illustration.
- New question: Each army begins with one Captain and four combat robots. — text only; correct: True.
- New question: You may deploy on any empty square in the middle of the board. — text only; correct: False.
- New question: You normally begin each own turn with 3 AP. — text only; correct: True.

### 2. Close combat, Push & Ring-Out
Reading: hit (pp. 13, 16, 18, 19; text only); push (pp. 18, 28, 38; damage_or_push); ringout (pp. 8, 12, 18, 38, 43; text only).

- Former step 1 (figure): Damage or Push (p. 18) — Replaced by reading: hit, push, ringout; no simulation.
- Former step 2 (action): Player 1 is 1–2 squares away in a clear straight line. Tap Attack. — Replaced by reading: hit, push, ringout; no simulation.
- Former step 3 (action): Hit! Choose damage OR a legal one-square Push on the board, never both. Confirm the result. — Replaced by reading: hit, push, ringout; no simulation.
- Former step 4 (quiz): Does the defender roll a defence die after a Hit? — Retained question; no illustration.
- Former step 5 (quiz): The enemy stands on the outer edge and your Push would cross the boundary. What happens? — Retained question; official individual_ring_out.
- Former step 6 (quiz): Which squares block a legal Push? — Retained question; official blocked_push.
- New question: A Close Combat Hit always requires both damage and Push. — text only; correct: False.

### 3. Shooting and evasion
Reading: dice (pp. 13, 15, 16, 29; ranges); charge (pp. 13, 15, 37; text only); evade (pp. 16; text only).

- Former step 1 (action): Player 1 is three squares away on a clear line. Tap Fire to shoot. — Replaced by reading: dice, charge, evade; no simulation.
- Former step 2 (action): Evasion: no damage and neither robot moves because of the Evasion. Confirm. — Replaced by reading: dice, charge, evade; no simulation.
- Former step 3 (quiz): What is Charge? — Retained question; official charge.
- Former step 4 (action): Finish Player 1’s physical actions, then tap End turn and confirm. — Replaced by reading: dice, charge, evade; no simulation.
- New question: Evasion moves the defender to another square. — text only; correct: False.

### 4. Counter and absorption
Reading: counter (pp. 15, 17, 18, 25, 26; counter); absorb (pp. 16, 17, 25, 29; absorption).

- Former step 1 (action): Roll Attack to practice a Counterattack result. — Replaced by reading: counter, absorb; no simulation.
- Former step 2 (action): Player 2 may attack back legally for free. Choose the free counter roll. — Replaced by reading: counter, absorb; no simulation.
- Former step 3 (action): Now Player 2 is the attacker. Tap Fire for the legal return attack. — Replaced by reading: counter, absorb; no simulation.
- Former step 4 (action): The counter hits. Apply the damage on the board, then confirm. — Replaced by reading: counter, absorb; no simulation.
- Former step 5 (action): Roll Attack again to practice Energy Absorption. — Replaced by reading: counter, absorb; no simulation.
- Former step 6 (action): Player 2 has a damaged robot and a living Captain. Choose Repair 1 HP. Collecting power will be taught in level 3. — Replaced by reading: counter, absorb; no simulation.
- New question: A legal individual counterattack costs 0 AP. — text only; correct: True.
- New question: Energy Absorption always forces you to collect a power. — text only; correct: False.

### 5. Use the four fields
Reading: fields (pp. 19, 20, 21; four_fields); fieldtime (pp. 20, 21, 30; text only).

- Former step 1 (quiz): An ordinary 1 HP attack from an active red Damage Field hits an enemy on an active blue Shield. How much damage? — Retained question; no illustration.
- Former step 2 (quiz): Which field extends Shooting range from 3 to 5? — Retained question; official targeting.
- Former step 3 (quiz): When does an active green Repair Field heal an eligible damaged robot? — Retained question; official repair.

### 6. One shared group roll
Reading: link (pp. 22, 23, 24; formation); captain-link (pp. 22; text only); group (pp. 25, 26, 28, 43; group_ring_out).

- Former step 1 (figure): Mixed Damage and Push (p. 28) — Replaced by reading: link, captain-link, group; no simulation.
- Former step 2 (action): On the board, line up 2–4 own robots with no gaps, a living Captain and a member on a field. In Group attack choose 2–4 members and legal targets, then confirm. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 3 (action): Tap Attack once for the whole linked group. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 4 (action): Apply each member’s damage or legal Push. Combine damage per target and subtract Shield once, then confirm. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 5 (quiz): When do the members choose Damage or Push? — Retained question; official group_order.
- Former step 6 (quiz): A declared Push becomes illegal because the enemy was just destroyed or the square is now blocked. What happens? — Retained question; no illustration.
- Former step 7 (quiz): Does a red field under one robot double every member’s damage? — Retained question; no illustration.
- Former step 8 (action): Now declare R1 and R2 both targeting Player 2 R1. Confirm the group on the board. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 9 (action): Roll Fire once for the group. The shared Counter result allows each distinct target one initial reply. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 10 (action): Player 2 chooses R1, the robot attacked by both members. — Replaced by reading: link, captain-link, group; no simulation.
- Former step 11 (action): Choose the legal free Counter Charge against original attacker R1. No die and no AP. — Replaced by reading: link, captain-link, group; no simulation.
- New question: A living Captain must be present in the army for an Energy Link; the Captain need not join the line. — text only; correct: True.

### 7. Group Charge
Reading: groupcharge (pp. 27, 37; group_charge).

- Former step 1 (action): Declare another legal 2–4 robot group with confirmed targets. — Replaced by reading: groupcharge; no simulation.
- Former step 2 (action): Choose Group Charge (no dice). Only use this when the board requirements are met. — Replaced by reading: groupcharge; no simulation.
- Former step 3 (quiz): What is the damage per surviving Group charger? — Retained question; no illustration.

### 8. Collect your first power
Reading: power (pp. 17, 25, 29; text only); storage (pp. 4, 29, 35; power_store); nano (pp. 29, 32; text only).

- Former step 1 (action): Tap Attack. The practice result is Energy Absorption. — Replaced by reading: power, storage, nano; no simulation.
- Former step 2 (action): Player 2 chooses Collect power (free). — Replaced by reading: power, storage, nano; no simulation.
- Former step 3 (action): Tap the now available Special Powers die. — Replaced by reading: power, storage, nano; no simulation.
- Former step 4 (action): Player 2 received one Nano Regeneration token. End Player 1’s turn to make Player 2 active. — Replaced by reading: power, storage, nano; no simulation.
- Former step 5 (action): Open Energy & upgrades and use Nano Regeneration. Confirm 1 token + 1 AP and eligible damaged robots. — Replaced by reading: power, storage, nano; no simulation.
- Former step 6 (quiz): When may you spend a saved power? — Retained question; no illustration.

### 9. Captain evolution
Reading: upgrade (pp. 29, 35; upgrade).

- Former step 1 (action): Tap Fire to practice another Energy Absorption. — Replaced by reading: upgrade; no simulation.
- Former step 2 (action): Player 2 chooses free collection. — Replaced by reading: upgrade; no simulation.
- Former step 3 (action): Roll the Power die. Captain Upgrade awards two tokens. — Replaced by reading: upgrade; no simulation.
- Former step 4 (action): End Player 1’s turn so Player 2 can upgrade. — Replaced by reading: upgrade; no simulation.
- Former step 5 (action): Open Energy & upgrades. Spend 2 Upgrade tokens + 1 AP for Advanced. — Replaced by reading: upgrade; no simulation.
- Former step 6 (action): For this example the Captain survives the Fire check. Complete Advanced. — Replaced by reading: upgrade; no simulation.
- Former step 7 (quiz): What is the Upgrade reserve maximum and Elite cost? — Retained question; official upgrade.

### 10. Know the five ordinary powers
Reading: turbo (pp. 29, 33; text only); emp (pp. 29, 30; text only); laser (pp. 29, 31; text only); warp (pp. 29, 34, 37; text only); nano (pp. 29, 32; text only).

- Former step 1 (quiz): Which power gives a net gain of one AP this turn? — Retained question; no illustration.
- Former step 2 (quiz): Which power skips the next own turn of all unmarked enemies? — Retained question; no illustration.
- Former step 3 (quiz): Which power deals 1 HP to 1–5 different surviving enemies, anywhere? — Retained question; no illustration.
- Former step 4 (quiz): Which power teleports a robot or legal linked group, with optional legal attack? — Retained question; no illustration.
- Former step 5 (quiz): Your ordinary reserve is full and the die shows an ordinary power. What happens? — Retained question; no illustration.
- New question: Nano Regeneration can heal living robots even after Captain loss. — text only; correct: True.

### 11. Hazards and energy drain
Reading: terrain (pp. 36, 37, 38; text only); obstacles (pp. 12, 37, 39; text only).

- Former step 1 (quiz): A robot enters Fire or starts an AP activation there. What happens? — Retained question; official fire.
- Former step 2 (action): A surviving activated robot finishes its AP on Energy Steal Pins. Open Energy & upgrades and remove one token via Pins drain. — Replaced by reading: terrain, obstacles; no simulation.
- Former step 3 (quiz): Can movement cross a Black Hole voluntarily? — Retained question; official hole.
- New question: Passing over Energy Steal Pins without ending the AP there drains a token. — text only; correct: False.

### 12. Losses and end of battle
Reading: captainlost (pp. 3, 7, 10, 26, 29, 32, 34; text only); eliminate (pp. 3, 10, 28; text only); win (pp. 10, 28; text only).

- Former step 1 (action): Open Losses and surrender. Mark Player 2’s Captain destroyed, after the physical Captain was removed. — Replaced by reading: captainlost, eliminate, win; no simulation.
- Former step 2 (quiz): Your Captain is destroyed while Upgrade tokens are stored. What happens to them? — Retained question; no illustration.
- Former step 3 (action): When all Player 2 robots are gone (or they surrender), mark Player 2 Eliminated. — Replaced by reading: captainlost, eliminate, win; no simulation.
- Former step 4 (quiz): A player is eliminated. What happens to their tokens and turns? — Retained question; no illustration.
- Former step 5 (quiz): When do you check victory? — Retained question; no illustration.

## Visual relevance policy
Six introductory panels, twelve explanatory-block panels and ten question panels; all reference the original V1.24 rulebook. Each block/question has at most one illustration; 26 of 36 questions are text-only. No gallery, unrelated map printing/folding/display assets, decorative images, or forced cross-topic references. The group charge image is only shown on its explanatory formation/charge block, not the damage quiz. The group-order image supports declaration order, not a red field quiz. The Fire illustration is only on the Fire question. The victory timing question remains text-only. The existing native dialog supports enlargement, actual size, fit, Close and Escape.

## Verification
386 automated tests; 25 Expert/setup rendered checks; 883 legacy visual/asset checks; 1,709 new rendered checks (startup plus 14 locales × home, basics, 12 lesson reading screens, 36 questions with initial/wrong/correct states); ESLint 0 errors; standalone and Base44 production builds pass. Actual browser execution is not claimed: /usr/bin/chromium exists only as a wrapper; /usr/lib/chromium/chromium is missing. Updated Playwright acceptance scripts are supplied for mobile visual checks at 360/390px and the complete 36-question journey including battle isolation. No real-device or live-site verification, and no independent native-language review. AI-authored new copy and existing reviewed local content are structurally verified. No publish, migration or deployment.

# Scrap Rush

A single-player Windows arena shooter. Survive 12 rounds across six arenas, dodge airborne drones and lunging hounds, and choose one upgrade between rounds. Each class carries two guns with a shared three-wave resupply schedule.

[Download the latest Windows build](https://github.com/mcharipar/ScrapRush/releases/latest). Run ScrapRush.exe on 64-bit Windows with Microsoft Edge installed. The game hosts its UI on a temporary local loopback address. Saves, controller preferences, and the top ten scores stay in %LOCALAPPDATA%\SiegeScrapRush.

![The Foreman and the ARC-9 in a staged gameplay preview](docs/foreman.png)

## Career and Endless

Choose Campaign for 12 rounds or Endless for repeated tours of all six districts. Each mode has its own checkpoint. Starting over replaces the save for that mode when you pick a class. Older campaign saves load automatically. Both modes share the top ten scores.

Open Career to see ten local achievements and your rank. Earn 10 XP per kill, an additional 250 per boss, 100 per completed round and 15 per perfect reload. Rank unlocks optional classes, alternate weapons and new upgrades. You keep the original loadouts.

### Rank rewards

| Rank | XP | Unlock |
| --- | ---: | --- |
| 2 | 400 | Rivet replaces the ARC-9 with a heavy bolt that penetrates three targets. |
| 3 | 1,600 | Vanguard gets armor and a projectile-clearing dash. Capacitor clears projectiles on perfect reloads. |
| 4 | 3,600 | Tesla replaces the WASP with a gun that arcs to a second nearby target. |
| 5 | 6,400 | Saboteur starts with shock pulses and frost rounds. Field Medic heals on dash. |
| 6 | 10,000 | Airstrike doubles airborne shot damage. |

### Choosing a loadout

1. Pick one of six classes. Locked classes show their required rank. The XP bar shows progress toward your next level.
2. Choose a primary, then a secondary. Each class has three compatible weapon families. Cards show base damage, approximate rounds per minute before reloading and first-round ammo including the magazine. Rivet shares a slot with ARC-9. Tesla shares a slot with WASP. Choosing the other weapon in a shared slot replaces your primary.
3. Review the loadout, then press confirm again to deploy. Back lets you change the secondary, remove the primary or return to class selection.

Navigate with the D-pad or left stick and follow the displayed select and back buttons. Keyboard controls are arrows or WASD, Enter and Escape. Each run saves its own weapons. Vanguard and Saboteur have individual portraits, voices and dialogue histories. Career upgrades enter the draft after odd rounds.

All six weapon cards include side-view pixel art. Rivet fires with a pneumatic slam, a heavy kick and a bolt-return tap. Tesla has an electrical snap and a short high-frequency pulse. Direct DualSense output adds distinct adaptive trigger profiles. XInput devices use standard rumble.

![Gunner weapon selection](docs/weapons.png)

![Class selection at rank six](docs/classes.png)

### Districts

Each district lasts two rounds. Its boss arrives in wave three of the second round. Decks retain a district-specific route, with seeded mirroring, size variations and randomized cover. Existing checkpoints retain the saved geometry until the next round.

| District | Route | Elite | Boss |
| --- | --- | --- | --- |
| Slag City | Twin rail lanes | Pit bull | Scrapjack telegraphs a charge. Sidestep to punish the recovery. |
| Hellfire Works | Furnace ring | Furnace guard | The Foreman marks mortar strikes. |
| Cold Storage | Parallel freezer aisles | Cryo medic | Whiteout fires a low fan of projectiles. Jump the volley. |
| The Boneyard | Split ravine | Ravager | Bone Press sends out ground shockwaves. |
| Vice Heights | Diagonal skyline stairs | Phantom | The Broker blinks to a flank before firing. |
| Last Exit | Central interchange | Interceptor | The Director combines mortars and shockwaves. |

Once their armor breaks, the Foreman fires radial salvos, Bone Press chains shockwaves and the Director launches a rotating spiral. Jump or move between the shots. In Endless, the boss cycle repeats every 12 rounds. When upgrades run out, a heal remains available.

Each of the six classes also has 20 independent combat taunts. Recent lines are tracked by class across saves. The game contains strong language.

## Black Box replay

Dispatch calls you **Rook** over the radio. The game includes 36 in-combat radio quips, nine cause-specific death calls and ten shuffled fallback jokes, all AI-voiced and subtitled. Your leaderboard name is separate. Three-kill streaks rotate through seven lines, including the two interns. Each class has ten voiced replies to Dispatch covering that joke, streaks, injuries and expensive damage, plus reloads, empty magazines, slides, grenades and sniper locks. High detail adds bloom and a sharper final image. Choose Fast in Settings for lower GPU load. Five- and ten-kill streaks each have three. Dispatch also reacts to missed reloads, sniper locks and teleports, fuel explosions, core hits and medic kills. Boss calls take priority.

On death, watch the last three seconds of your run with a slow-motion finish. The replay stays in memory and is discarded when the decision screen appears. Press Enter or the controller confirm button to skip. Release the button before confirming a choice.

- **Continue** unlocks at 5,000 points and can be used once per run, even across saves. It restarts the current round at wave one with the same class and upgrades. Health, kills and points return to their round-start values. Older saves without a round-start record restart with full health and zero points and kills if you retry that round.
- **End Run** keeps the final score and opens name entry if you made the top ten.

## Grenade launcher and snipers

Every class carries one grenade per round, shared across all three waves. Press **Square** on DualSense, **X** on Xbox, **Y** on Switch or **G** on keyboard. Aim slightly above a distant cluster. The grenade arcs and explodes on impact with a 7 m blast radius. It can ignite fuel crates.

Snipers can teleport a short distance between shots. A violet ring shows the landing spot. They cannot blink during their laser lock.

The soundtrack shuffles Metalmania and ten original AI-generated metal tracks (Foundry, Redline, Slag, Arc, Riot, Kiln, Razor, Orbit, Press and Sprint). The mixer adapts to combat intensity, keeps the playlist moving through menus, and overlaps songs for three seconds and lowers music under Dispatch. The opening track changes between launches.

## Fuel crates and walker attacks

Shoot red crates with glowing crosses to detonate their fuel once per round. The frame remains solid. Robots within 7 m take 12 damage. Keep at least 5 m away to avoid taking 14 damage yourself.

Round 4 brings the tracked Foreman with twin elevating cannons at Hellfire Works. Move out of the marked mortar strike before impact. In round 8, the four-legged Bone Press braces its hydraulic legs and sends expanding cyan shockwaves across the Boneyard. Jump or dash over them. In round 12, the hovering Director unfolds its wings and combines both attacks with a five-shot fan at Last Exit. After rounds 4 and 8, one of the three upgrade choices is legendary. Storm Step clears nearby shots on dash, Reclaimer heals every third chained kill, and Executioner boosts direct damage against targets below half health.

## Armor and weapon evolutions

Troopers and walkers shed their chest plates at 60% health. Aim for the cyan core for double damage. Watch for troopers circling to flank you while another closes in.

Pick both upgrades for a weapon during a run to unlock its evolution automatically.

| Weapon | Upgrades | Evolution |
|---|---|---|
| ARC-9 | Triad + Gyro mount | Chain Reaction arcs from the final burst hit to another visible robot within 8 m for 4 damage. |
| Breach | Flechettes + Full choke | Piledriver interrupts targets for 0.65 seconds. Walkers resist it. |
| Wasp | Slipstream + Stinger | Recycler loads up to 6 rounds from reserve on a direct kill. |
| Lance | Shockwave + Sabot | Null Field destroys hostile projectiles within 7 m of each robot hit. |

## Controls

Choose **Fullscreen** from the title or pause menu. Select **Windowed** to switch back. F11 is the keyboard fallback.

| Action | Keyboard and mouse | DualSense | Xbox | Switch |
|---|---|---|---|---|
| Move / look | WASD / mouse | Sticks | Sticks | Sticks |
| Fire / aim | Left / right click | R2 / L2 | RT / LT | ZR / ZL |
| Dash / slide | Space twice to slide | Cross | A | B |
| Jump / double jump | E | Circle | B | A |
| Reload | R | R1 | RB | R |
| Swap weapon | 1 or 2 | Triangle or L1 | Y or LB | X or L |
| Quickturn | Q | R3 | RS | RS |
| Pause | Esc | Options | Menu | + |

Press reload again in the gold window for bonus damage. Hold the confirm button to buy an upgrade. Settings includes controller labels, face-button swapping and a damage rumble test. Rumble requires a compatible controller mode. For an 8BitDo Pro 2, try X mode on Windows and select 8BitDo labels if necessary.

## Build and test

From the repository root, run .\build.ps1 in PowerShell. The build uses the .NET Framework 4.x 64-bit C# compiler included with Windows and writes dist\ScrapRush.exe. All runtime files are embedded.

Open dist\check.html in a separate browser test profile with WebGL enabled. The title should read PASS 96 after the smoke tests. The tests use browser storage in that profile. The hashes #0 through #3 select controller and menu previews.

Edit src/game.js for gameplay and src/index.html for the UI. The native folder contains the Windows server, controller integrations and audio mixer. The build embeds the audio files and replaces the game script placeholder. Generated builds and player data are excluded from Git.

## Third-party credits

- [Metalmania by Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1700023), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Edited for looping, resampling and adaptive mixing.
- Firearm recordings from the Free Firearm Sound Library via [FPS Asset Kit](https://github.com/petroulacl/fps-asset-kit). Trimmed and resampled for the game.
- [SDL 3.4.22](https://github.com/libsdl-org/SDL/releases/tag/release-3.4.22) for Windows controller support. See [SDL license](controllerlib/LICENSE.txt).

# Space Protector: Requirements

Dec 8, 2026 · @Stephen Shalliker

## 1. Purpose and Scope

Space Protector is the second ShalliGames game, after Space Shards. It is a mashup of Planetoid, Acornsoft's BBC Micro game of 1982, and the arcade classic Defender. The player flies a ship over a planet, shoots invaders and protects the men on the ground from abduction.

The game follows the ShalliGames design principles:

- Honour the heritage, but do not be ruled by it.
- Enhance a classic idea with a modern twist that would have been too hard to do at the time.
- The player has agency at all times.
- Keep it simple and intuitive.

Version 1 covers:

- the full game loop, with five invader types, the men and the planet
- two flight models and two key layouts, chosen independently
- the shell: splash screen, menu, attract mode, high scores, options, controls and credits
- a metagame with a store, achievements and money to earn
- an enemy test mode, kept out of the published game

The game is developed and tested in the desktop browser until it is ready to publish. The phone version is started only after that. Space Protector is more challenging than Space Shards, so more of the design is fixed here before any code is written.

## 2. Heritage and Changes

The classic game loop is kept, and each change is recorded in the table below. Planetoid was first released by Acornsoft as Defender, then withdrawn for legal reasons and renamed. Space Protector uses its own name, models and sounds, and copies no assets from either game.

| Element | Planetoid and Defender | Space Protector |
| --- | --- | --- |
| Graphics | Bitmap sprites, 4:3 screen | Low-poly 3D models moving in a 2D plane, 16:9 screen with a small frame |
| Ground | A single jagged red line | Two or three rows of 3D mountains with parallax scrolling and an angled light |
| Background | Plain black | A starfield, as in Space Shards |
| World | Several screens wide, wrapping round | Five screens wide, wrapping round. The join is never seen |
| Camera | Planetoid: ship 25% in, sweeping across on reverse. Defender: ship near the back edge | Both offered, through the two flight models |
| Controls | Planetoid and Defender schemes differ | Two key layouts and two flight models, chosen independently |
| The ship | A flat sprite | A plane-like 3D ship that banks when climbing and diving, fires jets when thrusting and makes a quick banked turn to reverse |
| Laser | A long streak across the screen | Kept. Lethal only as it fires, with a harmless glowing afterglow that lights the scene |
| Smart bombs | Three, one more every 10,000 points | Three, one more each biome, up to 6. Kept, with a visible shockwave |
| Hyperspace | A random jump | Left out. The smart bomb is the escape |
| Men | Stand on the ridge line | Drop in at the start of a level and stand in front of the mountains |
| Rescues | Caught men are carried and set down | Caught men hang from a cable under the ship, and let go when it flies down to the ground |
| Last man lost | The planet explodes and play moves to open space | The planet stays, but its mountains are shattered and burning |
| Planet restored | Every fifth wave | Kept |
| Invaders | Lander, mutant, pod and swarmer, bomber, baiter | Kept, with the swarm flying as a boids flock |
| Missiles | Fired at the player | Fired in alternating crosses. Close to the ship, they curve in with a burst of engine |
| Metagame | None | A store, achievements and money to earn |

The reference screenshots below show Planetoid on the BBC Micro, followed by Defender on Atari home computers. They are kept for reference only.

&#91;image: Planetoid on the BBC Micro: radar above a blue line, red mountain line, green invaders\]

&#91;image: Planetoid: the laser streak and an invader carrying a man\]

&#91;image: Planetoid: the ship sits a third of the way in, with space ahead\]

&#91;image: Defender style: framed radar with terrain, lives and smart bombs to its left\]

&#91;image: Defender on Atari: radar brackets mark the part of the world on screen\]

## 3. Screen and Layout

The screen is 16:9 with a small frame. There is no room for a cabinet frame with side lettering, as in Space Shards, because the play area needs the width. The side bars with lettering return in the phone version only.

### 3.1 Screen Areas

The frame is styled like the cockpit of a 1980s aircraft. The radar and the main screen are separate windows, set into a retro instrument panel. The important data is laid over the screens, like a head-up display.

- **Instrument panel.** A slim, slightly retro panel frames the whole screen. It has bevelled edges, as if the screens are set into it, in the ShalliGames purple.
- **Radar window.** A full-width window at the top shows the whole five-screen world, not only the player's view. Each object type has its own coloured dot, and the player's ship is white. The terrain outline runs along its bottom, with a small picture of each district: the same scene as on the main screen, not a symbol. A lander taking a man has a flashing ring round its dot, to draw the eye. Brackets mark the part of the world on screen.
- **Main window.** The play area, set into the panel below the radar.
- **Overlaid data.** The score and high score are laid over the windows in the low-poly letters, not given a band of their own. Lives show as a row of small 3D ships, and smart bombs as a row of small 3D bombs.

The phone version adds side bars with lettering.

The [mockups](https://claude.ai/artifact/GbbB263UZyS7GmvPGKnqJ9) test three directions: the 80s cockpit, 1980s modern (the future as the 1980s imagined it) and a modern game look. The chosen one is recorded here.

### 3.2 Layers

The play area is drawn in layers, from back to front:

1. A starfield, as in Space Shards.
2. Two or three rows of 3D mountains, each scrolling at its own speed for parallax. The rows are lit by an angled light source.
3. The ground, in front of the mountains, where the men stand.
4. The play plane, which holds the ship, invaders, missiles, the laser and falling men.
5. Effects, such as explosions and the smart bomb shockwave.

All objects are 3D models moving in a 2D plane. Each mountain row loops seamlessly at its own speed.

### 3.3 The World

The world is five screens wide and wraps round. Five screens, not six, lets the radar show the whole world at the same scale as the play area, in a console below the view. The join is never seen. Objects near the join are drawn correctly on both sides, so nothing pops in or out.

### 3.4 The Camera

The ship always stays in view. The camera behaviour is set by the flight model, which the player chooses.

- **Planetoid camera.** At cruising speed, the ship sits about 25% of the way in from the back edge, facing the open screen. As speed rises, it moves forward on screen, up to the middle at top speed. On reverse, the whole view sweeps across, so the ship ends 25% in from the other side.
- **Classic camera.** The view scrolls when the ship gets near the edge of the screen.

The Planetoid camera always shows more ahead than behind, which is what made the BBC version play better.

## 4. Look and Feel

Space Protector must feel like a ShalliGames game. It shares the Space Shards look, so the two games read as a branded family. The look is clean, smooth and low poly, with no pixel art.

### 4.1 Family Rules

- **Letters.** All text uses the ShalliGames letters from Space Shards. They are chunky, blocky capitals with cut corners, built as low-poly 3D objects with a bevelled edge. The faces are gold and the sides dark amber.
- **Colours.** Gold and purple stay as the family colours.
- **Mesh approach.** Models are built with the Space Shards mesh approach, so each shape can be unique.
- **Score effects.** Scores roll up on number wheels, as in Space Shards. The high score rolls up alongside once it is beaten.
- **Menus and transitions.** These follow the Space Shards style.

### 4.2 Suggested Colours

The palette below keeps the Space Shards colours and adds a few of Space Protector's own. The new colours nod to Planetoid: its blue divider line, green invaders, magenta ship and red ground.

| Use | Colour | Hex | From |
| --- | --- | --- | --- |
| Letters, face | Gold | #FFC21F | Space Shards |
| Letters, sides and bevel | Dark amber | #7A2E0C | Space Shards |
| Letters, unselected | Dim amber | #8F5D10 | Space Shards |
| Panel, top | Deep purple | #2A0F4A | Space Shards frame |
| Panel, bottom | Midnight blue | #0A0B2E | Space Shards frame |
| Panel bevel highlight | Lilac | #8F78C4 | Space Shards frame |
| Radar divider, brackets and scan line | Phosphor cyan | #5FE8FF | Space Shards saucer dome |
| Ship hull | Pale steel | #D6DBE6 | Space Shards ship |
| Ship stripe | Hot magenta | #FF4FA8 | New, after Planetoid's ship |
| Jets and engine glow | Flame orange | #FF8A2A | Space Shards ship |
| Laser afterglow | Warm gold | #FFD24A | Space Shards |
| Landers | Lime green | #7CFF6B | New, after Planetoid's invaders |
| Mutants | Violet | #B45CFF | New |
| Men | Cream | #FFE08A | Space Shards |
| Near mountains | Rust | #9A5233 | Space Shards iron rock |
| Middle mountains | Dusk violet | #55477A | Space Shards frame rocks |
| Far mountains | Deep plum | #2C1B3C | Space Shards |

The mountain rows darken and turn bluer with distance, so the parallax reads as depth. The angled light catches the near peaks in warm orange. When the planet is shattered, the rows shift to burning reds.

### 4.3 Suggested Letters

- **In the game.** The ShalliGames letters are kept for every piece of text. They are the strongest family mark.
- **Cockpit labels.** Small labels on the panel, such as RADAR or SMART, use the same letters at a small size, in dim amber, like printed panel markings.
- **Outside the game.** For the itch.io page and documents, Chakra Petch is suggested. It is a free web font with cut corners, close in spirit to the ShalliGames letters.

The final colours are tuning values, confirmed by play-testing.

## 5. Ship and Controls

The ship is the hero model of the game, so it gets the most detail and polish. It is plane-like, as in Planetoid, but built as a proper 3D model.

### 5.1 The Ship

- **Banking.** The ship rolls slightly one way when climbing and the other way when diving. The bank eases back to level when the ship stops climbing or diving.
- **Jets.** The jets fire when the ship accelerates. The flames grow and brighten with thrust, with a glow behind at full speed.
- **Reverse.** The ship makes a quick turn with a bank as it swings round to face the other way. There is no barrel roll: it was tried and taken out. The camera sweep happens at the same time, so the turn costs no extra time.
- **Changing your mind.** Reversing again mid-turn is allowed. The ship turns back from wherever it is.
- **Control during the turn.** The ship can fire and move during the turn, so the player is never held up.
- **Lighting.** The ship is lit by the same angled light as the mountains, so it sits in the same world.
- **Level start.** The ship flies in at the start of each level.

### 5.2 Flight Models

The player chooses a flight model and a key layout separately, giving four combinations.

| Flight model | Movement | Camera |
| --- | --- | --- |
| Planetoid | The ship always drifts forward slowly. Thrust builds speed gradually, up to quite fast | Ship 25% in, moving towards the middle with speed, sweeping across on reverse |
| Classic | No drift. The ship moves only under thrust | The view scrolls when the ship nears the screen edge |

### 5.3 Key Layouts

| Action | Planetoid keys | Arrow keys |
| --- | --- | --- |
| Up | A | Up arrow, or A |
| Down | Z | Down arrow, or Z |
| Left | Comma, or Left arrow | Left arrow |
| Right | Full stop, or Right arrow | Right arrow |
| Thrust | Shift | Hold the direction key |
| Reverse | Space | Press the opposite direction key |
| Fire | Return | Space |
| Smart bomb | Tab | Tab |
| Pause | Escape | Escape |

With the arrow keys, Left and Right thrust in that direction, and the ship turns to face it. So one key press reverses, with no separate reverse key. Tab is the smart bomb in both layouts, so it is always in the same place.

Each layout also takes the other's keys for moving: A and Z climb and dive with the arrow keys, and the Left and Right arrows turn the ship with the Planetoid keys. In the Planetoid layout they turn the ship but do not thrust.

All input goes through one input layer, as in Space Shards. The game asks about actions, such as thrust, never about keys. This keeps the phone version possible later.

## 6. Laser and Smart Bombs

### 6.1 The Laser

The laser is all-powerful and fires forwards only. It is the Planetoid laser, a long streak across the screen, made modern with light.

- **Lethal flash.** The laser is deadly only at the moment it fires. It kills everything along its length, including a man being carried or falling.
- **Afterglow.** The beam leaves an afterglow that fades. The afterglow does no damage, so a lingering beam cannot be swept through enemies.
- **Light.** The beam and its afterglow light up the mountains and invaders as they pass.
- **Range.** The laser has a set range. The range is a tuning value, so the metagame can lengthen it.

A rescue therefore needs care: a level shot at an invader also kills the man it carries.

### 6.2 Smart Bombs

- **Effect.** A smart bomb destroys every invader in the main window. Invaders elsewhere in the world, seen only on the radar, are untouched.
- **Men.** Smart bombs never harm men.
- **Supply.** The player starts with three. One more is given each time the biome changes, every 3 levels, up to 6. Unused smart bombs carry over to the next ship, and are not topped up when a ship is lost.
- **Look.** A shockwave ripples out across the screen, with a matching pulse across the radar. Every invader on screen breaks apart in 3D at once.
- **Hyperspace.** There is no hyperspace. The smart bomb is the escape.

The metagame may add further ways to earn smart bombs.

## 7. Men and the Planet

The men are what the player protects. Losing them changes the game, so their rules are set out in full.

### 7.1 The Men

- **Arrival.** At the start of every level, the surviving men parachute in while the READY or LEVEL message shows.
- **Carry-over.** The men who survive a level carry on to the next. Numbers fall over time until the planet is restored.
- **Abduction.** A lander that passes over a man starts an abduction, if the limit allows. A beam shines down, the lander moves slowly straight down to him, grabs him and floats slowly straight up. The man never runs: he points, fires a harmless little gun, then cowers.
- **How many at once.** 2 men at levels 1 to 3, 3 at levels 4 to 6, and 4 from level 7.
- **Saving a man.** The player must shoot the invader before it finishes climbing. If it gets away, the man dies and the invader becomes a mutant.
- **Falling.** A man dropped from too high dies when he hits the ground.
- **Catching.** The player can catch a falling man by flying into him. He hangs from a short cable under the ship, and each man caught after him holds on a little further forward.
- **Setting down.** When the ship flies down to the ground, the men let go one at a time. Each lands at least 5% of the screen width from any man on the ground, and celebrates.
- **Friendly fire.** A falling man, or a man being carried, dies if he is shot.

Every rescue is a choice between risk and reward.

### 7.2 When the Last Man Dies

- **Mutants.** Every invader becomes a mutant. The game carries on. It is not game over.
- **The planet.** The planet stays, but its mountain meshes are broken. Peaks are shattered, chunks are missing, and cracks and craters run across the slopes.
- **The light.** The lighting turns to a red, burning glow, with smoke drifting up, so the change reads at a glance.
- **The radar.** The terrain outline in the radar shows the damage too.

The world keeps its shape, so the camera, parallax and ground carry on unchanged.

### 7.3 Restoring the Planet

The planet and all ten men are restored every fifth level, as in Defender. The mountains rebuild from their damaged state, and the men drop in again.

Sending reinforcements may later become part of the metagame. This would put restoring the planet in the player's hands.

## 8. Invaders

There are five invader types, all low-poly 3D models. Each has its own colour on the radar, so the player can read the world at a glance.

| Invader | Behaviour | Threat |
| --- | --- | --- |
| Lander | Looks a bit like a classic Space Invader. Swirls as it moves, and abducts men | Fires missiles. Becomes a mutant if an abduction succeeds |
| Mutant | Fast and very dangerous: violet with a red ring. Flies at 600 and moves erratically, heading straight for the ship to ram it | Does not fire missiles. Every invader becomes one when the last man dies |
| Egg | Large and slow. Shooting it releases a swarm | The swarm |
| Swarm | Small, fast invaders that flock like birds towards the ship | Collision. Their momentum makes them overshoot, so a skilled player can dodge them |
| Bomber | Moves in a small flock and leaves a trail of bombs | The bombs hang as hazards to fly round or shoot |
| Baiter | Appears when the player takes too long over a level. Fast, flat and hard to hit | Hunts the ship until the level ends |

### 8.1 The Swarm and the Flock

The swarm flies with the boids algorithm, as used in Boiders, weighted towards the ship as its target. The bombers use the same component with gentler weights and no pull towards the ship, so they drift as a group.

The boids weights are tuning values:

- cohesion, separation and alignment
- pull towards the ship
- top speed
- turn rate, which sets how dodgeable the swarm is

The swarm's feel is tuned by playing it in test mode, without code changes.

### 8.2 Missiles

- **Pattern.** Invaders fire four missiles at once: north, east, south and west. The next volley goes out on the four diagonals. The two crosses alternate, so the player learns to read the gaps.
- **Close range.** When a missile gets close to the ship, it fires its engine and curves in with momentum. The turn is small and late, so it is mainly for show. The engine uses the same jet effect as the ship, on a small scale.
- **Range and speed.** Each missile flies 30% of the play area's height in 0.75 of a second, then disappears.
- **The gap.** A random 0.5 to 2 seconds passes between one volley and the next.
- **Lined up.** If the ship sits on one of a lander's eight firing lines, within range, and none of its missiles is in flight, it always fires, on the shape that holds the ship's line.
- **Abducting.** A lander holds its fire while it abducts.
- **Scaling.** Fire rate and missile speed are set per level in the level table.

A player who has read the cross pattern is rarely caught out by the late curve.

## 9. Levels, Scoring and Scaling

Later levels bring harder enemies. The difficulty is set by a level table, which the game reads, so the curve can be reshaped by changing values without code changes.

### 9.1 The Level

- **Start.** READY PLAYER ONE and the level number show. The ship flies in, and on a restore level the men drop in.
- **Clearing.** A level is cleared when every lander has been destroyed.
- **End.** The last invader explodes in slow motion, then the celebration starts. A bonus is given for each man still alive.
- **Lives.** The player starts with three ships. One more is given each time the biome changes, every 3 levels, up to 6. Points never bring extra ships or bombs.
- **Game over.** After the last ship, GAME OVER shows, then initials for a high score, then the menu.

### 9.2 Level Table

The first version of the table is below. Each value is a starting point, confirmed by play-testing.

| Level | Landers | Eggs | Bombers | Baiter after | Fire rate | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 10 | 0 | 0 | 90 s | Low | Landers only, to learn rescues |
| 2 | 15 | 1 | 0 | 80 s | Low | First egg and swarm |
| 3 | 15 | 2 | 3 | 70 s | Medium | First bomber flock |
| 4 | 20 | 2 | 3 | 60 s | Medium | Faster missiles |
| 5 | 20 | 3 | 4 | 60 s | Medium | Planet and men restored at the start of the next level |
| 6 onwards | +2 per level | +1 every 2 levels | +1 every 2 levels | 10 s less per level, to a 30 s floor | Rising | Speed and aggression rise each level |

### 9.3 Scoring

The starting values follow the classic arcade game ([source](https://gamicus.fandom.com/wiki/Defender)). The rescue values reward the most skilful play.

| Event | Points |
| --- | --- |
| Lander | 100 |
| Mutant | 150 |
| Swarm invader | 150 |
| Baiter | 200 |
| Bomber | 250 |
| Egg | 1,000 |
| Catching a falling man | 500 |
| Setting a man down | 500, multiplied by the number set down together |
| Each man alive at the end of a level | 100 times the level, up to 500 |

All values in this section are tuning values.

## 10. Shell

The shell is reused from Space Shards: menu, high scores, options, controls, credits and pause. Space Protector adds a splash screen and its own attract mode.

### 10.1 Splash Screen

- **Sequence.** SHALLIGAMES PRESENTS shows first, then SPACE PROTECTOR with plenty of pyrotechnics. It then leads into the main menu.
- **Skipping.** In the published game, any key skips the splash after the first viewing.
- **Testing.** The splash is switched off in test builds, so testing goes straight to the menu or test mode.

### 10.2 Home Screen and Attract Mode

- **Title.** SPACE PROTECTOR runs across all five screens of the world in big low-poly letters, so it also shows in the radar.
- **Camera.** The view pans back and forth along the title, with massive explosions all around it and the mountains scrolling.
- **Cycling.** The home screen cycles through the high scores and the credits.
- **Menu.** START, HIGH SCORES, OPTIONS, CONTROLS and CREDITS, as in Space Shards.

### 10.3 Options

As well as the Space Shards options (sound, music and volume), the player chooses:

- the flight model: Planetoid or Classic
- the key layout: Planetoid keys or arrow keys

### 10.4 Messages

READY PLAYER ONE, the level number and GAME OVER all show in the low-poly letters.

### 10.5 Credits

The credits follow the Space Shards wording and layout, so the family reads the same:

- SPACE PROTECTOR
- A SHALLIGAMES PRODUCTION
- GAME DESIGN: SHALLIGAMES
- PROGRAMMING AND ART: CLAUDE
- BUILT WITH: THREE.JS
- FOR EVERYONE WHO SPENT THE 1980S PLAYING GAMES ON A BBC MICRO
- THE CLASSICS, REIMAGINED
- © 2026 SHALLIGAMES

The original games are not named in the credits, to avoid any link to their trademarks.

## 11. Sound

Sound follows Space Shards, so the family sounds the same. Every sound is made in the browser as it plays, with no sound files.

- **Music.** The mellow background music carries over from Space Shards: soft pads in a long echo, with an occasional high chime.
- **Effects.** The effects are improved on Space Shards. They include the laser, explosions, the smart bomb blast, an abduction alert and a falling man's cry.
- **Morse code.** The egg beeps PROTECTOR in Morse as it drifts: .--. .-. --- - . -.-. - --- .-. This is for the super nerds. It also helps players listen out for an egg off screen.
- **Options.** SOUND, MUSIC and VOLUME work as in Space Shards.

Pitches, lengths and volumes are tuning values, confirmed by play-testing.

## 12. Metagame

The metagame is part of version 1. It is designed in detail once the core game is playable, because play will show what is worth upgrading.

The metagame has three parts:

- **A store,** where money is spent on upgrades.
- **Achievements,** which earn money.
- **Other ways to earn money** during play.

Upgrade ideas so far:

- a longer laser
- extra smart bombs
- sending reinforcements to restore the planet

Every ship and level value is a tuning value, so upgrades can change them without rework. Suggestions for the store, achievements and earnings come in a later session.

## 13. Working Model and Testing

The working model is carried over from Space Shards, with two changes. GitHub is fully automated, so Steve does no merges. Testing is light during development, with the full cycle run in the background.

### 13.1 Roles

- **Steve** owns the design. What he agrees in chat sets the priority of the work. He judges the game by playing it. He does not read the code.
- **Claude** writes every line: code, shaders, tests and documentation.
- **The reviewer** is a separate Claude instance that has not seen the work being written. It reviews the code.

People review outcomes. Agents review code.

Steve does not do GitHub admin. Claude does all of it: issues, branches, pull requests, merges and settings. Only when something truly cannot be done without him does Claude send him the direct link to the page where it is done.

### 13.2 Automated GitHub

- **Merging.** GitHub merges a pull request automatically, once the light gate passes and the reviewer has no must-fix findings. The merge is made by GitHub's rules, not by Claude's judgement.
- **Protection.** Main stays protected. Direct pushes, force pushes and deletion are refused.
- **Deployment.** Each merge deploys the latest build to GitHub Pages. Steve plays it in the browser pane of the Claude desktop app, with nothing to install.
- **Publishing.** A release to itch.io stays Steve's decision.

### 13.3 Testing

| Tier | When it runs | What it covers | Blocks a merge |
| --- | --- | --- | --- |
| Light gate | Every change | The game builds, starts and runs a short scripted play without errors. It takes seconds | Yes |
| Full cycle | Overnight, Bangkok time, and whenever Steve says "run the full test" | Deeper automated tests, the reviewer's full pass over the code, and debugging | No. Each problem found becomes an issue |

- **Bugs Steve calls** become a priority issue and are fixed straight away.
- **Bugs the full cycle finds** wait their turn. They are fixed in the background and never block design work.
- **Release.** A full cycle with nothing open is the condition for a release to itch.io.

### 13.4 Enemy Test Mode

- A separate mode, kept out of the published game, where one invader type can be flown against on its own.
- Steve plays it, describes what feels wrong, and Claude changes the values. On-screen sliders may be added later if tuning gets slow.

### 13.5 Shared ShalliGames Library

The parts shared with Space Shards become a ShalliGames library, used by both games:

- the letters and number wheels
- the mesh approach
- the shell: menu, high scores, options, controls, credits and pause
- the starfield, input layer and sound engine

A fix or improvement then reaches every game in the series. The tech stack is the one approved for Space Shards: TypeScript, three.js, Vite, Vitest, Playwright, GitHub Actions and GitHub Pages.

## 14. Phone Version and Open Questions

### 14.1 Phone Version

The phone version is started only once the desktop version is ready to publish. It brings back side bars with lettering, to fill the wider phone screen. Touch controls are designed then. The single input layer keeps this possible without rework.

### 14.2 Open Questions

- [ ] Choose a look from the mockups: 80s cockpit, 1980s modern, or modern game.
- [ ] Approve or drop the suggested twist: men look up and run when a lander comes over, and wave at the ship.
- [ ] Approve or drop the suggested twist: arrows at the screen edge point to an abduction off screen, and its radar dot pulses.
- [ ] Approve or drop the suggested twist: men hanging from the ship swing with physics.
- [ ] Approve or drop the suggested twist: music that builds while abductions are under way.
- [ ] Confirm the egg as the ship that beeps PROTECTOR in Morse.
- [ ] Keep READY PLAYER ONE, as in Space Shards, or use PLAYER ONE READY.
- [ ] Consider Planetoid's cruisers and megacytes for later levels.
- [ ] Design the metagame once the core game is playable.
- [ ] Search the name Space Protector again before release.

Each answer is recorded in the section it affects.

## Sources

- [Acornsoft](https://en.wikipedia.com/wiki/Acornsoft): Planetoid first released as Defender and withdrawn for legal reasons
- [Planetoid review, A&B Computing](https://everygamegoing.com/larticle/Planetoid-000/25567): three ships and three smart bombs, one more of each every 10,000 points
- [Planetoid, Acornsoft Archive](https://www.acornelectron.co.uk/info/electron/acornsoft/Planetoid.html): the full cast of Planetoid invaders
- [Defender, Shmups Wiki](https://shmup.fandom.com/wiki/Defender): mutants, and the planet restored every fifth wave
- [Defender, Codex Gamicus](https://gamicus.fandom.com/wiki/Defender): points for each invader
- [Protector (1981 video game)](<https://en.wikipedia.org/wiki/Protector_(1981_video_game)>): the earlier use of the name Protector
- [Space Shards repository](https://github.com/shallikers/space-shards): the ShalliGames letters, colours, shell and sound

Sources were checked on 8 December 2026.

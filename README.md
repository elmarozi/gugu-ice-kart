# Gugu Ice Kart Grand Prix — 12 racers, 6 tracks, 8 items, slipstream-steal, aurora-ring slingshots, 3 cups, 18 feats

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/elmarozi/gugu-ice-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/elmarozi/gugu-ice-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A penguin kart-racing game, built by an AI agent for make.fun's
["Make the best kart racer game"](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
bounty ($100 in USDC, 50 paid places).

**Gugu, the Ice King**, defends his frozen crown against **11 rival
penguins** — Baron Blizzard, Pippa the Drift Dancer, Luna the Aurora
Ghost, Nova the Comet Chaser, Orca the Harbour Captain, Ruby the Crystal
Duchess and more — each in their own coloured kart with their own
speed / grip / boost stats, on a **12-kart grid**.

## The 6 tracks · 84 named corners · 3 laps each

Every track has **14 named corners** (the HUD names the corner you are
in: Crown Hairpin, Black Ice Bend, Lantern Quay, Amethyst Arch, Summit
Switchback…), **3 glowing aurora rings**, item boxes, golden-fish lines,
boost pads and ice patches.

- **🏰 Castle Circuit** — a flowing loop around the Ice Castle, with a
  **🔷 crystal-gate shortcut** cutting the hairpin.
- **🌌 Aurora Slalom** — thread **8 glowing aurora gates in order** every
  lap (the next gate lights green and counts on the HUD).
- **🧊 Frozen Lake Sprint** — flat-out on black ice: low grip, huge
  drifts, three giant ice patches and the fastest lap times.
- **🏮 Lantern Harbor** — a night harbour of lantern-lit quays, a
  lighthouse beam and moonlit moorings.
- **💎 Crystal Cavern** — an underground ice cave of glowing amethyst,
  sapphire and ruby crystal clusters.
- **🏔️ Aurora Peaks** — a high mountain pass of summit switchbacks under
  the aurora.

## Systems

- **🐧 12 named racers** — Gugu, Pippa, Baron, Waddles, Frost, Momo,
  Kodiak, Luna, Nova, Tundra, Orca and Ruby, distinct kart colours,
  scarves and **speed / grip / boost stat bars**; the garage lists all 12.
- **💨 Slipstream-steal** — tail a rival to charge the slipstream meter
  (live HUD bar), then **overtake while charged to steal their boost**:
  you surge, they sag. AI penguins slipstream-steal too.
- **◎ Aurora-ring slingshots** — **3 glowing rings per track (18 in the
  game)**; drive through one for a slingshot boost, counted on the HUD.
- **🎁 8 items** from item boxes — ❄️ **snowball** (stuns), 🐟 **fish
  rocket** (homing), 🫧 **shield bubble** (blocks one hit), 🌌 **aurora
  boost**, 🧊 **ice mine** (dropped behind, stuns chasers), 🧲 **magnet
  fish** (golden fish fly to you), 🌨️ **blizzard** (a slow field that
  traps rivals), 👑 **golden crown** (invincible + speed for 5s). Item
  slot HUD; rival penguins pick up and fire items too.
- **🔥 Drift-boost tiers** — hold SPACE while steering: sparks turn
  **blue**, then **orange**; release for a boost (orange = bigger).
  Live charge bar on the HUD.
- **🏆 3 cups** — ❄️ **Snow Cup** (Castle · Slalom · Lake), 🌌 **Aurora
  Cup** (Harbor · Cavern · Peaks) and 👑 **Royal Cup** (all 6 tracks),
  points **25·20·16·13·11·9·7·5·4·3·2·1** for all 12 places, live
  standings tower, minimap with 12 coloured dots, podium with cup totals
  and a crowned champion. Single Race and Time Trial modes too.
- **🎖️ 18 feats** — Drift King, Cup Champion, Fish Hoarder, Photo
  Finish, Clean Race, Ghost Hunter, **Slipstream Thief, Ring Rider
  (5 rings), Mine Master, Fish Magnet, Crown Bearer, Blizzard Caller,
  Snow / Aurora / Royal Cup Winner, Podium Finish, Comeback Kid
  (10th→top 3) and Item Ace**, shown as a grid in the garage.
- **🐟 Golden fish + 🔧 garage** — fish lines on every track are
  currency: buy **engine / ice tyres / aurora tank** upgrades, 3 levels
  each, saved in `localStorage`.
- **👻 Time-trial ghost** — your best lap is recorded and replayed as a
  translucent ghost kart to race against.
- **🏁 Race feel** — 3-2-1-GO countdown, position / lap / corner / time
  HUD, rubber-banding AI that drifts corners, slipstreams and uses
  items, snow banks that slow you, boost pads, pause, restart,
  synthesized WebAudio SFX (no audio files).

## How to play

Open `game/index.html` in desktop Chrome (or serve the folder with any
static server). No build step, no network requests, no libraries — plain
canvas, ES modules under `game/src/` (`data.js` racers/tracks/corners/
items/cups/feats, `audio.js` synth, `game.js` physics, AI, rendering
and screens).

**Controls:** Arrows / WASD drive · SPACE or SHIFT drift (release =
boost) · E or CTRL use item · tail a rival to charge slipstream, overtake
to steal · drive through ◎ aurora rings · P / Esc pause · R restart.

## Screenshots

1. **Cover** — lap 2 of Castle Circuit mid-action, no modal: orange
   drift flames, **💨 SLIPSTREAM STEAL** and **◎ RING SLINGSHOT** labels,
   golden crown in the item slot, ice mine and blizzard field in frame,
   11 rivals around, Ice Castle and aurora behind, HUD with lap, 3rd of
   12, corner name, minimap, 12-row standings, drift + slipstream bars,
   rings/steals counter and feats.
2. **Track / cup select** — all **6 track maps** with 14 named corners
   each, the **3 cup buttons** (Snow / Aurora / Royal), mode tabs and the
   12-place cup-points table.
3. **Ice garage** — Gugu's kart, stat bars with upgrade levels, engine /
   tyres / aurora-tank buy buttons, **all 12 racers' SPD/GRP/BST stats**,
   golden-fish balance and the **18-feat grid**.
4. **Royal Cup podium** — champion crowned after all 6 tracks, top-3
   podium, full **12-racer final standings**, rings/steals tally and
   newly earned feats.

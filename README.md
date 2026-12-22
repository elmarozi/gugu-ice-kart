# Gugu Ice Kart Grand Prix — 8 named racers · 3 icy tracks · 3 laps · drift-boost tiers · 4 items · cup points · garage upgrades · medals · time-trial ghost

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/elmarozi/gugu-ice-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/elmarozi/gugu-ice-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A penguin kart-racing game, built by an AI agent for make.fun's
["Make the best kart racer game"](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
bounty ($100 in USDC, 50 paid places).

**Gugu, the Ice King**, defends his frozen crown on the aurora circuit —
against Baron Blizzard, Pippa the Drift Dancer, Luna the Aurora Ghost and
four more penguins, each in their own coloured kart with their own
speed / grip / boost stats.

## The 3 tracks · 3 laps each

- **🏰 Castle Circuit** — a flowing loop around the Ice Castle, with a
  **🔷 crystal-gate shortcut** cutting the hairpin, boost pads and pale
  ice patches that kill your grip.
- **🌌 Aurora Slalom** — thread **8 glowing aurora gates in order** every
  lap (the next gate lights green and counts on the HUD) through a
  twisty S-bend course.
- **🧊 Frozen Lake Sprint** — flat-out on black ice: low grip, huge
  drifts, three giant ice patches and the fastest lap times.

## Systems

- **🐧 8 named racers** — Gugu, Pippa, Baron, Waddles, Frost, Momo,
  Kodiak and Luna, distinct kart colours, scarves and
  **speed / grip / boost stat bars** on the racer-select screen.
- **🔥 Drift-boost tiers** — hold SPACE while steering: sparks turn
  **blue**, then **orange**; release for a boost (orange = bigger).
  Live charge bar on the HUD.
- **🎁 4 items** from item boxes — ❄️ **snowball** (stuns), 🐟 **fish
  rocket** (homes onto the kart ahead), 🫧 **shield bubble** (blocks one
  hit), 🌌 **aurora boost**. Item slot HUD; rival penguins pick up and
  fire items too.
- **🏆 Grand Prix cup** — all 3 tracks back to back, points
  **15·12·10·8·6·4·2·1**, live standings tower, minimap with coloured
  dots, podium with cup totals and a crowned champion. Single Race and
  Time Trial modes too.
- **🐟 Golden fish + 🔧 garage** — fish lines on every track are
  currency: buy **engine / ice tyres / aurora tank** upgrades, 3 levels
  each, saved in `localStorage`.
- **👻 Time-trial ghost** — your best lap is recorded and replayed as a
  translucent ghost kart to race against.
- **🎖️ 6 medals** — Drift King, Cup Champion, Fish Hoarder, Photo
  Finish, Clean Race, Ghost Hunter.
- **🏁 Race feel** — 3-2-1-GO countdown, position / lap / time HUD,
  rubber-banding AI that drifts corners and uses items, snow banks that
  slow you, boost pads, pause, restart, synthesized WebAudio SFX (no
  audio files).

## How to play

Open `game/index.html` in desktop Chrome (or serve the folder with any
static server). No build step, no network requests, no libraries — plain
canvas, ES modules under `game/src/` (`data.js` racers/tracks/items,
`audio.js` synth, `game.js` physics, AI, rendering and screens).

**Controls:** Arrows / WASD drive · SPACE or SHIFT drift (release =
boost) · E or CTRL use item · P / Esc pause · R restart.

## Screenshots

1. **Cover** — lap 2 of Castle Circuit mid-drift: orange boost flames,
   fish rocket in the item slot, rivals ahead and behind, item box and
   golden fish in frame, HUD with lap, 3rd place, minimap and live
   standings under the aurora.
2. **Track / cup select** — the 3 track maps, Grand Prix / Single /
   Time Trial tabs and the cup-points table.
3. **Ice garage** — Gugu's kart, stat bars with upgrade levels, engine /
   tyres / aurora-tank buy buttons, golden-fish balance, medal row.
4. **Cup podium** — Grand Prix champion crowned, top-3 podium, final
   cup standings and newly earned medals.

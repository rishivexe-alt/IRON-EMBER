# IRON EMBER

A pixel-art platform game. You are Wick, a sprite made of living flame, and four forges have gone cold.

**Play it: https://rishivexe-alt.github.io/IRON-EMBER/**

Or open `index.html` in Chrome. There is nothing to install or build. It is an original game: the characters, stages, art, sounds and music were all made for it, and everything is drawn and synthesized in code.

## Controls

| Action | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Move | Arrows or A D | Left thumb | Stick or d-pad |
| Jump (hold to go higher) | Space, Z or K | Jump | A or Y |
| Dash (add a direction) | X, J or Shift | Dash | X, B or RB |
| Drop through a ledge | Down and Jump | Stick down and Jump | Down and A |
| Pause | Esc or P | II | Start |
| Mute, full screen | M, F | | |

You get one dash in the air. Landing, lamps, bellows and beaten creatures give it back. Lean on a wall and jump to climb.

## What is in it

- Four worlds with two stages and a forge keeper each: Ashwood, Frostmere, Clockspire and the Deep Foundry.
- 24 hidden runes that unlock flame colours, sparks to spend on four upgrades, par times and nine awards.
- Settings for volume, shake, flashes, glow, scanlines, game speed, extra hearts and no damage.

Progress is saved in the browser under `iron-ember-1`.

## Code

| File | Job |
| --- | --- |
| `js/core.js` | Constants. Tune movement in `QS.MOVE`. |
| `js/sim.js`, `js/boss.js` | Rules, creatures and bosses. 60 steps a second, no page access, no randomness. |
| `js/stages.js` | The twelve stages. |
| `js/art.js`, `js/scene.js` | Sprites, terrain and backdrops. |
| `js/fx.js`, `js/render.js` | Particles, light, camera and the shader pass. |
| `js/audio.js`, `js/input.js`, `js/ui.js`, `js/main.js` | Sound, controls, menus and game flow. |

## Tests

- `node tests/verify.mjs` replays a recorded win of every stage against the rules.
- `node tests/solve.mjs <stage> 260 tests/runs/<stage>.json` finds a new hitless run that collects every rune. Use `tests/bosses.mjs` for stages 2, 5, 8 and 11. Do this after changing movement or a stage, then copy runs 0, 3, 6 and 9 into `js/demo.js`.
- In the page's console, with the folder served over HTTP: `await (await import('/tests/controls.js')).default()` checks every control and menu, and `await (await import('/tests/replay.js')).default()` plays all twelve stages through the real game. The second one writes to saved progress.
- `node tests/fuzz.mjs` plays every stage clumsily, thousands of mistakes in all, and looks for crashes and broken states.
- `node tests/record.mjs <work folder> video/iron-ember-gameplay.mp4` films the game with its own sound. It needs Chrome, ffmpeg and the folder served on port 8129.

## More games

[IRON HAVOC](https://github.com/rishivexe-alt/IRON-HAVOC), football, and [IRON VOLLEY](https://github.com/rishivexe-alt/IRON-VOLLEY), soccer.

# Rarible City

A 3D pinball machine that runs in the browser. Six artists, one hungry whale and a silver ball: finish their commissions before sunrise and mint your own collection.

![The Rarible City pinball machine on a neon rooftop](docs/rarible-city.jpg)

## Run it

There is no build step. The page loads its files over HTTP, so opening `index.html` directly from disk will not work. Start any static web server in this folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. You need a recent browser with WebGL 2.

Add `#fps` to the address to show the frame rate, or `#demo` to watch the table play itself.

## Controls

| Action | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Flippers | Left and right arrows, A and D, or both Shift keys | Tap the left or right half | Shoulder buttons |
| Launch, confirm | Hold Space, let go | Drag the plunger down, let go | Hold A, let go |
| Nudge | Q, W, E | Nudge button | X, Y, B |
| Camera, pause | C, P | Buttons at the top | Select, Start |
| Add a player | 1, during ball one | Before you start | D-pad up |

The rules are explained in the game under **How to play**.

## What is where

| Path | Contents |
| --- | --- |
| `index.html`, `css/` | Page, menus and styles |
| `js/layout.js` | Table geometry in inches, shared by the physics, lamps and artwork |
| `js/physics.js` | Ball, flippers, ramps and bumpers |
| `js/rules.js` | Scoring, commissions, multiballs and players |
| `js/engine.js`, `js/shaders.js`, `js/lamps.js`, `js/stage.js` | Rendering, lighting, effects and cameras |
| `js/lcd.js`, `js/art.js` | Backbox screen and the generated artworks |
| `js/audio.js`, `js/ui.js`, `js/tune.js`, `js/robot.js` | Sound, menus and input, automatic picture quality, demo player |
| `js/main.js` | Start-up and game loop |
| `assets/`, `audio/`, `video/` | Baked 3D table and textures, music and sounds, screen clips |

## Scores

Scores and artworks are saved in your browser. The shared high score list and the "Save picture" button only work when the game runs as a Claude artifact; elsewhere they stay hidden.

## Credits

- [three.js](https://threejs.org) r170, MIT license, included in `lib/`
- Fonts Anton, Chakra Petch, Oxanium and Tilt Neon, SIL Open Font License, embedded in `css/fonts.css`
- Voice lines generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)

The table layout, rules, characters, artwork and music are original.

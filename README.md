# Sakura Academy: The Lost Spirits

[Open the game](release/Sakura-Academy.html) in a desktop browser, or [watch 20 seconds of gameplay](release/Gameplay.mp4). The HTML file contains the game, fonts, artwork and audio. It runs without a server. Progress stays in that browser if it allows storage for local files. Moving the file or opening it in another browser may start a separate save.

## How to play

Help Mio recover 25 wishes before the final bell. Drag down and left anywhere on the playfield and release to launch Koma. The dots show the path. Land on each lantern in order, collect up to three blossoms and reach the letter at the shrine. If you see **Too far!**, shorten the pull until the guide shows a check. A missed jump returns Koma to the last safe lantern. A wish counts even if you missed a blossom. Replay levels to improve your total.

- Use the arrow keys to aim and Space to jump. Hold Shift for finer adjustments. Press P to pause.
- Select **Hint** to see a suggested jump, then **Launch** to take it. The path can change as lanterns move.
- Open **Levels** to replay a stage or **Wish book** to revisit recovered letters. Your unfinished level keeps its checkpoint while you replay an earlier level. Music, effects and reduced motion are in **Settings**.

## YouTube release

Use [Sakura-Academy-Playables.zip](release/Sakura-Academy-Playables.zip) for the YouTube Playables Developer Portal. The archive has its own root `index.html` and uses the YouTube SDK for progress, scoring, audio permission and lifecycle events. Offline saves remain separate.

The [release guide](release/Publishing.md) includes a suggested listing, three thumbnails and the remaining certification steps. See [SDK integration](docs/Integration.md) for error handling and manual tests. The [illustration notes](concept/art/Art-direction.md) include the ImageGen prompts. Audio was created with OpenAI Sound. Font licenses ship in [game/licenses](game/licenses/).

## Test results

See the [YouTube SDK test and screen review](docs/Review.md) for screenshots and remaining checks.

The tested ZIP contains 36 files and is 3,528,423 bytes. Its SHA-256 is `4b024d241d6642934e64017fdc61fd4503beb5514d53ec779e265cd26370957a`.

| Check | Result |
| --- | --- |
| Chromium and WebKit, extracted ZIP under the Playables content security policy with a simulated SDK | Both completed 25 levels with 80 mouse launches and all 75 blossoms. Both reached the ending with no reported errors. The largest observed save was 383 bytes. |
| Lantern order | 47,520 forward jump previews showed no skipped lanterns or early wins. Both browsers blocked the level 1 shortcut, preserved progress and accepted the next valid jump. |
| Repeated campaigns | Chromium and WebKit each completed three consecutive offline campaigns on the same save. The first used drag controls, the second used delayed hints with five reloads, and the third started every level with a deliberate miss. Each run reached the ending, retained all 75 blossoms and revisited every chapter. |
| Engine stress test | 100 more simulated campaigns completed all 2,500 levels in 17,560 jumps. All 5,500 intermediate landings occurred in order. All 9,560 misses returned to the correct lantern. |
| Physics | All 25 solution paths passed. Checks covered 8,000 timed hints, 7,600 flights, 7,287 retries and 422 blossom rollbacks. |
| SDK adapter | 12 tests passed, including a 30-second pause while loading cloud data, host pause, mute, save failures, retry and progress recovery. |
| Audio | Five isolated tests covered mute, pause, effect cancellation, delayed audio loading and replay of the ending music. |
| Navigation | Both engines preserved the level 2 checkpoint through a replay of level 1 and a reload. Holding Enter no longer skips story pages. Keyboard focus and the overview control label were checked after pausing. |
| Offline play | Chromium exercised touch, keyboard, rotation during flight, checkpoint reload, restart, hints and level locks. WebKit exercised mouse input, pause, hints, resize, settings and save restoration. |
| Layout | Chromium and WebKit each passed 15 screens at 810 viewport configurations with simulated safe areas. Live play also passed rotation checks at 1×, 2× and 3× pixel density. |

Firefox could not start on the test Mac. The local browser runs used a controlled clock. The public SDK suite ran in real time. Testing in the uploaded release preview, physical mobile devices, Edge, account-specific checks and official review remain outstanding. The gameplay video uses mouse input and the real game renderer in levels 1, 6, 13, 18 and 25 with the game's music edited over the footage.

## Rebuild and retest

Use Node.js 24 with the `zip` and `unzip` utilities. The game assets are already in [game](game/). The build writes the HTML and ZIP to [release](release/). Browser tests use isolated profiles and intercept requests locally.

```sh
npm ci
npx playwright install chromium webkit
npm test
npm run test:webkit
node tests/stress.mjs
npm run test:screens
```

The optional `npm run test:youtube` opens the [public SDK Test Suite](https://developers.google.com/youtube/gaming/playables/test_suite) with a local game URL in a temporary Chromium profile. It needs an internet connection. It does not upload the ZIP.

The [concept trailer](concept/index.html) includes a 720p video. The full HD render stays local at `concept/Sakura-Academy.mp4`. To work on the trailer or regenerate artwork, run `npm ci --prefix concept/production`. The video and asset scripts use FFmpeg on your `PATH` or the executable specified by `FFMPEG`.

[engine.js](game/engine.js) defines the levels and physics. [paint.js](game/paint.js) draws the board and characters. [ui.js](game/ui.js) contains the story and interface assets. [game.js](game/game.js) connects input, menus and progression. The test routes stay outside the shipping game.

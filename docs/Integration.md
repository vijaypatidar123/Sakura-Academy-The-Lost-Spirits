# Sakura Academy on YouTube Playables

## Builds

Start with [the release guide](../release/Publishing.md). The submission build places YouTube's [official SDK script](https://developers.google.com/youtube/gaming/playables/reference/getting_started) ahead of all other JavaScript. The production packaging step removes the standalone storage and visibility handlers from [platform.js](../game/platform.js). Only the standalone version can use browser storage. Its progress remains on the local browser and does not transfer to a YouTube account.

## Runtime behavior

- **Startup.** Call `KomaPlatform.boot(hooks)` while the explicit loading message is visible. It sends `firstFrameReady()`, wires host callbacks and waits for `loadData()`. Once the player can use the menu, call `KomaPlatform.ready()` to send `gameReady()`. Both signals are sent once. See the [integration requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- **Audio.** Read the host's `isAudioEnabled()` setting on launch and observe `onAudioEnabledChange()`. YouTube mute takes precedence over both music and sound effects. No sound should start before a user gesture.
- **Suspension.** The host's `onPause` triggers a final checkpoint, disables output and tells the game to stop input, simulation and rendering. Only `onResume` lifts that suspension. A player-initiated pause remains separate. Any pending score or queued save waits until resumption. The [SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk) notes that the host can evict the game without resuming.
- **Saves.** A version 1 JSON profile contains the best blossom count per level (`-1` for incomplete, `0` to `3` for completed), no-miss awards, intro and ending flags, music, effects and reduced-motion preferences, plus an optional last lantern checkpoint, blossom bitmask, attempts and misses. Saves contain no personal details or language setting. Earlier unversioned data with matching fields can be read. See [Privacy and data](https://developers.google.com/youtube/gaming/playables/certification/requirements_privacydata) and [Language requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_i18n_l10n).
- **Failures.** A rejected load, malformed JSON, unsupported save version or cloud read lasting over 3.5 seconds puts this session into memory-only mode and displays a notice. Pausing the game stops the timeout clock until the host resumes it. Reopen the game to retry. This prevents an empty save overwriting previous cloud progress. Writes are serialized and duplicate snapshots suppressed. A failed write is retried once. After another failure the latest snapshot remains available to retry on the next save or pause. Progress that never reaches YouTube can be lost when the session closes.
- **Scoring.** One positive integer goes to `sendScore`, the sum of the best blossom counts across the 25 levels. The maximum is 75. Replays cannot lower this total. In-flight pickups do not add to the score. YouTube receives only the score of a successfully loaded or saved profile. The host controls score display and availability. Score or health reporting failures never block checkpoint saves.

## Verification

Run `node tests/platform.mjs` from the repository root. It uses an in-memory SDK double and separately checks the standalone adapter. Coverage includes the first-frame and ready sequence, load errors and timeouts, save races, host mute, pause during startup, retry behavior, duplicate scores and preservation of earned progress.

The [development test results](Review.md) cover the public SDK suite with local game files. Before publishing, run the uploaded bundle through the [official SDK Test Suite](https://developers.google.com/youtube/gaming/playables/reference/test_suite_guide). In the [portal preview](https://developers.google.com/youtube/gaming/playables/developer_portal), exercise desktop and mobile web plus YouTube on Android and iOS.

1. Start without a save. Check the explicit loading frame, then verify immediate interaction after the ready signal. Inspect requests against YouTube's test content security policy.
2. Start with YouTube muted. Toggle each in-game audio setting and verify silence. Unmute YouTube and check both channels follow their settings.
3. Pause while aiming, while airborne and while in a menu. Verify input, animations and sound stop. Resume and verify no jump in simulation time. Repeat while manually paused.
4. Finish a level with some blossoms, reload on another device using the same account, then replay with a lower result. Check both the saved total and YouTube's score. Improve the result and compare again.
5. Close on a lantern during a later level. Reopen and confirm the checkpoint and collected blossoms. Test rotation, the final wish and replay after the ending.

# Sakura Academy Playables review

**The public YouTube SDK Test Suite reported all six required checks and both recommendations passing.** The [ending screenshot](review/sdk-ending.png) shows the result, saved data and the accepted score of 75. This is a development test. YouTube has not reviewed or published this game.

## Release tested

| File | Details |
| --- | --- |
| [YouTube package](../release/Sakura-Academy-Playables.zip) | 36 files, 3,528,423 bytes compressed, 3,634,688 bytes unpacked |
| Entry point | `index.html` at the archive root |
| SHA-256 | `4b024d241d6642934e64017fdc61fd4503beb5514d53ec779e265cd26370957a` |
| [Offline game](../release/Sakura-Academy.html) | Self-contained browser copy with local progress, separate from the portal build |

## Public SDK Test Suite

[The browser test](../tests/youtube.mjs) opened [YouTube’s public suite](https://developers.google.com/youtube/gaming/playables/test_suite) in a fresh Chromium profile. The browser read the ZIP through a local URL using the [published content security policy](https://developers.google.com/youtube/gaming/playables/reference/test_suite_guide). YouTube supplied the test interface and SDK. The browser handled game files locally and used test saves. No publisher account, production player data or external hosting was involved.

The real-time campaign used **Hint** and **Launch** for 80 jumps across 25 levels. The host rotated the game between portrait and landscape, muted and restored sound, and paused and resumed play. The session ended with all 75 blossoms. The [saved first-level result](review/sdk-1.png) shows five required checks. The suite added a sixth check for memory during the campaign. See [level 25](review/sdk-25.png) and [the final screen](review/sdk-ending.png).

| SDK check | Evidence from this run |
| --- | --- |
| SDK loads first | Passed with SDK version 1.20261214.0100 |
| Initial bundle | 466.64 KiB reported at startup |
| Loading signal | The first frame signal preceded game readiness |
| Game ready | The suite detected the interactive game |
| Cloud save | Checkpoint payload of 383 bytes and final payload of 279 bytes |
| JavaScript heap | The suite reported a pass under its 512 MiB limit |
| Recommended startup time | 0.51 seconds on the first run and 0.371 seconds on the repeat. Device and network times vary. |
| Recommended integer score | The suite accepted 75 |

The first run exposed a bug in the local test script. It expected exactly five checks and treated YouTube's sixth passing check as an error. The corrected test compares the number passed with the number the suite actually reports. A [second full playthrough](review/sdk-repeat.png) passed all six checks, both recommendations and the final score check.

Separate interruption tests used the suite's own controls. The game went from a 752 × 0 frame during a simulated pre-roll to 752 × 1366 when playback resumed. The first jump succeeded. Forcing a cloud-save error showed the session-only warning and allowed play to continue. The platform tests cover a 30-second pause during a pending load.

In a separate local browser run, 105 samples of the Chromium JavaScript heap reached a maximum observed value of 5,066,180 bytes. Sampling does not measure every possible instantaneous peak. The independent [ZIP checks](../tests/release.mjs) verified SDK order, filenames, asset references, font notices and limits. Every game file is below the [recommended 512 KiB target](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability). The main music loop uses a mono encode from the original recording.

## Display and controls

The [layout test](../tests/fit.mjs) captured 15 interface states from the game and checked each at 810 viewport and safe-area configurations in **each** of Chromium and WebKit. All 24,300 combinations passed. Checks included bounds, blocked controls, label clipping, overlap, horizontal overflow and reaching controls inside scrollable panels. The cases cover all nine examples in [YouTube’s design requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_design), narrow split views, small embedded players, 4K and simulated phone cutouts.

The [live resize test](../tests/resize.mjs) began at one pixel of height and opened the player. It checked aiming and rotation during each jump, collected all three blossoms, then entered level 2. Both engines passed at 1×, 2× and 3× pixel density. The game scales down in very small players. Longer help and wish-book pages allow vertical scrolling. Portrait play follows Koma when needed, with the corner button available to see the full route.

| Screen | Game screenshots |
| --- | --- |
| Small embedded players | [320 × 180](review/play-320x180.jpg) and [320 × 320](review/play-320x320.jpg) |
| Phone with simulated safe areas | [390 × 844](review/play-390x844.jpg) and [844 × 390](review/play-844x390.jpg) |
| Tablet and desktop | [768 × 1024](review/play-768x1024.jpg) and [1280 × 720](review/play-1280x720.jpg) |
| Extra tall and extra wide | [360 × 1280](review/play-360x1280.jpg) and [1280 × 360](review/play-1280x360.jpg) |

## Remaining publisher checks

- Run the [Developer Portal preview](https://developers.google.com/youtube/gaming/playables/developer_portal) on the exact uploaded release. Verify cross-device saves with an authorized account, app interruptions and performance in YouTube on physical Android and iOS devices. Check Firefox and Edge directly. Firefox could not launch in the local test environment.
- Verify distribution rights, publisher identity, general-audience classification, branding and listing artwork. Confirm the current thumbnail dimensions in the portal. The [publisher checklist](../release/Publishing.md) links to the source art, three exports and rating steps.
- Complete the required age rating and request [YouTube certification](https://developers.google.com/youtube/gaming/playables/certification/requirements). Technical checks alone cannot guarantee approval.

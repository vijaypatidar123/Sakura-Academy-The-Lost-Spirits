# Sakura Academy release guide

Upload [Sakura-Academy-Playables.zip](Sakura-Academy-Playables.zip) as the game and choose `index.html` as its entry point. Upload the thumbnails separately in **Details**. The concept trailer shows scripted scenes, so keep it separate from the game and any gameplay evidence.

Read the [technical review and screenshot evidence](../docs/Review.md) for this build. The public SDK suite uses a local game URL. Repeat the checks in the private preview after upload.

## Suggested listing

| Field | Value |
| --- | --- |
| Title | Sakura Academy: The Lost Spirits |
| Short title if needed | Sakura Academy |
| Genre | Puzzle |
| Language | English |
| Publisher and developer | Enter the authorized names for the publishing account and the developer. |

**Description**

Launch Koma, a paper fox, from lantern to lantern to recover 25 lost wishes before Mio says goodbye. Ride the wind, dodge thorns and leap through mirrors. Can you collect all three blossoms in every level?

**Short description**

Launch a paper fox between lanterns and rescue 25 lost wishes.

## Thumbnail files

| Placement | Export |
| --- | --- |
| Landscape · 16:9 | [1920 × 1080 JPEG](listing/sakura-1920x1080.jpg) |
| Square · 1:1 | [1440 × 1440 JPEG](listing/sakura-1440x1440.jpg) |
| Portrait · 5:7 | [1000 × 1400 JPEG](listing/sakura-1000x1400.jpg) |

YouTube’s [revision history](https://developers.google.com/youtube/gaming/playables/certification/revisionhistory) identifies the three aspect ratios. The [design rules](https://developers.google.com/youtube/gaming/playables/certification/requirements_design) prohibit logos and branding in the thumbnails, description and title. YouTube directs developers to the portal for current field limits. The pixel sizes above follow [Lumio Games’ submission guide](https://wiki.lumio.games/docs/platform-submission-specs.html), a secondary source. Confirm the dimensions, file types and text limits shown for your channel.

To export a different size, run `node tools/listing.mjs 1280x720.jpg` from the project root, replacing the example with the requested dimensions and extension. The tool accepts `.jpg` and `.png` and uses the existing art dependency in `concept/production`. Inspect the new crop before upload.

## Rights and audience checks

- [ ] Verify the right to distribute the game, title, character designs, music and effects. Check for conflicting trademarks, unlicensed third-party work and duplicate listings. Keep records with the publisher. See [YouTube’s trust and safety requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements_trustsafety).
- [ ] Retain the [original illustration prompts](../concept/art/Art-direction.md), artwork and source recordings. ImageGen produced the illustrations and [Sound](https://help.openai.com/en/articles/20001764-generating-sound-in-chatgpt-and-codex) produced the instrumental music and effects. Check the terms that apply to the producing account and answer any disclosure questions accurately.
- [ ] Keep the SIL Open Font License 1.1 notices with Fraunces, Kaushan Script and Nunito Sans when distributing their font files.
- [ ] Review the final game and marketing for a general audience aged 13 and up. YouTube excludes games directed specifically at children. This audience rule is separate from the formal age rating.

## Portal checklist

1. **Access.** An onboarded channel with manager access is required. If access is pending, use the [Playables interest form on YouTube’s contact page](https://developers.google.com/youtube/gaming/playables/support/contact).
2. **Details.** Open the [Developer Portal](https://www.youtube.com/playables_portal), select **Add a new game** and supply the ZIP, images and listing. Review ad settings. Claim accessibility features only after verifying them.
3. **Test.** Use the uploaded release’s [SDK Test Suite](https://developers.google.com/youtube/gaming/playables/reference/test_suite_guide) and private preview. Test desktop web, mobile web, YouTube for Android and YouTube for iOS. Check launch, touch and mouse aiming, rotation during a jump, pause and resume, system mute, cloud save after reopening, the ending and replay. Keep staging links private. Address any failures before submitting.
4. **Age rating.** Provide the authorized contact email and complete the IARC questionnaire for this version, or import an eligible existing rating.
5. **Review and publish.** Confirm the [certification requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements), then submit through the portal. Fix any requested changes and retest. Once approved, the publisher can select **Publish**. See the [official release workflow](https://developers.google.com/youtube/gaming/playables/developer_portal).

Only the publisher can confirm rights, account details and the rating answers. These materials do not confer certification or establish that YouTube has reviewed the game.

# Intake: image-generation-lane

## Scope

Destination framework: the optional image generation producer at the satellite photo gate (the remaining part of #576). One proposed leaf, photo-generate. The relevance check part landed as photo-relevance-review.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#576
- Operator: door pane t3k 2026-11-09
- Earlier partial owner: issues/chart/photo-sourcing-lane (handed off 2026-11-08; delivered the photo relevance check, left #576 open for the sourcing or generation lane, see its Off route)

## Source: Tamdoma/tamdoma-framework#576

# Satellite photo gate has no image sourcing step, so operators hand-source photos and 17 of 30 stock photos did not match their page topic (feature request: CLI image generation lane)

Source: Tamdoma/tamdoma-framework#576
URL: https://github.com/Tamdoma/tamdoma-framework/issues/576

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

On satellite-network-v2 network `younger-you-sacramento-2026-11` (10 sites, 221 pages), the `network-photo-gate` phase only created 221 empty per-page drop folders and waited for operator photos. The operator asked the orchestrator to supply the images by hand.

First manual attempt: CC0 / public-domain stock through the Openverse API (StockSnap, Flickr public domain mark, Wikimedia Commons), 3 hero photos per site (home plus two key pages), 30 total, all unique across sites. The photo gate validated them, the build placed them, and rendered review passed all 10 sites. The operator then found off-topic images on the built sites: 17 of the 30 topic-page photos did not show the page's treatment. Examples:
- site-10 `/co2-laser-resurfacing/`: two bowls of bath salts
- a testosterone therapy page: a man sprinting on a beach
- a lip filler page: a woman applying lip balm
- a neurotoxin page: towel shelves

Workaround that worked: the 17 off-topic photos were replaced with generated images through the Codex CLI (`codex exec`, feature `image_generation` stable and enabled, ChatGPT login). One call per page with a page-specific subject prompt plus fixed constraints: photorealistic 3:2 landscape, any person unidentifiable (face turned away, cropped or out of frame), no text, logos, brand names, watermarks or readable screens. Outputs were converted to JPEG at most 1600px on the long side, and alt text was written from the prompt subject. The 13 stock photos that fit were kept (real local landmarks such as Tower Bridge, Folsom Lake and the Rancho Cordova welcome sign, plus generic spa scenes on home pages). Provenance per photo was recorded in `00-network/photo-sources.tsv`.

Re-entry sequence used:
1. Write a placements JSON `[{site_id, entries:[{file, page, placement:"hero-image", target:"hero", decorative:false, alt}]}]`.
2. `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network <id> --reply done --placements <file>`
3. `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-photo-gate`, then dispatch the photo-gate route with `reply: keep` so the phase is logged and advances.
4. Rebuild, rendered-review prep, rendered review and review verify.

Gotchas hit while doing this by hand:
- `codex exec` reads stdin, so a `while read` loop over a prompt file silently stops after the first parallel group unless each call gets `< /dev/null`.
- The placement value is `hero-image` (target `hero`); `placement: "hero"` is rejected.

Request: an optional image generation lane in or before the photo gate, with per page kind and per site direction prompts, uniqueness across sites, alt text from the prompt, a provenance record, and a relevance check of photo against page topic. The operator's preferred model is GPT Image 2.5 through a CLI.

## Location

satellite-network-v2 blueprint, `network-photo-gate` phase:
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`
- rendered review: `test-rendered-satellite-batch`, `test-audit-satellite-network` route `rendered-review-verify`

## Reproduction

1. Run satellite-network-v2 to `network-photo-gate` on any network.
2. The gate prints the folder list and waits for `done`, `skip` or `keep`. No sourcing option exists.
3. Fill the folders with keyword-matched stock photos and run the gate with `done`, then build and rendered review.
4. Rendered review passes, even when a topic page's hero photo is unrelated to the page.

Seen once, on one network.

## Expected behavior

Not provided by the framework today. The operator expects the blueprint to be able to produce on-topic page photos itself, through an image model CLI, and expects review to catch a photo that does not match its page.

## Urgency

Medium. Without it, every network needs manual photo sourcing, or ships without photos (`skip`). Keyword stock search gave 17 of 30 off-topic photos on medical-aesthetics pages, and the pipeline did not catch them, so the operator has to inspect every placed photo by hand. Known workaround: the Codex CLI sequence above.

## Suspected cause

The photo gate is designed as an operator drop point only: `photo-gate.md` covers creating folders, waiting for `done`/`skip`/`keep`, validating a placements file, and an agent placement lane that places photos the operator already dropped. It has no step that sources or generates photos. The rendered review subroutines under `.claude/skills/test-rendered-satellite-batch/` contain no photo-relevance check (a search for "photo", "image" and "relevan" in that skill's subroutines found nothing), so an off-topic photo passes review.
Whose view: both (the operator asked for the feature; the agent read the gate and review contracts).
Files read: `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/dev-render-satellite/SKILL.md`, `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` (placement shape). These are this project's installed framework copies, synced by framework:update, not the upstream source.
Not inspected: the review kit and reviewer prompts outside the subroutines folder, which might judge images in a way the search missed.
Related reports: #369 (photo-gate keep with inline targets, closed, different defect), #320 (photo width limit, closed, different defect). Searched Tamdoma/tamdoma-framework, all states, "photo gate images", limit 8, plus the filing account's reports since 2026-11-05.

## Source: operator door pane t3k 2026-11-09

Operator: "we still have 3 issues open"

A's round (door pane t3k 2026-11-09): "Q1 · What should I do? O1: Do #564 and #579 on autopilot, then nudge the watcher (recommended). O2: Do all three on autopilot; #576 still needs your approval for the paid test and your model pick. O3: Only #564." Reply key `q1 o1`.

Operator: "o2 - I approve all the tests immediately. Use slot b as a consultant."

## Agent findings

See slots/map-merged.md and forks/producer-shape.md. Key observations 2026-11-09: no image-model call exists in the repo; `done` replaces a site's photo entries (photo-gate.ts `replyEntries`); Codex built-in generation is gpt-image-2 only; GPT Image 2.5 is API-only; no inspected `.env*` declares `OPENAI_API_KEY`; Younger You Aesthetics holds only `.env.example`.

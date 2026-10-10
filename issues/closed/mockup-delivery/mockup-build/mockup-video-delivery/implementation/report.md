# Implementation report: mockup-video-delivery

Base: `36d3c7f9839f3c18df466ef03f80581b744dd6ee`. Head: `4c9030990` (11 leaf commits).
Mode: delegated (`implement: subagents`), 9 worker units across 4 waves + 1 remediation pass.

## Changed files and reasons

**U1 staging + adapter** (`bad7c9010`): `mockup-bundle.ts` stages `video-map.json` `uses[]` (output, poster, captions) into `assets/videos/` preserving managed-tree shape; writes `provenance.json` `video_groups[]` typed per D1 plus `files[]` kinds `video|video-poster|video-caption`; video-map currency mirrors `validate-video-intake.ts` staleness fields with one `runVideoIntake` rerun on staleness; `resolveReviewedBundle` returns `{files, video_groups}` hash-verified. Tests: `mockup-bundle.test.ts` +4 cases; `dev-lens-connector/test/selection-publish.test.ts` proves `selectedArtifactDeps` already covers `<video src>`, `poster=`, `<source src>`, `<track src>` — no `images[]` machinery.

**U2 composition key** (`2292d4f06`): `contracts.md` + `composition-validator.md` Gate 4 rule for `videos: [{slot, use_id}]` (identifier, not a path, never via `images[]`); `verify-canonical-section-coherence-fixtures.js` + positive/duplicate-slot fixtures.

**U3 markup contract** (`f36de7708`): new `kit/video-playback.md`; emission rules in `variant-builder`/`page-builder`/`whole-skill-page-mockups`; staging prose in both planners; assembler checklist rows; `SKILL.md` row; `contracts.md` allowlist row; `dev-build-astro` `media-asset-integration.md` pointer.

**U4 playback probe** (`48af7d9c2`): new `lib/playback-probe.mjs` (`playback-probe-map-v1`/`playback-probe-v1`, CLI mirror of motion-probe, reduced-motion request counting via `serveStatic` log + `emulate_media`, `NotAllowedError` vs `MediaError` denial/decode split); `review-variants.mjs` playback stage + 4 self-test cases + fixtures (`playback-content`, `playback-background-reduced-motion`, `playback-corrupt`); `check-review-summary.ts` optional `playback_probe` + cases; `rendered-variant-review.md` Step 1.6 + P1 rows. **Adjacent change**: `static-http.mjs` gained single-range 206/416 + `accept-ranges` — required because Chrome reports `seekable [0,0]` on range-ignoring servers; additive, self-tested, matches Lens behavior.

**U5 recording** (`a8a5d0dd7`): `record-mockup-video.ts` (consumer rebuild, ffmpeg-static seeds, real `runVideoIntake` with replayed judge + bound listening review, `launchSkillSession` `skipPermissions:false` Sonnet-5.5 parent + frontmatter-pinned children) + `fixtures/mockup-video/` evidence.

**U6 spec** (`cea48f624`): `e2e/mockup-video-playback.spec.mjs` — Playwright over `serveStatic`, asserts the D4 contract on recorded pages.

**U7 spine stage 5** (`ed7a6c3b7`): `media-intake-spine.test.ts` real stage (session/tier replay + real `stageMockupBundle`/`resolveReviewedBundle` on the committed delivery + page-ref checks); stand-in deleted; `test-changed-ownership.json` gained `test:file-route`/`test:variant-review` owners (pre-existing gap blocking `test:changed`).

**U9 re-record + silent alternative** (`f889d391b`, `03d8d1f10`): third use `silent-tour` (silent content, `text_alternative`) seeded; full re-record (~11 min). Restored `record-mockup-video.ts` — the U5 commit had left the script uncommitted in the consumer dir; now on lane.

**U10 spec alternative** (`5002d3b9f`): live assertion for `silent-tour`'s rendered alternative (`aria-describedby`/link/inline), all-pages-skip made a hard failure.

**U11 spine 3-use** (`b5b62ec74`): stage-5 assertions updated for the three-use walk + `silent-tour` group/`text_alternative`/`aria-describedby` checks.

**U12 contract hardening + re-record** (`ca9cb60f6`, `ac03df63b`, `5547465ff`, `4c9030990`): verbatim reference controller pinned in `video-playback.md` (deferred `data-src`, `userPaused` flag, scroll-exit `pause()`, denial → `controls` + `data-video-toggle` reveal); builder docs point at it; clips lengthened (intro 5s, silent-tour 4s); second re-record; spine `pageAssetRefs` ignores trailing-slash route links; `default-browser-policy.ts` allowlists the U6 spec.

## Commands run (results)

- `bun install --frozen-lockfile` (flock'd): 619 packages, clean — every wave.
- `bun run hooks:parity`: 23 pass / 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings in `test-audit-backlink-portfolio` only).
- `bun run hooks:typecheck`, `skills:typecheck`: clean.
- `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` + `media-intake-spine.test.ts`: 32 pass / 0 fail (lane, final).
- `bun run test:canonical-section-coherence`: all pass incl. new video fixtures.
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test`: 22/22 pass incl. 4 playback cases (slowest 84.6s).
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test`: 17/17.
- `bun test --isolate ./.claude/skills/_shared/libraries/static-http.test.ts`: 8/8 (new 206/416 cases).
- Recordings: `bun .claude/workflow/scripts/record-mockup-video.ts` ran three times total (initial 11m37s, re-record ~11m for silent-tour, final ~12m under hardened contract) — exit 0, all stage assertions pass, `all_tier_pass`.
- Playwright acceptance: `MOCKUP_VIDEO_PROOF_DIR=… npx playwright test mockup-video-playback.spec.mjs --trace=on` — **12 passed (28.4s)** on the final fixture: background muted autoplay on-screen, pause persists, reduced-motion zero video requests, denial affordance, content no-autoplay/unmuted/seek/caption cues, `silent-tour` alternative rendered. Wall time ~29s.
- Lens live (criterion 6, grant `grants[0]`): `bun --env-file=<framework root>/.env integrations/lens/scripts/prove-mockup-video.ts` — PROOF PASSED; output and record appended to `readiness.yaml` `proofs`. Wall time ~2 min. Note: raw `LENS_PROJECT_API_KEY_PROD` as Bearer now 401s; the script exchanges it via `POST /v1/auth/token` (same identity, same grant scope) — recorded in the proof entry.
- `bun run hooks:selftest`: **3318 tests, 3315 pass / 3 todo / 0 fail** (142s) on the final fixture.
- `bun run test:changed` (AKROGON_BASE=36d3c7f98): 142/142 leaves selected, 0 fail (ran by U7 after the ownership fix).

## Criterion map

- C1 staging/typed group/no `images[]`: `mockup-bundle.test.ts` video cases + `selection-publish.test.ts` + composition fixtures. ✓
- C2 background behaviors: spec cases per page + probe `playback-background-reduced-motion`. ✓
- C3 content behaviors: spec `intro-clip` case + probe `playback-content`. ✓
- C4 text alternative: `silent-tour` spec case (aria-describedby/inline) + spine assertion. ✓
- C5 probe record + denial/decode split: `playback-corrupt` self-test (`decode_failure:true, autoplay_denied:false`). ✓
- C6 Lens live: `prove-mockup-video.ts` passed run, recorded in readiness. ✓
- C7 browser acceptance: the spec (trace on, video off, headless Chromium). ✓
- C8 recorded real run: `fixtures/mockup-video/` sessions + walk + README; replayed by spine stage 5. ✓
- C9 spine stage 5 real, stand-in deleted. ✓

## Known limitations

- Denial simulation in headless Chromium requires stubbing `play()`'s rejection (muted autoplay is exempt from `--autoplay-policy` flags); the affordance path is exercised genuinely, the rejection is injected.
- "Sound allowed" = `muted === false` + playback progress; audible output is unmeasured headless.
- Probe records statuses; verdicts stay in the rendered review phase per design.
- The U1 stale-map rerun yields a current holds-only map (optimizer holds un-encodable sources rather than crashing) — staging then succeeds with `video_groups: []`; asserted as live behavior.

## Unverified criteria

None. All 9 done-criteria carry pasted evidence above.

## check.fix U13 — accessible pause control + contract reconciliation (B/F1, A/F1)

Worktree leaf at `c7fff82be` on `e9367bd4f`.

Changed files and reasons: `kit/video-playback.md` (toggle markup drops `hidden`; reference controller gains `systemPause` compensated scroll-exit pause, `aria-pressed` + `data-label-*` label syncing so styled toggles need no script rewrite, toggle handler wired before the reduced-motion gate, denial = native controls only; contract presents the controller as the sanctioned implementation and explicitly admits functionally equivalent controllers — parent ruling, the required behaviors are the binding norm; visitor-pause persistence scoped to the toggle path with the native-controls-post-denial residual named). Builder docs `variant-builder.md`/`page-builder.md`/`whole-skill-page-mockups.md` point at verbatim emission of the reference. `record-mockup-video.ts` capture asserts the functional invariants (visible toggle, `userPaused` marked on toggle click, autoplay gated, no unconditional listener mark with unflagged controller pause, reduced-motion check, controls on denial). `mockup-video-playback.spec.mjs` pauses through a real `page.click` on `[data-video-toggle]`, asserts the toggle visible during autoplay, proves off-screen pause+resume before the click, asserts controls on denial, adds a reduced-motion toggle click, and statically requires the non-hidden toggle. `playback-probe.mjs` `PAUSE_PERSIST_EXPR` clicks `[data-video-toggle="<use_id>"]` derived from `use_id` (ran:false -> `paused_persists:'unknown'`); `rendered-variant-review.md` names that unknown a gap. Self-test fixture `variant-01-bg.html` updated to the revised controller + visible toggle (map sha256 updated). `fixtures/mockup-video/` fully re-recorded (6th run; runs 1-5 each ~10 min failed capture on nonconformant emitted controllers — evidence for the parent ruling that verbatim emission is not reliable at the pinned tier; the accepted run emits the reference verbatim on both pages).

Tests run: spec 12/12 (28.5s) on the re-recorded fixture incl. real toggle click, off-screen pause+resume, reduced-motion toggle click, denial controls; `media-intake-spine.test.ts` 18 pass/0 fail (no assertion changes); `review-variants.mjs --self-test` 22/22; `hooks:selftest` 3315 pass/3 todo/0 fail; `hooks:parity` 23/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings only); `hooks:typecheck` clean. Fails-before: committed old fixture rejected at spec collection (toggle emitted hidden) and at capture.

Known limitations: a pause via native controls (present only after autoplay denial) may not persist across scroll re-entry — named in the contract and accepted by the parent ruling; the toggle is the binding norm. Denial is still simulated by injecting a NotAllowedError rejection (headless Chromium exempts muted play). Recording remains probabilistic at the pinned tier; capture gates nonconformant output.

Unverified criteria: none — all brief-13 criteria verified on the committed recording.

# Review A — mockup-video-delivery (check.review)

Base: `36d3c7f9839f3c18df466ef03f80581b744dd6ee`
Reviewed head: `4c9030990` (11 leaf commits)

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/mockup-bundle.test.ts`: 32 pass / 0 fail.
- `bun run hooks:parity`: 23 pass / 0 fail; `contracts:verify`: ok (pre-existing warnings only); `hooks:typecheck`, `skills:typecheck`: clean.
- Report cites: spec 12/12 on the re-recorded fixture, selftest 3315/0 fail, spine 18/18, Lens live proof passed (readiness.yaml `proofs` entry present, bytes/Range/VTT/cleanup recorded).
- Diff inspected file by file: mockup-bundle.ts staging + adapter, playback-probe.mjs, review-variants.mjs wiring, check-review-summary.ts, spec, recorder, prove script, spine stage 5, all doc edits, both recorded pages' emitted markup.
- No AREA.md files in the reviewed diff.
- Report-vs-live checks: `resolveReviewedBundle` has no callers outside tests/prove script (no caller breakage); `LENS_MOCKUP_CONTENT_TYPES` already carries `.mp4/.webm/.vtt/.webp`; the spec's collection-time invariant for `text_alternative` is real and the recorded `video-uses.json` carries `silent-tour`.

## Findings

### Fix

**F1 — `kit/video-playback.md` mandates verbatim emission and bans scroll-exit `pause()`, while both committed proof pages emit deviating controllers that pause on scroll exit.** Realistic source: the leaf's own criterion-8 recording — `delivery/pages/variant-01-dock-ledger.html` (lines ~337-372) adds `autoPausing` plus an `else` branch calling `video.pause()` on scroll exit; `variant-02-harbor-logbook.html` (lines ~320-352) adds `systemPause`/`pauseForScroll()` plus a live `reduce.addEventListener('change')`. Both are accepted evidence that passed the Playwright acceptance and spine stage 5. Consequence today: the contract forbids behavior its own proof demonstrates and improves on (verbatim emission means the muted loop keeps playing while off-screen, wasting decode/battery; the emitted versions pause off-screen and stay correct via the compensation flag). Reviewers reading the contract against the recorded pages see the leaf's own evidence violating normative text — the contract is unenforceable as written, and a future verbatim-emitting builder produces *worse* playback than the recorded pages. Hits criterion 8 (committed recording must embody the contract it proves) and D4 contract coherence. Repair direction for B: amend the contract bullets to require the behaviors (deferred `data-src`, `userPaused` persistence, reduced-motion zero-request, denial affordance) while naming compensated scroll-exit pause a permitted adaptation (it must mark the pause non-user); re-recording to verbatim is the costlier alternative and yields worse output.

### Nits

**N1 — spec header misstates the default `MOCKUP_VIDEO_PROOF_DIR`.** `mockup-video-playback.spec.mjs` header says the default is `<repo>/.temp/mockup-video-e2e`; the code defaults to `os.tmpdir()/mockup-video-e2e`. Deferred: the documented invocation always sets the env var, so evidence never lands at either default in practice; promote if a run is observed hunting logs in `.temp`.

**N2 — `serveStatic` suffix range `bytes=-N` with N > file size emits a malformed `Content-Range` (`bytes -99989-9/10`).** `Math.max(0, size-N)` clamps the slice but the header string still carries the negative start. Deferred: Chromium issues forward ranges and all current consumers are in-repo probes/specs; promote on any consumer showing a range failure trace.

**N3 — `default-browser-policy.ts` comment calls the spec "criterion-8 proof"; the criterion is 7** (8 is the recorded run). Comment-only inaccuracy, zero consequence.

## Verdict

`fix` — F1 gates merge; repair seat owns the contract-vs-evidence reconciliation.

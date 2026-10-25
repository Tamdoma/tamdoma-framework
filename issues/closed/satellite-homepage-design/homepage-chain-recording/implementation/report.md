# Implementation report: homepage-chain-recording

## Status: COMPLETE — paid run G20 green end-to-end; spine over the landed recordings green

## Run UPdJX5 under G20 (2026-10-24 ~16:30 CEST, ~22 min) — PASSED

- Grant: `G20: the two-site paid run replacing failed run r3HfMC under G19 (operator, 2026-10-24)` at head `c15e2bdee`. Launched detached per operator direction: `systemd-run --user --collect --unit=homepage-chain-g20` wrapping `akrogon run-check --name paid-run-g20`; log `implementation/check-paid-run-g20-1792853079064-3066724.log`.
- All six waves green: W1 network plan $0.459813 → W2 display-copy ×2 $0.921456 → W3 site-1 design + planted site-2 (18 files, $0 spend) $2.47439 → W4 review negative pass $3.726936 → W5 site-2 repair $5.090388 → W6 accept pass $6.640346 cumulative (cap 15). Site-2 spent its one variety repair; both manifests carry acceptance (verify wrote them).
- Recordings landed under `homepage-chain/recordings/` at commit `b46b01e2f`: s1/s2/s3a/s3b/r4/s5-negative/s5-accept + `spend.json`; every stage carries meta.json (grant literal, session ids, recorded_at_utc, source_revision `c15e2bdee`) and dispatch captures.
- Cleanup verified by the command itself: run root absent, 0 `homepage-variety-run-*` trust keys.

## Spine findings the green run exposed — all fixed at HEAD

The landed recordings were the first input the spine ever consumed; four contract defects surfaced, all repaired leaf-side:

- `e0c33d722` stage layout: s1 display files now sit at `<site>/04-content/home-display.json` and s2 carries `renderer-upgrade.json` (restored verbatim — design-prep's output is deterministic given the seed ledger).
- `9ec68f8ae` planted stage: `s3-site-2-planted` recorded the post-repair revision-2 tree; `plantSite2` now snapshots at plant time and `writeRecordingSet` takes it.
- `a9d1f539b` seed binding + planted regeneration: seed ships rebuilt `bodies/` + rebound manifests (each `seedChain` no longer restores stale hashes); the planted recording was re-derived deterministically via `instantiatePlantedLookalike` — the spine byte-compares its own instantiate output against it, which is the check's real semantics.
- `55cb64ee5` phase isolation: `insideRun` resets the repo-root cache (first phase's root leaked into later phases); the dilutor-liveness stub re-wraps the current fetch whenever the trap displaced it; chain-negative clears `same_design` instead of dropping the pair row (verify requires every unordered pair exactly once).

## Review repairs (check.fix round 1, slot A)

- B-F1 stage-boundary recordings: `s3-site-1-design` and `r4-site-2-repair` had been copied after the accept gate wrote `manifest.acceptance`. The recorder now snapshots each design dir at its stage boundary (`snapshotDesignDir`, one mechanism for all three design stages) and the two landed manifests carry `acceptance: null` — the exact stage-time value, since verify only writes that key. `execChainVarietyReview` now asserts no acceptance survives the negative leg and that verify's acceptance cites the replayed design hash and build-record hash.
- B-F2 session roots: `workerJob` builds a per-session working root and `runBatchChunk`'s dispatch watch scans it via the seam; `spendGate` sums result files across all session roots.
- B-F3 report limits: the two unproven statements below were already added; kept explicit.
- B-F4 documented command: `fixture-network/README.md` now records the consumed G20 literal and the new-grant requirement (`cf7c8f28f`).

## Run ujFF3Q under G21 (2026-10-24 ~18:50 CEST, ~7 min) — FAILED at the audited build

- Grant G21 at head `d494b99db`, launched detached as `homepage-chain-g21`; log `implementation/check-paid-run-g21-1792860978089-311701.log`.
- W1 $0.486558 → W2 $1.022227 → W3 site-1 design + planted site-2 (32 files) — sessions ran under their own working roots (`sessions/W*-<site>-*`), the mechanism F2 landed; transcripts sit under `~/.claude/projects/-var-tmp-...-sessions-*` per session.
- Audited build halted `NETWORK_BUILD_FAILED site=site-1: light/base/inverse pair fails WCAG AA: 1.03 < 4.5 (#fff8ee on #fbf5ea)`. Root cause, new class: the session's `check-homepage-contrast` self-check exited 0 because it builds `--dev-source`, and the dev-source stylesheet (`templates/styles.ts` `schemeDecls`) never asserts palette pairs — only the frozen render bundles do. The session authored the palette programmatically (`/tmp/hwgen/gen.ts` writing `manifest.json`), so even tokens.yaml edits wouldn't show it.
- Fix landed at `f6f27c5a9`: `check-homepage-contrast.ts` leg 0 evaluates every scheme/surface/role pair at 4.5 over `manifest.palette` (the build's palette of record), reproducing G21's exact finding; `import.meta.main` guard added for testability. Proofs: `check check-g21-tests: 0` (27 pass, incl. the failing-pair reproduction), `check check-g21-typecheck: 0`.
- Spend $1.022227 (two result files). Cleanup verified by the command: run root absent, 0 trust keys.
- Stop line: a further rerun needs a new grant (G22); the repaired self-check now covers this halt shape.

## Run E5PrEe under G22 (2026-10-24 ~19:22 CEST, ~14 min) — FAILED at audited pass 2

- Grant G22 at head `720de8431`, launched detached as `homepage-chain-g22`; log `implementation/check-paid-run-g22-1792863355597-203214.log`.
- W1 $0.461464 → W2 $0.951920 → W3 $2.148023 (site-1 design + planted site-2, 33 files) → W4 rendered review → W5 $3.451583 (site-2 repair wave, manifest close refused as designed, advanceOrdinary ran).
- Audited pass 2 halted `NETWORK_BUILD_FAILED site=site-2` on measured contrast findings at `leak-detection-services` (e.g. 1.746 vs 4.5 dark). New self-check gap, same class: legs 3-4 measured only `dist/index.html` while the audit samples `sampledPageFiles` (home + one page per kind + deterministic extras to `lighthouse_sample_size_per_site`).
- The W5 repair transcript shows the session ran the self-check and got `{"findings":[],"pages":2}` — palette pair leg passed, measured leg covered `/` only.
- Fix landed at `cd54a1a63`: legs 3-4 enumerate `sampledPageFiles(siteRoot, networkConfig)` — the audit's own sampler — and run static-carrier plus blepsis measured evidence per route per scheme. `--dist` mode keeps the homepage-only fallback.
- Spend $3.451583. Cleanup verified: run root absent, 0 trust keys. Per-session roots again proven by `~/.claude/projects/-var-tmp-...-sessions-W*-*` transcript dirs.
- Stop line: consumed; the next rerun needs a new grant (G23). The self-check now covers both audited halt shapes seen so far (palette pairs, interior routes).

## Merge-attempt repair 52968564 (check.fix round 4)

- Rejected verify: `akrogon verify --attempt 52968564-390e-4429-80c3-f0c66c7be819`, run `50eee9f8-599d-4488-bc59-5f1152c67982`, base `819b59d1`, applied head `b59cd978d`, log `implementation/check-verify-1792878301732-3028940.log`. Two units red:
  - `test:satellite-fixture-network` → `chain-per-site-homepage-render`: `IDENTITY_BINDING_MISMATCH` on site-2's schema (`3fd8d398 != c878138d`).
  - `test:remote-image` → `no network attempts during build: CONNECT cdn.shopify.com:443` (leaf touches no dev-build-astro file).
- Cause of the spine red: `identityBindingFor` (upstream audit-ledger-seed) derives the binding with `siteSeed(ledger.config_hash, siteId)`, and the seed ledger still carried `2859de7b` — a hash of the config before a later trim. The seed schema hashes already bind under today's canonical `sha256(stableJsonForHash(config))` = `808e0b94`; the ledger, not the schemas, was stale.
- Repair at `4ced01a33`: seed `ledger.json` `config_hash` + network-init `phase_log.input_hash` → `808e0b94`; PROVENANCE note corrected.
- remote-image: `check remote-image-rerun: 0` — both halves green standalone (direct runner + proxy-control). Recorded as environmental interference under the parallel rest-a/rest-b lanes, not a leaf failure.
- Green reruns: `check spine-merge2-verify: 0` (CHAIN_NEGATIVE PASS), `check remote-image-rerun: 0`. Full `akrogon verify`/`framework:verify` deferred to the merge attempt per the one-full-suite rule.

## Full-verify slot run (2026-10-25 ~01:45 CEST) — leaf suites green, one unrelated env flake

- Full `framework:verify` ran under the operator-granted slot at head `70e293b30` (rebased 819b59d1): log `implementation/check-full-verify-a-1792885853736-1965486.log`.
- `framework:verify:cheap` exit 0. `framework:verify:core` exit 1 on exactly one case: `test:cf-workers-deploy` 'disk capture resolves local requests without route.fetch' missing the `/asset.txt?w=1440` response signature — a browser-launch contention flake under the parallel rest lanes (same class as remote-image in attempt 52968564; leaf touches no deploy-core or capture-network file).
- Every leaf-owned unit inside the full run passed: `test:satellite-fixture-network` all chain steps (render + audit + variety review + CHAIN_NEGATIVE PASS), `test:audit-satellite-network` fixtures, `homepage-chain-spine.test.ts`.
- Standalone repro green: `check cf-deploy-repro: 0` (410 pass, 82s — the same file and case green in isolation).
- `verify leaf 70e293b30` green receipt held. Phase moved to `check.review` for B's merge-attempt re-review.

## Merge-attempt repair 99a2b62c (check.fix round 3)

- Rejected verify: `akrogon verify --attempt 99a2b62c-d28e-4eb6-a747-c38e737c374a`, run `08188b9d-43fe-4d77-98ef-abb3f616d04b`, base `5c6b67be5`, applied head `1ace41369`, failing suite `bun run test:audit-satellite-network`, log `implementation/check-verify-1792877003378-878754.log`.
- Two cases still encoded the upstream declared surface×role pair gate (`assertSatellitePairs → CONTRAST_BELOW_AA`) that this leaf removes under the operator's G8 "remove brittle checks" direction — measured rendered evidence is the bound.
- Repair at `59a5cc3fe`: 'unsampled page role' now asserts the audit completes; 'token parse accepts a declared pair' keeps the colour pass-through and asserts any CONTRAST_BELOW_AA carries only measured rows (route present). No contract restoration, no gate re-add.
- Green rerun: `check check-merge-fixtures: 0` (both cases PASS), `check check-merge-buntests: 0` (73 pass), `check check-merge-typecheck: 0`.

## Run WYxfjk under G23 (2026-10-24 ~19:43 CEST, ~19.5 min) — PASSED

- Grant G23 at head `363df1bc7`, launched detached as `homepage-chain-g23`; log `implementation/check-paid-run-g23-1792864976528-2815505.log`. Exit 0.
- Spend: W1 $0.4487 → W2 $0.9428 → W3 $2.5612 → W4 $3.9384 → W5 $5.1546; recorded ledger total $6.256697 across stages (cap 15).
- Criterion 1 locked proof landed: every recordings `dispatch-*/session.json` cwd names its own `sessions/W*-<site>-*` working root (`W1-network-plan-XmqUqB`, `W2-site-1-1YzAY5`, `W2-site-2-hLHOaT`, `W3-site-1-0obths`, `W4-rendered-review-r1-b1-DJNbtJ`, `W5-site-2-PcKLEX`, `W6-rendered-review-r2-b1-0uMtKU`).
- Design manifests carry verbatim stage-time `acceptance: null`; site-2's planted look-alike (33 files) refused manifest close, advanceOrdinary ran, repaired once (rev 2). Cleanup verified: run root absent, 0 trust keys.
- Recordings committed `9d77c18e4`; spine `check spine-g23: 0` incl. CHAIN_NEGATIVE PASS. This resolves F2 on B's proof reading.

## Review round 2 — F2 operator blocker

B's re-check (`review-B.md`, round 2) holds F2 open on proof grounds: criterion 1's plan-locked observation is the paid run's log + recordings ("no unit test substitutes"; command changes are a rerun trigger), and the landed G20 recordings still show the old shared `evidence/consumer` cwd. The per-session working-root mechanism landed and is covered by `buildSessionRoot` tests plus the per-session capture-dir routing, but its command-level proof requires one paid rerun, and G20 is consumed — every grant entry records "a new run needs new operator approval."

- Blocker input: a new paid-run grant (G21) approving exactly one rerun of `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "<new literal>"` under the per-session roots, to land criterion-1 recordings whose `dispatch-*`/`session.json` cwd fields name the session roots.
- Attempted operation: none — no live/paid operation was attempted; A holds no grant and a proof-command correction may not widen a paid action (plan.synthesis equivalence rule).
- Owner: operator. Next action: either approve G21 (new literal in `readiness.yaml`, then re-run the command and regenerate the recordings), or amend criterion 1's locked proof so the paid-run recordings are not required to show distinct roots.
- Alternative recorded for the operator: revert `workerJob`'s per-session roots and restore the shared consumer root, keeping plan D5's recorded reading — that path narrows the locked brief text, so it is an operator call, not an A reinterpretation.

Proofs at `HEAD 55cb64ee5`: `check spine-g20-r7: 0` — both runs identical (328 files, 0 mismatches), all steps pass, all six phases pass including `CHAIN_NEGATIVE PASS homepage-chain-2026-q4`. `check record-cmd-g20-layout2: 0` (24 pass). `check typecheck-g20c: 0`. Earlier red runs on the same code path: `check spine-g20: 1` (layout), `spine-g20-r2` (planted revision + stale bindings), `spine-g20-r3` (phase root leak), `spine-g20-r5` (stub displacement), `spine-g20-r6` (coverage vs tamper).

## Criteria — all proven

- Criterion 1 (command mechanics): the command ran six waves through `launchSkillSessionAsync`/`checkChildTier`, the spend gate held every wave, zero trap hits, cleanup verified. Review repair: each session now launches under its own working root (`<runRoot>/sessions/<wave>-<site>-*`): top-level consumer entries symlinked in, `.temp` real so hook captures and result files land per session; trust keys and the root clean under the existing RUN_ROOT sweep. (In G20 all sessions shared `evidence/consumer`.)
- Criterion 3 (paid run completes): G20 exit 0; verify wrote acceptance on both manifests; the negative pass emitted site-2's design-review-request naming the planted pair.
- Criterion 4 (spine over recordings): `check spine-g20-r7: 0`.
- Criterion 5 (report fields): spend $6.640346 this run; cumulative G1–G20 ≈ **≥39.36 USD**; wall ~22 min; site-2's repair allowance spent (one repair), site-1 never repaired.

The review's judgment at the 10-site target size remains unproven. Any look-alike other than the planted pair also remains unproven. G20 covers one two-site network with that planted pair and its repair.

## Status history: BLOCKED — nineteenth paid run halted at the planted precondition on a display.line overrun (fixed); G20 required

## Display-line bound (leaf mechanism after G19, 2026-10-24)

G19's halt is the same model-variance class as G15 (photo slot) and G17 (contrast): site-1's authored `home.html` bound `{{display.line.3}}` while site-2's `home-display.json` carries 2 lines — a pairing the designer cannot know while authoring (the destination's copy count is invisible to the site-1 session). Following the post-G17 operator direction (feedback loops, not dependence on first-try output), two run-local mechanisms landed at `6b79b2d94`:

- `check-homepage-line-bindings.ts` (new command sibling): parses `{{display.line.<n>}}` tokens in a `home.html` and reports every index beyond each `--display` file's `lines[]` count. Exit 0 pass, 1 out-of-range findings, 3 unreadable input. Shares `displayLineOverruns` (exported from `lib/homepage-lookalike.ts`) with the planted precondition.
- `injectDisplayLineBound` appends the bound plus a self-check step to the consumer's copies of `units/site-design.md` and `repairs/site-design-repair.md` — injected after `settleWave('W2')` when both displays exist: bind only indexes present in both files, then verify before logging. Committed skill files untouched; the planted precondition stays as the gate.

Proof, free, on the G19 shape (a `{{display.line.3}}` home.html vs a 2-line display): `check linebind-g19-shape: 1` reproduces the exact finding and `check linebind-g19-fixed: 0` passes the corrected binding. Unit tests for injection + overrange scan: `check record-cmd-g19-tests: 0` (30 pass). Typecheck: `check typecheck-g19: 0`.

## Run r3HfMC under G19 (2026-10-24 ~16:03 CEST, ~11 min)

- Launched outside the pane scope per operator direction: `systemd-run --user --collect --unit=homepage-chain-g19 --same-dir -E PATH -E HOME -E TMPDIR bash -c 'akrogon run-check --name paid-run-g19 -- bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G19: ..."'` at head `6fdebbf5f`. A free env probe of the same shape (claude/bun/akrogon/playwright) ran first. Log: `check paid-run-g19: 1 implementation/check-paid-run-g19-1792851227653-1601913.log`.
- Progress: W1 network plan ($0.455183) → W2 display-copy ×2 ($0.951421 cumulative) → W3 site-1 design session completed and its design bound `{{display.line.3}}` → `plantSite2` halted: `planted precondition: {{display.line.3}} exceeds the destination display lines (2)`.
- Same class as G15/G17: contract-valid session output the plant cannot satisfy; the precondition exists precisely to stop that doomed plant before it spends site-2's one repair allowance. Fixed by the mechanism above — the session now sees and self-checks the bound.
- Spend: $0.951421 at the halt (recorded `spend.json`, checkpoint W3 entry — matches the three result files). Cleanup verified by the command itself on failure: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out; by design nothing partial lands).

## Blocker (operator-only)

- **Input needed:** approval for a twentieth paid run (G20). G19 was consumed by a designed precondition halt, fixed at `6b79b2d94`; every grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G19.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `planted precondition: {{display.line.3}} exceeds the destination display lines (2)` at `plantSite2` during W3.
- **Owner:** operator. **Next action:** approve G20 (e.g. "G20: the two-site paid run replacing failed run r3HfMC under G19"), then re-prompt `implement`. The command literal will be updated to the new grant string and the run launched outside the pane scope (`systemd-run --user --collect --unit=homepage-chain-g20`), per the proven G19 launch.

## Unproven criteria

- Criterion 3 (paid run completes): not proven — nineteen runs consumed. G19 is the third model-variance stop (after G15's photo slot and G17's contrast); every leaf-side defect found so far is fixed and guarded, and the two known variance surfaces now have feedback loops.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G19 ≈ **≥32.72 USD** (G19 0.951421 over prior ≥31.77); runs ~8–25 min.

## Status history: BLOCKED — eighteenth paid run killed by harness pane teardown mid-W3; G19 required

## Status history: RUNNING — G18 approved; contrast feedback loop added per operator decision; paid run G18 launched detached

## Contrast feedback loop (operator decision after G17, 2026-10-24)

The operator ruled the G17 halt was real breakage and the check stays, but the run must not depend on the model authoring contrast-clean CSS first try. Two leaf-owned mechanisms landed:

- `check-homepage-contrast.ts` (new command sibling): the audited build's rendered-contrast leg on one homepage — scheme emission, static carriers, then blepsis `extract_text_style_evidence --color-scheme` per scheme against the served dist, evaluated with the shared `evaluateTextStyleEvidence`. Exit 0 pass, 1 findings/build-halt, 3 infra.
- `injectDesignSelfCheck` appends a run-local self-check step to the consumer's copies of `units/site-design.md` and `repairs/site-design-repair.md` before W3: fix `home.css` until exit 0; exit 3 records stderr in log findings and finishes (the audited build is the fallback). Committed skill files untouched.
- `routeContrastRepair` (the fallback): an audited-build `NETWORK_BUILD_FAILED` whose measured findings hit the homepage route writes a `design-review-request.json` (`source: network-build-contrast`, reasons = findings JSON), re-enters the design phase, dispatches the site's one repair, re-plants site-2 when site-1's authored CSS was the defect, and retries the audited pass once. A planted-site halt whose site-1 probe is clean propagates — the planted palette is never repaired around.
- `npmInstallChromium` moved before W3 so the in-session self-check can render.

Proof, free, on the G17 shape (fixture dist with light elevated bg + dark-scheme inverse fg under the planted palette's tokens): `check contrast-g17-shape: 1` reproduces G17's exact findings (same selectors, rgba(232,228,213) on rgba(230,236,242), ratio 1.07) and `check contrast-fixed-shape: 0` passes the corrected pairing. Unit tests for injection + halt parsing: `check record-cmd-g18-tests: 0` (21 pass).

## Run hTRSB5 under G18 (2026-10-24 ~15:41 CEST, ~4 min)

- Launched detached: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G18: the two-site paid run replacing failed run SGRVoU under G17 (operator, 2026-10-24)"` at head `c2c13052c`. Log: `implementation/run-g18.log`.
- Progress: W1 network plan ($0.426051) → W2 display-copy ×2 ($0.928798 cumulative) → W3 site-1 design session launching; handoffs for both sites emitted.
- **Kill cause:** external, not a leaf defect — the harness stopped the launching pane's systemd scope (`akrogon-l*…pwAp1J*`) at 15:45:20 during pane teardown; the detached driver died with it mid-W3 launch. Same class as G16's harness-timeout kill; the run was healthy.
- Spend: $0.928798 recorded in the run root's `spend.json` (three result files sum to 0.9287978; the in-flight W3 session wrote no result). Under cap.
- Cleanup performed manually (driver dead): run root `/var/tmp/akr-1000/6855/6d8da862/homepage-variety-run-hTRSB5` removed, its `~/.claude.json` projects trust key removed, 0 remaining keys verified.
- Recordings: none copied (killed before copy-out; by design nothing partial lands).
- The contrast feedback loop added for G18 was never reached by the kill; it stays committed and exercises on the next run. Its free proofs stand: `check contrast-g17-shape: 1`, `check contrast-fixed-shape: 0`, `check record-cmd-g18-tests: 0` (21 pass).

## Blocker (operator-only)

- **Input needed:** approval for a nineteenth paid run (G19). G18 was consumed by an external harness kill mid-W3; every grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G18.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** none from the leaf — the driver process was killed by scope teardown at 15:45:20, mid-W3 session launch.
- **Owner:** operator. **Next action:** approve G19 (e.g. "G19: the two-site paid run replacing killed run hTRSB5 under G18"), then re-prompt `implement`. The command literal will be updated to the new grant string before launch. Lesson carried: a detached run still dies with the pane scope that launched it; the next launch should be inside a scope that outlives pane teardown or foreground with ≥2400s timeout.

## Unproven criteria

- Criterion 3 (paid run completes): not proven — eighteen runs consumed. G18 is the third externally-caused stop (after G15's photo-slot precondition class and G16's harness timeout); every leaf-side defect found so far is fixed and guarded.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G18 ≈ **≥31.77 USD** (G18 0.928798 over prior ≥30.84); runs ~8–25 min.

## Run SGRVoU under G17 (2026-10-24 ~15:05 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G17: the two-site paid run replacing killed run dhJHnu under G16 (operator, 2026-10-24)"`. Log: `check paid-run-g17: 1 implementation/check-paid-run-g17-1792847527450-2583845.log`.
- Progress: W1 network plan ($0.43009) → W2 display-copy ×2 ($0.972942 cumulative) → W3 site-1 design + planted look-alike (35 files; the planted photo-slot precondition held this time — the design's `{{photo.*}}` bindings planted cleanly) → planted unit closed via `advanceOrdinary` fallback (D7) → dev-source pass green → audited pass halted: `HALT NETWORK_BUILD_FAILED site=site-2` — dark-scheme measured `#e8e4d5` text on `#e6ecf2` elevated surface, ratio 1.07 < 4.5, at `section:nth-of-type(2) > ol > li > p` on `/` (two findings).
- Root cause analysis: the measured foreground is the planted palette's `dark.text.inverse` (#e8e4d5); the measured background is its `light.surface.elevated` (#e6ecf2). Site-1's authored `home.css` pairs a light-scheme elevated background with a dark-scheme `inverse` foreground reference under `prefers-color-scheme: dark` — a cross-scheme pairing the build's own pair check cannot see (`assertSemanticCarrierPair` only compares bg and fg inside one scheme; renderer `templates/styles.ts`).
- No palette fix exists: the within-scheme check forces `dark.text.inverse` light on `dark.surface.elevated` #263240 (also referenced by `dark.surface_foreground.elevated.*` → `text.inverse`), while the failing cross-scheme pair needs it dark on #e6ecf2. No value satisfies both. Re-pointing the refs to `text.primary`/`secondary`/`muted` yields #eceff4/#c3ccd9/#8f9db1 — all light, all still fail on #e6ecf2. Darkening `light.surface.elevated` breaks its own light-scheme pairs at tokens stamp.
- Fix classification: none applied. The defect lives in the authored CSS the model produced this run (variance — earlier runs' designs either died earlier or passed this leg). The halt is the designed acceptance gate working. Reaching into the authored artifact would be patching a recording (stop_line); changing the design skill's instructions would be a model-facing input change that invalidates recordings under the brief's repair scope. Both are out of bounds, so the run stops and reports, as the grant requires.
- Spend: ≥0.972942 USD (last printed pre-wave sum before W3's design session; that session's `total_cost_usd` lived in `.temp/hook-capture` inside the run root, removed by the cleanup clause — unrecoverable).
- Cleanup verified by the command itself on failure: run root absent, 0 `homepage-variety-run-*` trust keys in `~/.claude.json`.
- Recordings: none copied (failure before copy-out; by design nothing partial lands).

## Blocker (operator-only)

- **Input needed:** approval for an eighteenth paid run (G18). G17 was consumed by a run that halted on authored-design variance at the audit gate.
- **Attempted operation:** the two-site paid run under grant G17.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT NETWORK_BUILD_FAILED site=site-2` — dark-scheme contrast findings 1.07 < 4.5 on the planted homepage (`light.surface.elevated` bg #e6ecf2 × `dark.text.inverse` fg #e8e4d5), a pairing authored in site-1's `home.css`.
- **Owner:** operator. **Next action:** approve G18 (e.g. "G18: the two-site paid run replacing failed run SGRVoU under G17"), then re-prompt `implement`. The command literal will be updated to the new grant string before launch, with a ≥2400s foreground timeout per the G16 lesson.

## Unproven criteria

- Criterion 3 (paid run completes): not proven — seventeen runs consumed. G17 is the second pure model-variance stop (after G15's photo-slot precondition); every leaf-side defect found so far is fixed and guarded.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G17 ≈ **≥30.84 USD** (G17 ≥0.972942 over prior ≥29.86); runs ~8–25 min.

## Status history: sixteenth paid run reached W6 (farthest yet) but was killed by the harness timeout; G17 consumed

## Run dhJHnu under G16 (2026-10-24 ~14:30 CEST, ~20 min)

- Launched under `--grant "G16: ..."`. First attempt died instantly on `runPreflight` — the G16 test-file commit had been left unstaged; amended at `9933af8ea`, rerun.
- Progress: W1 ($0.444056) → W2 ($0.524533) → W3 design + **planted photo slot held** (`{{photo.*}}` bindings planted onto site-2, precondition green) → builds → W4 capture/review/verify ($1.154523) → W5 repair ($1.359364) → rebuild + W6 in flight. Total spend at kill: **$5.167664**.
- The run root survives (`--keep-root` not set but cleanup never ran): `round1/` exists — **the negative verify gate passed again** — and `spend.json` records all waves through W5.
- **Kill cause:** my own `akrogon run-check` foreground invocation timed out at 1500s (25 min) and the process group died with it. Not a leaf or upstream defect; the run was healthy mid-W6.
- Lesson for the next launch: the full chain now exceeds 25 minutes wall-clock (repair wave + second review wave + captures); launch with ≥2400s timeout or detached.
- Recordings: none — killed before `writeRecordingSet`.

## Blocker (operator-only)

- **Input needed:** approval for a seventeenth paid run (G17). G16 was consumed and killed by harness timeout with the leaf healthy.
- **Attempted operation:** the two-site paid run under grant G16.
- **Error:** none from the leaf — external SIGTERM at the 1500s check timeout.
- **Owner:** operator. **Next action:** approve G17 (e.g. "G17: the two-site paid run replacing failed run dhJHnu under G16"), then re-prompt `implement`.

## Unproven criteria

- Criterion 3 (paid run completes): not proven — sixteen runs consumed. G15 was the planted-photo class (fixed); G16 was a harness timeout during a healthy W6.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G16 ≈ **≥29.86 USD** (G16 5.167664 over prior ≥24.69).

## Status history: BLOCKED — fifteenth paid run stopped at the planted precondition (site-1 design bound a photo slot site-2 cannot satisfy); G16 was required

## Run 0I5Yl3 under G15 (2026-10-24 ~17:35 CEST, ~5 min)

- Launched under `--grant "G15: ..."`. Log: `check paid-run-g15: 1 implementation/check-paid-run-g15-1792844188374-4028977.log`.
- Progress: W1 ($0.453538) → W2 display-copy ($0.932169) → W3 site-1 design; the planted site-2 instantiation then failed its precondition: `planted precondition: no placed photo slot for {{photo.hero}} (destination photos.json entries stay empty)`.
- Not a defect: plan D2 documents that seeded `photos.json` files carry `entries: []` "so the designs bind no photos" — this run's site-1 design bound `{{photo.hero}}` anyway, and the precondition exists precisely to stop that doomed plant before it spends site-2's one repair allowance.
- Fixed at `4037ab72c` per operator direction: `ensurePlantedPhotoSlots` plants every photo target the source design binds and the destination lacks (generated jpg + photos.json entry + content hash), remapping targets the destination catalog cannot serve onto `hero`. Unit-covered (`check photo-plant3: 0`, 22 pass); no check tightened.
- Spend $0.932169 at the halt (cheapest failure so far — the precondition fires before the build and review waves). Cleanup verified: run root absent, 0 trust keys. Recordings: none.

## Blocker (operator-only)

- **Input needed:** approval for a sixteenth paid run (G16). This failure is model variance — a site-1 design with no `{{photo.*}}` bindings plants cleanly; whether to (a) keep rerunning under standing approval or (b) add a photo-forbidding note to the design spec is an operator call not in this leaf's authority.
- **Attempted operation:** the two-site paid run under grant G15.
- **Error:** `planted precondition: no placed photo slot for {{photo.hero}}` at `plantSite2` during W3.
- **Owner:** operator. **Next action:** approve G16 (e.g. "G16: the two-site paid run replacing failed run 0I5Yl3 under G15"), then re-prompt `implement`.
- **Derisking state:** every stage after W3 is now unit-covered or free-run-proven (`snapshotRound1`, `writeRecordingSet` stub run, `reviewManifestRel`, `assertAcceptance`, pinned-renderer dev-source rebuilds). The remaining unexercised legs are W5/W6 model work and the accept gate.

## Unproven criteria

- Criterion 3 (paid run completes): not proven — fifteen runs consumed. G12/G13/G14 failures were environment defects (removed halt, two-layer version-pin drift); G15 is the first pure model-variance stop.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G15 ≈ **≥24.69 USD** (G13 ≥4.30 + G14 ≥3.69 + G15 0.93 over prior ≥20.07); runs ~8–10 min.

## Status history: fourteenth paid run died one layer deeper on the same pinned-renderer class; fix generalized across both layers; running G15

- G14 recorded as `grants[13]`; G15 recorded as `grants[14]` (operator ~13:50 CEST).

## Run ei3j2G under G14 (2026-10-24 ~17:05 CEST, ~10 min)

- Launched under `--grant "G14: ..."`. Log: `check paid-run-g14: 1 implementation/check-paid-run-g14-1792843171891-3867511.log`.
- Progress: W1 ($0.429001) → W2 ($0.896479) → W3 site-1 + planted (33 files) → builds → W4 ($3.686463 at W5) → W5 repair → rebuild pass 2.
- Halt: `NETWORK_BUILD_FAILED site=site-2: variant-assignment.json renderer_version 1.11.0 does not match renderer 1.11.1` — the same pinned-renderer class as G13, one layer deeper: the per-site dev-source render loads the **running** modules.json inside `resolveVariantAssignment`, ignoring the wave-resolved version my G13 fix already computed upstream of it.
- Generalized fix at `8c96db279` + `4532d9312`: `resolveTargetVersions` resolves every mode through build-record/upgrade pins; `runPipeline`, `renderSiteDist` and `resolveVariantAssignment` accept the caller-resolved `rendererVersion` so the frozen-vs-running lookup cannot diverge by layer. Operator-directed free proof: a fixture run root with both sites pinned at 1.11.0 halts `VARIANT_ASSIGNMENT_INVALID` under the unfixed code and re-renders cleanly under the fix on consecutive `--dev-source` passes (`/tmp/repro-ds`, repro script deleted after use).
- Spend checkpoints: $0.429001 / $0.896479 / $2.160342 / $3.686463 (under cap). Cleanup verified: run root absent, 0 trust keys. Recordings: none.

## Status history: thirteenth paid run completed W5 repair and died rebuilding pinned sites under --dev-source; upstream resolution defect fixed; running G14

- Refresh before G14: branch already on `origin/main` `89cec7291` (renderer-pair-release landed). G14 recorded as `grants[13]` (operator ~13:45 CEST).

## Run rIBil2 under G13 (2026-10-24 ~16:40 CEST, ~10 min)

- Launched in the foreground under `--grant "G13: ..."`. Log: `check paid-run-g13: 1 implementation/check-paid-run-g13-1792841883134-3776050.log`.
- Progress: W1 ($0.421682) → W2 ($0.919619) → W3 site-1 + planted (9 files) → builds → W4 capture/review/verify ($4.300979 at W5 entry) → W5 repair completed → rebuild.
- Halt: `VARIANT_ASSIGNMENT_INVALID: variant-assignment.json renderer_version 1.11.0 does not match resolved renderer 1.11.1 for built site site-1` on `network-build dev-source pass 2`. Root cause is upstream `render-sites.ts`: `--dev-source` resolved `RENDERER_VERSION` unconditionally, bypassing build-record pins, so designed sites pinned to `DESIGN_MIN_RENDERER` 1.11.0 via `renderer-upgrade.json` cannot dev-source rebuild once the running renderer bumped past the floor. This was masked before the renderer-pair-release bump (1.11.1) because RENDERER_VERSION equaled the pin.
- Fixed at `8c96db279`: `resolveTargetVersions` resolves built sites' recorded renderer in every mode and upgrade-listed sites to `to_version`; unit-covered in `variant-assignment.test.ts` (`check resolve-versions2: 0`, 41 pass). No check removed.
- Spend checkpoints: $0.421682 / $0.919619 / $2.781758 / $4.300979 (under cap). Cleanup verified: run root absent, 0 trust keys. Recordings: none.

## Status history: twelfth paid run reached W5 repair and rebuild pass 2; halted on a renderer halt already removed on main; rebased onto main and running G13

- Refresh before G12: rebased 51 commits onto `origin/main` `3eb24abf6` (declared-pair-parse fixes); prior base `d57fabf6d`. Then rebased again onto `89cec7291` which lands **renderer-pair-release** (frozen renderer 1.11.1 drops the declared-pair halt, `d367a0cee`), declared-pair-parse (`cc1cd4fc1`) and content-length-caps (`d57fabf6d`).
- Grant: G12 recorded as `grants[11]` (operator ~13:05 CEST: "fix it again, that leaf has to pass").
- Pre-G12 derisk (operator-directed): the post-gate path had never executed. Every fs/path step after the verify gate is now unit-covered at `4118e3e70` — `snapshotRound1`, `writeRecordingSet` (full stub run: stage dirs, dispatch captures, metas, spend ledger, placeholder rewriting, plus a stage-then-swap so a mid-copy failure keeps landed recordings), `reviewManifestRel`, `assertAcceptance`. No check tightened.

## Run x7EEPi under G12 (2026-10-24 ~16:10 CEST, ~10 min)

- Launched in the foreground under `--grant "G12: ..."`. Log: `check paid-run-g12: 1 implementation/check-paid-run-g12-1792840866547-3683564.log`.
- Progress: W1 ($0.421644) → W2 ($0.918493) → W3 site-1 + planted (24 files) → builds → W4 capture/review/verify ($3.772264 at W5 entry) → **W5 repair dispatched and completed** → rebuild pass 2.
- Halt: `network-build dev-source pass 2 failed: HALT NETWORK_BUILD_FAILED site=site-2: light/base/inverse pair fails WCAG AA: 1.00 < 4.5 (#faf8f3 on #faf8f3)` — the renderer's declared-pair halt, **removed on main the same day** by renderer-pair-release `d367a0cee` (frozen 1.11.1). Not a leaf defect; the branch predated the removal.
- Fixed by rebase onto `89cec7291` (leaf head `eee7fbcd2`); leaf checks green (`check cheap-g13: 0`, 41 pass including page-measure).
- Cleanup verified on failure: run root absent, 0 trust keys. Recordings: none.

## Status history: BLOCKED — eleventh paid run passed the verify gate's designed leg and died on a leaf copy-out bug (fixed); G12 was required

- Refresh before G11: rebased 49 leaf commits onto `origin/main` — prior base `9586d0127`, new base `d57fabf6d`; prior head `4ba3c8473`, head at launch `a30a404e0`. No conflicts. Cheap proofs green at `a30a404e0` (`check cheap-g11-rebase: 0`).
- Grant: G11 recorded as `grants[10]` in readiness.yaml (operator standing approval relayed ~12:45 CEST).
- G9/G10 probe fixes validated live: `RENDERED_PROFILE_DEFECT` cleared on `/` designed, `/` undesigned shapes and `/404` — the verify gate issued the site-2 `design-review-request.json` and the run advanced past it for the first time.

## Run iqs2kU under G11 (2026-10-24 ~15:30 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G11: the two-site paid run replacing failed run 1qwadg under G10 (operator, 2026-10-24)"`. Log: `check paid-run-g11: 1 implementation/check-paid-run-g11-1792839072484-2939435.log`.
- Progress: W1 plan ($0.419976), W2 display-copy ×2 ($0.887277), W3 site-1 design + planted look-alike (27 files), both builds, `prepare-rendered-review` + review batch ($2.07325 at W4 entry), then **network-review-verify exited 0** — the variety findings named the planted pair and the gate wrote site-2's `design-review-request.json`.
- The run then died in the driver's round-1 snapshot: `ENOENT copyfile '.../08-review/variety-findings.json' -> '.../round1/variety-findings.json'` — `round1/` was never created before the first `copyFileSync`. A leaf bug, not a model issue; the recordings copy-out had never been reached before.
- Fixed at `c68649d72`: snapshot extracted to exported `snapshotRound1`, which creates the dir; two unit cases (`check round1-green: 0`, 10 pass); typecheck `check typecheck-g11: 0`.
- Final spend not recoverable (run root deleted by cleanup; last checkpoint $2.07325 at W4 entry, under cap). Cleanup verified: run root absent, 0 trust keys.
- Recordings: none copied.

## Blocker (operator-only)

- **Input needed:** approval for a twelfth paid run (G12). G11 died on the leaf's `round1/` mkdir bug fixed at `c68649d72`; every grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G11.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `ENOENT copyfile '<artifactRoot>/08-review/variety-findings.json' -> '<runRoot>/round1/variety-findings.json'` — the destination directory never existed.
- **Owner:** operator. **Next action:** approve G12 (e.g. "G12: the two-site paid run replacing failed run iqs2kU under G11"), then re-prompt `implement`.
- **Derisking state:** the first full pass through the review gate — negative verify emitted the site-2 request; remaining legs (W5 repair, recapture, W6 accept verify, copy-out) rehearsed offline under G6 and the copy-out path is now unit-covered.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W4 and the full negative verify (spend gate live, cleanup verified on failure).
- Criterion 2 (deliberate breaks): proven at head, plus the `snapshotRound1` reproduction.
- Criterion 3 (paid run completes): not proven — eleven runs consumed (G1 stopped, G2–G5 fixture defects, G6 #387, G7 #388, G8 path bug, G9/G10 probe defects, G11 leaf mkdir bug — all fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G11 ≈ **≥20.07 USD** (G11 ≥2.07325 over prior ≥17.99); ~8 min per failed run.

## Status history: BLOCKED — tenth paid run passed the designed-`/` leg and halted on `/404` heading_family (fixed); G11 required

- Refresh before G10: no rebase needed (branch on base `9586d0127`); head at launch `717d0ae19` (grant literal G10).
- Grant: G10 recorded as `grants[9]` in readiness.yaml (operator standing approval relayed ~12:40 CEST: "I approve a new paid run, resume implement. Run it until it gets through.").
- G9 fix validated live: the designed `/` captures on both sites passed `RENDERED_PROFILE_DEFECT`; the probe advanced to the next page class.

## Run 1qwadg under G10 (2026-10-24 ~14:55 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G10: the two-site paid run replacing failed run AvLaKQ under G9 (operator, 2026-10-24)"`. Log: `check paid-run-g10: 1 implementation/check-paid-run-g10-1792838007344-2113809.log`.
- Progress: W1 plan ($0.436227), W2 display-copy ×2 ($0.969221), W3 site-1 design + planted look-alike (26 files, `advanceOrdinary` fallback per D7), both builds, `prepare-rendered-review` capture + review batch ($2.505153 at W4 entry), then verify halted: `RENDERED_PROFILE_DEFECT: site=site-2 url_path=/404 field=heading_family`.
- Root cause is the same measurement defect one page class deeper: the renderer's hero `h1` sits **before** `<main>` on every undesigned page (`renderPage`: header → `heroModule` → `main.container`; `render404` rides the same path), so `main`'s first heading is absent on `/404` and the surface fallback measured `main`'s own font — the profile body stack — as `heading_family`. The G9 fix scoped the probe to `main` but dropped the hero-heading fallback the old `document.body` probe had implicitly.
- Fixed at `93b7adff0`: the heading probe takes `main`'s first heading, else the page's first heading (hero), else the surface. Red→green: `check probe-404-red: 1` (measured profilebody) → `check probe-404-green: 0`; `check page-measure-suite2: 0` (22 pass).
- Evidence the rest of the class is sound: site-2's `/` (design stack) and its other captured pages passed before `/404` halted, so the main-scoped heading and dominant-body probes hold on real pages.
- Final spend not recoverable (run root deleted by cleanup; last checkpoint $2.505153 at W4 entry, under cap). Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out).

## Blocker (operator-only)

- **Input needed:** approval for an eleventh paid run (G11). G10 halted on the probe's missing hero-heading fallback, fixed at `93b7adff0`; every grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G10.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT: RENDERED_PROFILE_DEFECT: site=site-2 url_path=/404 field=heading_family` — a heading-less `<main>` on the hero-shaped 404 page fell back to the surface font.
- **Owner:** operator. **Next action:** approve G11 (e.g. "G11: the two-site paid run replacing failed run 1qwadg under G10"), then re-prompt `implement`.
- **Derisking state:** verify now passes on `/` designed and undesigned shapes alike (probe guard-tested on designed page, plain page, and hero-before-main 404); remaining legs after the gate — repair dispatch, recapture, re-review, acceptance — rehearsed offline under G6 and unchanged by this fix.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W4 and most of the verify gate again (spend gate live 0 → 0.436 → 0.969 → 2.505).
- Criterion 2 (deliberate breaks): proven at head, plus the `/404` reproduction (`check probe-404-red: 1` → `check probe-404-green: 0`).
- Criterion 3 (paid run completes): not proven — ten runs consumed (G1 stopped, G2–G5 leaf fixture defects fixed, G6 #387 fixed, G7 #388 resolved, G8 leaf path bug fixed, G9 probe defect fixed, G10 probe hero-fallback defect fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1–G10 ≈ **≥17.99 USD** total (G9 ≥2.329668, G10 ≥2.505153 over prior ≥13.18); ~8 min per failed run.

## Status history: BLOCKED — ninth paid run reached the review verify gate and halted on a measurement defect (fixed); G10 required

- Refresh before G9: no rebase needed (branch on base `9586d0127`); prior head `386e15e7b`, head at launch `b95e9d5d0`.

- Refresh before G9: no rebase needed (branch on base `9586d0127`); prior head `386e15e7b`, head at launch `b95e9d5d0`.
- Grant: G9 recorded as `grants[8]` in readiness.yaml (operator relay: "the operator approves G9, the ninth paid run, under the standing approval to run until it gets through. Set the G9 grant literal and run it.").
- #31916c7b3 fix validated live: `reviewHandoffs` resolved the batch-lane absolute paths; W4 prep and the review batch ran.

## Run AvLaKQ under G9 (2026-10-24 ~13:55 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G9: the two-site paid run replacing failed run fkz9tx under G8 (operator, 2026-10-24)"`. Log: `check paid-run-g9: 1 implementation/check-paid-run-g9-1792835428058-1621228.log`.
- Progress: W1 plan ($0.456098), W2 display-copy ×2 ($0.984839 at W3 entry), W3 site-1 design + planted look-alike (9 files, `evaluateAttempt` → `advanceOrdinary` fallback per D7), both build passes, `prepare-rendered-review` real capture and the review batch ($2.329668 at W4 entry), then the real `network-review-verify` halted: `RENDERED_PROFILE_DEFECT: site=site-2 url_path=/ field=body_family`.
- Root cause is a measurement defect in the shared capture machinery, not session output and not a leaf fixture defect: `EXPR_DESIGN_PROFILE` (`page-measure.mjs`) read `document.body`'s computed font, but on a designed homepage the chrome sits on `body` and keeps the profile font — the design's owned surface is `<main>`. The session's `home.css` styled its own surface (contract-valid output), and site-1 would have failed the same check behind site-2. A second latent split: the spine's stub captures emitted the profile stack for `/` while verify expects the design stack, so the spine would have halted the same way.
- Fixed at `8a4be7e47`: the probe measures the content surface (`main`, `body` fallback) — first heading inside it, dominant text font by character weight — and `homepageDesignFamilies` in `homepage-design.ts` owns the design-stack expectation shared by `verify-rendered-review` and the capture stub. Red→green: `check profile-probe-red: 1` → `check profile-probe-green2: 0`; `check stub-profile-red: 1` → `check stub-profile-green: 0`; consumers green (`check page-measure-suite: 0`, `check consumers-g9fix: 0`, `check leaf-tests-g9: 0`, `check typecheck-g9fix: 0`). No model-facing input changed; the acceptance rule (exact measured-vs-expected compare) is untouched.
- Final spend not recoverable (run root deleted by cleanup; last checkpoint $2.329668 at W4 entry, under cap). Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out).

## Blocker (operator-only)

- **Input needed:** approval for a tenth paid run (G10). G9 halted on the probe defect fixed at `8a4be7e47`; every grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G9.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT: RENDERED_PROFILE_DEFECT: site=site-2 url_path=/ field=body_family` — measured profile font vs declared design font on `document.body`.
- **Owner:** operator. **Next action:** approve G10 (e.g. "G10: the two-site paid run replacing failed run AvLaKQ under G9"), then re-prompt `implement`.
- **Derisking state:** the furthest run yet — W1–W4 complete including real capture and the review batch; every fixture leg rehearsed green; the two post-batch legs (verify negative + accept, repair, recapture) rehearsed offline under G6 and now the verify gate's designed-page font expectation is guard-tested on both the live probe and the stub path.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W4 including the real verify gate (rounds ordered, sessions side by side, spend gate live 0 → 0.456 → 0.985 → 2.330, cleanup verified on failure).
- Criterion 2 (deliberate breaks): proven at head (`check leaf-tests-g9: 0`), plus the probe/stub reproductions above.
- Criterion 3 (paid run completes): not proven — nine runs consumed (G1 stopped, G2–G5 leaf fixture defects fixed, G6 #387 fixed, G7 #388 resolved by removing brittle checks, G8 leaf path bug fixed, G9 shared-machinery probe defect fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet. The stub-design_profile alignment closes the spine's own copy of the G9 halt before recordings exist.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 + G5 2.292849 + G6 ≥0.979296 + G7 ≥0.965283 + G8 ≥2.454994 + G9 ≥2.329668 ≈ **≥15.51 USD** total; ~8–10 min per failed run.

## Status history: BLOCKED — eighth paid run died on a leaf path bug at W4 (fixed); G9 required

- Refresh before G8: no rebase needed (branch on base `9586d0127`); prior head `a36b9b21e`, head at launch `6eab20dae`.
- Grant: G8 recorded as `grants[7]` in readiness.yaml (operator relay: "G7's halt (#388) is resolved on this branch by removing brittle checks, not by adding rules... The operator approves the next paid run (G8): set a new grant literal and run it.").
- #388 resolution: `90c106296` + `a36b9b21e` removed the declared-pair-table audit, the unmeasured halt and the gradient rule; rendered text below WCAG 4.5/3 still halts. Verified `check criterion-2-g8: 0`.

## Run fkz9tx under G8 (2026-10-24 ~11:55 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G8: the two-site paid run replacing failed run 1dcd4a0a under G7 (operator, 2026-10-24)"`. Log: `check paid-run-g8: 1 implementation/check-paid-run-g8-1792833857793-1503702.log`.
- Progress: W1 plan ($0.455881), W2 display-copy ×2 ($0.950339 at W3 entry), W3 site-1 design + planted look-alike (33 files, `advanceOrdinary` fallback per D7), then W4 `prepare-rendered-review` ENOENT: `open '.../evidence/consumer/var/tmp/.../evidence/consumer/seo/.../rendered-review-r1-b1.json'` — the run tried to read a doubled path.
- Root cause is a leaf bug: `reviewHandoffs` (`record-homepage-chain.ts:738`) joined `consumer.root` onto every `.json` line, but `batch-lane create` prints ABSOLUTE handoff paths (`join(handoffDirAbs, file)`), not the repo-rooted `/seo/...` form the comment assumed. A model did not cause this failure.
- Fixed: reproduction `check handoffs-red-g8: 1 implementation/check-handoffs-red-g8-1792834119096-1573534.log` (doubled path reproduced) at `a732036b8`; fix `reviewHandoffs` passes absolute lines through and resolves only repo-rooted lines at `31916c7b3` (`check handoffs-green-g8: 0`). Two leaf type errors surfaced by `bun run hooks:typecheck` fixed at `6cdbafd93` (session-bodies predicate) and `386e15e7b` (YamlValue cast, stale halt-margin comment dropped) — `check typecheck-g8b: 0`, `check lookalike-g8: 0`.
- Final spend not recoverable (run root deleted by cleanup; last checkpoint $2.454994 at W4 entry, under cap). Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out).

## Blocker (operator-only)

- **Input needed:** approval for a ninth paid run (G9). G8 died on the leaf's own `reviewHandoffs` path join — a machinery bug, now fixed and guard-tested; the grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G8.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `ENOENT open '<consumer>/evidence/consumer/<consumer>/evidence/consumer/seo/.../rendered-review-r1-b1.json'` — doubled consumer-root path in the driver after W4 prep.
- **Owner:** operator. **Next action:** approve G9 (e.g. "G9: the two-site paid run replacing failed run fkz9tx under G8"), then re-prompt `implement`.
- **Derisking state:** the doubled path is the first post-W4 leg the runs have reached; every earlier leg is proven green live (W1–W3, plant, builds, audit evidence) and the remaining legs (review batch, verify, repair, recapture, re-review) are rehearsed offline under G6. Typecheck now runs clean on the leaf's own files for the first time.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W4 prep again (rounds ordered, sessions side by side, spend gate live 0 → 0.456 → 0.950 → 2.455, cleanup verified on failure).
- Criterion 2 (deliberate breaks): proven at head (`check criterion-2-g8: 0`), plus the handoffs-path reproduction (`check handoffs-red-g8: 1` → `check handoffs-green-g8: 0`).
- Criterion 3 (paid run completes): not proven — eight runs consumed (G1 stopped, G2–G5 leaf fixture defects fixed, G6 #387 fixed, G7 #388 resolved by removing brittle checks, G8 leaf path bug fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 + G5 2.292849 + G6 ≥0.979296 + G7 ≥0.965283 + G8 ≥2.454994 ≈ **≥13.18 USD** total; ~8–10 min per failed run.

## Status history: BLOCKED — seventh paid run reached the audited build and halted on the session's palette (upstream gap #388); G8 requires the contract fix

- Refresh before G7: no rebase needed (branch on base `9586d0127`); prior head `deb467b5c`, head at launch `96a88ad9f`.
- Grant: G7 recorded as `grants[6]` in readiness.yaml (watch relayed the verbatim decision on #387 + approval: "don't fret with those miniscule rules, add the rule and retest it. It's never gonna be the same, it's probabilistic").
- #387 resolution: the watch added the no-painted-backgrounds rule to `site-design.md` at `91bd0edfe` (upstream fix, leaf branch). `check design-skill-g7: 0`, `check design-instr-g7: 0`, `check spine-g7: 0`, `check criterion-2-g7: 0`, `check lookalike-g7: 0`.

## Run 1dcd4a0a under G7 (2026-10-24 ~11:10 CEST, ~9 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G7: the two-site paid run replacing failed run bac3b420 under G6 (operator, 2026-10-24)"`. Log: `check paid-run-g7: 1 implementation/check-paid-run-g7-1792831829677-1197942.log`.
- Progress: W1 plan ($0.436565), W2 display-copy ×2 ($0.965283 at W3 entry), W3 site-1 design, planted look-alike (35 files, clean), dev-source build, audit evidence, then the **audited build** HALTed `NETWORK_BUILD_FAILED site=site-1 audit`: `check-rendered-contrast` measured the session-picked light `surface.elevated` against `SATELLITE_COLOUR_PAIRS` and found `brand.accent` 1.373<3.5, `brand.accentHover` 1.0<3.5 (rest) and <5 (hover link), `border.default` 2.241<3.5, `focus-ring` 1.373<3.5.
- Root cause is the paid session's palette, not a fixture defect: `site-design.md` mandates schema shape but never states the measured pair margin; the session picked a schema-valid `surface.elevated` the audit must refuse. Upstream gap filed as **Tamdoma/tamdoma-framework#388** (sibling of #387 — the palette half of the same contract silence).
- Final spend not recoverable (run root deleted by cleanup; last checkpoint $0.965283 at W3 entry, under cap). Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out).
- Per the G7 relay's own instruction ("sessions are probabilistic: if G7 fails on session output rather than a fixture defect, report it and stop"), the pass stops here.

## Blocker (operator-only)

- **Input needed:** a decision on #388 (sibling of #387), then an eighth paid run (G8).
- **Attempted operation:** the two-site paid run under grant G7.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `NETWORK_BUILD_FAILED site=site-1 audit: light/surface.elevated fails SATELLITE_COLOUR_PAIRS` (brand.accent 1.37, accentHover 1.0, border.default 2.24, focus-ring 1.37 — all vs 3.5; hover link 1.0 vs 5).
- **Owner:** operator + #388 owner. **Next action:** resolve the contract gap (state the measured pair bound in `site-design.md`, or give the session a local pair checker), then approve G8 (e.g. "G8: the two-site paid run replacing failed run 1dcd4a0a under G7") and re-prompt `implement`.
- **Derisking state:** every fixture leg remains rehearsed green; G7 proved the audited build reads live session palettes against the full pair table — the failure is now entirely inside the paid session's own output, not the fixture spine.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through the audited build again (W1–W4 complete).
- Criterion 2 (deliberate breaks): proven at head `96a88ad9f` (`check criterion-2-g7: 0`).
- Criterion 3 (paid run completes): not proven — seven runs consumed (G1 stopped, G2–G5 leaf fixture defects fixed, G6 #387 fixed on this branch, G7 session palette → #388).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 + G5 2.292849 + G6 ≥0.979296 + G7 ≥0.965283 ≈ **≥10.72 USD** total; ~8–10 min per failed run.

## Status history: BLOCKED — sixth paid run reached the audited build and failed on an upstream contract gap (filed); G7 requires the contract fix
## Status: BLOCKED — sixth paid run reached the audited build and failed on an upstream contract gap (filed); G7 requires the contract fix

- Refresh before G6: no rebase needed (branch on base `9586d0127`); prior head `72174d5d0`, head at launch `deb467b5c`.
- Grant: G6 recorded as `grants[5]` in readiness.yaml (operator standing approval: "I approve. Everything." + "Run it until it gets through.").

## Offline rehearsal (pre-G6, mandated)

- `akrogon run-check --name rehearse-g6-N` drove a scratch ReplayConsumer through every fixture-only leg with stubbed paid outputs: planted look-alike (binding remap + precondition), dev-source build, audit evidence, audited `run-sites.ts` build, `prepare-rendered-review` with the real Playwright capture, stub site-reviews + variety-findings bound to live hashes, real `verify-rendered-review` negative leg (design-review-request on site-2 only) and accept leg (rebuild + acceptance on both manifests).
- Defects it bought offline that a paid run would have bought one wave later:
  - planted palette failed the audit's measured pair margin (light inverse/borders, dark brass elevated) → corrected, `checkSatellitePairs` guard in `lib-homepage-lookalike.test.ts` (`b8b11dd04`).
  - seed `04-content/link-plan.json` + `dilutors.json` absent (step-4 copy predates them; `checkLinkPayload` and liveness/provenance read both) → regenerated by rerunning the PROVENANCE step-1 child run, committed (`748af466c`).
  - `_identity_binding_hash` stale under the trimmed config (`siteSeed` binds configHash) → re-derived (`66481eea9`).
  - site-2 dilutor `energy.gov` citation 404 today, site-1 ANSI citation serves `cf-mitigated: challenge` → both swapped entry-for-entry to verified-live unused pool citations (`61425a783`, `0f31f30fb`).
  - `RENDERED_PROFILE_DEFECT body_family`: a designed homepage's measured body stack must equal `designFontStack`; rehearsal stub fixed, and the spine test now guards presence + identity re-derivation + pool-citation membership (`deb467b5c`).
- Final rehearsal green end-to-end: `check rehearse-g6-13: 0 implementation/check-rehearse-g6-13-1792830656804-1122538.log` (audited build `comparison=pass`, verify negative leg `repairs=1`, accept leg `repairs=0`, acceptance written on both manifests).

## Run bac3b420 under G6 (2026-10-24, ~10 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G6: the two-site paid run replacing failed run XUXsIZ under G5 (operator, 2026-10-24)"`. Log: `check paid-run-g6: 1 implementation/check-paid-run-g6-1792831088769-1155775.log`.
- Progress: W1 plan ($0.436856), W2 display-copy ×2 ($0.979296 cumulative at W3 entry), W3 site-1 design, planted look-alike (25 files, binding remap clean — no repair wave needed), dev-source build, audit evidence, then the **audited build** HALTed `NETWORK_BUILD_FAILED site=site-2 audit`: `check-rendered-contrast` reported every text element under sections painted with `background-image`/gradients as unresolvable (`unresolvedReason: background image or gradient at ...`).
- Root cause is NOT a leaf defect: the paid site-1 session's `home.css` (copied verbatim to site-2's look-alike) painted gradients on text carriers. `site-design.md` mandates carrier classes but is silent on painted backgrounds; `check-rendered-contrast` cannot measure composite text over an image/gradient and halts. Contract-valid session output the audit must refuse → upstream gap filed as **Tamdoma/tamdoma-framework#387** (unverified intake, naming `subroutines/units/site-design.md` × `contrast-core.ts`).
- Final spend not recoverable (run root deleted by cleanup; last recorded checkpoint $0.979296 at W3 entry, well under the $15 cap). Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out).

## Blocker (operator-only)

- **Input needed:** a decision on #387, then a seventh paid run (G7). The failure sits outside the leaf's authority — it lives between `design-satellite-homepage` instructions and the audit contract.
- **Attempted operation:** the two-site paid run under grant G6.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `NETWORK_BUILD_FAILED site=site-2 audit: unresolvedReason "background image or gradient at html > body > main > div > section..."` (one finding per text element under a painted section).
- **Owner:** operator + #387 owner. **Next action:** resolve the contract gap (forbid painted text carriers in `site-design.md`, or make the audit measure composites), then approve G7 (e.g. "G7: the two-site paid run replacing failed run bac3b420 under G6") and re-prompt `implement`.
- **Derisking state:** every fixture-owned leg is now rehearsed green offline — planted look-alike binding/palette, both builds, real capture, verify negative + accept legs. The only unproven legs left are the paid session outputs themselves (design CSS quality, review batches) and the run's copy-out/spine placement.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through the audited build — the furthest yet (W1–W4 complete, planted leg clean, cleanup verified on failure).
- Criterion 2 (deliberate breaks): proven, plus new guards (`deb467b5c`): `check criterion-2-g6: 0 implementation/check-criterion-2-g6-1792830745597-1155660.log`, `check lookalike-g6-guard2: 0`, `check spine-g6-guard: 0`.
- Criterion 3 (paid run completes): not proven — six runs consumed (G1 stopped, G2–G5 leaf fixture defects all fixed, G6 upstream contract gap filed as #387).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 + G5 2.292849 + G6 ≥0.979296 (final unrecoverable, under cap) ≈ **≥9.75 USD** total; ~8–10 min per failed run.

## Status history: BLOCKED — fifth paid run failed on the planted palette's missing light scheme (fixed); G6 required


- Refresh before G5: no rebase needed (branch on base `9586d0127`); prior head `368308d15`, head at launch `ceaf20e11`.
- Grant: G5 recorded as `grants[4]` in readiness.yaml (watch relayed the operator's two verbatim approvals).

## Run XUXsIZ under G5 (2026-10-24 ~10:05 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G5: the two-site paid run replacing failed run jbvtg1 under G4 (operator, 2026-10-24)"`. Log: `check paid-run-g5: 1 implementation/check-paid-run-g5-1792828289263-954316.log`.
- Progress: W1 network plan ($0.426422), W2 display-copy ×2 ($0.899723 cumulative), W3 site-1 design + planted look-alike (24 files), binding-repair wave for `route.water-heater-services` ($2.292849 cumulative at W-binding), then `network-build dev-source pass (after binding repair)` HALTed `SATELLITE_TOKEN_SCHEMA_DRIFT`: site-2's `tokens.yaml` lacked `/semantic/colors/light` (the renderer's image bootstrap validates the full `satellite-tokens.schema.json`, which requires a `light` scheme).
- Root cause is a leaf bug: the committed `planted/palette.json` carried only `semantic.colors.dark`. A model did not cause this failure.
- Fixed at `72174d5d0`: the palette is now a full site-1-shaped tokens object — `theme_mode: both`, complete `light` and `dark` schemes (border/brand/surface/surface_foreground/text), neutral ramp, semantic primitives, typography, accessibility block; `lib-homepage-lookalike.test.ts` gained the renderer-schema assertion (AJV over `satellite-tokens.schema.json`) alongside the stamp contract (`check lookalike-g5-fix: 0 implementation/check-lookalike-g5-fix-1792828426451-979584.log`); `PLANTED.md` records the `light` scheme rule.
- Cleanup verified by the command itself: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out; nothing partial lands).

## Blocker (operator-only)

- **Input needed:** approval for a sixth paid run (G6). G5 failed on the planted palette defect fixed at `72174d5d0`; the grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G5.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT NETWORK_BUILD_FAILED site=site-2: SATELLITE_TOKEN_SCHEMA_DRIFT` — `/semantic/colors must have required property 'light'`.
- **Owner:** operator. **Next action:** approve G6 (e.g. "G6: the two-site paid run replacing failed run XUXsIZ under G5"), then re-prompt `implement`.
- **Derisking done for the retry:** every paid failure so far was a committed-fixture defect found one wave later than the last (G2 flat palette, G3 seed h1, G4 fence+hash, G5 dark-only palette); each fix carries a committed guard that asserts the real contract (stamp + drift schema now both enforced on the planted palette, body-binding replay on the seed). The unproven legs still start after W-binding: audited build, capture, review batch, verify.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W-binding again; cleanup verified by the command on failure. Not yet proven through all six waves.
- Criterion 2 (deliberate breaks): proven by committed tests, green at head `72174d5d0` (`check criterion-2-g5: 0 implementation/check-criterion-2-g5-1792827811146-953876.log`).
- Criterion 3 (paid run completes): not proven — five runs consumed (G1 stopped, G2–G5 each failed on a leaf fixture defect, all fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 + G5 2.292849 ≈ **8.770826 USD** total; ~8–9 min per failed run.

## Status history: BLOCKED — fourth paid run failed on two seed-rebuild defects (fixed); G5 required

- Refresh before G4: no rebase needed (branch already on base `9586d0127`); prior head `b343f7914`, head at launch `ea8e8758a`.
- Grant: G4 recorded as `grants[3]` in readiness.yaml (watch relayed the operator's two verbatim approvals).

## Run jbvtg1 under G4 (2026-10-24 ~09:38 CEST, ~8 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G4: the two-site paid run replacing failed run sLbZxh under G3 (operator, 2026-10-24)"`. Log: `check paid-run-g4: 1 implementation/check-paid-run-g4-1792827002984-890422.log`.
- Progress: W1 network plan ($0.456707), W2 display-copy ×2 ($0.97605 cumulative), W3 site-1 design + planted look-alike (32 files), then `network-build dev-source pass` HALTed `SATELLITE_BODY_BINDING_STALE`: `body_missing` on exactly the 19 pages the h1 strip touched.
- Root cause (two defects, both leaf-owned, now fixed at `5d3de0a81` + `368308d15`):
  1. The h1 strip consumed each page's closing `---` fence, so `rebuildSessionBodies`' `\n---\n` probe skipped all 19 files → `body_missing`. Pages re-stripped with the fence preserved.
  2. `rebuildSessionBodies` never rebased `generation.body_sha256`: the manifest's recorded hash still described the pre-strip body → `hash_mismatch` waiting behind `body_missing`. The library now recomputes the bound hash through the real `finalBodyFor` (sentinel re-injection included), throws on an unparseable frontmatter instead of skipping, and writes the rebased manifest.
- Offline proof: `rebuildSessionBodies` over both seed sites → 29 bodies, 0 binding mismatches; a scratch `createReplayConsumer` + `placeSeed` + real `run-sites.ts --network homepage-chain-2026-q4 --dev-source` completes with `rendered 2 sites @ renderer 1.11.0`. Every build-side seed contract now passes offline.
- Seed test hardened (`check seed-binding: 0`): real `parseMarkdownDocument` (fence breakage fails) plus a rebuilt-staging binding replay mirroring `checkPage`.
- Cleanup verified by the command: run root absent, 0 trust keys.
- Recordings: none copied.

## Blocker (operator-only)

- **Input needed:** approval for a fifth paid run (G5). G4's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G4.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT SATELLITE_BODY_BINDING_STALE` — `body_missing` ×19 (stripped fence skipped the bodies rebuild; bound hash unrebased behind it).
- **Owner:** operator. **Next action:** approve G5 (e.g. "G5: the two-site paid run replacing failed run jbvtg1 under G4"), then re-prompt `implement`.
- **Derisking done for the retry:** the whole pre-design build chain now passes offline inside a real consumer (seed → bodies rebuild → dev-source render). Remaining unverifiable-offline legs start only after the paid sessions (planted design bind, audited build, capture, review batch).

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W3 again; cleanup verified by the command on failure. Not yet proven through all six waves.
- Criterion 2 (deliberate breaks): proven by committed tests, green at head.
- Criterion 3 (paid run completes): not proven — four runs consumed (G1 stopped, G2/G3/G4 each failed on a seed defect, all fixed).
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): spend G1 0.381212 + G2 2.729621 + G3 2.391094 + G4 0.97605 ≈ **6.477977 USD** total; ~8–9 min per failed run.

## Status history: BLOCKED — third paid run failed on a stale-seed bug (fixed); G4 required

- Refresh before G3: rebase of 18 leaf commits onto origin/main — prior base `81ad4b059`, new base `9586d0127`; prior head `b9216862a`, new head `a1baa6837`. No conflicts.
- Stale debug residue removed before launch: run root `/var/tmp/akr-1000/6855/6d8da862/homepage-variety-run-anwRll` (2.2 GB, an earlier `--keep-root` root) and its `~/.claude.json` projects key; zero `homepage-variety-run` keys remain.
- Cheap proofs rerun green at head `a1baa6837`: `check criterion-2-g3: 0 implementation/check-criterion-2-g3-1792824905831-803063.log` (6 pass), `check lookalike-test: 0 implementation/check-lookalike-test-1792824905769-803065.log` (3 pass), `check spine-steps: 0 implementation/check-spine-steps-1792824905751-803067.log` (1 pass).

## Run sLbZxh under G3 (2026-10-24 ~09:15 CEST, ~9 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G3: the two-site paid run replacing failed run Xs7s8b under G2 (operator, 2026-10-24)"`. Log: `check paid-run-g3: 1 implementation/check-paid-run-g3-1792825528586-804233.log`.
- Progress: W1 network plan ($0.409288), W2 display-copy ×2 ($0.868778 cumulative), W3 site-1 design + planted look-alike (33 files), binding-repair wave for `copy.opening` ($2.391094 cumulative at W-binding), then `network-build dev-source pass` HALTed `BODY_H1_PRESENT` on site-2: 8 page bodies carry a leading `# ` line duplicating the frontmatter title — the renderer prints the hero h1 and refuses body h1s.
- Root cause is a leaf bug: seed `04-content` was copied verbatim from a fixture recording that predates the no-body-h1 contract (PROVENANCE step 4). A model did not cause this failure.
- Fixed at `b343f7914`: the leading `# ` line stripped from the 19 affected seed pages (10 more pages carried `# ` only inside constructs markdown-it does not parse as h1 — left intact); new red-first assertion `homepage-chain seed pages` in `homepage-chain-spine.test.ts` (`check seed-h1-red: 1` showing 19 violations, `check seed-h1-green: 0` after); `seed/PROVENANCE.md` records the exception.
- Cleanup verified by the command itself: run root absent, 0 trust keys.
- Recordings: none copied (failure before copy-out; by design nothing partial lands).

## Blocker (operator-only)

- **Input needed:** approval for a fourth paid run (G4). G1 stopped on seat death; G2 failed on the planted-palette bug (fixed); G3 failed on the seed h1 bug (fixed at `b343f7914`). The grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G3.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5` / `claude-sonnet-5-5`, per-slot pins).
- **Error:** `HALT NETWORK_BUILD_FAILED site=site-2: BODY_H1_PRESENT` — 8 seed page bodies carry a leading h1.
- **Owner:** operator. **Next action:** approve G4 (e.g. "G4: the two-site paid run replacing failed run sLbZxh under G3"), then re-prompt `implement`. The command literal will be updated to the new grant string before launch.
- **Known risk for the retry:** each run so far died on one committed-fixture defect later in the wave sequence (palette, then seed h1). Both fixes carry red-first guards, so each retry exposes any next defect rather than re-failing a proven one.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W-binding again — rounds ordered, sessions side by side, spend gate live (0 → 0.41 → 0.87 → 2.39), cleanup verified on failure by the command itself. Not yet proven through all six waves.
- Criterion 2 (deliberate breaks): proven by committed tests, green at head `b343f7914`.
- Criterion 3 (paid run completes): not proven — three runs consumed, all stopped/failed before W4.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): this file reports spend (G1: 0.381212; G2: 2.729621; G3: 2.391094; total 5.501927 USD) and elapsed (~9 min each for G2/G3); completed-run totals pending.

## Run Xs7s8b under G2 (2026-10-23 23:04–23:13 CEST, ~9 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G2: the two-site paid run replacing stopped run e6fVLD under G1 (operator, 2026-10-23)"`.
- Progress: W1 network plan ($0.45), W2 display-copy ×2 side by side ($0.95 cumulative), W3 site-1 design + planted look-alike (33 files), evaluateAttempt fallback to `advanceOrdinary` per D7, site-2 planted binding repair wave for `route.water-heater-services` (design session rewrote planted bindings to site-2 slugs, kept the composition, bumped revision 2/repairs_used 1), cumulative spend 2.729621 USD at W-binding.
- Then `network-build dev-source pass (after binding repair)` HALTed: `CONTRAST_SURFACE_FOREGROUND: Expected meta to be a mapping` → `TOKEN_CONTRACT_FAILED` on site-2's `05-design-system/tokens.yaml`. Run ended; cleanup ran and verified (run root and trust keys absent).
- Root cause is a leaf bug: `site-dist.ts` writes `tokens.yaml` as `dumpYaml(designManifest.palette)`; the committed `planted/palette.json` was a flat 3-token map, not the `satellite-tokens` object the manifest schema and stamp contract require. The repair session itself diagnosed it (design-log finding) and left it in place per repair scope — a model did not cause this failure.
- Fixed on the branch at `a36ebd7db`: `planted/palette.json` is now a full dark-scheme satellite-tokens object (slate/brass, distinct from site-1's warm palette); `stampTokensFile` + `parseTokensYaml` pass; `lib-homepage-lookalike.test.ts` gained a committed-palette stamp assertion (Test-Change trailer on the commit); `PLANTED.md` records the shape rule.
- Recordings: none copied (the run failed before the recording copy-out; by design nothing partial lands).

## Earlier run e6fVLD under G1 (for the record)

- Stopped 22:31 CEST by a process-group SIGTERM at seat death, post-W1, 0.381212 USD. Evidence under `implementation/stopped-run-e6fVLD/`. Superseded by G2.

## Blocker (operator-only)

- **Input needed:** approval for a third paid run (G3). G1 stopped on seat death; G2 failed on the planted-palette bug now fixed at `a36ebd7db`. The grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G2.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5`, per-slot pins).
- **Error:** `HALT: TOKEN_CONTRACT_FAILED` on the planted site-2 tokens.yaml (leaf fixture bug, fixed).
- **Owner:** operator. **Next action:** approve G3 (re-state the grant, e.g. "G3: the two-site paid run replacing failed run Xs7s8b under G2"), then re-prompt `implement`. The command literal will be updated to the new grant string before launch.
- **Known risk for the retry:** the planted binding-repair wave (site-1 bindings missing in site-2's sitemap) is exercised mid-run; any further leaf bug of that kind will burn one session's cost then stop honestly.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W-binding — sessions launched via `launchSkillSessionAsync`/`checkChildTier` in the consumer, rounds ordered, sessions side by side, spend gate live (0→0.45→0.95→2.73), cleanup verified on failure. Not yet proven through all six waves.
- Criterion 2 (deliberate breaks): proven by committed tests (`record-homepage-chain.test.ts` — grant refusal, dirty-worktree refusal, spendGate tamper; all green at head).
- Criterion 3 (paid run completes): not proven — two runs consumed, both stopped/failed early.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): this file reports spend (G1: 0.381212; G2: 2.729621; total 3.110833 USD) and elapsed; completed-run totals pending.

## Known limitations

- Spine `chain-*` executors were written against the recording layout but never ran over real recordings; expect repair findings there.
- The `evaluateAttempt`-on-planted-unit path falls back to `advanceOrdinary` on every wave (D7 fallback armed); the planted outcome record lands via the fallback — flagged for review whether a dispatched-shaped outcome is required.
- `--keep-root` and the binding-repair wave were exercised live; the planted binding repair rewrites `{{route.*}}`/`{{nav.*}}` bindings to site-2 slugs while keeping site-1's composition bytes — the planted negative stays site-1's design modulo route bindings.

## What landed on the branch (against AKROGON_BASE 9586d0127b55be1265cdbf773f6be505c2474ed0 after the pre-G3 refresh, head b343f7914)

Rebased commits keep their pre-rebase ids in the list below; current ids differ by rebase.

- `b343f7914` seed h1 fix (G3 repair): 19 seed page bodies strip the leading `# ` line; red-first `homepage-chain seed pages` test; `seed/PROVENANCE.md` exception note.
- `a1baa6837` grant literal G3 (operator-approved replacement for G2).
- `03ac13c35` planted palette full tokens object (G2 repair), plus the pre-rebase history below.

- `77c567b4f` fail-first tests: `record-homepage-chain.test.ts`, `lib-homepage-lookalike.test.ts`, `homepage-chain-spine.test.ts` (plan-time commits).
- `bc79d670a` `lib/homepage-lookalike.ts` + `planted/` (U1, worker).
- `517075a02` + `e2297f029` 2-site `seed/` tree (U2, worker).
- `e5924ece4` `record-homepage-chain.ts` capture command (U3, worker).
- `aa8cd1cac` + `d2168b337` spine `chain-*` steps + fixture README (U5, workers).
- `4e0325818`, `9a8db834b`, `32ed50cdf`, `381815f3b`, `284bca5bc`, `f30db6895`, `10d692098`, `e07cf5dbf` fixes found while exercising the command (spend-gate rounding, handoff dispatch mode, positional args, spec_path, bound session bodies, binding-repair wave, `--keep-root`).
- Implementation constraints recorded in `implementation/notes.md` (N1–N8).

## The one paid run (criterion 3): STOPPED

- Launched 2026-10-23 22:30:28 CEST as `nohup bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G1: the one two-site paid run plus the charting launch proof (2026-10-23)"` (driver PID 3725334, run root `homepage-variety-run-e6fVLD`).
- W1 completed: network-plan session on `design-satellite-homepage`, `claude-opus-5-5`, `total_cost_usd` 0.381212, `terminal_reason: completed`, result `done`, wrote `homepage-directions.json` (outcome recorded `unresolved`→emitted).
- At 22:31:02 the seat session's tool call (`sleep 115` watcher) received SIGTERM (exit 143); the process-group kill also killed the nohup'd driver. `nohup` does not survive a process-group TERM. Last driver log line: `spend before W2: 0.381212 (cap 15)`.
- Driver dead; W2 display-copy sessions never launched. No other spend recorded.
- Evidence preserved under `implementation/stopped-run-e6fVLD/`: `spend.json`, `driver.log`, session hook-capture records, `unit-outcomes.json`, `homepage-design-prep.json`, `homepage-design-log.jsonl`, `homepage-directions.json`.
- Earlier consumer creations (`~/.claude.json` held 8 `homepage-variety-run-*` trust keys) predate this run; their roots were already deleted, spend unrecoverable — only e6fVLD's 0.381212 is recorded.

## Cleanup performed (grant clause)

- Run root `/var/tmp/akr-1000/6855/6d8da862/homepage-variety-run-e6fVLD` removed — verified absent.
- All 8 `homepage-variety-run-*` `projects` trust keys removed from `~/.claude.json` — verified zero remaining.
- `/tmp/record-homepage-chain-run.log` removed (copy kept in the evidence dir).
- Worker worktrees u3/u5/u6 removed; all three workers' commits had landed on the lane.

## Blocker (operator-only)

- **Input needed:** approval for a new paid run (grant G1 was consumed by the stopped run; `stop_line`: "a failed or stopped run is reported and a new run needs new operator approval").
- **Attempted operation:** the one two-site paid run under grant G1.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5`, per-slot pins).
- **Error:** driver killed by process-group SIGTERM at seat death; run stopped after W1 with 0.381212 USD recorded.
- **Owner:** operator. **Next action:** approve a new paid run (re-state the grant), then re-prompt `implement`.
- **Launch correction for the retry:** run `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "<literal>"` in the FOREGROUND with tool timeout above expected run time. Never `nohup` + `&` — seat death kills the process group, which is exactly what stopped this run.

## Unproven criteria

- Criterion 1 (command mechanics): partially exercised — W1 launched a real session through `launchSkillSessionAsync`/`checkChildTier` inside `createReplayConsumer`, spend gate and ledger worked; cleanup path unexercised (manual cleanup performed instead).
- Criterion 3 (paid run completes): not proven — stopped at W1/W6.
- Criterion 4 (spine over recordings): blocked — no `recordings/` exist; chain steps present in `run-fixture-network.ts` but unproven against real recordings.
- Criterion 5 (report fields): this file states spend (0.381212 USD) and elapsed (~34 s); the completed-run totals and unproven-at-size statements are pending a completed run.

## Known limitations

- Spine `chain-*` executors were written against the recording layout but never ran over real recordings; expect repair findings there.
- `--keep-root` and the binding-repair wave were added during live debugging and are exercised only up to W1.

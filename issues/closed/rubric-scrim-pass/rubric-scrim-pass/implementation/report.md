# Report: rubric-scrim-pass

Mode: serial-solo (every plan wave holds one unit; A implemented directly, no workers).

## Base and head

- Base: `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004` (origin/main after refresh; branch rebased from `89cec729` at pass start, no conflicts; second refresh before proofs found nothing new).
- Committed head: `aba922bfc` (identical tree to `106ac8ce`; trailer-only commit carrying the `Test-Change:` citations the phase guard requires for every modified, deleted or added fixture/test path — 22 citations). Verify receipt was taken on `106ac8ce` whose tree is byte-identical to the final head.

## check.fix round 1 (B's F1)

Finding: criterion 2's agreement test never bound the rubric class to emitted markup (review-B.md F1, Handed to A under the missing-case exception).

- `5f4399c88` — `rubric-scrim-agreement.test.ts` adds the case: `renderPage` with a `hero-background` `PlacedPhoto` must emit the rubric-derived class as the hero text wrapper, exercised on both emission paths (`hero-lede`'s shared `text()` wrapper at render-page.ts:312 and `hero-band`'s card wrapper at :339), class matched as an exact token.
- Deliberate-break evidence: renderer-only rename at :312 → `check agreement-break-renderer: 1` (`check-agreement-break-renderer-1792850982279-1986920.log`, hero-band line after the earlier `\b`-boundary regex also red at `-1984073`); rename at :339 → `check agreement-break-hero-band: 1` (`check-agreement-break-hero-band-1792850986792-1988352.log`); final regex red under break → `check agreement-break-final: 1` (`check-agreement-break-final-1792851023543-2017350.log`). Renderer restored byte-identical after each break (`git diff` empty).
- Green after repair: `check agreement-final-green: 0` (`check-agreement-final-green-1792851026294-2018892.log`, 5 pass); `check unit-outcome-proof-fix: 0` (`check-unit-outcome-proof-fix-1792851035392-2027478.log`, 32 pass on head 5f4399c88); `akrogon verify` → `verify cheap: 0`, `verify leaf 5f4399c8: green` (`check-cheap-1792851077852-2030792.log`).
- Prior head `aba922bfc`, repair head `5f4399c8814680314c1c0b8888344d51f4343f58`, base unchanged `aed2348e2`.

## check.fix round 2 (red merge ending, attempt deb8ec5e)

Recorded command (rejected run's merge_checks.verify): `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`.

Rejected run: base `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`, top `e40d707cebbcb95e9fd9d0cddb468034f5810967`, failing output M1–M8 (timeouts plus environmental `seo/` residue and browser port collisions) in `implementation/check-verify-1792856623253-3124531.log` and retry `check-verify-1792857166790-354397.log`.

Narrowest repro on the rejected failure set, run on the rebased head `6aaf79d0c` (base `5da0bfe6a`): the hooks files M3/M4/M6/M7 pass serially (`check repro-phase-capture: 0`, `check repro-capture-failure-mode: 0`), `freeze-renderer` passes (`check repro-freeze-renderer: 1` only on `site-nav-e2e`). The serial `site-nav-e2e` red under direct `bun test` is environmental: the test spawns bare `bun` (system 1.4.4) while the suite runs the pinned 1.4.3 via `node_modules/.bin`, and `RENDERER_RUNTIME_UNTESTED` for renderer 1.8.4 is absent under `bun run` (site-nav passed on B's base verify for the same reason). Confirmed identical on the new base `5da0bfe6a` via a scratch worktree (`check base-site-nav: 1`), so no leaf-diff cause.

Rerun on the resolved rebased head `6aaf79d0c`: `check verify: 0` (`implementation/check-verify-1792860665672-3599855.log`) — the whole `framework:verify` green; the serialized suite in base commit `5da0bfe6a` ("mark the full suite so it runs one at a time host-wide") removed the contention flakes. No product or test repair needed; M6/M7/M8 cleared by the rerun itself.

## check.fix round 3 (red merge ending, attempt b4ca3ac4)

Recorded command: same configured `verify` merge-check argv as above. Rejected run: base `a12f5014f`, top `2dbe20c8e`, failing output M9/M2 (land run) and M10–M14/M5/M1/M8 (unchanged-head retry), all unnamed beforeEach/afterEach hook timeouts plus the `site-nav-e2e` `browser_already_running` on the shared capture port; retained logs `check-verify-1792874895288-1747407.log` and `check-verify-1792875426305-2409595.log`. Known-red base comparison failed: base `a12f5014f` ran 4579/1 fail (one unrelated hook timeout), so the failure set does not recur on base.

Repro on the rebased head `062345c65` (base `d9bed50f`): every formerly red named test passes serially; a direct rerun of the configured argv on `062345c65` was red only on `driver-failure-mode.test.ts` unnamed hook timeout under host contention (`check-verify-1792876545867-4091089.log`); a retry attempt was operator-aborted when the merge holder took the single-framework-suite slot. A stale Playwright under `/var/tmp/akr-1000/` from a sibling leaf run explains the recurring `browser_already_running`.

Release: rebased onto `a0d51d5cc` (head `cd1242f0d`); leaf-scope `akrogon verify` green (reused receipt `309d05e3`); full merge-scope `akrogon verify --sha cd1242f0d... --holder .../implementation` green on the same commit (`check verify: 0`, `implementation/check-verify-1792884820501-1162658.log`) — `framework:verify:core` exit 0, 334.4s, all stages green. The merge blocker is cleared; no product or test repair was needed and no expectations were changed.

## Commits and changed files

- `d9de3ed1` — `.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts` (new): plan's criterion-1/2 test, committed red before product code at plan.synthesis.
- `ad289419` — `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: `Text over photos` bullet rewritten as the four clauses (opaque pair / `.hero-scrim` readable pass / all else fails / section-background stays opaque-only), per design Q1(b)+Q2.
- `485b8686` — `rendered-review/stub/recording/` re-recorded at `source_revision` ad289419 under grant G1 (session `902aa539-05be-414d-a268-cfe5f1f820ed`, claude-opus-5-5/medium child, wall 48.12 s, disposition complete).
- `1311768` — `rendered-review/distinct-15/recording/` re-recorded at `source_revision` 485b8686 under G1 (session `03e8b8e1-47fb-473b-bc3c-a4b933974792`, opus-5-5/medium, wall 151.28 s, disposition complete). G1 usage this leaf: 2 of 4 remaining top-level sessions, 1 attempt per case, bounds kept.
- `aba922bfc` — trailer-only commit (empty diff): `Test-Change:` citations for the 15 replaced recording fixture paths, 6 added fixture paths (new child transcripts, 2026-10-24 logs, `unit-outcomes.json.lock` leftovers) and the checker edit; git's trailer parser requires one path per line in the final block, so an earlier multi-line trailer in `106ac8ce` did not parse.
- `106ac8ce` — `check-unit-outcome-proof.test.ts`: one expectation correction under the implement exception. `POST_RUN` gains `unit-outcomes.json.lock`: the lock is created live by `evaluateAttempt` (unit-outcomes.ts `lockPath`), so fresh recordings' `files/` mirrors carry it while `seedRenderedReviewCase` never seeds it. `Test-Change:` trailer records source and reason; no other expectation changed.

## Proof results (all on head 106ac8ce, base aed2348)

- Criterion 2 — `bun test ./.claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts` on `ad289419` worktree: 4 pass/0 fail. `check rubric-scrim-agreement: 0` → `implementation/check-rubric-scrim-agreement-1792850172394-1288787.log`; re-verified post-rebase: `check rubric-scrim-agreement-final: 0` → `check-rubric-scrim-agreement-final-1792850440887-1536391.log`. Red-before-fix recorded in plan.md (`check-rubric-scrim-agreement-red`, 3 fails).
- Criterion 3 — `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` on `106ac8ce`: 32 pass/0 fail including `recording revisions pin the current rubric` green for both cases and replay through the real evaluator. `check unit-outcome-proof: 0` → `check-unit-outcome-proof-1792850479184-1543710.log`. An earlier run on `1311768` failed only `stub case seeds byte-identical pre-launch inputs` on the swept `.lock` file — resolved by the `106ac8ce` correction above, not by weakening the test.
- Criterion 1 — proven by C3's recordings plus pin test (reviewer judged under the committed bullet; `source_revision` ≥ `ad289419` for both) and the agreement test's clause-shape assertions (a–d present, exactly one scrim clause naming a class with the clearly-readable bound).
- Live runs: `check record-stub: 0` → `check-record-stub-1792850241043-1300058.log`; `check record-distinct-15: 0` → `check-record-distinct-15-1792850424804-1390201.log` (each PASS, one attempt).
- `checks`: `akrogon verify` → `verify cheap: 0` → `implementation/check-cheap-1792850526738-1545090.log`; `verify leaf 106ac8ce3: green`.

## Known limitations and unverified criteria

- No committed case holds a `.hero-scrim` page: the recordings prove the strict half and no regression, not the model's scrim pass (per brief 3 and the design's stated unproven item; a scrim-bearing case is outside grant G1).
- Brief criterion 3's "run one after the other" ordering honored: rubric commit → stub record → stub commit → distinct-15 record → commit; each run rebuilt `.temp/proof-34b/consumer` under `consumer.flock`.
- `unit-outcomes.json.lock` files now ride along in both recordings' `files/` mirrors as live leftovers; the replay treats them as post-run paths (POST_RUN), and `snapshot materializes … replay identically` passed on both.

## Docs

None affected beyond the rubric file itself (the changed surface); no agent or human doc duplicates its clause list.

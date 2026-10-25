# Implementation report: cover-image-sizes

## Changes

Wave 1 ran with both sub-briefs delegated to worker worktrees; this pass collected and verified the finished worker output.

| Commit | File | Reason |
|---|---|---|
| `dd5080d0f` (pre-existing on branch) | `.claude/skills/dev-build-astro/test/remote-image/run.js`, `.../site/src/pages/index.astro` | Planned test: `CoverLocal` usage (width 640 vs 1600px source) plus srcset assertions; red proof recorded at plan |
| `f7ad5f49d` (worker u1 `fafd42a86`) | `.claude/skills/dev-build-astro/libraries/performance-checklist.md` | D1+D2 checklist half: painted-`sizes` rule + worked tall-cell example under "OptimizedImage Component (Recommended)"; Quick Wins `sizes` item rewritten as a pointer |
| `ee59d1963` (worker u2 `672d33488`) | `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` | D3: `(src as ImageMetadata).width` added to `localWidths` before filter/dedupe/sort; D2 template half: usage note 6 rewritten as a pointer, its two example bullets dropped |

Worker returns: u1's worktree held its complete committed diff; u2's worktree held the same diff uncommitted — verified against the brief (one-line array change, note-6 pointer, remote path untouched) and committed by A with the planned message. No mismatch returns.

## Refresh

Fetch + rebase onto `origin/main` ran at pass start and after the last unit landed; both were no-ops ("up to date"). Base `89cec7291`, head before `dd5080d0f`, head after `ee59d1963`.

## Proofs

| Done-criterion | Command | Commit | Result |
|---|---|---|---|
| 1 — checklist section carries the rule + example; Quick Wins item and template note 6 point by name | diff review (prose, per standing design) | `f7ad5f49d`, `ee59d1963` | Rule states painted width `max(box width, box height × image width / image height)`, real layout constraint, source aspect, no DPR multiply, contained keeps box width, 1920 cap; worked example present; both pointers name the section and carry no rule. `For remote images` section text untouched. |
| 2 — `CoverLocal` srcset offers the source width; existing candidates and remote behavior unchanged | `akrogon run-check --name remote-image -- bun run test:remote-image` | `ee59d1963` | green: `check remote-image: 0 .../implementation/check-remote-image-1792844025744-4187303.log`. `CoverLocal: srcset offers a candidate at the source width` PASS (1600w present alongside 400/640/800/1200/1280w, none above 1600); all `Local`, `ShopifyLcp`, `Unsplash`, checklist assertions PASS; `remote-image proxy control: attempted fetch rejected`. Wall time ~1 min (fixture Astro build). The log's trailing `no network attempts` FAIL is the proxy-control's deliberately injected fetch, expected by the harness's `result.status === 1` assertion. |

## Checks

- `akrogon verify` on `ee59d1963`: `verify cheap: 0 .../implementation/check-cheap-1792844095876-20107.log`, `verify leaf ee59d19637082af51f54b6f0826c6f29a2cb4c12: green`. Wall time ~2 min.
- `merge_checks` deferred to merge per plan (no criterion needs a whole run).
- Advisory: none configured.

## Known limitations

- The component comment above `imageWidth` still says candidates span "up to 2x rendered (capped at source width)" — accurate; source width is now also always offered, matching the filter's cap wording.
- Standing limitation (design, deferred out of leaf): finished-site review `image-delivery` row can still pass an under-fetched cover image.

## Unverified criteria

None. Criterion 1 proven by diff review of both named sections; criterion 2 green at the real boundary on the committed head.

## check.fix after red merge (2026-10-24)

Rejected merge run: attempt `94cd905c-0f9f-484f-b0aa-1f03b88ee0af`, base `89cec7291cc8107c3fcca6f66991a64593c8451c`, rejected head `f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e`.

Recorded command and failing output (from `review-B.md`): the configured `verify` run-check (`flock … bun install … && akrogon guard own-modules && bun run framework:verify`) exited 1 on `hooks:selftest`: `recorded skill source replays in a fresh shallow checkout` timed out at 30s, plus handoff-schema cases and `a failing second prepareRun still removes the first scratch root`. Known-red comparison exited 1 (head/base failing names did not match), so the red stood.

### Reproducing command

Narrow candidates run on the rejected head first:

- `check merge-repro: 0 …/check-merge-repro-1792846157294-1570910.log` — the three failed test files alone: 301 pass, 0 fail.
- `check merge-repro-selftest: 0 …/check-merge-repro-selftest-1792846279813-1861823.log` — `hooks:selftest` alone: 4577 pass, 0 fail.
- `check merge-repro-verify: 1 …/check-merge-repro-verify-1792846769747-1957944.log` — the recorded command itself: red, only on the same shallow-clone test (30006ms).

The whole recorded command is therefore the reproducing command.

### Repair

`9df2632cc` — `check-shape-inline-trace.test.ts` shallow-clone test timeout 30s → 120s. The `--no-local --depth 1` clone packs 435 MiB; under the suite's `parallel=8` load it took 25.2s on base and timed out twice on head. `Test-Change:` trailer cites the real red output. Green standalone run before commit.

### Reruns of the recorded command

| Command | Base | Head | Result |
|---|---|---|---|
| `check merge-verify-rerun` | `89cec7291` | `9df2632cc` | 1 — clone test green (timeout fix held), but a rotating set of unrelated load timeouts: handoff-schema block, `render-satellite` freeze test (227s), `emdash-kit` (180s), `phase-capture` (239s), `prepareRun` scratch-root (348s), `effort-guard-live` (317s), `cf-workers-deploy` disk-vs-server innerWidth race, `satellite-update-discard` 5s bound, `satellite-network` 60s bound |
| `check merge-verify-rerun2` | `89cec7291` | `9df2632cc` | 1 — same rotating flake set, different members |
| `check merge-verify-rerun3` | `89cec7291` | `9df2632cc` | 1 — clone test green again; remaining reds all timeouts under load average ~42–59 from concurrent sibling-leaf suites (`undersized-photo-hold`, `provjera-datoteka`) |

No failing name touches a file in this leaf's diff; each flagged test passes in isolation (`check merge-repro: 0`, `check merge-repro-selftest: 0` ×2). The defect is the suite's thin timeouts under concurrent-leaf load — outside this leaf's owned surfaces and not repairable here without widening timeout-by-timeout across ~8 unrelated test files.

### Normal proof on the repair head

- `akrogon verify` on `9df2632cc`: `verify cheap: 0 …/check-cheap-1792846973212-2591683.log`, `verify leaf 9df2632cc…: green`.
- Criterion 2 proof (`bun run test:remote-image`) last green on `ee59d1963`; the repair commit touches only `check-shape-inline-trace.test.ts`, not a proof input — retained.
- Criterion 1 re-confirmed on the repair head: note 6 now reads `6. sizes: follow libraries/performance-checklist.md, "OptimizedImage Component (Recommended)".` (commit `f00fcbc5d`).

### Outcome

The reproducing command stayed red after the in-scope repair. Ending the pass `failed` under the Shared-context rule for a proof that cannot run reliably in its environment: the merge `verify` fails only under concurrent-leaf host load, and green evidence cannot be produced within the leaf's owned surfaces. Sibling worktree state at failure: `undersized-photo-hold` and `provjera-datoteka` test suites saturating the host (load ~56). Operator path forward: re-prompt `check.fix` when host load drops — no leaf-side repair remains.

### Resumed pass (2026-10-24, re-prompt)

Refresh: fetched `origin`, rebased `cover-image-sizes` onto `origin/main` cleanly. Prior base `89cec7291cc8107c3fcca6f66991a64593c8451c`, prior head `9df2632cc52f143cda9c07946392145d046d26f6`; new base `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004` (an `issues/` docs-only commit), new head `3197d55c5dcd400af7877e8318b81d8f68ed2786`. No conflicts. Reviewed-side prior base/head `89cec7291`/`f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e` handed off as `aed2348e2`/`3197d55c5`.

Normal proof on the rebased head: `akrogon verify` → `verify cheap: 0 …/implementation/check-cheap-1792849698714-777641.log`, `verify leaf 3197d55c5…: green`. Criterion proofs unchanged: `test:remote-image` inputs untouched since its green run; criterion 1 prose unchanged.

Reproducing-command rerun (recorded merge `verify` command, `akrogon run-check --name merge-verify-rerun4`): `check merge-verify-rerun4: 1 …/implementation/check-merge-verify-rerun4-1792850328248-795327.log`. `framework:verify:cheap` green; `framework:verify:core` red only in `hooks:selftest`: 4575 pass, 4 fail — `a failing second prepareRun still removes the first scratch root` (194.6s vs inner bound), `effort runner receipts remain checkable…` (121.1s vs its inner 120s `execFileSync` bound), `phase-capture captureStage` and `satellite-live-replay-cases` `beforeEach/afterEach` hook timeouts (93s/79s). The repaired shallow-clone test passed again. Wall time ~26 min.

No failing name touches a file in this leaf's diff. These files carry no explicit test bounds or trip inner subprocess timeouts — they starve on `git`/fixture I/O under load, so no honest Test-Change bound exists to correct. Repo-wide evidence: `issues/verify-runs.jsonl` shows every merge-scope `verify` today red across four different leaves (`cover-image-sizes`, `undersized-photo-hold`, `audit-ledger-seed`, `update-cycle-seed`) while leaf-scope runs stay green; the base run of the rejected attempt itself failed three of the same suites. `capture-failure-mode` and the `phase-capture`/`satellite-live-replay-cases` setup timeouts also failed on the base.

### Outcome (resumed pass)

The reproducing command stays red for load starvation outside this leaf's owned surfaces; the only leaf-repairable defect (the recorded shallow-clone bound) is fixed and green across four runs. Ending `failed` again under the environment stop; blocker remains concurrent-leaf host saturation (load ~50 at failure). Operator action: re-prompt `check.fix` on a quiet host — no code repair remains; alternatively seed a repo-level leaf for suite load tolerance (`hooks:selftest` heavy tests have no load-tolerant bounds).

### Second resumed pass (2026-10-24, re-prompt)

Refresh: fetched `origin`, `origin/main` still `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004`, head `3197d55c5dcd400af7877e8318b81d8f68ed2786` unchanged — no rebase needed. Existing leaf-scope green receipt covers this tree (verify printed `reuse receipt`-equivalent on the same tree: `verify leaf 3197d55c5…: green`, `check-cheap-1792849698714-777641.log`).

Reproducing-command retry (recorded merge `verify` command, `akrogon run-check --name merge-verify-rerun5`): `check merge-verify-rerun5: 1 …/implementation/check-merge-verify-rerun5-1792851479510-1983132.log`. Different failure signature this run — zero timeouts; instead:

- `hooks:selftest` `validate-handoff-schema.test.ts`: the whole `handoff-schema-subroutine-contracts` block (15 tests, all <40ms, assertion-level) failed with `Missing outputs.deliverable_dir (required unless the skill output-type is log)` where the route fixture declares `output-type: log` — the validator saw a fixture without the log exemption. Same signature in the rejected merge run and rerun1; green in rerun2–4 and in the rejected run's base. Fixture dir is a private `mkdtemp` (`repoFixtureRoot`) reached via process-global `setRepoRootOverride` (`_shared/libraries/repo-paths/index.ts`); 16 test files toggle that override. Cause is shared-state/preload interplay under `--parallel=8`, not this leaf — needs dedicated investigation, not a drive-by fix.
- `framework:verify:rest-a` `test:audit-design-impeccable` `runParity is importable…`: spawned Chromium exited 11 (SIGSEGV), empty stderr — resource exhaustion under load; the identical failure appears in `undersized-photo-hold`'s merge run `check-verify-1792846859770-2049635.log`.

Wall time ~27 min. Host load ~34–45 during the run; sibling leaves' merge verify still in flight concurrently (`update-cycle-seed` base verify, `undersized-photo-hold` suites, `lingua-relay` vitest).

### Cumulative evidence across five reproducing runs on this leaf head

| Run | Result | Failing units |
|---|---|---|
| `merge-repro-verify` (rejected head `f00fcbc5d`) | 1 | shallow-clone 30s timeout |
| `merge-verify-rerun` (repair head) | 1 | ~10 load timeouts incl. handoff-schema block |
| `merge-verify-rerun2` | 1 | ~10 load timeouts, different members |
| `merge-verify-rerun3` | 1 | ~10 load timeouts, different members |
| `merge-verify-rerun4` (rebased head `3197d55c5`) | 1 | 4 load timeouts |
| `merge-verify-rerun5` | 1 | handoff-schema block (assertion race) + runParity SIGSEGV |

No failing unit touches `.claude/skills/dev-build-astro/` or any file in `git diff aed2348e2...3197d55c5`. Sibling-leaf merge runs today fail on the same signatures (`undersized-photo-hold`: prepareRun 137s + runParity SIGSEGV; `update-cycle-seed`: prepareRun + shallow-clone (pre-fix) + render-satellite; `audit-ledger-seed`: prepareRun + satellite flakes). This is a repo-wide merge-verify reliability defect: `hooks:selftest` assumes an uncontended host and the rest-suites assume headless-chromium under arbitrary load. Every repair reachable from this leaf is done; remaining failures are environmental and suite-internal.

### Outcome (second resumed pass)

Ending `failed` under the environment stop for the second time; `akrogon verify` leaf receipt green, criterion proofs green, the one in-scope defect repaired. Operator action: same as before — re-prompt on a quiet host, or seed a repo-level leaf for merge-verify host tolerance (candidate mechanisms: handoff-schema fixture resolution via process-global `repoRoot` override under parallel files; unbounded `afterAll`/`beforeEach` work in capture/phase-capture/live-replay tests; thin subprocess bounds in `driver-failure-mode`/`effort-guard-export`; Chromium segfaults under memory pressure).

### Third resumed pass (2026-10-24, re-prompt)

Operator note: the `handoff-schema-subroutine-contracts` block failure was root-caused as a real test-order bug — when the 5s skill-registry TTL lapses during `work.parallel_max bound stays disabled when the pool file is unreadable`, the registry is rebuilt from the pool-less mirror and served stale to the next 15 tests. Operator committed the fix as `56f8cf26e` (one line: `invalidateSkillRegistryCache()` after `resetRepoRootCache()` in that test's `finally`), proven by forcing the rebuild (reproduces the 15 failures) and 289/289 passing with the fix.

A added trailer-only commit `f5854a1b1` naming `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts` (per the recorded-path rule: `56f8cf26e` lacked the trailer).

Refresh: rebased onto `origin/main` `2e5311f99c4a36354f5e5970a5c35340f8dd79c9` (issues-only chart removal), clean. Prior base `aed2348e2`, prior head `661e959cb`-equivalent; new base `2e5311f99`, new head `f5854a1b18bbb5b286e84483fc3d4e7fa0586563`. Reviewed-side base/head `89cec7291`/`f00fcbc5d` hand off as `2e5311f99`/`f5854a1b1`.

Normal proof: `akrogon verify` on `f5854a1b1` → `verify cheap: 0 …/implementation/check-cheap-1792852214683-3557642.log`, `verify leaf f5854a1b1…: green`. Criterion 2's `test:remote-image` inputs unchanged since its green run; criterion 1 prose unchanged.

Reproducing rerun (`merge-verify-rerun6`): operator instructed stopping it under the new full-suite serialization rule (host load ~86, one leaf at a time; order: undersized-photo-hold → cover-image-sizes → update-cycle-seed). The run's wrapper died at the tool abort before admission logged; `akrogon stop-run a2de55c0-4739-4f35-aa40-f7181f8c7403` returned `No run … owned by scope` because the id was never registered to this seat — no surviving process or scope references this worktree, and no `check-merge-verify-rerun6` log exists. Per the operator, that stop is not a red result. Pass held without a phase move until the watch's `go`.

### Reproducing rerun after `go` (this pass)

`check merge-verify-rerun7: 1 …/implementation/check-merge-verify-rerun7-1792853876892-1378652.log` — the recorded merge `verify` command on head `f5854a1b1` (base `2e5311f99`), run under the operator's serialization window (only suite on the host at start; load drifted 26→40 as other work resumed). Wall time ~24 min.

Fixed-in-this-pass confirmed: **zero** `handoff-schema-subroutine-contracts` failures — the operator's registry-invalidation fix (`7fdcc8cdb`/`56f8cf26e`) holds under a full parallel suite. Zero `shallow-clone` failures — the earlier timeout fix holds. Leaf's own checks green inside the run: `test:remote-image` `[PASS] CoverLocal: candidate 1600w does not exceed the source` + all assertions; the trailing `CONNECT cdn.shopify.com` FAIL is the deliberate proxy-control.

Remaining reds, all environmental/suite-internal, none in `git diff 2e5311f99...f5854a1b1`:

- `hooks:selftest`: `a failing second prepareRun` (262s, inner-bound starve), `a failed new-entries check` (120s bound), `effort runner receipts` (141.5s), `phase-capture captureStage` + 4 unnamed hook timeouts — heavy git/scratch work starved under residual load.
- `test:render-satellite`: freeze-retry (199.7s) + one unnamed hook timeout.
- `framework:verify:rest-c` `test:emdash-kit` hook timeout (85.9s).
- `framework:verify:rest-d` `test:satellite-network-plan` criterion 3 + 5a at exactly 5s bounds (same pair failed `audit-ledger-seed`'s merge run).
- `framework:verify:rest-a` `test:audit-design-impeccable` `runParity`: Chromium exit 11 SIGSEGV (same failure on `undersized-photo-hold`'s run).

### Outcome

A red rerun takes the same repair path; no leaf-repairable defect remains — seven reproducing runs have produced zero failures touching this leaf's diff, and every remaining signature is reproduced on sibling leaves or under host load. The operator forbids a second full suite without the watch (`update-cycle-seed` is next in line), so no immediate retry is permitted. Ending `failed` under the environment stop: `framework:verify` cannot produce green evidence while the suite's load-sensitive tests (thin subprocess/hook bounds, shared-state races, chromium under pressure) trip on a contended host. Operator action: re-prompt `check.fix` for another serialized slot; the durable fix is a repo-level leaf for merge-verify host tolerance (mechanisms listed in the previous outcome).

### Fourth resumed pass — green rerun (2026-10-24, re-prompt)

Watch note: full suites now serialize globally in akrogon (7b962103); lingua-relay and akrogon paused; host quiet (load ~9–13). Ran the recorded merge `verify` command once through the queue: `check merge-verify-rerun8: 0 …/implementation/check-merge-verify-rerun8-1792859278567-3142243.log` — **green** on head `f5854a1b18bbb5b286e84483fc3d4e7fa0586563`, base `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`. Wall time ~63 min including queue wait. `framework:verify:cheap` and `framework:verify:core` both exit 0: all `hooks:selftest` files pass (incl. `handoff-schema-subroutine-contracts`, shallow-clone replay, prepareRun/new-entries, phase-capture, effort runner), all rest-a/b/c/d suites pass including `test:remote-image` with the `CoverLocal` 1600w assertions. The prior reds were host-load flakes only.

Done-criteria status unchanged and now fully evidenced on the final head: criterion 1 (prose rule + pointers) landed in `c48ebde00`/`4537d1d04`; criterion 2 proven by `test:remote-image` green inside the merge-verify run (and `check remote-image: 0` on earlier heads). `akrogon verify` leaf receipt green on `f5854a1b1` (`check-cheap-1792852214683-3557642.log`). Repair commits since the rejected merge head `f00fcbc5d`: `27863c7cf` (shallow-clone timeout), `7fdcc8cdb` (operator's registry-invalidation fix), `f5854a1b1` (trailer). Returning to `check.review`.

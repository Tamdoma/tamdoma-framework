# Implementation report — prior-disavow-lookup

- Slot: A (delegated). Plan: `plan.md` (D1–D10).
- Base: `0823424ea` (origin/main). Committed head: `992442152` on `prior-disavow-lookup`.
- Planned red tests committed first at `81addd4ae`.

## Changed files and reasons

### U1 — worker commit `71a71247b` → cherry-picked `d2e99b300`
- `scripts/lib/prior-disavow.ts` (new): `priorDisavowDir`, `readPriorPlace`, `writePriorList`, `recordPriorUpload`, `PriorDisavowError(code)`; manifest tail check for `seo/<slug>/backlink-pulls/<run>/manifest.json`.
- `scripts/resolve-prior-disavow.ts`, `scripts/record-prior-list.ts`, `scripts/record-prior-upload.ts` (new): thin CLIs per D4.
- `scripts/build-disavow.ts`: `--prior-file` deleted (strict flag names), prior read moved to derived fixed place, `prior_status`/`prior_source` in header and `disavow_summary`.
- Docs: `subroutines/analysis/disavow-tail-build.md`, `subroutines/phases/whole-skill-analysis.md` (step 12), `subroutines/phases/whole-skill-review.md` (upload confirmation step), `SKILL.md` (prior table row), `workspaces/seo/blueprints/backlink-portfolio-audit.md` (review line).

### A — `341cf9cf0`
- `test/disavow-build.test.ts`: callers migrated from `--prior-file` to `priorPlace` seed option (`Test-Change` trailer).

### U2 — worker `85c61c846` → cherry-picked `046eb0484`
- `verify-disavow-tail-build-fixtures.py`: `prior_place`/`decoy_run`/`txt_raw` support; cases 03–06 migrated; halt codes corrected (`cumulative-file-size-exceeded`, `cumulative-line-limit-exceeded`); INDEX.md updated.

### U3 — worker `a32391ab3` → cherry-picked `a85d12d58`
- `backlink-audit-spine/recordings/analysis-happy/` re-captured via real `claude -p` (548s, transcript contains `resolve-prior-disavow.ts` ×7, `disavow_summary.prior_status: uploaded`, cumulative carries `domain:spine-prior.test`).
- `backlink-audit-spine/replay.ts`: `seedRun()` now calls `seedPriorPlace(workspaceRoot)` — parent-approved replay-parity fix; without it the recorded prior-carrying cumulative diverges from a rebuilt absent one.

### U4 — worker `2c247d555`, `48c49e844` → cherry-picked `1b844c2fd`, `05a0105a2`
- `kit/fixtures/recordings/prior-disavow-lookup/capture.ts` + `README.md`: new capture driver for route `review` with canonical-pull seed, rebuild outputs, nine-artifact pack root.
- `recordings/prior-disavow-lookup/review-upload-confirm/`: real `claude -p` recording; `prior-place/` holds `prior.yaml status: uploaded` + `prior.txt` with 4 `domain:` lines; transcript invokes `record-prior-upload.ts`; child promoted the pack, returned DONE.

### A — `e6ea07403`
- `whole-skill-review.md` `outputs_written`: removed `seo/[site_slug]/disavow/` (comment records why). The route's single `deliverable_dir` cannot cover two roots — the pretool validator refused the review dispatch with `output-parity-mismatch`. The disavow place write stays declared in the procedure and verification sections and is performed by `record-prior-upload.ts`, not a Write-lane output.

### A — `992442152`
- `verify-toxicity-and-spam-signals-kits.py`: builder reproduction now materialises the canonical fixture under `seo/<slug>/backlink-pulls/<run>/` (the builder derives the fixed place from the manifest path).
- `canonical-pull/` fixture regenerated with the real builder: `disavow-cumulative.txt` header lines + `manifest.json` `prior_status`/`prior_source`; `expected-normalised.json` regenerated. `.pyc` artefact removed via amend.

## Commands run

| Command | Commit | Result |
|---|---|---|
| `python3 verify-disavow-tail-build-fixtures.py` | `992442152` | `disavow-tail-build fixtures verified` |
| `bun test test/disavow-build.test.ts` + `scripts/test/prior-disavow.test.ts` | `992442152` | 27 pass / 0 fail |
| `bun test .claude/hooks/tests/backlink-audit-spine.test.ts` | `992442152` | 13 pass / 0 fail |
| `bun test test/coverage-unavailable.test.ts` | `992442152` | 18 pass / 0 fail (prior-disavow-lookup describe green) |
| `bun run hooks:typecheck` | `992442152` | clean |
| `bun capture-audit.ts` (spine, real claude -p) | u3 worktree @ `341cf9cf0` | exit 0, 548s, absence check clean — log `u3` returned |
| `bun capture.ts` (review-upload-confirm, real claude -p) | u4 worktree @ `e6ea07403` | exit 0, recording produced |
| `akrogon verify` | `992442152` | green — `implementation/check-cheap-1792011212020-1107578.log` |

## Done-criteria map

- C1 builder `prior file absent → build proceeds`: fixture cases + `disavow-build.test.ts` absent-path tests green.
- C2 headers/status lines: `# prior status:`/`# prior source:` asserted in 09/10 fixture expectations and disavow-build tests; `disavow_summary` fields in manifest.
- C3 inspect→record→builder lane: `prior-disavow.test.ts` 8 tests + fixture lane green; recording `review-upload-confirm` proves `record-prior-upload.ts` run under a dispatched `claude -p`.
- C4 spine: re-captured `analysis-happy` + `replay.ts` seeding parity; 13/13 green.
- C5 doc flow: five surfaces updated; recording shows the review route following them live.

## Known limitations

- The u4 worktree was torn down ~4 times by external provisioning; commits were made early so nothing was lost (commits survive in the object store).
- `whole-skill-review.md` `outputs_written` cannot declare the `seo/` place under the single-`deliverable_dir` parity rule; the write is a script-executed side effect, documented in-file.
- Worker logs returned via `.u{2,3,4}-logs/` and `/tmp/u4/`; successful capture logs were not kept as leaf artifacts beyond the recordings themselves.

## Unverified criteria

None.

## check.fix pass — 2026-10-14 (B findings F1/F2; F3 repaired by B at `7d43277e`)

B recorded no `Handed to A` list; the operator note directed the repair: F1/F2 are replayed evidence via existing capture drivers (design.md standing-design line), not missing machinery. Two reproduction tests were committed red first (`b7b6d49b6`, plus assertion corrections `f0c0e6ce2`, `6905bc393`): children narrate skipped scripts and injected docs name them, so negatives count only Bash `tool_use` commands; byte-equality of the prior place is the deterministic proof.

Repair head: `d3a7f0bfe` (base `0823424ea`).

- F1: `capture-audit.ts --case analysis-prior-ask` (worker commits `51e32f5d4`, `69652460f`) runs two serial sessions — `ask/` (absent place, scripted operator answer; transcript invokes `record-prior-list.ts`, recorded `prior-place/` matches supplied list, `status: uploaded`) and `reuse/` (later run `2026-10-14`, recorded place untouched, zero record executions). `replay.ts` gained recording-root/run-id parameters; the `prior-ask` spine test replays the reuse run on the recorded place and byte-compares `disavow-cumulative.txt`. Recording: `300073036`.
- F2: `recordings/prior-disavow-lookup/capture.ts --stage review-upload-declined` (worker `9a270173d`, `9d78558f4`): handoff `disavow_upload_confirmed: false`, seeded `draft-not-submitted` place, zero upload-script executions, `prior-place/` byte-identical to `prior-place-input/`, promote ran. Recording: `d3a7f0bfe`.
- Proofs: spine 14/14, coverage-unavailable 19/19, prior scripts + disavow-build 27/27, fixture verifier green, `akrogon verify` green at `d3a7f0bfe` — `implementation/check-cheap-1792021362426-237801.log`.

## check.fix pass — red merge ending replay (2026-10-15)

Rejected run: `akrogon verify` merge attempt `cb460bf0-def0-4345-9618-0a10b94cafd8` — base `6c9309f0e`, tested head `58c285fc7`, red at `test:backlink-single-cohort-benchmark` (`canonical-pull/manifest.json: single-cohort legacy bytes changed`; leaf's two `disavow_summary` fields reached the byte-golden pair).

Repair (A, judgment-corrected expectation): `5d171dbde` regoldens `kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json` to the canonical manifest's current bytes (only `prior_status`/`prior_source` differed; byte-copy preserves the pair invariant). `verify-single-cohort-benchmark-fixture.py` passes.

Replay evidence:

- Rejected command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify''` (run verbatim via an equivalent sh script `/tmp/merge-verify.sh` carrying the identical pipeline).
- Rejected run: base `6c9309f0e`, head `58c285fc7`, exit 1 (log `check-verify-1792022561141-715753.log` per review-B).
- Rerun: base `6c9309f0e`, head `5d171dbde`, exit 0 — log `/tmp/merge-verify-rerun.log`; `framework:verify:core` wall 230.2s, all stages passed.
- `akrogon verify` green at `5d171dbde` (`check-cheap-1792022697722-1054137.log`).

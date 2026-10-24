# Implementation report: repair-before-halt

Delegated run, 3 waves (W1: U1-U3, W2: U4-U6, W3: U7). Base `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`, head `3dc236c3c0684c466f0636d0388275e4ccf8ad88`. No refresh needed: branch was already on top of `origin/main` at implement start and at end.

## Changed files and reasons

| File | Why | Worker |
|------|-----|--------|
| `.claude/hooks/tests/repair-rule-text.test.ts` | New doc-boundary pins for criteria 1-5, 7-10 (plan Q6) | A, plan commit `fe4430d28` |
| `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` | Criterion-6 per-pair no-write cases | A, plan commit `fe4430d28` |
| `.claude/skills/_shared/common-boilerplate.md` | C1-C2: repair rule in HALT Protocol, pointers in Acceptance + Dispatch Contract, `When in doubt` deleted, `BLOCKING_ERROR` redefined | u1 `c85e827a7` |
| `.claude/workflow/orchestrator/halt.md` | C3: scope broadened, `## Producer-Defect HALT` before Missing-Input HALT, flow diagram branch | u2 `26ead6edd` |
| `.claude/workflow/orchestrator.md` | C4: both routing rows through the producer-defect step | u2 `26ead6edd` |
| `.claude/workflow/orchestrator/residue-triage.md` | C4: Scope reports what remains after the step | u2 `26ead6edd` |
| `.claude/skills/admin-satellite-publish-cadence/SKILL.md` | C5: step-4 retried code-and-detail pairs, bounded rerun, one receipt, rerun ban removed | u3 `3c75ccad8` |
| `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` | C7: prep-derived key/owner repaired+revalidated before the collected halt | u4 `cd0e392eb` |
| `.../test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` | C8: same-route-artifact repair before propagation (steps 13-14, HALT Propagation) | u5 `fd04ebe87` |
| `.../analysis/disavow-tail-build.md` | C8: step 6 repair-rerun + hand-edit ban | u5 `fd04ebe87` |
| `.../analysis/diff-vs-prior-run.md` | C8: `do not retry` dropped, hand-edit ban kept | u5 `fd04ebe87` |
| `.../arch-discover-providers/subroutines/finalize/build-providers-file.md` | C9: record-remedy refusals return to producing step; ranking/shortages still stop | u6 `bb4f6562f` |
| `.../arch-discover-providers/subroutines/finalize/dilutor-fit.md` | C9: preview exit-1 repair route; "surface and stop" tail rewritten | u6 `bb4f6562f` |
| `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` | C10: exit-1 re-emit/rerun under the bound; exit-2 routed by cause | u7 `3dc236c3c` |

Sub-briefs: `implementation/brief-1.md` … `brief-7.md`. Worker check logs cited below.

## Commands run

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — deps in the leaf worktree and each worker worktree.
- Plan-time: `akrogon run-check --name repair-rule-text-red` → red 18/18 (`check repair-rule-text-red: 1`); `proposal-boundary-baseline-2` → green 27 (`check ...: 0`); `proposal-boundary-break-3` → red 14/27 under the deliberate break (`check ...: 1`), break reverted, engine source byte-identical.
- Per-worker targeted runs: all green, cited in worker reports (check-repair-rule-text, c34, criterion-5, criterion7, u5-repair-rule-tests, criterion-9-tests, repair-rule-criterion-10).
- Final criterion proofs on head `3dc236c3c`:
  - `akrogon run-check --name repair-rule-text-final -- bun test ./.claude/hooks/tests/repair-rule-text.test.ts` → `check repair-rule-text-final: 0`, 18 pass (seconds).
  - `akrogon run-check --name proposal-boundary-final -- bun test ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` → `check proposal-boundary-final: 0`, 27 pass (~6s).
- `akrogon verify` → `verify cheap: 0`, `verify leaf 3dc236c3c: green` (~50s wall, minutes-size command).

## Proof results per done-criterion

- C1-C5, C7-C10: green at `3dc236c3c`, `check repair-rule-text-final: 0` (`implementation/check-repair-rule-text-final-1792664509465-865637.log`).
- C6: green at `3dc236c3c`, `check proposal-boundary-final: 0` (`implementation/check-proposal-boundary-final-1792664517780-865798.log`); all 15 retried code-and-detail pairs leave `ledger.json` and `drip-cadence.log.jsonl` byte-unchanged.

## Known limitations

- Design Q6 stands: instruction direction is proven, not model compliance.
- Adjacent defect noted in `plan.md` and left for later intake: `readLatestPersonaHashes` in `run-drip-cadence.ts` throws `TypeError` on a log line lacking `persona_hashes`; pre-existing, outside leaf scope.

## Unverified criteria

None.

## 2026-10-22 check.fix — F1 repair

**Finding (review-B.md):** `repair-rule-text.test.ts` asserted instruction prose (e.g. `produced by an agent`, `fresh handoff`, `re-emit`), which the review contract rejects; only commands, numbers and fixed references may be pinned.

**Repair (A, inline — the only changed worktree file is the test A alone may edit):**

1. Plan corrected first (`plan.md` Implementation notes + criterion→proof lines): the doc tests now pin literal references only, and semantic conformance for criteria 1-5 and 7-10 is proven by the recorded instruction review below.
2. `.claude/hooks/tests/repair-rule-text.test.ts` rewritten at `b827e784a` (Test-Change trailer): every pin is a fixed reference — refusal codes, `{#halt-protocol}` anchors, `2 repair rounds`, `HALT: INCOMPLETE`, filenames (`drip-proposal.json`, `analysis/disavow-legit-marks.json`), paths (`common-boilerplate.md#halt-protocol`, `outputs.log_path`), heading order (`## Producer-Defect HALT` before `## Missing-Input HALT`), routing rows, and the criterion-named deleted lines (`When in doubt`, `do not retry`, `exactly once`, `The operator fixes the briefs`, …). All kept codes were checked against the strings the emitting scripts write.
3. Instruction review: each instruction criterion was re-read against the final text and B's own trace — C1 rule text (four-part test, shared bound, recheck, logging, exhaustion, BLOCKING_ERROR redefinition), C2 both pointers, C3 section order/actions/no restated bound, C4 both routing rows + residue scope, C5 the 15 retried pairs/detail gates/one receipt, C7 prep-derived repair with operator-owned halt kept, C8 repair carve-outs with hand-edit ban, C9 repair route with ranking/shortage stops, C10 exit-1 re-emit/rerun and exit-2-by-cause. Conforms; no semantic change needed.

**Proof:** `check repair-rule-text-f1: 1` (interim red — `Hand-editing` pin fixed), `check repair-rule-text-f1-2: 0` (18 pass, 71 assertions, green on `b827e784a`); `proposal-boundary-final: 0` (27/27) stands — its inputs unchanged. `verify cheap: 0`, `verify leaf b827e784a: green` (`implementation/check-cheap-1792664873483-880545.log`, ~50s).

**Refresh:** none needed; branch on top of `origin/main` at pass start and end. Head `b827e784afe4d7c9bf956fe749bc27bcc10709b5`.

## 2026-10-22 check.fix — F1 round 2

**Finding (review-B.md re-check):** prose pins remained — `execution log`, `Hand-editing`, `hand-edit`; the earlier round fixed the assertion's capitalization instead of removing the prose check.

**Root:** the prior repair treated instruction concepts (the ban on hand-editing, round logging) as machine references. Corrected: `legit-marks-malformed` and `CODE: <detail>` — strings the scripts emit literally — now carry those assertions; a full-file audit confirms every remaining positive pin is a fixed reference and every negative pin is a criterion-named deleted line.

**Repair:** commit `6a8e5a85b` (Test-Change trailer). Proof: `check repair-rule-text-f1-r2: 0` (18 pass, 70 assertions, green on `6a8e5a85b`); `verify cheap: 0`, `verify leaf 6a8e5a85b: green` (`implementation/check-cheap-1792665069894-890327.log`). No refresh needed; branch on top of `origin/main`.

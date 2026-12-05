# Plan: site-build-trim-2

Slot A, plan.synthesis, 2026-12-05. Base `35a9e08195552347567af0df9c9570af04fa9247` (merge-base with origin/main, verified by fetch). Blocking leaf `site-build-test-audit` is merged; its landed deletions are live on the base (`variant-plan-runner.test.ts` is absent, og-image.jpg and hero.jpg already handled).

Read in this pass: `brief.md`, `design.md` (leaf folder), `docs/reference-index.md`, `learnings/LESSONS.md`, live `package.json` wiring, the 14 surviving owned files, `issues/verify-runs.jsonl` shape, the audit leaf's `implementation/report.md`. Standing design: `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md`.

## Gap decisions

- **G1 — plant records are made with direct commands in the scratch worktree, logs copied into the leaf folder.** Reason: criterion 2 requires planting in a scratch worktree, and `akrogon run-check` refuses a scratch cwd (precedent: site-build-test-audit O1 ran its plants as direct `bun test` calls and copied logs to `objection-logs/O1/`; red-with-no-cause rule re-expressed as the harness's own formulation). Alternative rejected: planting in the leaf worktree so `run-check` applies — it mutates the checkout mid-implementation and contaminates lane reruns.
- **G2 — a runner is "read" by a test when the test spawns, imports, or shell-invokes it** (e.g. `aggregation.test.ts` spawns the composition-rules runner; a surviving reader keeps the runner under design correction D4 even if the script line dies). Reason: design correction D4 names import and capture-command references but not spawn; spawn is the same dependency. Alternative rejected: treating spawn as not-read — it would orphan runners that remaining tests still execute.
- **G3 — the criterion-4 C-flag scan reads the seven surviving red run logs and any implementation-record plant/probe pairs; pruned logs mean the scan output is mostly unmatched titles, which criterion 4's own clause covers.** Reason: measured on the base, 48 of 4,177 verify-run log paths exist on disk and 7 of 1,007 red-command logs survive; the rest were pruned with their leaf folders. Alternative rejected: reconstructing titles from `git log` — the criterion names the jsonl and leaf records as the source, and inventing a second source widens nothing.

No `Open for the plan:` questions exist in the design (grepped). All other choices (per-case keep verdicts, risk-area classification for criterion-2 plants, fixture dispositions) are implementation work the locked design assigns to the leaf itself; none is a gap.

## Proof forms per done-criterion

Proof order: recorded run; kept end-to-end test already catching it; step added to one; new test file only for an objective check. This leaf deletes and trims tests; every proof is a run the leaf already makes, and none warrants a permanent test. No criterion needs machinery beyond the configured `checks` and akrogon's existing phase-move refusal, so no pass ends `failed` for proof machinery.

- **C1 (one recorded state per file):** evidence is not in tests. The verdicts are model choices over `implementation/report.md`, a seat lifecycle file the reviewing seat reads. Observation: the report's per-file verdict lines against `git ls-tree` of the base and the leaf diff; B reads them. Size: seconds. Rerun trigger: a missing or contradictory verdict row.
- **C2 (one plant record per risk-area delete):** evidence is not in tests — each plant is itself a recorded run made in a scratch worktree (G1), red catcher output copied into the leaf folder, with the defect named in the report. The choice of which deletes touch login/access, money, data loss or an outside service contract is a model choice; B reads the classification and the plant rows, and its own read can refuse an implausible pair. Size: minutes per plant (scratch copy plus targeted test run). Rerun trigger: a named defect or catcher output absent or not red.
- **C3 (R-flagged files first):** vacuous — the design's owned-file list carries zero R flags; the absence is fixed design text B reads. No run needed. Size: zero. Rerun trigger: none.
- **C4 (protected cases unchanged; regression-catchers kept):** proof form is recorded runs implement makes anyway: `git diff` empty over the protected cases (or a recorded cause fix beside the difference), the C-scan command output, and the unmatched-titles list written for the reviewer. No kept end-to-end test can catch a violation because the violating edit would be to the protected cases themselves; the diff observation is the whole property. Size: seconds. Rerun trigger: diff non-empty without a recorded cause fix.
- **C5 (orphaned fixtures, runners, script lines gone):** proof form is recorded runs: the grep over tracked tests showing no surviving reader for each removed fixture/runner/line, run at implement time. A permanent grep test would duplicate the same one-shot observation. Size: seconds. Rerun trigger: a grep hit.
- **C6 (60-minute cap handoff list):** evidence is not in tests. Observation: `issues/timings.jsonl` `visit_start` rows and the report's `## Required scope for site-build-trim-rest` section, read by B. Size: seconds to read; up to the cap to produce. Rerun trigger: unjudged files with no section entry, or the cap exceeded with the leaf still open.
- **C7 (counts):** evidence is not in tests. Observation: the report's count lines, checked by B against the verdict rows. Size: seconds. Rerun trigger: counts inconsistent with rows.
- **C8 (one scripted `Test-Change` line per deleted/modified file):** proof form is a recorded run: akrogon's existing phase-move refusal is the mechanical gate (`src/phase.ts:653`, readiness proof in `readiness.yaml`), so each accepted implement-end phase move after deletions is itself the record that trailers exist; implement additionally records the script (written under the leaf folder or an implementation helper) and the equality check between changed test-classified paths and trailer paths, as site-build-test-audit did. No new test file: the gate already exists in akrogon. Size: seconds. Rerun trigger: a phase move refusing on a missing trailer.

## Red run

`Red run: none` — the leaf adds no test step and no new test file (every proof is a recorded run or a seat-file read under the proof-order line), so there is nothing new to show red. Deletion correctness is proven by the plant records of criterion 2 where risk applies and by the grep/diff recorded runs of criteria 4 and 5.

## Affected docs

Candidate doc lines, verified at implementation against what actually survives: `.claude/skills/dev-build-astro/kit/README.md` lines 73, 119-123, 576 and `.claude/skills/dev-build-astro/kit/quickref.md` lines 30, 53 describe the pattern modules their tests pin — touched only if those tests are deleted or the modules' contract wording is cut. `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md:46` cites `check-refine-freshness.ts` behavior — touched only if the refine freshness machinery dies with its test. `.claude/skills/dev-build-astro/test/buffalo-snapshot/README.md` and `meta-mapping.md` are fixture documentation deleted or trimmed with the fixture tree, not doc-site updates. No other agent or human doc names the owned files (grepped over `*.md` outside `issues/`).

## Credentials

`akrogon status site-build-trim-2` prints no `Missing:` lines; the design names no credential variable. The leaf is offline; no grants are needed and none exist.

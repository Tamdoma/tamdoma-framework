# Plan: upstream-findings-to-operator

Seed #779 plus lock-corrections Q3/Q4 (A's dated picks, applied per signposts 2a). Two owned surfaces on framework main; emit boundary is already correct and stays unchanged.

## Decisions

- D1. Step 4 redirect ordering (`finished-site-review.md`). A `write-batch` or `design-compose-batch` finding resolves its unit through its existing per-producer binding (Step 4's two bullets unchanged), then gets `producer: operator`. The redirect paragraph runs before the verdict, so the finding's producer is updated in `site-review.json` before the final verdict is computed (same ordering rule the unbound-finding path already states). The `fail`-on-unsanctioned-batch-producer bullet stays verbatim: after the redirect only `dev-assemble-batch` findings remain batch producers at verdict time, which is exactly the criterion's intent.
- D2. Evidence content. The redirected finding's evidence names: the original producer, the resolved `unit_id` and `path`, and the blueprint phase that admits that producer — `write-batch` → `content-writing` (skill `write-batch`), `design-compose-batch` → `composition-maps` (skill `design-compose-batch`) in the website blueprints. It also names the lane the operator runs (D3) or notes that the operator may sanction the finding (D5).
- D3. Lanes in the disposition text.
  - `write-batch` → Selected-page rewrite (`.claude/workflow/orchestrator/parallel.md` Selected-page rewrite steps 1–5: writer re-spec/rewrite/review, extraction rewrite+sync, `data-extraction-finalize`, approved-page-data save, build), then the gate reruns.
  - `design-compose-batch` → `design-create-compositions` route `apply-change` dispatched as an earlier-phase direct handoff naming `phase: composition-maps` with the unit's composition file as `inputs` (the writer-sync earlier-phase pattern from the blueprints), then `composition-maps-finalize` and `composition-maps-impeccable-audit` run their own phases, then Selected-page rewrite steps 3 to 5 with the extraction row ids resolved from the affected units' member data paths (`content_files` copied into the emitted finding, not the step-3 changed-writer-page selector — a composition-only edit changes no writer page), then rebuild and gate rerun. "Page assembly" is not in the lane: a page still missing the section returns as an ordinary `dev-assemble-batch` repair (correction B F5/D F2).
- D4. Unbound-route citation. When the composition unit does not bind (or the route has no composition at all), the disposition cites the file that renders the route — a finalize-generated status page or a project override file — instead of a lane unit. This extends the existing unbound paragraph; 404/thank-you pages' `dev-build-astro` finalize ownership sentence stays.
- D5. Sanction alternative: the operator may instead sanction the finding (#779 D3) — one sentence in the redirect paragraph.
- D6. `advance-phase.ts` print. `checkGateRule` gains one `accept()` that both pass sites use (`const receipt = found` after the null check): it writes `OPERATOR_DISPOSITION:<unit_id>:<judgment>:<receipt-abs-path>\n` to stdout once per `envelope.operator_dispositions` entry, then returns `null`. Format mirrors batch-lane.ts:481 (`OPERATOR_DISPOSITION:<unit_id>:<judgment>`) plus the bound receipt path per D F5. `RepairsEnvelope.operator_dispositions` yields exactly `{unit_id, judgment}`; `found.path` is the bound `repairs.json` absolute path. Print only; never a refusal, never a write.
- D7. Emitted-shape choice: a redirected finding keeps `kind: rendered_review`, its resolved `unit_id`/`path`/`spec_path`, the compose `reads.repair` copies (`content_files`, `component_map_path`, `tokens_path`, `wireframe_path`) for `design-compose-batch`, and the `producer_output_dir` passthrough (symmetric with the recorded schema; no consumer needs it, nothing removes it). `items` stays populated — `checkFinding` requires non-empty items on dispositions.
- D8. Emit stays untouched. `mapFindings`' disposition predicate (`producer === 'operator'` + `kind === 'rendered_review'` at `development-render-verify`) already routes criterion 3's case; shown green on main (red evidence below under a deliberate break). The leaf adds no emit code and no emit-side producer check (Q5: a refusal there would block admitted repairs of the same run; `phaseAdmitsSkill` already refuses loud).

## Open-for-plan answers

- "the exact dispatch wording for `composition-maps-finalize`/`composition-maps-impeccable-audit` from render-verify": the operator dispatches `design-create-compositions` `route: apply-change` in a handoff naming `phase: composition-maps` (an earlier-phase dispatch; `validatePhaseSequence` + `skillPhaseDeclarationError` both accept it), then the blueprint's own `composition-maps-finalize` and `composition-maps-impeccable-audit` phases run in sequence — no handoff from render-verify names them. The full lane stays unproven (design D); recorded as a limitation.
- Disposition stdout format: D6's `OPERATOR_DISPOSITION:<unit_id>:<judgment>:<receipt-path>`.

## Read-first

- `issues/open/repair-loop-closure/upstream-findings-to-operator/design.md` — lock + corrections (authoritative over brief on conflict).
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 4 (the changed file).
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (two `return null` accept sites, `found: {path, envelope}`), `decide`.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `mapFindings` disposition predicate (unchanged), `gateReceiptDirs`, `emitRepairs`.
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — `RepairsEnvelope.operator_dispositions` shape.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `OPERATOR_DISPOSITION` print (~L480), `rewriteItemsFor` (~L355).
- `.claude/workflow/orchestrator/parallel.md` — Selected-page rewrite steps 1–5 and per-producer dispatch §4.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — phase names `content-writing`, `composition-maps`, `composition-maps-finalize`, `composition-maps-impeccable-audit`, `development-render-verify` (`repairs_with: dev-assemble-batch`).
- `.claude/skills/design-create-compositions/SKILL.md` — `apply-change` route → `targeted/apply-change`.
- `.claude/hooks/infrastructure/phase-actor.ts` — `phaseAdmitsSkill`, `computePhaseSlots`.
- `.claude/skills/test-verify/SKILL.md` — Repairs epilogue (`write-findings`, `emit`; operator findings listed on pass).
- `.claude/hooks/tests/failure-path-close.test.ts`, `.claude/hooks/tests/gate-repairs-adapter.test.ts` — committed criterion tests.
- `learnings/LESSONS.md` — no lesson covers this mechanism.

## Units and waves

One wave, three units; disjoint owned paths, no shared test resource, no prerequisites.

- U1 — owns `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`. Rewrite Step 4 per D1–D5: insert the redirect paragraph after the per-producer binding bullets (before the verdict bullets), covering evidence content, the two lanes, the unbound-route citation, and the sanction alternative.
- U2 — owns `.claude/workflow/scripts/advance-phase.ts`. D6 print inside `checkGateRule`'s two accept sites through one `accept()`; no other behavior change.
- U3 — owns `.claude/skills/_shared/scripts/gate-repairs.ts` (verification-only; expected zero diff). Confirms criterion 3's committed test stays green and `git diff` on the file is empty. If the test is red, report — do not patch emit (D8).

Not serial-solo: one wave holds three units.

## Done-criteria verification

### Criterion 1 — Step 4 text (A,B; reviewing seat reads the diff)

- Observation: `git --no-pager diff 4e5832fe2c319e2b74081d538f86a92e4f5571b0 -- .claude/skills/test-verify/subroutines/verify/finished-site-review.md` shows the Step 4 redirect text. State before: batch-producer findings of all three producers stay in `repairs[]`; after: `write-batch`/`design-compose-batch` resolve then redirect to `producer: operator` with the named evidence, lane and citation. Product failure caught: a `write-batch`/`design-compose-batch` repair the phase guard can never dispatch (#779's stuck gate), or a missing composition lane that would return the same finding on every rerun. Size: seconds (diff review). Rerun trigger: the Step 4 text or the lock/corrections change; model-facing inputs are the file diff plus the lock/corrections text, recording is the diff at HEAD, consumer is the reviewing seat B.
- Conditions checked: redirect-before-verdict ordering (D1 case: the verdict bullet reads post-redirect producers — traced, one code order in the document); evidence names all four facts (D2); both lanes as corrected incl. the extraction-id selector fix and the dropped "page assembly" (D3); unbound route cites the rendering file (D4); sanction alternative present (D5); `dev-assemble-batch` mapping untouched (traced: that bullet is out of the edited region). No mechanical case exists for instruction text — the criterion's own proof is the seat's read; a text-level deliberate break is the diff B judges.
- Command: `git --no-pager diff 4e5832fe2c319e2b74081d538f86a92e4f5571b0 -- .claude/skills/test-verify/subroutines/verify/finished-site-review.md`

### Criterion 2 — gate-pass disposition print (A,B)

- Observation: `.claude/hooks/tests/failure-path-close.test.ts` — four cases added at the `decide` boundary: passing envelope with two dispositions prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>:<receipt-abs>` per entry and advances; empty dispositions prints none; cohort slot prints and stays `cohort-waiting`; open triage problem prints and stays `refused` naming the problem. State before: `repairs.json` bound + passing, stdout empty; after: one line per disposition, identical close result. Product failure caught: an upstream-only finding shipped with nothing printed (the silent-ship defect), a dropped/duplicated entry, a missing receipt path, or a changed close result. Command below; size: seconds; rerun on any change to `advance-phase.ts` or the test file.
- Conditions checked: print only when the gate rule passes — both accept sites share one `accept()` so the retired-scope accept cannot skip the print, and every earlier path returns a refusal string before `found` exists (traced, cannot diverge); no print on refusal before binding (traced); exactly one line per entry in order (advance case, exact `toEqual`); bound receipt path named (D F5, in each asserted line); close result unchanged (cohort + triage cases assert status; the problem is seeded `kind: hard-break` with no matching `hard_breaks` fact so disposition is never accepted-current); empty envelope prints nothing (no-dispositions case). The criterion's own deliberate break is the missing implementation: red below.
- Command: `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts`
- Red (missing behavior): `check criterion2-print-red: 1 implementation/check-criterion2-print-red-1795204664980-2299943.log` — 3 fail (advance, cohort, triage-print), 1 pass (empty envelope; vacuously green until the print exists, pinned for after).

### Criterion 3 — emit boundary, `repairs[]` never carries an operator finding (A,B)

- Observation: `.claude/hooks/tests/gate-repairs-adapter.test.ts` — `emit` on `route: development-render-verify` with a `producer: operator`, `kind: rendered_review` finding. Pass verdict: `repairs: []` + `operator_dispositions` equals the finding verbatim. Fail verdict beside a `dev-assemble-batch` finding: `repairs: [batch]` only, disposition verbatim. State before/after: the finding is in `findings.json`; after emit it sits only in `operator_dispositions`. Product failure caught: an operator finding landing in `repairs[]` — a unit the `development-render-verify` phase cannot dispatch (#779's Done-when). Command below; size: seconds; rerun on any change to `gate-repairs.ts` or the test file.
- Conditions checked: `producer: operator` + `rendered_review` at this route routes to dispositions on both verdicts (two cases); never enters `repairs[]` (fail case asserts `toEqual([batch])`); verbatim passthrough incl. `unit_id`, `judgment`, `items`, `spec_path`, `producer_output_dir` (`toEqual([upstream])`); other producers and other routes unaffected (batch finding beside it stays a repair; `cross_site_copy_review` route untouched — the predicate is unchanged by this leaf, traced). That the reviewer sets `producer: operator` is unproven here — owned by the browser-gate-cost re-record leaf (`forks/rerecord-placement.md`).
- Command: `bun test --timeout=30000 ./.claude/hooks/tests/gate-repairs-adapter.test.ts`
- Red (deliberate break, restored): `check criterion3-emit-red: 1 implementation/check-criterion3-emit-red-1795204670634-2304990.log` — disposition predicate forced false, `operator_dispositions` undefined. Restored; green on unchanged emit: `check criterion3-emit-green: 0 implementation/check-criterion3-emit-green-1795204675066-2313923.log`. Earlier same-name runs at 1795204647163/1795204648888 were usage/setup failures (missing `./` path prefix, missing `bun install`), not evidence.

### Leaf verification (design's Verification line)

- `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/finished-site-review.test.ts` (the replay suite must stay green on the unchanged recording)
- `bun run hooks:typecheck`
- `bun run hooks:verify` (size: minutes; rerun on any hook/script change)

## Docs

Agent docs: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — changed by U1. `.claude/workflow/orchestrator/parallel.md` — read-only reference; the operator-envelope flow at §4 already handles dispositions on a `repairs: []` envelope, unchanged. No human doc affected.

## Limitations

- The full `design-compose-batch` lane dispatch (apply-change handoff naming `phase: composition-maps`) is wording-only: `validatePhaseSequence` and `skillPhaseDeclarationError` accept the shape by reading, but no test covers the lane end to end (design D).
- The recorded-run proof that the reviewer emits `producer: operator` on upstream findings, plus the `finished-site-review.test.ts` expectation flip and the `capture.ts` sources fix: browser-gate-cost re-record leaf (`forks/rerecord-placement.md`).
- `finished-site-review.test.ts` still asserts the old recording's upstream producers — unchanged and still passing (the recording predates this leaf's text).

## Human blockers

None. `akrogon status upstream-findings-to-operator` shows no `Missing:` lines; `env_names: []`; no credentials, grants or paid operations in this leaf.

## Implementation notes

- 2026-11-20 — Criterion 1 and design Q3's composition lane use an explicit direct handoff with the maps directory and the unit's target file in the objective. Resolve template extraction rows from the bound manifest unit's full `members[].source_ref` list, as required by the design's Q3 selector correction. The copied `content_files` lists shape samples for template units.

# Plan: review-findings-by-cause

Slot A plan.synthesis. Sources: `brief.md`, `design.md` (locked, wins over brief on conflict — no conflicts found), live surfaces in this worktree at `c22ca58`.

## Grounding

No `grounding.index` is configured in this repo (`akrogon.yaml` carries `issues_repo` only) — reported as a gap; the read-first list below was built from the surfaces the design names. `learnings/LESSONS.md` applied: deps installed before any test run (2026-09-30 missing-deps lesson); leaf artifacts written under the leaf folder in the registered checkout, never the worktree issues tree (2026-09-13 leaf-artifacts lesson).

## Read-first paths

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Steps 2-4 + `coverage_basis` (owned)
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `emit`, `checkFinding`, `mapFindings`, `emitRepairs`, HALT round-bound (owned)
- `.claude/skills/_shared/libraries/sanctions-register/index.js` — `loadSanctions`, `matchSanction`, `REQUIRED_FIELDS` (owned, adds export)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`repair`, unchanged — reads `OPERATOR_DISPOSITION` printing + same-`{producer,unit_id,kind}` merge at ~482-518)
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `REVIEW_EVIDENCE_FIELDS` export (~l.65), `ManifestRoute.prior_findings` (accepts `route` or `routes[]`, ~l.1264), `CAPTURE_DEPENDS_ON` judging-inputs hash
- `.claude/skills/_shared/schemas/sanctions.md` — register schema, "hand-written only" (unchanged)
- `.claude/skills/test-verify/SKILL.md` — Step 3 Apply Sanctions (~l.216), subroutine table l.318
- `.claude/workflow/orchestrator/parallel.md` l.202 — per-producer repair recipe
- `.claude/skills/test-verify/test/operator-dispositions.test.ts`, `.claude/hooks/tests/gate-repairs-adapter.test.ts` (round-bound section ~l.915+), `.claude/hooks/tests/finished-site-review.test.ts` — owned test files
- `.claude/workflow/scripts/advance-phase.ts` ~l.809 — `checkGateRule` prints `OPERATOR_DISPOSITION` per entry (unchanged)

## Decisions

- D1. Judgment list lives in a new dependency-free module `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts` exporting `REVIEW_JUDGMENTS: readonly string[]` = `[colors, rhythm, missing-action, shape-fit, status-page, first-screen, image-delivery, card-navigation]`. `product-first-screen` is renamed `first-screen` (it now applies to every looked-at page with a main action). Importing `site-capture.ts` from `gate-repairs.ts` is rejected: the capture graph pulls `page-measure.mjs`/Playwright into a pure script. Step 2's table is the checklist prose naming exactly this list and citing the module path; `site-capture.ts` may import it for doc consistency but is not required to.
- D2. `checkFinding` (gate-repairs.ts) gains, for `kind: 'rendered_review'` only: `cause` non-empty string; `routes` non-empty array of non-empty strings; `judgment` in `REVIEW_JUDGMENTS`. Failure text follows the existing `finding[<idx>] ...` shape (`finding[0] missing cause`, `finding[0] routes must be a non-empty string array`, `finding[0] judgment outside REVIEW_JUDGMENTS: <value>`), exit 1, no envelope. Every other kind unchanged.
- D3. Register consumption in `emitRepairs` for `route === 'development-render-verify'`, after `mapFindings`, before `writeFileSync`: `loadSanctions` + `matchSanction` via `createRequire` (same pattern `site-capture.ts` uses for `index.cjs`), spec root = `repoRoot() + '/.spec'` (deterministic, not cwd). rule_id is the constant `'verify/finished-site-review'` (the subroutine id SKILL.md already uses at l.89/l.318). `SANCTIONS_REGISTER_INVALID` propagates: exit 1, no envelope — equivalent to today's halt on malformed register. Other routes never load it.
- D4. Sanction scope = cause id; `scope: '*'` matches every cause per schema. A cause whose entries (any producer) match: all its entries leave `repairs[]` AND `operator_dispositions`, one `WARN:<rule_id>:<cause>` line on stdout. Unsanctioned operator causes keep per-unit `operator_dispositions` verbatim (they carry `cause`/`routes`). Once per unsanctioned operator cause, stdout prints `OPERATOR_DECISION:<cause>:<n> pages` (n = union of `routes[]` across that cause's entries) followed by one commented YAML entry pre-filled `rule_id: verify/finished-site-review`, `scope: <cause>`, and non-empty placeholders for `authority`, `justification`, `date` — non-empty so the register still loads pasted unfilled (B C5). Entries no finding refers to print `UNUSED_SANCTION:<rule_id>:<scope>` (entries under other rule_ids ignored). Prints land between `WRITTEN` and the halt block; nothing new enters the envelope.
- D5. `sanctions-register/index.js` exports `REQUIRED_FIELDS` (single source for the block fields). Minimal new line in `module.exports`.
- D6. Reach-the-log answer (open question): `finished-site-review.md` Step 4 instructs copying `emit`'s stdout verbatim into the gate log under `## Operator decisions` before the verdict — the gate log is already the operator's disposition surface (`advance-phase.ts` prints dispositions from the envelope; no new file, no env).
- D7. findings.json entry shape per Step 4: `kind: rendered_review` + `cause`, `judgment`, `routes` (the routes bound to that unit), `unit_id`, `path`, `spec_path`, `producer`, `producer_output_dir`, `items` where each item string names the cause and its bound routes (contract: `dead-cta: missing-action on /`). Unbound operator causes: one entry per cause, `unit_id: 'site-review:<cause>'`, `path` = first route, `routes` = all unbound routes.
- D8. Doc-side: reviewer reads `sanctions.yaml` before judging (cause list = prior review causes + every sanctioned cause id for `verify/finished-site-review`; a sanctioned cause is not re-litigated), emit remains the enforcing consumer. SKILL.md Step 3 gains the `verify/finished-site-review` exception clause pointing at the subroutine doc — required, otherwise Step 3 still instructs per-finding resolver on this review.
- D9. Verdict rule stays model-side: `fail` when an unsanctioned cause carries a `dev-assemble-batch` entry (post-redirect; sanctioned causes are already out). `coverage_basis` updated to "looked-at routes judged".
- D10. Outdated recording replay: recorded findings/envelope carry the old per-route shape; replay assertions that depend on that shape are deleted (never hand-patched): `finished-site-review.test.ts` 'emit replays the recorded findings...', 'per-producer batch-lane repair stages...', 'site-review.json result is pass with no finding on the product route' (`f.route` gone), helpers `materializeRecordedPaths`/`STRUCTURAL_KEYS`/`stageGateHandoff`/`recordedRepairsPath`. site-review-rerecord-by-unit re-records. Recorded-data reads (`routeOf`, seeded-defects, capture evidence, 'acceptable' pass emit) stay.
- D11. Model-choice reading (criterion 4): which cause a finding belongs to, whether it matches a sanctioned cause, which action is the main one, whether a defect is cosmetic are the reviewer's choices recorded in `site-review.json` (`cause`, `summary`, `producer` reason) — record gets function checks only (criterion 1); the choices take no tests. Unproven remainder named in the doc test's intent: the choices themselves.

## Open for the plan — answers

- Register location: `loadSanctions` with spec root `repoRoot() + '/.spec'` — no new argument (D3).
- Reach the log: `emit` stdout copied verbatim into the gate log by Step 4 instruction (D6).
- `authority` placeholder: `<operator or decision record>` — any non-empty placeholder string loads (D4).

## Interfaces

- `findings.json` (`development-render-verify`): each entry `kind: rendered_review` carries `cause`, `judgment`, `routes` plus existing keys; other kinds unchanged.
- `site-review.json`: `findings[]` entries are `{cause, judgment, producer, summary, routes[], evidence}`; `routes[]` keeps one entry per manifest route.
- `emit` stdout gains `WARN:`, `OPERATOR_DECISION:` + commented entry, `UNUSED_SANCTION:` lines; `operator_dispositions` entries carry `cause`/`routes`; `OPERATOR_DISPOSITION` line shape unchanged (`unit_id` becomes `site-review:<cause>` for unbound causes).
- `sanctions-register/index.js`: `module.exports` gains `REQUIRED_FIELDS`.

## Condition check (per criterion)

- C1: refuse-missing-cause, refuse-empty-routes, refuse-unlisted-judgment each get a case in the same emit run (D2); a valid entry and a `failing_checks` entry prove accept + unchanged other-kind validation. Red by absence: today's `checkFinding` never validates these fields.
- C2: the envelope is written unfiltered; batch-lane's existing merge produces the units — the test feeds the doc-contract `items` shape and asserts staged `repair.items` name both causes/routes. Items content is a doc contract (D7), not emit-produced; nothing in emit can reach it.
- C3: enforcement sits inside `emitRepairs` before the envelope write — a sanctioned cause cannot enter the file; one WARN asserted by exact count; page count = route union asserted `2`; pasted-unfilled proven through the real `index.js check`; foreign `rule_id` entries proven untouched; malformed register proven exit-1/no-envelope while `content-verify` passes — gating to this route (D3/D8).
- C4: doc-statement checks (presence of each contract statement, absence of the old name/token) plus the renamed judgment; the model-choice record stays unproven per D11.

## Checklist / waves

Wave 1 (both units have disjoint owned paths, no shared test resource, no dependency):

- U1 `emit + judgment list`: `.claude/skills/_shared/scripts/gate-repairs.ts`, new `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts`, `.claude/skills/_shared/libraries/sanctions-register/index.js` (export only). Implements D1-D5, D7-emit-side.
- U2 `review doc + sibling docs`: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (Steps 2-4, `coverage_basis`), `.claude/skills/test-verify/SKILL.md` (Step 3 exception clause, `first-screen` at l.318), `.claude/workflow/orchestrator/parallel.md` l.202 ("one per judgment" → cause-per-unit wording). Implements D6, D8, D9.

Committed at plan.synthesis (this pass): test edits in `gate-repairs-adapter.test.ts`, `operator-dispositions.test.ts`, `finished-site-review.test.ts` (new cases + D10 deletions + fixture updates).

## Done-criterion proofs

- C1 → `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` (tests 'a rendered_review finding carrying cause...is accepted', 'emit refuses rendered_review findings missing cause, empty routes or an unlisted judgment, naming the entry'). Boundary: `gate-repairs.ts emit` CLI on hand-written findings docs. Product failure caught: a malformed rendered_review entry silently entering an envelope the gate dispatches. Size: seconds. Rerun: any change to `checkFinding`/finding contract.
- C2 → `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` (test 'two bound units stage two units; two causes on one unit stage one merged unit'). Boundary: `emit` then real `batch-lane.ts repair` CLI staging under a tmp repo; observes emitted handoffs. Caught failure: causes collapsing or splitting units wrongly, or items losing cause/route naming. Size: seconds. Rerun: changes to emit output shape or repair merge.
- C3 → same adapter file (tests 'a sanctioned cause prints one WARN line...' + 'a malformed register fails the rendered-review emit...'), which runs `emit` with a real `.spec/sanctions.yaml` and calls `sanctions-register/index.js check` on the printed block — the real consumers replay the recorded output. Proof-command correction recorded: the design's `bun run test:sanctions-register` is red at leaf base `c22ca58` for a cause outside this leaf (`PAGE_MAP_MISSING` inside `verify-composition-coverage` fixture setup, reproduced on a stash-cleaned tree); it never exercises `emit`'s consumption. Replaced by the adapter sanctions tests, which run the same `loadSanctions`/`check` the register consumers run; a deliberate break in register loading (`SANCTIONS_REGISTER_INVALID` propagation, unfilled-paste invalidation) still fails them. Equivalence guard: same register code paths run (load, match, REQUIRED_FIELDS validation); a deliberate break fails.
- C4 → `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` (doc-statement tests 'carries the judgments with their rules' + 'states the cause contract, judged set and sanction consumption'). Boundary: the subroutine doc read as text — the only surface the model reads; the statements named by criterion 4 are each checked present or renamed per the criterion. Model choices unproven (D11): cause matching, main-action identification, cosmetic judgment; their record is `site-review.json`, re-recorded later by site-review-rerecord-by-unit under this doc's new shape. Size: seconds.

Docs affected: `finished-site-review.md` (owned), `test-verify/SKILL.md` (Step 3 exception + `first-screen`), `parallel.md` (l.202 wording). No change: `sanctions.md`, `render-coverage.md`, `batch-lane.ts`, `advance-phase.ts`, `dev-lens-connector/SKILL.md` (its `site-review:` is a route table, unrelated), `fixtures/finished-site-review/README.md` (describes frozen recordings).

## Recorded planning runs

- `check plan-red-adapter: 1` (./implementation/check-plan-red-adapter-1795428547996-2362425.log): 46 pass / 3 fail — red exactly on the three new behavior tests (refusals, sanctions, malformed register); existing + updated fixtures green.
- `check plan-red-fsr: 1` (./implementation/check-plan-red-fsr-1795428551141-2377613.log): 23 pass / 2 fail — red on the two doc-statement tests; C2 fan-out test green today (merge already exists — regression-proof).
- `check plan-red-dispositions: 0` (./implementation/check-plan-red-dispositions-1795428554734-2385667.log): 2/2 pass — updated fixture stays green (emit ignores extra fields today).
- `check plan-red-sanctions: 1` (./implementation/check-plan-red-sanctions-1795428555344-2387172.log): `test:sanctions-register` red at base, `PAGE_MAP_MISSING` — outside this leaf; correction recorded under C3.
- `bun test --isolate ./.claude/skills/_shared/libraries/sanctions-register/scripts/collect-all.test.ts`: 1/1 pass — register runner unit test green.

## Implementation notes

- 2026-11-23: Pass every current rendered-review entry to the emit epilogue on pass or fail, as C3 and design Q2 require emit to report every matched cause.
- 2026-11-23: Read cause IDs from the full prior bound review before capture and combine carried route membership with fresh judgments, as C4 and design Q1/Q3 require.

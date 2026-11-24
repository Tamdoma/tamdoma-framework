# Plan: geo-pages-own-stem

Base: `f0c8cf52def548f077d07e3b7b742e551b37d362` (AKROGON_BASE, refreshed at check.fix 2026-11-22 from `01569d27e7c221be005f4dea80df7bfb3678646c`). Worktree is clean except the added `[gso]` tests in `.claude/hooks/tests/ia-spine.test.ts` (uncommitted here; the implementer commits them first, before product code).

## Decisions

- D1 `borrows` is deleted end to end, as one commit: `wireframe.ts` (`RouteEvidence`/`Evidence` lose `borrowed_from`; `ROUTE_EVIDENCE`/`EVIDENCE` shapes lose the key; `resolveStem` loses the `borrows` branch, parameter and the `stemOfRoute` callback), `plan-units.ts` (`evidenceOf` borrow branch, `ownRead` borrowed filter, header comment, `stemOf` direct `resolveStem(entry)`), `wireframe-scripts.ts` `ownRead` borrowed filter, `assemble-wireframes.ts` evidence assembly `borrowed_from` spread, `ia-plan.ts` (`BORROWING_ROLES`, `borrowOf`, `BorrowEntry`, `Borrow`, `PLAN_ENTRY_SHAPE.borrows`, `readStampedPlan` geo requirement, `StampedEntry.borrows`, `entryProblems` borrow lines, `IaPlanCode` `BORROW_UNKNOWN`, `IaPlanError` comment), `stamp-page-plan.ts` (`borrows` lambda, `BORROW_KEYS`, `BorrowEntry`, `Borrow`, `borrowOf` and `BORROWING_ROLES` imports, docstring, `IaPlanError` exit list) and `check-page-plan.ts` docstring (`BORROWS_MISMATCH` out of the code list).
- D2 `evidenceOf` returns `{kind:'facts_only', reason:'no_read'}` for `page_role` `geo_area` or `geo_service` before the `reads`/`skipped`/`unread` chain. `resolveStem` maps `SERVICE-AREA` -> `service-area`, `SERVICE-AREA-COMBO` -> `service-area-combo` through `BASE_STEMS.local` (already present, unreachable today).
- D3 `entryProblems` computes geo expectations without a lender: `lent` is the services of every plan entry whose `pages` hold `city/<office city>/<the service>`; the geo `reads` expectation is `readsOf` of the single entry holding the implied key (`city/<office city>` for `geo_area`, `city/<office city>/<service>` for `geo_service`), `[]` when none — preserving the merged-lender reads of the old `lender.pages`. `geo_service.services` holds `length === 1` and every service in `lent`; `SERVICES_MISMATCH` detail becomes `<route>: services must be one of the <office> city_service services [<lent>], not [<services>]` (the refused service is named in the detail, criterion 3). `geoPages` row `read` is untouched (stated limit; see Limits).
- D4 `stamp-page-plan.ts` `STAMPED_KEYS` stays `['name','type','page_type','keyword','tree_parent','borrows']` so stamping a stale plan drops `borrows` instead of writing it; `Borrows` never appears in its output. The page-plan reader refuses `borrows` as an unknown key (`PAGE_PLAN_INVALID`), and `readPagePlan`'s recovery picks `RERUN` for `routes[i].borrows` (the field is not an identity key; drop `'borrows'` from the identity-key check). A `geo_service` entry whose service has no `city_service` page in its office is refused by `SERVICES_MISMATCH` naming the service (D3), not by `BORROWS_MISMATCH`.
- D5 Committed plans holding `borrows` are regenerated, never hand-patched: `stamp-page-plan.ts` on `ia/{buffalo,national,ecommerce}/run/page-plan.yaml` with `--phrases phrases/<case>/run/phrases.yaml` (national and ecommerce land byte-identical), then `cut-scope.ts` per case rewrites `evidence/<case>/scope.yaml`, then `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` are re-derived: `scope.yaml` = the evidence scope with `/locations/buffalo-ny` locks `[Wasp removal service, Termite control service]`; `scope-first.yaml` = scope.yaml minus the `/cockroaches` and `/cockroaches/buffalo-ny` entries. `plan-units-before/{buffalo,buffalo-first}/` folders are deleted; the README `plan-units-before` paragraph names only `national` and `ecommerce`.
- D6 Prose: `arch-create-wireframe/kit/contracts.md` drops the `borrows` Stems bullet, the `borrowed_from` fields in the Route Facts/Evidence blocks, and rewrites §Geo Pages to: geo pages resolve through `BASE_STEMS` (`service-area`, `service-area-combo`) and are facts-only (`no_read`), never a unit. `kit/quickref.md` §Stems: geo pages use `BASE_STEMS`. `subroutines/prep/plan-units.md`: drop the `borrows` sentence; geo roles are facts-only. `arch-create-ia/SKILL.md` stamp paragraph: drop the `borrows` sentence and the `BORROW_UNKNOWN` fix hint. `arch-create-ia/kit/contracts.md`: drop the `borrows` row and rewrite the paragraph under the key table without a lender (`geo_area` `reads` are the office home read; `geo_service` holds one service of the office's city_service services). `subroutines/mapping/local-pages.md`: drop the stamp/`borrows` sentence only — the geo `reads` bullets stay. `subroutines/output/site-tree-diagram.md`: `borrows` out of the never-write list. `definition/section-skeleton.md`: add `locations/<office>/geo-areas.md` (the `local-area` client-fact source) to the skeleton input list and one line that the skeleton weighs the area facts for stems whose pages hold `area`.
- D7 Tests in `.claude/hooks/tests/ia-spine.test.ts`: add `[gso]` describe (new tests for criteria 1-5, see below). Then: `[gsp-c1]` rewritten minus borrows (stamp writes identity only; the `borrows`-specific tests deleted; area/parent/route/read checks kept), `[gsp-c2]` rewritten as geo-own-stem with only the `national`/`ecommerce` byte-equal rows, `[wf-c5a]` rewritten to assert facts-only geo evidence and service-area stem on the re-recording, `[wf-a1]` geo assertions rewritten (`amherst`/`cheektowaga` now share a `service-area` stem, not the landing's), `[ia-c5]` title drops "borrowing the office home read", `PlanEntry` type loses `borrows`, `stampPlanIn` comment updated, `WfEvidence` loses `borrowed_from`. Test-Change trailer on the commit touching existing cases.
- D8 `capture-wireframes.ts --case buffalo` re-records stage 6 (grant N2), then `capture-seo-planning.ts --case buffalo` re-records stage 7 with `DATAFORSEO_LOGIN=replay DATAFORSEO_PASSWORD=replay` set inside the `run-check` command (driver passes no env to `createReplayConsumer`). Each is one paid run; grant bounds: <=2 wireframe invocations (<=8 `claude -p` sessions inside), <=2 seo-planning invocations (<=1 session inside). Worktree must be clean before each (`createReplayConsumer` archives HEAD and refuses a dirty tree): product + fixtures commit, then wireframes recording commit, then seo-planning run, then its recording commit.
- D9 The README geo-stem lines are updated: `plan-units-before/` paragraph names only `national`/`ecommerce`; the stage 6 text names the new geo stems and the stage 7 sentence that re-records when wireframes change stays. `stages.json` is untouched.

## Read-first paths

- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — `RouteEvidence`/`Evidence`/`ROUTE_EVIDENCE`/`EVIDENCE`, `SIDECAR` (`base_stem`), `BASE_STEMS`, `resolveStem`.
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` — `evidenceOf`, `ownRead`, `stemOf`, FACTS_ONLY print.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` (`ownRead`, `borrowCandidates`, `hasBrief`), `assemble-wireframes.ts` (evidence assembly ~L200, `base_stem` overrides ~L119), `check-prep.ts`, `verify-section-traceability.ts` (`stemsOf`, `readOf`).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — `BORROWING_ROLES`, `borrowOf`, `PLAN_ENTRY_SHAPE`, `readStampedPlan`, `entryProblems` ~L489-510, `geoPages`, `StampedEntry`, `IaPlanCode`.
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`, `check-page-plan.ts`.
- `.claude/skills/arch-create-wireframe/kit/contracts.md` (§Stems ~L60-70, §Route Facts, §Geo Pages ~L206, `Evidence` ~L250), `kit/quickref.md` §Stems, `subroutines/prep/plan-units.md` ~L94, `subroutines/finalize/pool-stems.md`, `subroutines/definition/section-skeleton.md`.
- `.claude/skills/arch-create-ia/SKILL.md` ~L332, `kit/contracts.md` ~L285-300, `subroutines/mapping/local-pages.md` (geo bullets ~L42-60), `subroutines/output/site-tree-diagram.md` L23.
- `.claude/hooks/tests/ia-spine.test.ts` — helpers ~L2400-2460, `[gsp-c1]` ~L3398, `Wf*` types ~L4146-4200, `[wf-a1]` ~L5354, `[wf-c5a]` ~L5526, `[gsp-c2]`/`PLAN_UNITS_*` ~L5600-5677, replay helpers ~L4239-4550, `[seo-c1]` ~L5685.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (stages 5-7, `plan-units-before`), `scripts/capture-wireframes.ts`, `scripts/capture-seo-planning.ts`, `scripts/cut-scope.ts`; `readiness.yaml` grant; `issues/chart/thin-and-geo-templates/forks/geo-stem.md`.

## Interfaces

- `resolveStem(entry: {route, type}): string` — no callback; `plan-units.ts` calls it directly.
- `RouteEvidence`/`Evidence` = `{kind:'read', read, call?} | FactsOnlyEvidence` — no `borrowed_from`.
- `StampedEntry` = `PlanEntry & {name,type,page_type,keyword,tree_parent?}` — no `borrows`.
- Sidecar geo base stem: `service-area` (split reads `base_stem ?? stem`).
- `plan-units.ts` prints `FACTS_ONLY <route> no_read` for every geo page (16 on the Buffalo scopes).

## Waves

Serial-solo: every wave holds one unit, so A implements the plan itself — no workers.

### Wave 1 — U1: code, prose, test rewrites, regenerated fixtures

Owns: the D1-D4 code files, D6 prose files, D7 test edits, D5 regenerated plans/scopes and `plan-units-before` deletions, D9 README edits. Shared test resource: none. Lands first (the captures archive a committed HEAD).

Steps:
1. Commit the `[gso]` tests (already in the worktree) as the leaf's first commit.
2. D1-D4 code edits + D6 prose + D7 rewrites in one commit (design: "lands as one commit"), `Test-Change` trailer for the existing-case edits.
3. D5: rerun the stamp on the three plans, rerun `cut-scope.ts` per case, re-derive the two `inputs/scope*.yaml`, delete `plan-units-before/{buffalo,buffalo-first}/`, D9 README. Commit.

### Wave 2 — U2: stage 6 Buffalo re-record (paid, grant N2)

Owns: `fixtures/ia-spine/wireframes/buffalo/` (new recording), scratch evidence root only during the run.

Command (grant `operations[0]`):

```bash
akrogon run-check --name wf-rec-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case buffalo --evidence-root <scratch dir>
```

Prerequisite: U1 committed, worktree clean. After the run: remove the scratch evidence root (grant: "failed-workspace keeping under the scratch evidence root, removed by the leaf after the runs"), commit the new `wireframes/buffalo/`.

### Wave 3 — U3: stage 7 Buffalo re-record (paid, grant N2)

Owns: `fixtures/ia-spine/seo-planning/buffalo/` (new recording).

Command (grant `operations[1]`):

```bash
akrogon run-check --name seo-rec-buffalo -- env DATAFORSEO_LOGIN=replay DATAFORSEO_PASSWORD=replay bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo
```

Prerequisite: U2 committed, worktree clean. After the run: commit the new `seo-planning/buffalo/`.

### Wave 4 — U4: free replay refresh and verification

Owns: any residual expectation repair in `ia-spine.test.ts` (expected none beyond D7 — the re-recorded sidecars/briefs may differ; only re-derived expectations may move, never hand-patched fixture files). Prerequisite: U2+U3 committed.

```bash
akrogon run-check --name ia-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts
```

Restart boundaries (README): stage 6 = a case; stage 7 = a case. Both grants allow one rerun after a failed run.

## Verification

| Criterion | Test / proof command | Observation | Size | Rerun trigger |
|-----------|----------------------|-------------|------|---------------|
| 1 | `akrogon run-check --name gso-c1 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso-c1'` | `[gso-c1]`: every `geo_area` on the committed Buffalo evidence scope has `stem: service-area`, `evidence: {kind: facts_only, reason: no_read}`, a `FACTS_ONLY <route> no_read` stdout line; no route-facts page carries `borrowed_from`. Boundary: `plan-units.ts` over `evidence/buffalo/scope.yaml` (regenerated). Failure caught: geo page still borrowing the lender stem/read. | seconds | `plan-units.ts`, `resolveStem`, `PLAN_ENTRY_SHAPE` |
| 2 | `akrogon run-check --name gso-c2 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso-c2'` | `[gso-c2]`: hand-built `geo_service` entry -> `service-area-combo`, `facts_only` `no_read`, no unit, no READ_NOTE, `FACTS_ONLY` line. Boundary: `plan-units.ts` on the Buffalo scope plus one entry. | seconds | same as C1 |
| 3 | `akrogon run-check --name gso-c3 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso-c3'` | `[gso-c3]` x2: a plan entry with `borrows` -> `PAGE_PLAN_INVALID` naming `borrows`; stamped plan holds no `borrows`; `geo_service` naming `unicorns` (no `city/buffalo/unicorns` page) refused `SERVICES_MISMATCH` naming the service. Boundary: `check-page-plan.ts`, `stamp-page-plan.ts` on the recorded Buffalo run copy. | seconds | `PLAN_ENTRY_SHAPE`, `STAMPED_KEYS`, `entryProblems` |
| 4 | `akrogon run-check --name gso-c4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso-c4'` + kept `national`/`ecommerce` byte-equal rows of `[gsp-c2]` | `[gso-c4]`: `plan-units-before/` holds only `ecommerce`, `national`. Kept rows pin stdout/manifest/_batch-assignments byte-equal to `plan-units-before/<case>/` — proves national and e-commerce recordings stay current. | seconds | `plan-units.ts`, scope fixtures |
| 5 | `akrogon run-check --name gso-c5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso-c5'` + kept `[wf-c1]`, `[seo-c1]` buffalo tests + U2/U3 capture exits | `[gso-c5]`: every geo page brief sits in a sidecar whose `base_stem ?? stem` is `service-area`. `[wf-c1]` replays stage 6 through assembly + gate; `[seo-c1]` replays `check-seo-plan.ts` on the replayed wireframes. | minutes (replay) | stage 6/7 recordings, wireframe scripts |
| 6 | none (model choice) | The re-recorded `service-area` sidecar's `sections` and `resolution_brief` are read by the reviewing seat against `locations/<office>/geo-areas.md` area facts. Paths: `wireframes/buffalo/run/deliverables/architecture/wireframes/buffalo/_section-source-map/<stem>.yaml` (stem = `service-area`, or `service-area-<suffix>` if `pool-stems` splits), route facts `wireframes/buffalo/run/deliverables/architecture/evidence/buffalo/route-facts.yaml`. Unproven: whether the section list fits the towns. | unknown | never |

Merge gate: `akrogon verify` (merge_checks) runs the whole hooks selftest including `ia-spine.test.ts`.

Red-at-planning runs (captured logs under `implementation/`):

- `check gso-c1: 1` — stem `location` not `service-area` (borrows branch live).
- `check gso-c2: 1` — `PAGE_PLAN_UNSTAMPED: ... has no borrows` (borrow requirement live).
- `check gso-c3: 1` — entry with `borrows` passes the check (reader allows the key); stamped plan holds `borrows` (stamp writes it).
- `check gso-c3-svc3: 1` — `SERVICES_MISMATCH ... services must be one of []` (refuses without naming the service; `unicorns` lands only in `BORROWS_MISMATCH`).
- `check gso-c4: 1` — `plan-units-before/` holds `buffalo` and `buffalo-first`.
- `check gso-c5: 1` — geo sidecar base stem `location` (borrowed stem).

## Conditions checked per decision

- C1/C2 (D2): value traced from `PLAN_ENTRY_SHAPE` -> `evidenceOf`/`resolveStem` -> route facts -> briefs. Cases: [gso-c1] (16 pages, every assertion), [gso-c2] (geo_service). A `reads`-first evidence would emit `kind: read`; a borrows-surviving stem would emit `location`/`service-location`. Red evidence: current code does exactly that (`location`, borrowed evidence).
- C3 (D1/D4): `borrows` key refused (reader), never written (stamp), refused service named (entryProblems). Red evidence: reader passes the key through today; stamp writes it; `SERVICES_MISMATCH` detail today is `services must be one of []`.
- C4 (D5): only `national`/`ecommerce` remain under `plan-units-before/`; byte-equal rows prove no output drift. Red evidence: two extra folders present.
- C5 (D8): `base_stem ?? stem` per geo sidecar; `stemsOf`/`readWireframes` trace each geo route to exactly one sidecar. Red evidence: `location` today.
- C6 (D8): unproven by script — the sidecar section list is a model choice read by the reviewer.
- No count/similarity criterion exists; nothing else reads as a model-choice number.

## "Open for the plan" answers

- `READS_MISMATCH` on geo `reads`: expected reads are `readsOf` of the entry holding the implied `city/` key (D3); `geoPages` `read` stays (the plan carries geo `reads` no stage consumes — stated limit).
- `[ia-c5]` route-facts expectations: none exist; only the title says "borrowing" — retitle it. `[gsp-c1]`/`[gsp-c2]`/`[wf-c5a]`/`[wf-a1]` borrow parts are deleted/rewritten (D7).
- Recorder commands: D8 commands exactly as the grant's `operations`.
- Waiting drafts: `market-region-pick` owns `plan-pages.ts`, keyword code and stage 2 phrases — no `ia-plan.ts` or stage 6 touch, no collision. `claims-need-a-record` owns `topic-card.md`, `pool-stems.md`, `section-skeleton.md`, `contracts.md` §Card and stage 6/7 re-records — it is a waiting draft (no leaf); if it lands first at merge, the stage 6 re-record it invalidates belongs to it; this leaf's capture stays pinned to its own commit.

## Limits

- Buffalo-era `city_service` town pages keep `service-location` (design's stated limit).
- `geo_area`/`geo_service` `reads` stay on the plan and stay checked; no stage consumes them until `geo-reads-leave-ia-plan`.
- `arch-create-ia/libraries/geo-hierarchy-guide.md` keeps its "borrowed office home read" line — the recording saw it; prose edits here need no stage 4 run.
- `borrowed_bans`/`borrow-candidates.ts`/`BORROWED_BAN`/`punished_bans` are a different mechanism and stay.
- Never hand-patch a recorded file. Stop_line: national/ecommerce stage 6-7, stage 4, stage 5, a different model pin, or any paid DataForSEO call returns to the operator.

## Grant accounting (for the implementer's count lines)

Grant N2 in `readiness.yaml` `grants[0]`: capture-wireframes buffalo <=2 invocations reaching a paid session, <=8 `claude -p` inside each; capture-seo-planning buffalo <=2 invocations, <=1 `claude -p` inside each. Prior use this leaf: none (first pass). Recorded basis: ~9.5 USD one pass, ~25 USD worst case; expires 2026-12-06. Count lines go in `implementation/report.md` before each launch and complete after it.

## Affected docs (one line each)

- `.claude/skills/arch-create-wireframe/kit/contracts.md` — Stems bullet, Route Facts/Evidence blocks, §Geo Pages.
- `.claude/skills/arch-create-wireframe/kit/quickref.md` — §Stems line.
- `.claude/skills/arch-create-wireframe/subroutines/prep/plan-units.md` — borrows sentence.
- `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md` — new `geo-areas.md` input.
- `.claude/skills/arch-create-ia/SKILL.md` — stamp paragraph.
- `.claude/skills/arch-create-ia/kit/contracts.md` — `borrows` row and paragraph.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` — stamp/borrows sentence.
- `.claude/skills/arch-create-ia/subroutines/output/site-tree-diagram.md` — never-write list.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` — `plan-units-before` paragraph and geo-stem naming.
- Script docstrings: `plan-units.ts`, `stamp-page-plan.ts`, `check-page-plan.ts` comments.

No agent docs (`docs/`, `.claude/agents/`) name `borrows` or the geo stems — verified by grep.

## Implementation notes

- 2026-11-22, model-choice reading (criterion 6): the re-recorded `service-area` sidecar's section list and `resolution_brief` are a model choice under standing design, read by the reviewing seat against the page office's `locations/<office>/geo-areas.md`; no test, case or count pins them, and their quality stays unproven by script. Function checks that still hold: the sidecar parses under `SIDECAR`, every geo route sits in exactly one sidecar whose `base_stem ?? stem` is `service-area`, and the gate's source/tier rules apply.
- 2026-11-22, D4 refinement: `readPagePlan`'s recovery keeps `'borrows'` mapped to `RERUN_STAMP` (the stamp is the tool that drops the stale key), not `RERUN` as drafted; same refusal code, one-word better hint.
- 2026-11-22, serial-solo: every wave holds one unit (U2/U3 are paid captures gated on committed heads), so A implements the plan itself with no workers.
- 2026-11-22, check.fix: B's review handed two items to A — `[wf-c5a]` corrected to allow a split `service-area` stem (`<base>-<suffix>`, sidecar base stem stays pinned by `[gso-c5]`; review-B.md F5), and `[gso-c1]` extended from the cut 16-entry scope to all 25 `geo_area` entries of the committed `ia/buffalo/run/page-plan.yaml` (the criterion's named input; review-B.md F6), shown red on a deliberate `SERVICE-AREA -> location` stem break (`check impl-gso-c1-red: 1`) and green on the restored head (`check impl-gso-c1-full: 0`). B's F3 (paid-run reservations) stays an operator action; the pass ends `failed` naming it.
- 2026-11-22, repair F1/F4: The brief's removal of the borrow mechanism and its contract prose also requires removing the deleted schema key from the six hand-built section-traceability fixture pairs and the deleted check result from the IA skill's Page Plan Check paragraph. Preserve the fixtures' gate verdicts and prove them with the existing traceability fixture runner.
- 2026-11-22, repair F2: Brief done-criterion 3 and design correction 1 require a `city_service` role on the office service key holder. Prove refusal when the geo-service row takes its own city-service key in a copy of the committed Buffalo IA plan.

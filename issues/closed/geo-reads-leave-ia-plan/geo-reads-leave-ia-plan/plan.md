# Plan: geo-reads-leave-ia-plan

Base: `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3` (AKROGON_BASE). The criterion tests are already written in this worktree (`.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/page-identity.test.ts`, uncommitted); the implementer commits them first, before any product code. No grants, no credentials, no paid run anywhere in this leaf (`readiness.yaml` `grants: []`).

## Decisions

- D1 `stamp-page-plan.ts` drops `reads` from entries whose `page_role` is `geo_area` or `geo_service`, as it already drops `borrows` from every entry. `reads` of every other entry survive untouched. Header comment gains the `reads` line.
- D2 `ia-plan.ts`: `GeoPage` loses `read` (rows become `{office, area, facts}`), `geoPages` stops deriving the office home read, `GEO_READ_MISSING` leaves `IaPlanCode`, and `homeReads` is deleted (no other caller). `GEO_AREA_SHARED`, the facts/local.md join, the geo-refused reasons and the geo-pages order are untouched. `plan-pages.ts` and `check-page-plan.ts` header comments drop `GEO_READ_MISSING`.
- D3 `checkPagePlan` `READS_MISMATCH`: for `geo_area` and `geo_service` entries the expectation is the empty set, so any entry carrying a `reads` key is refused — `reads: []` included — with the problem line naming the route. Non-geo entries keep the existing `readsOf` computation. The `geoKey`/`holder` computation stays for `SERVICES_MISMATCH` only.
- D4 `cut-scope.ts` `cutScope` gains an office parameter: entries whose `office` equals it are kept (geo entries carry no `reads` after D1), beside the existing keeps. `scopeOf('buffalo')` passes `BUFFALO_OFFICE`; national and ecommerce have no geo entries and their scopes stay byte-identical.
- D5 Restamp and re-cut, never hand-patched: `stamp-page-plan.ts` on `ia/{buffalo,national,ecommerce}/run/page-plan.yaml` with `--phrases phrases/<case>/run/phrases.yaml` (national and ecommerce land byte-identical — no geo entries), then `cut-scope.ts` per case rewrites `evidence/<case>/scope.yaml` (national and ecommerce byte-identical), then the wireframe input edits are reapplied: `wireframes/buffalo/inputs/scope.yaml` = the evidence scope with `/locations/buffalo-ny` locks `[Wasp removal service, Termite control service]`; `scope-first.yaml` = scope.yaml minus the `/cockroaches` and `/cockroaches/buffalo-ny` entries.
- D6 Prose: `arch-create-ia/kit/contracts.md` `## Page Plan` replaces the geo-reads derivation sentence with the rule: geo entries carry no `reads`; the stamp drops a `reads` key on them and the check refuses it. `subroutines/mapping/local-pages.md` loses the `reads` bullets in `## Geo Pages` and `## Geo Service Pages` and states the same rule. `fixtures/ia-spine/README.md` `## Stage 5: evidence` names the geo keep (`its geo pages` sentence gains `of the Buffalo office`).
- D7 Test edits already in this worktree: `GeoPage` type loses `read`; `[ia-c5]` rows assert no `read` key and `entry.reads` undefined, plus the new no-home-read case; `[ia-c13a]`/`[ipd-c1b]`/`[we-c6a]` geo `reads` assertions inverted to absence; `[gsp-c1]`/`[gso]` geo entries carry no `reads` and the refusal/non-geo-unchanged cases added; `[grl-c3]` prose test added; `[pci-c1]` two stamp cases added.

## Read-first paths

- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` — `STAMPED_KEYS`, `stampPlan` entry mapping.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — `homeReads` ~L230, `geoPages` ~L283, `entryProblems` reads computation ~L485-502, `GeoPage`, `IaPlanCode`.
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts`, `check-page-plan.ts` — header comments.
- `.claude/skills/arch-create-ia/kit/contracts.md` `## Page Plan` ~L283-300; `subroutines/mapping/local-pages.md` `## Geo Pages` ~L40-49, `## Geo Service Pages` ~L52-60.
- `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts` — `cutScope`, `scopeOf`.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` — stages 4/5 restart boundaries and the stamp-only rule.
- `.claude/hooks/tests/ia-spine.test.ts` — `[ia-c5]` ~L3053, `[ia-c13a]` ~L3239, `[ipd-c1b]` ~L3479, `[gsp-c1]` ~L3695, `[grl-c3]` ~L3850, `[we-c6a]` ~L4289, `[gso]` ~L5893; `page-identity.test.ts` — `[pci-c1]` stamp cases.
- Consumers (read-only, unchanged): `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts` `buildParseList` L141-149, `plan-units.ts` `evidenceOf` L44-48.
- `issues/chart/thin-and-geo-templates/forks/geo-stem.md` — proof records (the geo-read-duplication census).

## Interfaces

- `stampPlan(iaText, plan)`: output entries with `page_role` `geo_area`/`geo_service` never carry `reads`; all other entries keep `reads` verbatim.
- `Selection.geo_pages`: `{office, area, facts}[]`, order of `phrases.yaml` `geo_areas`; `GeoPage` in `ia-plan.ts` and in `ia-spine.test.ts`.
- `cutScope(plan, readsPlan, readIds, unreadPlace, office)`: keeps an entry when any of: its `reads` intersect `readIds`; it has no `reads` and some `pages` key is unread at `unreadPlace`; its `office` equals `office`.
- `checkPagePlan`: `READS_MISMATCH <route>` on a geo entry iff `entry.reads !== undefined`; non-geo semantics byte-unchanged.

## Waves

### Wave 1 — U1: ia-plan and stamp code; U2: prose

U1 owns: `arch-create-ia/scripts/{stamp-page-plan.ts,ia-plan.ts,plan-pages.ts,check-page-plan.ts}` (D1-D3). U2 owns: `kit/contracts.md`, `subroutines/mapping/local-pages.md` (D6 first half). Disjoint paths, no shared resource, no dependency — one wave, two units.

### Wave 2 — U3: cut-scope, restamp, re-cut, fixtures

U3 owns: `cut-scope.ts` (D4), the restamped three plans, re-cut `evidence/<case>/scope.yaml`, re-derived `wireframes/buffalo/inputs/{scope,scope-first}.yaml` (D5), README stage 5 line (D6 second half). Depends on U1 (the stamp behavior it runs) — later wave.

Steps in U3: edit `cut-scope.ts`; run the stamp on the three plans; run `cut-scope.ts` per case; reapply the two `inputs/` edits; commit fixtures with the scripts commit.

## Verification

Criterion proof commands use the leaf's own tests; every command is one invocation of the repo test runner on committed-at-base machinery. Red-at-planning logs are under `implementation/` beside this file.

| Criterion | Test / command | Observation | Size | Rerun trigger |
|-----------|----------------|-------------|------|---------------|
| 1 stamp half | `akrogon run-check --name grl-stamp -- bun test --isolate ./.claude/hooks/tests/page-identity.test.ts -t 'drops reads'` | Two cases on copies of the Buffalo run: geo_area and geo_service entries written with `reads` come out of the stamp without the key, non-geo `reads` survive verbatim, identity keys still stamp. Boundary: `stamp-page-plan.ts` CLI on real recorded inputs. Catches: drop missing, drop leaking to non-geo entries. Red: `check grl-stamp-red: 1` (reads survive the stamp); deliberate break `check grl-stamp-break-red: 1` (drop everywhere fails the non-geo assertion). | seconds | `stamp-page-plan.ts` |
| 1 check half | `akrogon run-check --name grl-check -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'geo-reads-leave-ia-plan criterion 1'` | The `[gsp-c1]` criterion-1 case: `geo_service` with correct reads, `geo_service` with `reads: []` and a `geo_area` with `reads: []` each exit 1 as `READS_MISMATCH` naming the route; a `city_service` entry with a wrong read is still refused `READS_MISMATCH`; `[gsp-c1]`'s passing cases (`gsp-pass`, merged lender) prove a geo entry with no `reads` passes. Boundary: `check-page-plan.ts` CLI. Catches: refusal missing, refusal hitting non-geo or keyless entries. Red: `check grl-check-red: 1` (geo entry carrying correct reads passes, status 0). | seconds | `ia-plan.ts` `entryProblems` |
| 2 | `akrogon run-check --name grl-planpages -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'geo pages join area and office'` | `[ia-c5]` hand case extended: beta-ny home read failed (file and report rewritten), `plan-pages.ts` exits 0 with `geo_pages` `[{office: alpha-ny, area: Kenmore, facts: 2}]` — no `read` key, no `GEO_READ_MISSING` in stdout or stderr; join, refusal reasons and `GEO_AREA_SHARED` assertions unchanged. Boundary: `plan-pages.ts` CLI on hand inputs. Red: `check grl-planpages-red: 1` (rows still carry `read`) and `check grl-geo-missing-red: 0` — the red proof in a green-exiting repro script whose output shows `plan-pages: GEO_READ_MISSING: beta-ny has no current ok home read for geo area Amherst` and exit 1 on today's code. | seconds | `ia-plan.ts` `geoPages` |
| 3 | `akrogon run-check --name grl-docs -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'grl-c3'` | `[grl-c3]`: `## Page Plan` states `geo entries carry no `reads`` and holds no derivation sentences; both geo sections of `local-pages.md` hold no `- `reads`` bullet and no reads-of instructions. Catches: a dropped edit or a surviving instruction. Whether the replacement sentence states the rule well is read by the reviewer — this test pins presence of the rule line and absence of the asks, not the prose quality. Red: `check grl-docs-red: 1`. | seconds | the two prose files |
| 4 | `akrogon run-check --name grl-ia-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` plus `akrogon run-check --name grl-page-identity -- bun test --isolate ./.claude/hooks/tests/page-identity.test.ts` | Whole files green on the leaf head. `[pci-c1]` byte-equality proves the three committed plans are exactly the stamp output (restamped, no geo reads). `[we-c6a]` proves the re-cut Buffalo scope: 16 geo entries (`office: buffalo-ny`), each without `reads`, equal to the plan's geo entries, 42 routes total, and `parse-list.yaml` unchanged (`list.reads` equal). `[pci-c1]`'s five-plan-copies case proves `inputs/scope.yaml` is the evidence cut with the lock edit and `scope-first.yaml` the cut minus the cockroach entries. The chain replays through its real consumers with no new model session: stage 5 evidence scripts, `plan-units.ts`/`map-unit-types.ts`, stage 6 assembly and gate replays, stage 7 `check-seo-plan.ts` replays and the joined-run cases all run inside `ia-spine.test.ts` on the committed recordings. No capture script runs anywhere. Red evidence: `check grl-ia-c5-red: 1`, `check grl-c13a-red: 1`, `check grl-ipd1b-red: 1`, `check grl-we-c6a-red: 1`, `check grl-pci-c1-red: 1` (new cases red, byte-equality green as it must), deliberate cut break `check grl-cutscope-break-red: 1` (keeping every reads-carrying entry fails the scope assertions). | minutes (ia-spine), seconds (page-identity) | any leaf commit touching owned files; at implement end as the final proof |

No criterion is a model-choice criterion: criterion 4's count (16) is the mechanical consequence of the office-keep rule on recorded data, and criterion 3's wording is a doc the reviewer reads; no count, share or similarity is planned. `akrogon verify` (the merge gate) runs the whole hooks selftest including both files — named by the harness, not an added requirement. Restart boundary for the slow `grl-ia-spine` run: the file (one rerun).

## Conditions checked per decision

- D1 (drop geo, keep non-geo): traced `page_role` from the written entry through `stampPlan` to the output file. Cases: geo_area/geo_service drop and the non-geo preserve assertion, both in the `[pci-c1]` cases; the preserve half is shown red by the deliberate drop-everything break (`check grl-stamp-break-red: 1`). A drop keyed on anything but `page_role` cannot pass the byte-equality `[pci-c1]` recorded-plan cases, which pin every key.
- D2 (no read derivation, selection unchanged otherwise): traced the `geo_pages` row from `geoPages` through stdout YAML. Cases: exact row equality in `[ia-c5]` hand and Buffalo tests fail on any dropped, reordered or reshaped row; the no-home-read case fails on the halt. `GEO_AREA_SHARED` and refused-reason assertions are in the same test, shown red in `check grl-planpages-red: 1` (first assertion) — their green state is the unchanged base behavior the exact-equality assertions pin.
- D3 (refuse geo reads, non-geo unchanged): cases in the criterion-1 test cover correct-reads, empty-reads, geo_area, naming-the-route and the non-geo refusal. The positive direction (geo entry with no reads passes the whole check) is `[gsp-c1]`'s existing pass cases, which today fail only because the old computation demands reads — red in `check grl-gsp-c1-red: 1` with `READS_MISMATCH ... reads must be [...]` as the before state. The readsOf computation for non-geo entries is pinned by the `[pci-c2]` recorded-plan passes and the new wrong-read refusal case in one test.
- D4/D5 (16 geo entries kept by office, other entries unchanged, edits reapplied): `[we-c6a]` exact assertions (16 length, equality with the plan's geo entries, 42 routes, read-less page set, union of reads unchanged) plus `[pci-c1]` scope byte-equality and inputs-edit cases; shown red by `check grl-cutscope-break-red: 1` (keep-everything break) and `check grl-we-c6a-red: 1`.
- D6 (prose): `[grl-c3]` absence assertions plus the rule-line presence assertion; `check grl-docs-red: 1`. Presence of a well-stated rule is read by the reviewer, not pinned by string equality beyond the one rule sentence the test requires.

## Open for the plan: per-recording no-fresh-run record

Every recording below stays as committed. Each entry names why no fresh run is needed, under lifecycle-rules' grant-reuse trigger: no recorded green is invalidated because the change cannot reach the proven property, or the input the recording replays is byte-identical.

1. `phrases/{buffalo,national,ecommerce}/` (stage 2 sessions): inputs to these sessions are stage 1 records and keyword answers; the leaf touches neither. Their replay (`plan.yaml`/`phrases.yaml` rebuild equality) passes unchanged. No fresh run.
2. `reads/{buffalo,national,ecommerce}/` (stage 3 sessions): inputs are stage 2 phrases and the Google page; untouched. Replay (plan/report rebuild) passes unchanged. No fresh run.
3. `ia/{buffalo,national,ecommerce}/` (stage 4 sessions): the sessions' own artifacts (`ia.md`, `navigation.md`, `competitors.yaml`, `suggestions.yaml`, `log.md`, `session/`) stay as recorded. Only `run/page-plan.yaml` changes — through the recorded README stamp mechanism, which the README's stage 4 rule names as needing no re-record: a session rerun under the new prose and stamp cannot write different stamped output, because the stamp removes any geo `reads` a session writes; the stamped plan is a function of the tree, and the tree is unchanged. National and ecommerce restamp byte-identical (no geo entries). No fresh run.
4. `audit/accept/` and `audit/refuse/` (test-audit-deliverable sessions): the proven property is the verdict shape — pass with the plan present, fail naming the page plan with it absent. Restamping drops duplicate keys no consumer reads; it cannot change the verdict on presence, and the refuse case never held the file. The replay reads the recorded `report.md` verdicts, unchanged. No fresh run.
5. `evidence/{buffalo,national,ecommerce}/` (stage 5 DataForSEO batch + derived files): `buildParseList`'s scope is the union of every entry's `reads`; every geo read duplicates a non-geo entry's read (census in `readiness.yaml` proofs: Buffalo 3 geo reads, 0 not elsewhere; national/ecommerce none), so the parse list is byte-identical. No paid call, no fresh fetch; `digests/reads/counts` rebuild equality passes on the unchanged parse results.
6. `wireframes/{buffalo,national,ecommerce}/` (stage 6 sessions): the sessions' model-facing inputs change only in `scope.yaml` dropping geo `reads` keys. No wireframe session reads them: `plan-units.ts` `evidenceOf` returns `facts_only` for geo roles before reading `reads`, and the evidence parse list is unchanged (5). The replay suites (`[gso]` all pass at planning, stage 6 replay cases in `ia-spine.test.ts`) prove outputs byte-identical on the re-cut scopes. No fresh run.
7. `seo-planning/{buffalo,national,ecommerce}/` (stage 7 sessions): inputs are the stage 6 wireframes, the scope and the business folder; the wireframes are unchanged (6) and the geo `reads` keys the scope drops are read by no stage 7 input — `check-seo-plan.ts` replays green on the re-cut scope inside `ia-spine.test.ts`. No fresh run.
8. `fixtures/keyword-intent/` (ecommerce IA session): its case holds no geo entries, so restamping its output is byte-identical and its replay (`keyword-intent.test.ts` restamps the recorded plan and compares) passes unchanged. No fresh run.
9. `plan-units-before/{national,ecommerce}/`: never re-recorded by design; the byte-equal rows keep passing because national/ecommerce scopes are byte-identical.

The DataForSEO stop line of correction 4 falls away with the parse list unchanged (correction 5): no paid call of any kind is planned; `grants` stays empty.

## Design/brief conflicts noted for review

- The design's leaf-architecture line names "the geo `reads` assertions in `ia-spine.test.ts` and `page-identity.test.ts`". `page-identity.test.ts` holds no geo `reads` assertions on main; its geo-relevant proofs are the byte-equality and scope cases. The plan reads the line as naming the tests whose behavior the leaf changes, and the new stamp cases landed there because they belong to the stamp suite.
- The brief says the refusal applies to "an unstamped plan"; the design says `checkPagePlan` refuses any geo entry carrying `reads`. The check cannot distinguish stamped from unstamped input beyond the keys present, and the design is later and more precise, so the refusal is unconditional: a stamped plan never carries geo `reads` (D1), so any geo `reads` the check sees is by construction unstamped.
- Design correction 4's route (whole-chain re-record, ~15 USD, DataForSEO stop) is replaced by correction 5 (restamp, no paid run); this plan follows correction 5, the latest.

## Affected docs (one line each)

- `.claude/skills/arch-create-ia/kit/contracts.md` — `## Page Plan` geo reads derivation sentence becomes the no-reads rule.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` — geo sections lose the `reads` bullets, gain the rule.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` — `## Stage 5: evidence` scope sentence names the geo keep.
- Script header comments: `stamp-page-plan.ts`, `plan-pages.ts`, `check-page-plan.ts`.

No other skill doc, agent doc or guide names geo `reads` — verified by grep over `.claude/skills/arch-create-ia/**/*.md` (`SKILL.md`, templates, quickref, process-local, geo-hierarchy-guide, apply-change hold no such line) and `.claude/hooks/tests/fixtures/ia-spine/README.md`.

## Implementation notes

- 2026-11-25, serial-solo: wave 1 holds two units (U1 scripts, U2 prose, disjoint paths) and wave 2 one unit (U3), so waves exist; the run is not serial-solo.
- 2026-11-25, no `SKILL.md` prose edit is planned: its page-plan description ("reads, offices, locks and geo area") names plan keys generically and stays true; correction 3's "stamp paragraph joins the prose list" concerned re-record triggers, which correction 5 superseded.
- 2026-11-25, criterion 2: the planned `grl-planpages` command stays the same. In its failed-home-read case, give Amherst facts under beta-ny and expect its row alongside alpha-ny's Kenmore. Brief criterion 2 requires geo planning for the office whose home read failed.

# Territory map, slot B (framework-lean)

Slot B, 2026-12-03. No other repo file edited. Counts come from scans run today at main `8db219ee4b` unless a record is named. Four Haiku fact passes fed the tables. I spot-checked the cited lines my conclusions rest on. Items I did not check myself are marked (low).

Short answer: 15 candidate charts, in the order of section 4. Three facts change the plan the most.

- T1 · Almost nothing is dead at the file level. Every one of 532 subroutine files is declared somewhere, and all 79 shared libraries have a consumer. The savings are in whole products nobody runs, in tests, and in the control code, not in orphan files.
- T2 · Three blueprints have zero consumers and two more have almost none (section 2). The operator's keep/freeze/delete marks (N1) decide the size of the first chart.
- T3 · Walk control has no phase-end record today. The advance deletes the dispatch records of the phase it closes (`.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `deleteBlueprintPhaseRecords`). The portal record (7a) needs one, so the walk-control chart must add it.

## 1. Reachability

### Method

- M1 · Roots. The 14 blueprint files (`.claude/workspaces/*/blueprints/*.md`), the 5 extension manifests (`.claude/extensions/*/extension.yaml`), skills with `user-invocable: true`, the `framework:verify` script in `package.json`, hook entries in `.claude/settings.json`, and `bun run integration`.
- M2 · Edges from a blueprint. Each phase's `skill`, `route`, `repairs_with`, `reviews_with`, `approval_skill` and `invokes_blueprint`. A batch worker reaches its `batch.parent`, and the parent reaches its workers. The 11 `meta-batch-slot-<n>` skills are reached whenever any worker is.
- M3 · Edges inside a skill. `routes:` lists subroutine ids. The worker's `batch.units` and `batch.repairs` maps, `context_loading.targets` and `unit_execution.allowed_prep` list more.
- M4 · Files. A script, library, hook or workflow file counts as reached when its file name or stem appears in any non-test file. A file named only by tests counts as unreached.
- M5 · Grades. G1 is reached by a blueprint or extension walk. G2 is reached only by an operator command or an orchestrator document. G3 is named only by tests or by nothing.
- M6 · Consumer use (section 2) then marks a reached blueprint as used or unused.
- M7 · Limits. The scan matches names, so a common name can hide a dead file. It cannot see unused functions inside a live file. `admin-mini-blueprint` can plan any skill, so no skill is provably unreachable by an operator request. Routes named `default`, `targeted` and `apply-change` are reached that way and not by blueprints.

### Results

| Kind | Total | Reached | Note |
|---|---|---|---|
| Skills with `SKILL.md` | 101 | 54 by blueprint or extension (G1), 11 slots | 36 are G2 or G3, listed below |
| Routes declared in `routes:` | 238 | 137 named by a blueprint phase | the other 101 are mostly `default`, `targeted`, `apply-change` and extension routes (low) |
| Subroutine `.md` files | 532 (2.65 MB) | 276 (1.77 MB) sit in a blueprint-named route or batch map | 256 files (0.88 MB) are loaded only by routes no blueprint names (low) |
| Subroutines declared nowhere | 3 | | all in `.claude/skills/_template/subroutines/` |
| Skill script files | 575 | 562 | 13 unreached, 83 KB |
| `_shared` files | 342 | 316 | 26 unreached, 50 KB |
| Hook code files | 119 | 110 | 9 unreached, 64 KB |
| Workflow and `.claude/scripts` files | 115 | 98 | 17 unreached, 451 KB |
| `package.json` scripts | 235 | 201 from `framework:verify` | 34 outside it, 19 of those named in no file |
| `.test.ts` files under `.claude` | 906 | 868 run by verify | 38 never run |

Unreached parts, with evidence and confidence:

- U1 · Six satellite skills that the v2 blueprint does not call: `arch-define-entity`, `arch-differentiate-satellite-anatomy`, `arch-discover-page-schema`, `design-bootstrap-image-slots`, `write-network-link-plan`, `write-satellite-publish-cadence`. None appears in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`. They are still named by `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `contracts-verify.ts` and satellite library files. Medium confidence that they are leftovers from the first satellite blueprint.
- U2 · `arch-design-landing-wireframe`. The landing blueprint never calls it. It is named only in `.claude/workflow/orchestrator/domain-routing.md`, two docs and a rule pack. It loads 78 KB on every dispatch. High confidence it is not on any blueprint walk.
- U3 · `test-audit-deliverable` and its worker `test-check-batch`. No blueprint calls them. `.claude/workflow/orchestrator.md` names the skill as the testing owner. G2, needs the operator's word.
- U4 · Four authoring skills: `meta-create-blueprint`, `meta-create-extension`, `meta-create-skill`, `meta-update-skill-subroutines`. G2. They build the framework itself and ship to every consumer.
- U5 · 21 `admin-*` operator commands, 14 of them `admin-satellite-*`. G2 by design. Four have no reference outside their own folder: `admin-satellite-reject`, `-republish`, `-resume`, `-status`.
- U6 · `cast-draft-changelog` and `cast-satellite-status-report`. No blueprint caller. Keep for the portal (7a).
- U7 · Hook files with no importer outside tests: `infrastructure/check-skill-deps-sync.ts` (no reference at all), `validation/validate-write-lane-reachability.ts`, `validation/validate-producer-consumer-bindings.ts`, `validation/validate-handoff-fixtures.ts`, `infrastructure/phase-precondition.ts`, `override-validator.ts`, `recipe-validator.ts`, `run-manifest-validator.ts`, `scripts/effort-preflight.ts`. High confidence for the first, medium for the rest.
- U8 · Dead code inside live files. `initCohortTracker`, `recordCohortPhaseCompletion` and `getCohortTracker` in `hook-state-tracking.ts` have no caller, only a re-export in `hook-state.ts`. `validateStateTransition` runs only when `previousState` is passed, and no hook call passes it (`.claude/hooks/index.ts`). Six entries in `SAFETY_BASE` of `validation-profile.ts` are never looked up (low). A file scan cannot find more of these. An unused-export scan can.
- U9 · One-off proof and recorder scripts in `.claude/workflow/scripts/` named only by tests: `run-formspark-build-wiring-proof.ts` (160 KB), `record-mockup-video.ts` (66 KB), `record-composition-spine.ts` (45 KB), `run-analytics-docs-proof.ts`, `run-analytics-preflight-inputs-proof.ts`, `run-log-facts-proof.ts` and 11 more. The 12 `run-*-proof.ts` files total 417 KB. Under 3a a proof is a record, so the runner can go once its record exists. The recorders stay while their fixtures stay.
- U10 · Skill scripts with no caller: `test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts`, `_shared/scripts/recording-capture.ts`, `_shared/scripts/retirement-retry.ts`, `dev-render-satellite/scripts/design-facts.ts`, `write-satellite-publish-cadence/scripts/verify-shape.ts`, and 8 smaller ones. Medium.
- U11 · Package scripts named nowhere: `trace:check-batch-lane`, `proof:internal-gate-function`, `skills:generate-schemas`, `spine:emdash`, `test:csp-spine`, `test:sanctions-register`, `test:mockup-types-release`, three `test:satellite-ledger-*`, three `test:e2e:*`, and 6 more. Some are operator tools (`client:handover`, `clean:all`). Medium.
- U12 · 38 test files that no verify command runs: 22 under `.claude/workflow/scripts/`, 14 under `_shared`, 2 live smoke tests. They cost nothing at verify and prove nothing.
- U13 · Stale documents. `.claude/docs/` (28 files, 307 KB) and the orchestrator docs name 14 skills that do not exist, for example `arch-create-local-business-ia`, `write-local-content`, `dev-sveltekit-development`.

## 2. Consumer use

Source: GitHub reads of 143 repos in orgs MDConsultingNY and Tamdoma. 92 carry the framework. A blueprint counts as recorded when a committed state file names it (`.spec/workspaces/<ws>/orchestrator/state.md`, `.spec/schema.md` or a legacy root file). Folder-only means a deliverable folder exists and no state names the blueprint (low). `.spec/` is gitignored in most consumers, so recorded counts are a floor.

| Blueprint | Recorded | Folder-only | Examples (repo, file) |
|---|---|---|---|
| `local-business-website` | 25 | 0 | MDConsultingNY/see-beyond, `.spec/workspaces/website/orchestrator/state.md` |
| `technical-seo-fix` | 12 | 0 | MDConsultingNY/doctor-lanna, same file |
| `technical-seo-audit` | 9 | 23 | MDConsultingNY/metro-pain-centers. Website blueprints also invoke it |
| `satellite-network-v2` | 8 | 26 | MDConsultingNY/360wellness-v2, `.spec/workspaces/seo/orchestrator/state.md` (checked: `phase: completed`) |
| `advertising-landing-page` | 6 | 21 | MDConsultingNY/lily-oak-wellness-spa |
| `national-brand-website` | 4 | 0 | MDConsultingNY/calysta-emr, mdconsultingny, Tamdoma/reliable-clinical-experts, securus |
| `ecommerce-website` | 3 | 0 | MDConsultingNY/face-med-store (checked: `phase: deployment`, index 23, `awaiting_operator_resume`), Tamdoma/cortina-design-website, flexadur |
| `data-led-pr-campaign` | 1 | 0 | MDConsultingNY/ethos-aesthetics-plus-wellness |
| `backlink-portfolio-audit` | 0 | 2 | Tamdoma/bullseye-home-services, vnuk-produkt (`seo/<site>/backlink-pulls/`) |
| `live-site-audit` | 0 | 0 | |
| `client-pitch-presentation` | 0 | 0 | |
| `journey-strategy-audit` | 0 | 0 | seven repos hold only the shipped `7r-audit` reference pack |

- K1 · Activity. 60 consumers were pushed on or after 2026-11-03. 22 were last pushed before 2026-09-01.
- K2 · Version spread. 51 repos have `.claude/installed-release`. Their releases span 2026-09-28 to 2026-12-02. Only Tamdoma/flexadur is on the release head `d49e419` (checked). 41 consumers have no release marker, and 11 of those still use the first layout with a flat `.claude/blueprints/`.
- K3 · Local additions. MDConsultingNY/younger-you-aesthetics runs a local blueprint `shopify-simple-store`. Tamdoma/flexadur has `shopify-headless-commerce` under a local `meta` workspace. MDConsultingNY/face-med-store has a local `promos` workspace. A release that deletes files must not touch these.
- K4 · Walks are in flight. face-med-store is waiting at phase 23 of 51. Any change to phase names, order or state fields meets live state.
- K5 · Not settled: which consumers selected an extension (`emdash-cms`, `redirect-continuity`, `journey-strategy-buildout`). The state files I read show no extension field.

What a delete mark would remove, counting skills reached by that blueprint only:

| Mark target | Skills | Files | Size |
|---|---|---|---|
| The three zero-consumer blueprints plus `journey-strategy-buildout` | `dev-create-pitch`, `write-draft-pitch-copy`, `test-audit-journey-strategy`, `test-audit-live-site` | 102 | 0.4 MB, plus the `strategy` workspace (48 files) and `pitch` workspace (6 files) |
| `backlink-portfolio-audit` | `test-audit-backlink-portfolio` | 815 | 8.5 MB, 12,228 code lines, plus `.claude/hooks/tests/fixtures/backlink-audit-spine` (324 files, 11 MB) |
| `data-led-pr-campaign` | none of its own | | `.claude/workspaces/seo/data-led-pr-campaign/` and library `digital-pr-angles` (68 KB) |
| `emdash-cms` and `emdash-add-offer` extensions | `admin-emdash-fleet`, `dev-build-emdash` | 83 plus the emdash skill | `dev-build-emdash` has 46,109 code lines and 17 gates |

## 3. Candidate charts

Each chart lists: today, the simpler shape, forks for the operator, pitfalls with what removes each, the proof under 3a, what it could break or invite, and dependencies. Fork options marked (rec) are my recommendation.

### C1 · Baseline and reach scan

- Today. The fix-loop numbers exist: `issues/log.jsonl`, `issues/timings.jsonl`, `issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl` (1,393 attempts, 473 red). The client-run numbers do not exist. No record counts false stops, repair rounds, minutes or tokens per client run. No timing per package script exists. `.claude/hooks/selftest-timings.json` is stale: 116 current test files have no entry. No unused-part detector exists.
- Becomes. One baseline record with both scoreboards from 1a, and one reach script that prints the section 1 tables.
- Q1.1 · Where do client-run numbers come from? (a, rec) One recorded thin run per kept blueprint on a fixture client, repeated after each chart that touches it. This is the same run 3a already asks for. (b) Read consumer repos only. Cheap, but `.spec/` is ignored there, so the data is thin. (c) Skip client-run numbers and steer by the fix loop alone.
- Q1.2 · Does the reach script stay? (a) Chart record only. (b) Permanent and failing verify. (c, rec) Permanent and report-only. It answers a yes or no question, which fits the 4a rule, and it must not stop work.
- Pitfalls. A baseline run on one fixture client says little about real clients. Removed by picking the fixture from a real finished project. Token cost per run. Removed by one run per blueprint, not per leaf.
- Proof. None needed. The chart adds a record and a read-only script.
- Could invite. A new permanent metric system. Keep it to two files.
- Depends on. N1 for the list of kept blueprints.

### C2 · Dead parts and whole removals

- Today. Section 1 (U1 to U13) and the section 2 table.
- Becomes. Marked parts leave main in one leaf per product. Dead files, dead exports, never-run tests and stale docs leave in class-sized leaves.
- Q2.1 · N1 marks. The operator marks each of the 12 blueprints and 5 extensions keep, freeze or delete. Evidence is section 2.
- Q2.2 · What does freeze mean? (a) Stays on main, leaves verify and leaves releases. (b) Stays on main and stays verified. (c, rec) Deleted from main under a git tag. Git is the archive, and 8a says legacy surfaces with no live caller go. Option b keeps every cost. Option a keeps code that rots unseen.
- Q2.3 · Skills no blueprint calls (U2, U3, U4, U5). (a, rec) The operator marks them by group from the list. (b) Keep every `user-invocable` skill and delete the rest.
- Q2.4 · One-off proof runners (U9). (a, rec) Delete after confirming the record exists under `issues/`. (b) Keep as tools.
- Pitfalls. A name scan can call a live part dead, as with `integrations/portal/`, which has no caller and must stay. Removed by the keep list from my portal return (K1 to K4 there) and by a full verify per leaf. A release that deletes shipped files can break consumers with local additions (K3). Removed by N5 and a dry run of `admin-factory-update --check` against two consumers first. Tests of deleted parts fail. Removed by deleting each part with its tests and fixtures in the same leaf.
- Proof. Dead-code level: reach scan before and after, plus full verify.
- Could break. Operator commands used rarely. An in-flight walk on a deleted blueprint.
- Depends on. N1, N5, C1.

### C3 · Test estate and verify

- Today. Tests are 86% of changed lines in the window (3,010,006 of 3,518,008, my second return). `.claude/hooks/tests/fixtures/` holds 8,696 files and 245.5 MB. 3,760 of those files are byte-identical copies of another fixture file (44.8 MB, md5 grouping, my count). Most sit in `fixtures/unit-outcome/rendered-review/distinct-15` (3,411 files, 54.5 MB). Five keyword JSON answers under `fixtures/ia-spine/phrases/*/answers/` total 36.9 MB (low). Two images make 31 MB (low). About 45 to 58 test files assert on the text of product markdown (regex count, low). Six test files do nothing else, led by `removal-pins.test.ts`. `package.json` has 188 `test*` scripts and was touched by 147 leaves. 30 product scripts carry `--self-test` flags, and `dev-build-astro/scripts/verify-astro-architecture.js` starts 8 times per verify (low). Leaf verify is red 48% of the time and took 182.6 hours in the window. Merge attempts are red 34% of the time.
- Becomes. Wording pins go. Duplicate fixture files are stored once. Big recorded inputs are trimmed to the fields a test reads. Tests are found by folder, so adding a test edits no shared file. The 12 spine tests stay (21,983 lines, 596 cases). Full verify at merge stays.
- Q3.1 · Who picks the one proof per behaviour? (a, rec) Classes approved once: text pins, self-tests that repeat a `bun test`, tests of deleted parts, checks of proof runners. Everything else is decided inside the chart of its mechanism. (b) An audit of all 906 files first.
- Q3.2 · Recorded transcripts (`.jsonl`, 119.6 MB). (a, rec) Keep in git, dedupe and trim by script. (b) Re-record on demand. (c) Move out of the repo.
- Q3.3 · Test wiring. (a, rec) One `bun test` over fixed roots plus one runner for fixture suites. (b) Keep named scripts.
- Q3.4 · Leaf verify. (a, rec) A leaf runs the cheap stage and the tests of the folders it touched. Full verify runs at merge. (b) Full verify at both, as today.
- Pitfalls. A recording cannot be reproduced once models change. Removed by trimming with a script and never re-recording as a side effect. A moved test can drop out of the roots without notice. Removed by the reach script listing test files that no command runs. A deleted text pin may have been the only guard for an instruction. Removed by naming, per deleted class, what still catches the failure.
- Proof. Plumbing level: full verify green before and after, plus a count of cases run. A dropped spine case must be named.
- Could invite. Regrowth. Earlier charts `suite-regrowth` and `suite-reshape` saw it. The rule "a proof is a record, not a test" has to hold in the akrogon skills too.
- Depends on. C2. It lowers merge reds for every later chart, which is why it sits early.

### C4 · Walk control (6a)

- Today. Eleven files and 11,499 lines: `hook-state*.ts` (5 files, 6,251), `skill-completion.ts` 1,279, `posttool-skill.ts` 385, `posttool-core.ts` 622, `pretool-skill.ts` 660, `recheck-completion.ts` 936, `advance-phase.ts` 1,366. Helper modules add about 9,000 lines (low): residue triage, effort evidence, agent ledger, step commit, session lease, gate runs, unit outcomes, log facts. `.hook-state.json` has 29 top-level keys. The code tracks 26 concepts beyond phase, skill, handoff and output: attempts, claims, slots, deferred progressions, pending inline completions, held stops, rechecks and more. There are 11 outcome vocabularies, 15 completion codes, 4 entry codes, 8 admission codes and 37 free-text refusal sites. The cohort block exists twice (`posttool-core.ts`, `advance-phase.ts`). The gates file is parsed twice. A slot is released in five places. The orchestrator documents are 22 files and 4,195 lines. In the window: 258 commits, 57 charts, and 70 of 121 hooks leaves fixed a false stop. Tests: 32 files, 22,160 lines, 604 cases.
- Becomes. One pure function that reads what is on disk now (handoff, declared outputs, log result, unit statuses, gate results) and answers "is this phase done, and if not, what is missing". `decide()` in `advance-phase.ts` is the nearest thing today. State shrinks to what the next decision reads. Each closed phase appends one record that is never deleted.
- Q4.1 · Who advances a phase? (a) Hooks and the command both, as today. (b, rec) Only the `advance-phase` command. Hooks admit and record. This removes deferrals, held stops and rechecks, which exist because hook events arrive out of order. (c) Only hooks.
- Q4.2 · What does "passes existing replays" mean if hooks stop advancing? 56 replay cases feed hook input. 139 cases call `decide()` directly. (a) Keep the hook interface and shrink inside. All replays pass untouched. (b, rec) Keep each replay's inputs and expected end state, and drive them through the new entry. (c) Write new tests.
- Q4.3 · Effort evidence. It reads transcripts to prove the worker ran on the pinned model and effort, and it blocks with `EFFORT_UNVERIFIED` or `EFFORT_MISMATCH`. (a) Keep blocking. (b, rec, low) Record the result in the phase record and do not stop. (c) Drop it.
- Q4.4 · Live consumer state (K4). (a, rec) The fields the new control still reads keep their names (`blueprint`, `phase`, `current_phase_index`, bindings), and everything else is ignored. No converter. (b) Finish live walks on the old release first. (c) A one-off converter, which 8a rules out.
- Pitfalls. A rewrite drops a protection check. Removed by fixing the N3 list first and keeping every protection replay. A big-bang rewrite breaks passing behaviour (my first return, R6). Removed by steps: first make one function the only judge, then delete the state it does not read, with replays green at each step. Hidden coupling to step commits and checkpoint approval. Removed by one thin real run per kept blueprint before the first deletion.
- Proof. Plumbing level: the replays, the 13 recorded transcripts in `fixtures/fork-terminal-stop/`, and one thin real run per kept blueprint, early. Before and after counts of false stops from C1.
- Could break. Resume after a crash or compaction. Manual checkpoints. Repair phases (`repairs_with`, 21 phases). Could invite new state keys. A rule that removes that: every state key names its reader.
- Depends on. N3, C5, C1. C11 and C13 build on it.

### C5 · Blocking checks by class (5a)

- Today. Hook rules by class: 19 protection, 30 phase and completion, 18 file and handoff shape, 5 wording, 11 other. 53 skill gates in 9 `verification-gates.json` files, all blocking (`dev-build-astro` 21, `dev-build-emdash` 17). 303 distinct `HALT:` codes, 234 of them only in skill markdown (low).
- Classes I propose for one-time approval:
  - V1 · Protection. The 19 rows: secrets deny list, write windows, read scope, session lease, business-record gates, path traversal, browser rules. Never removed. N3 confirms the list.
  - V2 · Checks that already only warn. `body-blocks`, `section-contract`, `yaml-frontmatter`, `log-size` under the default profile (`validation-profile.ts`), plus `skill-naming`, `tool-budget`. They print "BLOCKED:" and do not block. Remove.
  - V3 · Checks that cannot run (U8). Remove.
  - V4 · Process-shape checks. `parallel-required`, `unit-execution-required`, `missing-batch-infrastructure`, `mixed-parallel-mode`, batch file length, effort guard, host version floor. They stop a run for how work is done, not for what came out.
  - V5 · Log-form completion codes. `NO_LOG`, `LOG_RESULT_FAILED`, `LOG_RESIDUE`, `LOG_FACTS_UNRESOLVED`, `STATUS_FAILED`, `HALT`. They depend on a worker writing a log in an exact form.
  - V6 · Outcome checks. `UNIT_OUTCOMES`, `GATE_FAILED`, `VERIFICATION_FAILED` and the 53 gates. Reviewed by name.
  - V7 · Handoff and manifest shape (18 rows). Objective and useful. Keep, parsed once at admission.
- Q5.1 · For V4 and V5: (a) remove, (b, rec) keep the measurement, write it to the phase record and do not stop, (c) keep blocking.
- Q5.2 · A hook that crashes blocks today (`.claude/hooks/index.ts`, `enforcement/engine.ts`), while the Read and Bash hooks fail open. (a, rec) Fail closed only in protection hooks. (b) Keep.
- Q5.3 · One condition blocks under three codes (`extension-selection-invalid`, `checkpoint-gate`, `phase-sequence`). (a, rec) One code per condition, as part of this chart. (b) Leave.
- Pitfalls. Removing the only catch of a real failure. False passes were 11% of leaves. Removed by the "what still catches it" line per check. No count of live blocks by code exists, so the class sizes above are code counts, not pain counts. Removed by C1 logging blocks by code in the baseline runs.
- Proof. Plumbing level per class: replays plus a thin run.
- Could break. A consumer relying on a stop as its signal to fix input.
- Depends on. N3, C1. It shrinks C4.

### C6 · Deterministic code that judges quality (4a rule)

- Today. No hook blocks on wording under the default profile. The judging code sits in skill scripts and gates. I sort it three ways.
  - J1 · Measures a standard or a yes or no fact: contrast against WCAG (`contrast-core.ts`, three consumers), one `h1` per page, a real 404, hrefs that resolve, consent lifecycle. Fits the rule. Stays.
  - J2 · Measures a stand-in for quality with a tuned number: site similarity 0.3, 0.6, 0.7 (`test-audit-satellite-network/scripts/audit-core.ts`, example config), repeated text of 4 words or more (`_shared/libraries/network-text/`, `chrome-repeat.ts`), section length under 40 characters (`test-verify/scripts/check-writing-pages.ts`), Lighthouse under 85 (`dev-build-astro/scripts/verify-lighthouse-floor.js`), 14 denylist words in built HTML (`_shared/constants/authoring-lexeme-denylist.json`), shared intent sequences (`check-editorial-direction.ts`).
  - J3 · Checks the form of free text a model wrote. This is class V5 in C5.
- Becomes. J2 scripts keep measuring. Their numbers go to the reviewing skill as evidence, and a model decides.
- Q6.1 · J2 checks: (a) remove, (b, rec) measure and hand to a model, (c) keep blocking.
- Q6.2 · Cross-site similarity in satellite networks. Is it a quality stand-in (J2) or a protection of the network (V1)? The operator decides. I lean protection, because the risk is detection, not taste.
- Q6.3 · Lighthouse 85. (a) Keep blocking. (b, rec) Evidence only, because the score moves between runs.
- Pitfalls. A reviewer without numbers drifts. Removed by keeping the measures as inputs. A model reviewer costs tokens where a script cost none. Removed by attaching the evidence to a review phase that already exists (`write-review-copy`, `test-verify`).
- Proof. Text level: paired runs on a recorded case, the check blocking versus the check as evidence, outputs compared by the reviewer and a sample read by the operator.
- Depends on. C5, C7. Most J2 code is satellite code, so C14.

### C7 · Website build lane (`dev-build-astro`)

- Today. The hottest skill: 201 leaves in the window, failure kinds wrong-output 73, false-stop 57, contract-drift 40. 1.27 MB of markdown. 226 KB loads on every dispatch (SKILL.md 40 KB, kit 28 KB, required libraries 158 KB). 46 subroutines (538 KB), 13 routes, 21 blocking gates, 52 scripts, 25,533 code lines. `test/` has 1,982 files and `scripts/fixtures/` 1,183. Verify runs 29 scripts for it. The assemble worker's first message has a median of 148,527 bytes (`issues/chart/batch-library-selection/slots/map-merged.md`).
- Becomes. The operator's fork below decides the shape. Either way, gates that police how the model built the site go, and gates that test the built site stay.
- Q7.1 · How much of page assembly is code? (a) A script assembles every page from the composition JSON and the component library. (b) A model assembles each page, as today, with shorter rules. (c, rec, low) A script assembles standard page types and a model handles custom pages. Assembly is mostly a mapping, and a script removes the wrong-output and contract-drift classes at the source. I have not read the assembly subroutines, so this fork needs its own map.
- Q7.2 · Gates by name. Built-site outcome gates stay: `default-404`, `h1-meta-content`, `href-gate`, `nav-closure`, `sitemap-shape`, `schema-conformance`, `consent-lifecycle`, `analytics-id-presence`, `form-declarations`, `script-execution`, `first-paint`. Build-shape gates are candidates: `data-granularity`, `architecture-compliance`, `thin-state`, `composition-coverage`, `metadata-boundary`, `page-map`. The operator approves the second list by name.
- Q7.3 · `dev-build-emdash` reuses 13 of these gate scripts. Its mark (N1) decides whether C7 must keep them compatible.
- Pitfalls. Each rule may encode a real client failure from one of 201 leaves. Removed by paired runs and small leaves, not a bulk rewrite. The bulk rewrite was dropped on 2026-10-05 (chart `skill-model-rewrite`). Live builds exist (K4). Removed by keeping phase names and output paths.
- Proof. Text level: paired builds on a recorded case from `fixtures/composition-spine` and one real site, compared on outcome gates, a visual diff, minutes and tokens with fan-out.
- Depends on. C3, C5, C6, C11.

### C8 · One website blueprint (2a)

- Today. `local-business-website.md` (1,829 lines, 113 KB, 54 phases), `national-brand-website.md` (1,772, 103 KB, 51) and `ecommerce-website.md` (1,715, 105 KB, 51). 44 phases are identical in all three by name, skill and route. The phase list is about 11 KB per file. The other 83 to 91 KB is body text, held three times. The files were touched by 53, 52 and 49 leaves. Consumers: 25, 4 and 3. The landing blueprint shares 32 of its 41 phases with the local one.
- Becomes. One website blueprint. The differing phases pick a route by scope: `default`, `national-brand` or `ecommerce` on `arch-create-ia`, `arch-extract-competition-data`, `arch-research-keywords`, and `planning-*` and `validation-*` on `test-audit-technical-seo`.
- Q8.1 · Mechanism. (a, rec, low) One file, route picked by a scope binding. `bindings` already exists in 3 blueprints. (b) A base plus one overlay per scope through the extension mechanism. (c) Three files generated from one source.
- Q8.2 · Names. (a, rec) The three names stay as selectable ids of the one file, so live state stays valid. (b) Rename and fix live repos by hand.
- Q8.3 · Landing page. (a, rec) Stays separate for now. (b) Shares phase groups through `invokes_blueprint`.
- Pitfalls. Live state stores `current_phase_index`. Removed by keeping each scope's phase order identical. Body text may differ in ways that matter. Removed by diffing the three bodies section by section before merging.
- Proof. Plumbing level: a script expands the merged file for each scope and diffs the phase list against today's three files. One thin run per scope.
- Depends on. C4 for binding resolution. C3 for tests that pin blueprint text.

### C9 · Thin and duplicate skills (2a)

- Today. 42 of 101 skills hold under 6 KB of markdown. Most of the 14 `admin-satellite-*` skills are 40 to 62 lines each. The 11 `meta-batch-slot-<n>` files are identical except name, model and effort. Every skill's name and description loads into every session's skill list.
- Becomes. Operator commands on one topic become one skill with routes, which is the framework's own subcommand idea. Slot files are generated by `_shared/scripts/make-batch-slots.sh`, which exists and has no caller.
- Q9.1 · Merge operator commands by topic (satellite 14 to 1, update 3 to 1)? (a) Yes. The typed command changes from `/admin-satellite-approve` to `/admin-satellite approve`. (b, rec for now) No. They are cold, and the gain is small.
- Proof. Plumbing level.
- Depends on. C14, C11.

### C10 · Skill and subroutine text

- Today. `SKILL.md` files 0.90 MB, kit 0.40 MB, required libraries 0.53 MB, subroutines 2.65 MB. Text that loads on every dispatch: `dev-build-astro` 226 KB, `arch-create-ia` 108 KB, `test-audit-technical-seo` 98 KB, `arch-create-analytics-config` 87 KB, `write-content` 60 KB. Exact repeated paragraphs are only 1.5% of skill markdown (84.6 KB), so the weight is length, not copy-paste. The repeats that exist are fixed blocks: the handoff-reading and route-execution paragraphs in 9 to 13 skills, 781 `inject-context` lines in 78 `SKILL.md` files, and `write-content` unit subroutines that repeat the same paragraph 12 to 17 times.
- Becomes. The fixed blocks are emitted once by the renderer (`_shared/scripts/context-build.ts`). The top skills by loaded bytes are cut one at a time on evidence.
- Q10.1 · Method. (a, rec) Per skill, paired runs, delete text that changes nothing. (b) Rewrite each skill from its output contract. (c) Fixed blocks only.
- Q10.2 · Size limits. Today 10 pages of 28,000 characters and a 280,000 character handoff block a dispatch (`_shared/scripts/context-pages.ts`). (a) Keep blocking. (b, rec) Report the size in the phase record. Block only what the host cannot load.
- Pitfalls. Models break passing behaviour in cleanup work (first return, R6). Removed by one skill per leaf and paired runs. Text pins block edits. Removed by C3 first. Paired runs cost tokens. Removed by doing only the top five skills by loaded bytes times dispatch count, then stopping to measure.
- Proof. Text level, with fan-out timed.
- Depends on. C3, C7, C11.

### C11 · Batch fan-out overhead (N2)

- Today. One parallel phase is about 10 orchestrator steps, 6 of them serial around the fan-out (`.claude/workflow/orchestrator/parallel.md`, my grouping). A blueprint spells it as three phases: prep, batch, finalize. Each slot launch calls `inject-context --render` ten times, once per page, and each call rebuilds the whole context (read of `inject-context.ts`, not measured). Admission runs about 13 steps inside an 8 second hook limit. `batch-lane.ts` has 1,060 lines and 6 subcommands, one undocumented. The session cap is 5 parallel batches (`_shared/constants/batch-slot-pool.json`). `parallel.md` and `batching.md` total 667 lines, and `parallel.md` gives two different close orders.
- Becomes. The slot pool and the fan-out stay as the operator asked. The context is built once per handoff and the pages read that result. State writing and `create` become one command. One document.
- Q11.1 · Scope. (a, rec) Only the overhead around the fan-out. (b) Also the pool: cap, groups, pins. (c) Nothing.
- Q11.2 · Prep and finalize are model dispatches today. (a) Keep. (b, rec, low) Where prep only splits a list into unit specs, a script does it. Decided per skill.
- Pitfalls. The host runs same-name Skill calls in pairs and `claude -p` runs them one after another (`learnings/LESSONS.md`, lines 40 and 45). Removed by keeping distinct slot names. A cached context can go stale. Removed by keying it on the handoff hash, with the existing fingerprint line as the check.
- Proof. Text level for timing: one parallel phase with 8 or more units, timed before and after. Plumbing level for the scripts: the batch-lane and slot-dispatch tests.
- Depends on. C4.

### C12 · Shared libraries (`_shared`)

- Today. Libraries 729 files and 2.6 MB, scripts 91 files and 633 KB, subroutines 43 files and 221 KB. 200 leaves touched it. Of 79 library names, 22 have exactly one consuming skill, for example `conversion-copy` and `diffusion-curve-method` (only `test-audit-journey-strategy`), `file-route` (only `dev-build-astro`), `google-api` (only `arch-create-analytics-config`). Seven are used only by other shared code. Control code lives here too: `unit-outcomes.ts` (1,040 lines), `batch-lane.ts`, `context-build.ts`, `active-set.ts`.
- Becomes. A library is shared only when two or more skills use it. A one-consumer library moves into its skill, so deleting the skill deletes it (8a: a guard goes with its part). Control code moves next to walk control.
- Q12.1 · Adopt the two-consumer rule? (a, rec) Yes. (b) No.
- Q12.2 · Move control code out of `skills/_shared`? (a, rec) Yes, inside C4. (b) Leave.
- Pitfalls. Moves churn import paths across many files. Removed by doing each move in the leaf that already edits that skill.
- Proof. Dead-code level: reach scan and full verify.
- Depends on. C2, C4, C14.

### C13 · Deliverable record and outbox (7a)

- Today. Transport exists and has no producer (my portal return). There is no phase-end record (T3). A walk receipt exists (`.claude/hooks/infrastructure/walk-receipt.ts`), written at the next blueprint entry, with dispatches and step commits. Every handoff declares `outputs`, so the file list can come from data. Only 20 skills declare `produces`.
- Becomes. On each phase close, a script writes the fixed header from the phase record. A model writes the client summary. The file lands in an outbox under `.spec/`.
- Q13.1 · Which phases are client-visible? A website walk has 51 to 54 phases, and many are prep or verify steps. (a, rec) A blueprint field per phase. (b) A model sets the flag.
- Q13.2 · Who writes the summary? (a) The phase's own skill as its last step. (b, rec) One `cast-` skill at each checkpoint, over the records since the last checkpoint. Fewer dispatches, one place to tune the voice. (c) The portal.
- Q13.3 · Before the new portal API exists (N8). (a, rec) Outbox only. (b) Push to the old API.
- Proof. Plumbing level for the header. Text level for the summary, read by the operator.
- Depends on. C4, N8.

### C14 · Satellite estate

- Today. The most used product: 34 consumers, 8 recorded. Also the largest: the 11 skills only this blueprint reaches hold 1,532 files and 59 MB, `.claude/workspaces/seo/satellite-network/` holds 879 files, and 277 of 1,008 merged leaves in the window were satellite work. The brief excluded it from hotspots.
- Q14.1 · (a, rec) Out of this cut-down except where shared charts reach it, plus U1 in C2. (b) Its own chart later, after C4 and C6.
- Depends on. N1, and Q6.2.

### C15 · Shipping deletions to consumers

- Today. K2 and K3. Releases reach consumers through `admin-factory-update` from `tamdomasource/release`.
- Q15.1 · (a, rec) One release per chart, tried with `--check` on two consumers first. (b) One release at the end.
- Q15.2 · The 41 consumers with no release marker. (a, rec) Out of support until re-initialised. (b) Supported.
- Depends on. N5.

## 4. Proposed order under 1a

| Position | Chart | Reason |
|---|---|---|
| 1 | C1 baseline | 1a says measure first. Every later proof needs the before numbers. |
| 2 | C2 dead parts | Whole removals are the cheapest proof level and shrink every later chart. Needs N1. |
| 3 | C3 tests and verify | Largest share of churn (86% of lines). It removes text pins that block C7 and C10, and lowers merge reds for all later work. |
| 4 | C5 check classes | Each check removed is one behaviour and one replay the rebuild no longer carries. |
| 5 | C4 walk control | Largest source of false stops. C11 and C13 build on it. |
| 6 | C13 record | Small once C4 writes the phase-end record. Outbox only until N8. |
| 7 | C7 astro lane, with C6 | Hottest skill. Needs C3 and C5 done. |
| 8 | C8 one website blueprint | Needs C4's binding rules. Cuts triple edits for everything after. |
| 9 | C11 fan-out | Needs C4. Timed proofs. |
| 10 | C10 text | Needs C3. Top five skills, then measure. |
| 11 | C12 shared | Cheap moves after the skills settle. |
| 12 | C9 thin skills | Cold. Small gain. |
| With each release | C15 | Follows every chart that deletes shipped files. |
| On N1 | C14 | Only if the operator opens it. |

Position 4 differs from the literal 1a order (whole removals, test estate, walk control, astro, rest by size). I put C5 before walk control because approved check classes are removals. If the operator wants the literal order, C5 moves after C7.

Charts that touch different folders can run side by side after position 3: C4, C5, C11 and C13 are in hooks and workflow, and C7, C6, C10 and C8 are in skills and workspaces.

## 5. Open questions and fog

- G1 · Extension use by consumers (K5). It decides the mark for `dev-build-emdash`, the largest single skill by code.
- G2 · Live block counts by code. No record shows which checks stop real client runs most. C5 class sizes are code counts.
- G3 · Client-run cost. No minutes or tokens per run exist. C1 must produce them before any chart claims "faster" or "cheaper".
- G4 · Whether the host still serialises same-name Skill calls. If not, 11 slot skills could be one. Needs a live probe on the current host version.
- G5 · What the 256 subroutines outside blueprint-named routes are worth. They load through `default`, `targeted`, `apply-change` and extension routes. Usage of those routes in consumers is unknown.
- G6 · The 83 to 91 KB body of each website blueprint. I measured it and did not read it. It may duplicate skill text or hold the handoff recipes. C8 needs that read first.
- G7 · Whether built client sites import from `_shared` (for example the `csp` library). If they do, C12 moves change shipped site code.
- G8 · How `admin-factory-update` treats files deleted upstream and files added locally (K3). I read its description, not its code.
- G9 · Why the page size is 28,000 characters. Not found in the files read. It sets the ten-call pattern in C11.
- G10 · The (low) items in C3 come from regex and md5 passes by a Haiku agent. I re-ran only the duplicate-file count.
- G11 · Root cause of merge reds. `issues/merge-attempts.jsonl` stores the outcome and no reason, so I cannot say how many came from conflicts in `package.json`.

Pending needs this map leans on: N1 (C2, C7, C14), N3 (C4, C5), N5 (C2, C15), N8 (C13).

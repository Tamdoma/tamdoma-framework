# Plan: audit-blueprint

Serial-solo run: one unit owns the whole leaf surface (`test-audit-live-site`
SKILL.md + subroutines + finalize script, the `live-site-audit` blueprint, and
all criterion tests), so A implements it directly, no workers. Tests committed
before product code, same ordering as audit-plan and audit-evidence.

## Read-first paths

- `issues/open/live-site-audit/audit-blueprint/brief.md` (done-criteria 1-7)
- `issues/open/live-site-audit/audit-blueprint/design.md` (literal interfaces, run-folder layout, standing-design interpretation)
- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts` (`planAudit`, `renderSummary`, `AuditPlanError`; writes `<out-root>/<site-slug>/<UTC stamp>/` with `inputs.json`, `plan.json`, `tasks/{serp,business-info}.json`, `pages/index.json`, `pages/<n>.html`, empty `answers/`; prints `run folder: <path>` and per-command count/spend/cap/source lines)
- `.claude/skills/test-audit-live-site/scripts/build-evidence.ts` + `scripts/evidence/` (`writeEvidence(runDir)`; row kinds incl. `charges/<command>` with `spent_usd`, `skipped_tasks`, `unanswered_attempts`, `cost_state`; ids under `rows[].id`)
- `.claude/skills/test-audit-live-site/test/evidence-run.ts` (existing assembly + `replay()` stub-transport helper; reuse its `writeRun`, `stubTransport`, `ctx`, `build` patterns)
- `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` (`assembleKeywordRun`, `stubFetch`, `sitemapFor`, `ctx`, `stubTransport` conventions to mirror)
- `integrations/dataforseo/shared.ts` (`setDataforseoRuntimeForTests`, `fingerprintTask`, `runPaidBatch` reuse-at-$0 semantics, manifest rows `state: reused`)
- `integrations/dataforseo/index.ts`, `integrations/_internal/types.ts` (`IntegrationContext` for in-process command calls; `bun run integration` = `bun integrations/_runner.ts`)
- `integrations/tests/fixtures/dataforseo/{serp-live,business-info-buffalo-exterminators-{buffalo,niagara-falls,sanborn}-ny,locations-us}.json` (committed recordings; `business-info` items join `gbp-profiles.yaml` by `items[0].place_id`, requests go out as `place_id:<id>`)
- `.claude/hooks/tests/fixtures/ia-spine/{phrases/buffalo/{run/phrases.yaml,answers/},ia/buffalo/run/page-plan.yaml,buffalo/business/}` (committed input fixtures)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `resolveGateTransition` (`approval_required` refuses SKIP; `APPROVE` advances armed gate)
- `.claude/hooks/tests/checkpoint-skip.test.ts` (harness to port: TEMP_ROOT + git init + `.claude/schemas`, `.spec-template`, seo manifest + blueprint copy, `runPrompt('CHECKPOINT OVERRIDE: SKIP'|'APPROVE')`, `blueprintState`, `mutateHookStateStrict` gate seeding)
- `.claude/workspaces/seo/blueprints/{backlink-portfolio-audit,technical-seo-audit}.md` (blueprint frontmatter + `## Handoffs` binding contract precedent; `backlink-review` is the `approval_required` precedent)
- `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/scripts/scan-skill-shape.ts` (partitioned-skill contract: `routes:` map with `default`, `## Subroutines` catalog, local-planning block, ten `!` inject-context lines)
- `.claude/hooks/infrastructure/{handoff-resolver,validate-handoff-schema,deliverable-verification,handoff-route}.ts` (binding order blueprint_binding < existing < overlay; `deliverable_dir` requirement + output-parity coverage of `outputs_written`; log `inventory` facts)
- `.claude/skills/{meta-create-skill,test-audit-backlink-portfolio,test-audit-satellite-network}/SKILL.md` (frontmatter conventions; `resolve-run-identity` + `manifest_path` handoff-binding precedent)
- `.claude/workflow/orchestrator/{input-manifest,handoff-schema}.md` (`variants.when` matches `inputs[key] ?? handoff[key]`; `bindings:` resolves manifest `required` keys)
- `.claude/skills/_shared/log-facts-contract.md` (`inventory` = dynamic output paths in log frontmatter)
- `.claude/workflow/scripts/generate-skill-deps.ts`, `.claude/workflow/skill-dependencies.yaml` (stale check: run `bun run generate:deps` only if `produces:` is added)
- `package.json` (`test:audit-live-site`, `skills:scan`, `sections:scan` entries)
- `learnings/LESSONS.md` (`./` prefix for bun test paths; `Test-Change:` single-line trailers; leaf artifacts live in the registered checkout's issues tree; `--isolate` is the authoritative signal)

## Decisions

- **D1 File layout.** `scripts/finalize-fix-list.ts` (CLI `--run <dir>`, `finalizeFixList(runDir)`, `import.meta.main`, exit 2 usage / exit 1 `finalize-fix-list: <CODE>: <detail>`). `subroutines/phases/whole-skill-{setup,pull,analysis}.md`. `SKILL.md` (partitioned, `context: fork`, `argument-kind: handoff`, ten `!` lines, `## Subroutines` catalog + local-planning block). `test/` gains `live-site-audit-e2e.test.ts` (criteria 2-4, 6), `analysis-instructions.test.ts` (criterion 5), `blueprint-checkpoint.test.ts` (criterion 1). Tests run through the existing `test:audit-live-site` entry (already wired into `framework:verify:rest-d` by audit-plan; no package.json change needed).
- **D2 Blueprint.** `.claude/workspaces/seo/blueprints/live-site-audit.md` verbatim shape after `technical-seo-audit.md`: `name: live-site-audit`, `version`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/` (`artifact_root: <package>/` is mandatory for named scope, `blueprint-resolution.ts` `validatePlacement`; the run root `<planning_root>/deliverables/seo/live-site-audit/` is a convention the setup subroutine passes as `--out-root`, not a frontmatter field), `bindings: [site_url, keyword_run, ia_run, business_dir, serp_list]` (Q7's five explicit inputs collected once at selection, resolved into `handoff.inputs` by the manifest's `required` entries through `blueprint_binding`). Phases: `live-audit-preflight` (`checkpoint: true`, `approval_required: true`, `route: setup`), `live-audit-pull` (`route: pull`), `live-audit-analysis` (`route: analysis`), `live-audit-review` (`skill: manual`, `actor: user`, `checkpoint: true`). No `approval_required` on review: the contracts name it only for preflight. No shared-deliverable promotion anywhere.
- **D3 Run handoff (open question).** `handoff.outputs.log_path` is the field: the setup subroutine writes the `run folder: <path>` line `plan-audit.ts` prints into its execution log at `handoff.outputs.log_path` and lists the path under `inventory:` facts; the blueprint's `## Handoffs` section instructs the orchestrator to bind that path as `inputs.run_dir` on the pull and analysis handoffs (the `manifest_path` binding precedent from `backlink-portfolio-audit`). `deliverable_dir` for pull and analysis is the run folder itself (it covers `outputs_written: [run_dir]/answers/` and `[run_dir]/{evidence.json,fix-list.json,fix-list.md}`); setup's `deliverable_dir` is the audit root itself (it must cover the route's declared `outputs_written`; F1 repair). No `produces` entry: wildcard output patterns never resolve through `resolveDependencyEntry` (literal-only `fileExists`), and no sibling phase consumes the path mechanically.
- **D4 SKILL.md.** `routes: { default: [setup, pull, analysis], setup: [setup], pull: [pull], analysis: [analysis] }` (backlink precedent; `default` carries the whole outcome path). `inputs.variants`: `when: {route: setup}` -> required `site_url, keyword_run, ia_run, business_dir, serp_list`; `when: {route: pull}` and `when: {route: analysis}` -> required `run_dir` (`type: path`). `output-type: artifact` (deliverable_dir required). `workspace: seo`. `produces: []` (nothing declared).
- **D5 Setup subroutine.** Steps: run `bun run integration dataforseo doctor` (free check; its failure halts the route), then `bun .claude/skills/test-audit-live-site/scripts/plan-audit.ts --site <site_url> --keyword-run <keyword_run> --ia-run <ia_run> --business <business_dir> --serp-list <serp_list> --out-root <deliverable_dir parent = audit root>`; propagate its stderr `plan-audit: <CODE>: <detail>` line verbatim as the route's halt (criterion 6). Print the plan summary (task files, fetch list, caps) into the log for the `approval_required` gate (contracts item 1: the approval shows exact task files, fetch list, one `--max-cost` per command with source lines). Write the `run folder: <path>` line + `inventory:` fact carrying `<run>`.
- **D6 Pull subroutine.** Reads `run_dir`; before dispatching prints the existing manifests' charges through the charges reader (shared with evidence `chargesRows` -> a small `scripts/fix-list/` or `scripts/` helper reading `answers/manifest-*.json`), then runs `bun run integration dataforseo serp --input <run>/tasks/serp.json --out <run>/answers --max-cost <plan.json commands.serp.cap_usd>` and the same for `business-info` with its own cap read from `plan.json` (caps + source lines come from `data/settings.yaml`, shown verbatim). Resume = the same commands into the same `answers/` (fingerprint reuse at $0); missing/failed/unanswered tasks may need a new paid dispatch (Q9).
- **D7 Analysis subroutine.** Runs `bun .claude/skills/test-audit-live-site/scripts/build-evidence.ts --run <run_dir>`, then instructs the model to write `<run>/fix-list.json` `{ items: [{ id, group: pack|page|facts, change, reason, sources: [row id...] }] }` under these rules (criterion 5): cite one or more evidence row ids per item; name the surface to change only when a business-record row settles the fact, otherwise state the difference and ask; zero items is valid; before citing a missing phrase or field, read the page row's `body_text_length`. Then `bun .claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts --run <run>`; its refusal propagates as the route halt.
- **D8 `finalize-fix-list.ts`.** Reads `<run>/evidence.json` row ids, `<run>/fix-list.json`, `<run>/inputs.json`, `<run>/plan.json`. Refusals (exit 1, each naming the item id): cited row id absent from `evidence.json` (`UNKNOWN_SOURCE: <item.id> -> <row id>`), empty `sources` (`EMPTY_SOURCES`), `group` outside `pack|page|facts` (`INVALID_GROUP`), blank/missing `reason` (`BLANK_REASON`), malformed `items` (`INVALID_ITEMS`). Zero items accepted. No wording/length/count judgment. Renders `<run>/fix-list.md`: header lines naming organic rank not measured + `arch-extract-competition-data` as the route that reads it, the `inputs.json.keyword_run` folder + "volumes as recorded, not re-measured", each office's `read_place` + `device: desktop` + `depth: 10` from `plan.json`, and per-command `charges/<cmd>` rows (`spent_usd`, `skipped_tasks`, `unanswered_attempts`, `cost_state`) read from `evidence.json`; then the item list grouped by group.
- **D9 Model-choice criterion.** Criterion 5's choice (which differences matter, wording) stays unproven until the first real audit run (standing design). The test proves only the instruction surface: the analysis subroutine file carries the four obligations (cite >= 1 row id; record-settled -> name surface / unsettled -> state difference and ask; zero items valid; read `body_text_length` before citing a missing phrase/field). Asserted on canonical tokens (`row id`, `record`, `difference`, `ask`, `zero items`, `body_text_length`), not exact sentences.
- **D10 Criterion-1 harness.** `blueprint-checkpoint.test.ts` ports the `checkpoint-skip.test.ts` harness minimal: `TEMP_ROOT` mkdtemp, `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` env, `process.chdir`, `.claude/schemas` + `.spec-template` + seo `manifest.yaml` copies, git init, `blueprintState('seo/live-site-audit', 'live-audit-preflight', 0)`, `runPrompt` child spawn of `userprompt-controls.ts`. Asserts: `resolveBlueprint('seo/live-site-audit')` resolves and `parseBlueprintPhases` marks `live-audit-preflight` `approval_required: true`; `CHECKPOINT OVERRIDE: SKIP` is refused (names approve|stop, state.md unchanged, no outcome, no gate) both unrun (transient) and with an armed `checkpoint_gate`; seeded `checkpoint_gate` + `APPROVE` advances `phase` to `live-audit-pull`. Red at planning: `resolveBlueprint` returns null without the committed blueprint file.
- **D11 E2E boundary.** One `live-site-audit-e2e.test.ts` drives: `planAudit` (stub `fetchPage` serving a committed-fixture sitemap + `pageBodies` HTML) with `--out-root` a temp audit root -> run folder; `dataforseo.commands.{serp,business-info}` in process under `setDataforseoRuntimeForTests` with `ctx(--input <run>/tasks/*.json, --out <run>/answers, --max-cost <plan cap>)`, the stub serving `serp-live.json` verbatim per serp task and the three `business-info-*` bodies routed by `task.keyword`'s `place_id:<id>` -> the run's own fingerprints; `writeEvidence(runDir)`; `finalizeFixList(runDir)` on a hand-written valid `fix-list.json` (row ids read back from the built `evidence.json`); asserts `fix-list.md` header contents; rerun both commands asserting every manifest task `state: reused`, `cost: 0`, `spent` unchanged. The `place_id:` task->recording map is built from the recordings' `items[0].place_id`, not the recorded name-keyword.
- **D12 Setup-route halt proof.** Criterion 6 proven at the script boundary (the line the subroutine propagates verbatim): spawn `bun .claude/skills/test-audit-live-site/scripts/plan-audit.ts` with a business dir lacking `facts/gbp-profiles.yaml`; assert exit 1 and stderr contains `plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`. Plus a doc assertion in the criterion-5 file that the setup subroutine propagates `plan-audit`'s stderr line unchanged.

## Interfaces

- `bun .claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts --run <run>` -> writes `<run>/fix-list.md`, prints `fix-list: <N> items -> <path>`; `finalizeFixList(runDir): { file, items }`; `FinalizeError` -> `finalize-fix-list: <CODE>: <detail>` exit 1, usage exit 2.
- `fix-list.json` = `{ items: [{ id, group: 'pack'|'page'|'facts', change, reason, sources: string[] }] }`.
- Blueprint phases: `live-audit-preflight|pull|analysis|review`; skill routes `setup|pull|analysis|default`.
- `handoff.inputs.run_dir` (pull, analysis) <- setup log's `run folder:` line via blueprint `## Handoffs`; `outputs.deliverable_dir` = `<run>` for pull/analysis, the audit root for setup.
- Consumed shapes unchanged: `plan.json.{offices,pack_tasks,commands,fetch_list,routes}`, `inputs.json.{site,keyword_run,ia_run,business,serp_list}`, `evidence.json.rows[].id`, `answers/manifest-*.json`.

## Checklist (waves)

### Wave 1 - test commit (before product code)

- `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` - criterion 1 (D10); written, red recorded
- `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` - criteria 2, 3, 4, 6 (D11, D12); written, red recorded
- `.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts` - criterion 5 (D9); written, red recorded

### Wave 2 - product code

- `.claude/workspaces/seo/blueprints/live-site-audit.md` - blueprint (D2, D3)
- `.claude/skills/test-audit-live-site/SKILL.md` - routes, catalog, inputs, boilerplate (D4)
- `.claude/skills/test-audit-live-site/subroutines/phases/whole-skill-setup.md` - doctor + plan-audit + phase output (D5)
- `.claude/skills/test-audit-live-site/subroutines/phases/whole-skill-pull.md` - charges print + two capped commands (D6)
- `.claude/skills/test-audit-live-site/subroutines/phases/whole-skill-analysis.md` - evidence + model instructions + finalize (D7)
- `.claude/skills/test-audit-live-site/scripts/finalize-fix-list.ts` - record check + fix-list.md render (D8)

## Criterion proofs

1. **Blueprint selectable in seo, preflight `approval_required`: SKIP refused, approval advances to pull** - `blueprint-checkpoint.test.ts`: `resolveBlueprint('seo/live-site-audit')` + `parseBlueprintPhases` frontmatter check; `runPrompt('CHECKPOINT OVERRIDE: SKIP')` refused at preflight (unrun and armed-gate variants); seeded gate + `runPrompt('APPROVE')` -> `phase: live-audit-pull`. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts`. Size: seconds-minutes (child bun spawns). Rerun trigger: blueprint file, `resolveGateTransition`, or `parseBlueprintPhases` change.
2. **E2E on committed fixtures, no outside call: pull writes answers+manifests, build-evidence writes evidence.json, shaped fix list passes finalize, second pull reports all reused at $0** - `live-site-audit-e2e.test.ts` e2e test per D11: assert manifest tasks `answered` with `file` answers present, `evidence.json` exists with rows, `finalize-fix-list` writes `fix-list.md`, second-pull manifests mark every row `reused`/`cost: 0`. Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts`. Size: seconds. Rerun trigger: committed recordings, `fingerprintTask`/`runPaidBatch`, or any leaf script change.
3. **finalize refuses naming the item: absent row id, empty sources, bad group, blank reason; accepts zero items; judges no wording/length/count** - same file "fix-list check" suite: five refusal cases each asserting the item id in the message; `items: []` writes `fix-list.md`; a differing `change` string with same ids still accepted (no wording judgment). Same command.
4. **fix-list.md opens with the contracts' header lines** - same file "header" suite: assert lines for organic-not-measured + `arch-extract-competition-data`, `inputs.json.keyword_run` + as-recorded wording, each office `read_place` + `device: desktop` + `depth: 10`, and both `charges/*` rows' `spent_usd`/`skipped_tasks`/`unanswered_attempts`/`cost_state` values parsed from `evidence.json`. Same command.
5. **Analysis subroutine instructs: >=1 row id per item; record-settled -> name surface else state difference and ask; zero items valid; read body_text_length before citing missing phrase/field** - `analysis-instructions.test.ts`: read `subroutines/phases/whole-skill-analysis.md`, assert the four obligations per D9 tokens. Who decides: analysis model; record: `fix-list.json`; choice unproven until first real audit (D9). Command: `bun test --isolate ./.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts`. Size: seconds. Rerun trigger: subroutine doc rewrite.
6. **Setup route stops with the plan script's halt line including `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`** - `live-site-audit-e2e.test.ts` setup-halt test: spawn the real `plan-audit.ts` CLI on a business dir missing the record -> exit 1, stderr `plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`; criterion-5 file asserts the subroutine's verbatim-propagation instruction. Command per criterion 2.
7. **`scan-skill-shape.ts` and `sections:scan` report no finding for `test-audit-live-site`** - repo commands at implement end: `bun .claude/hooks/scripts/scan-skill-shape.ts` (exit 0, `test-audit-live-site: COMPLIANT` or absent from failures) and `bun run sections:scan` (exit 0). Size: seconds. Rerun trigger: SKILL.md/subroutine shape or scanner change.

All proofs are the leaf's own tests and repo `checks` commands; no `merge_checks` added beyond the brief; runner `bun test` and both scanners exist at `AKROGON_BASE`; no new proof machinery needed. Criterion 7's proof commands are the repo's existing verify entries (an invocation that is itself the product behavior stays locked).

## Condition checks (decisions vs done-criteria)

- **C1 - SKIP refused only for approval_required (D2)**: violation = `approval_required` omitted/misplaced -> SKIP advances past the paid gate, or placed on pull. Case: SKIP refused on preflight + approve advances. Red shown by dropping `approval_required: true` (`red-approval`).
- **C1 - selectable (D2)**: violation = frontmatter `workspace_package`/`artifact_root` mismatch makes `validatePlacement` reject it. Case: `resolveBlueprint` + `parseBlueprintPhases` assert. Red shown by `artifact_root: global/` (`red-artifact`).
- **C2 - real task files, real commands (D11)**: violation = answers written under invented fingerprints or a different `--out` proves nothing about reuse. Case: commands read `<run>/tasks/*.json` and write `<run>/answers`; manifests asserted inside the run. Red shown by pointing `--out` at a sibling dir (`red-outdir`).
- **C2 - synthetic answers under plan fingerprints (D11)**: violation = stub keyed on recorded `keyword` names misses `place_id:` tasks -> `task_not_answered` evidence. Case: routing built from `items[0].place_id`; assert business-info manifests `answered` and `place_id:` tasks hit the transport. Red shown by routing on the recorded `data.keyword` (`red-placeid`).
- **C2 - $0 reuse proven (D11)**: violation = asserting only `ok`/counts lets a re-dispatch slip. Case: second-pull manifest rows asserted `state === 'reused'` and `cost === 0` for all 42. Red shown by deleting `answers/` before rerun (`red-reuse`).
- **C3 - item named in every refusal (D8)**: violation = error without `item.id` fails the criterion. Case: each refusal asserts the item id substring. Red shown by emitting the bare code (`red-itemname`).
- **C3 - four independent refusals (D8)**: violation = folding `sources: []` into `UNKNOWN_SOURCE` or skipping `group` validation. Case: dedicated case per rule on an otherwise-valid item. Red shown per rule by a removed guard (`red-refusals`).
- **C3 - zero items valid (D8)**: violation = requiring >=1 item. Case: `items: []` -> `fix-list.md` written. Red shown by `EMPTY_ITEMS` refusal (`red-zeroitems`).
- **C4 - values from records not literals (D8)**: violation = hardcoded header ($0.078, Buffalo) passes the fixture but lies on real runs. Case: header assertions parse `evidence.json` charges rows and `plan.json` offices at test time. Red shown by constant-typing a cap (`red-headerlit`).
- **C4 - all four header families present (D8)**: violation = dropping the search-point/device/depth line. Case: per-office `read_place` + `desktop` + `depth: 10` assertions. Red shown by omitting the line (`red-headerlines`).
- **C6 - verbatim halt (D12)**: violation = paraphrasing the script's line or losing `MISSING_BUSINESS_DATA` prefix detail. Case: stderr contains the exact `plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`. Red shown by wrapping the error in a different code (`red-halttext`).
- **D5 approval content (contracts 1)**: violation = printing only counts hides the task files the approval must show. Case: subroutine doc asserts printed task files + fetch list + per-command caps. Covered by criterion-5 doc test.

## Red-at-planning evidence

Missing-product reds already recorded (test commit written before product code):

- `check red-blueprint-checkpoint: 1` - copy ENOENT on the missing `.claude/workspaces/seo/blueprints/live-site-audit.md` (`implementation/check-red-blueprint-checkpoint-1795238520320-1442865.log`).
- `check red-live-e2e: 1` - `Cannot find module '../scripts/finalize-fix-list'` (`implementation/check-red-live-e2e-1795238522267-1443397.log`).
- `check red-analysis-instructions: 1` - 6 fail: ENOENT on the missing `subroutines/phases/whole-skill-{setup,analysis}.md` (`implementation/check-red-analysis-instructions-1795238522431-1443518.log`).

Planned intended reds during implement (temporary edits, discarded before the product commit, run via `akrogon run-check --name <label>`):

- `red-approval`: drop `approval_required: true` from the blueprint -> SKIP-advance assertion fails.
- `red-artifact`: `artifact_root: global/` -> `resolveBlueprint` returns null.
- `red-outdir`: `--out` sibling dir -> answers/manifest assertions fail.
- `red-placeid`: biz stub keyed on recorded `data.keyword` -> `task_not_answered`.
- `red-reuse`: `rm <run>/answers/*` before second pull -> `reused`/$0 assertions fail (new manifest rows `answered`).
- `red-itemname`: refusal without `item.id`.
- `red-refusals`: one removed guard per refusal kind.
- `red-zeroitems`: `items: []` refused.
- `red-headerlit`: constant header values.
- `red-headerlines`: dropped search-point line.
- `red-halttext`: wrapped halt line.

## Implementation notes

2026-11-21: criterion 5 (analysis model's fix-list instructions) is a model-choice criterion under standing-design's model-choice line — the model decides which differences matter and how items are worded, with no named one-right-answer source. Function checks kept (record exists, cited row ids resolve, group valid, sources non-empty, reason not blank); no case or expected value for the choice. Record at `<run>/fix-list.json`; the reviewing seat reads `subroutines/phases/whole-skill-analysis.md` and `fix-list.md`; the choice stays unproven until the first real audit run.

2026-11-21: F1 repairs D3/D5 at the setup handoff: bind `outputs.deliverable_dir` to the audit root declared by the setup route and use it as `--out-root`. Setup still records the timestamped run under its site slug as the only run handed to pull and analysis, as required by the design's run folder handoff and layout.

2026-11-21: F5 carries design Taken 10 into the analysis instructions by naming each item's office search point from the evidence and plan.

2026-11-21: F6 adds the shape-tracker row required by the brief's What section and design Taken 8. The leaf ships its row in `.claude/skills/test-audit-live-site/data/shape-tracker.md` for the existing scanner's opt-in `--tracker` flag.

2026-11-21: F3/F4 (check.fix, A) close B's two handed items, test-only: `live-site-audit-e2e.test.ts` now replays committed page captures (`test/fixtures/live-site/{sitemap.xml,page.html}`) through `planAudit`, binds the emitted `run folder:` value through real `validateHandoffSchema` calls under `parseBlueprintPhases('seo/live-site-audit')` for the setup/pull/analysis handoffs (runs written under the declared `.spec` audit root, inputs under `/.temp`), asserts the GBP halt carries the exact stderr line with silent stdout on the admitted setup handoff, and checks each office's `Search point ... device ... depth:` line and each `charges/<cmd>` line whole before the fix items. `check e2e-f3f4-green: 0` (10 pass); `akrogon verify` green on `2d6402f17c`. Note: `deliverable_dir` must cover the declared `.spec` `outputs_written` — the setup handoff binds the audit root, pull/analysis bind the run folder.

## Open questions answered

- Design open question "exact `handoff.outputs` field": **D3** - `handoff.outputs.log_path` (setup's `run folder:` line + `inventory:` fact) -> `inputs.run_dir` on pull/analysis per blueprint `## Handoffs`; `outputs.deliverable_dir` = the run folder on pull/analysis, the audit root on setup (F1 corrected the original `<audit-root>/<site-slug>` binding: `outputs.deliverable_dir` must cover the route's declared `outputs_written`).
- Design open question "skill registration / registries": none beyond auto-discovery - `skill-registry.ts` reads `.claude/skills/*/SKILL.md` by readdir; the shape tracker is opt-in (`--tracker`), no row needed; `skill-dependencies.yaml` needs `bun run generate:deps` only if `produces` is added (D4 declares none); `skills:typecheck` covers `scripts/**/*.ts` automatically; `test:audit-live-site`/`rest-d` wiring already landed with audit-plan.
- Design open question "blueprint `artifact_root`/`planning_root` mapping": **D2** - the run root is `<planning_root>/deliverables/seo/live-site-audit/<site-slug>/` passed as `--out-root`; `artifact_root: seo/` is the named-scope placement constant, not a path component.
- Model-choice reading (criterion 5): D9.

## Affected docs

- `.claude/workspaces/seo/blueprints/live-site-audit.md` - new blueprint (one line).
- `.claude/skills/test-audit-live-site/SKILL.md` - new skill surface (one line).
- `.claude/skills/test-audit-live-site/subroutines/phases/{whole-skill-setup,whole-skill-pull,whole-skill-analysis}.md` - new subroutine docs (one line each).
No existing agent or human doc needs an edit: AREA.md files do not enumerate skills, and no README names the skill.

## Grants / blockers

None: `grants: []`, `produces: []`, `env_names: []`, no `Missing:` lines in `akrogon status audit-blueprint`. All proofs replay committed recordings through `setDataforseoRuntimeForTests`; `doctor`/paid commands are never invoked for real (criterion 2's boundary is in-process with the stub transport).

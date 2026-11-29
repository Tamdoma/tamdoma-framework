# Plan: seo-audit-paths

Leaf: close Tamdoma/tamdoma-framework#930 — every audit dispatch hand-picks `deliverable_dir` because `technical-seo-audit.md` names its paths only in prose. Add three bind lines to the blueprint; no resolver or orchestrator code changes (design 2a, locked).

## Decisions

- D1 (locked, design 2a): three prose bind lines in `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, house form of `live-site-audit.md` "Into Preflight". Values: preflight and crawl bind `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/` (the pack root); analysis binds `inputs.deliverable_dir` and `outputs.deliverable_dir` to the folder `scripts/prepare-analysis-directory.ts` prints at crawl step C4. `handoff-resolver.ts`, `phase-actor.ts` and `live-site-audit.md` stay unchanged. Standing dissent C (2b, resolver reads frontmatter outputs) recorded as a held disagreement in the design; not reopened.
- D2: line placement mirrors `live-site-audit.md`. New `### Into Preflight` section carries the preflight pack-root line; the crawl pack-root line joins `### Preflight -> Crawl`; the analysis line joins `### Crawl -> Analysis` (it already names "before analysis dispatch" and the C4 folder). Both pack-root lines are separate lines, one per phase, so a phase's section is unambiguous to the orchestrator.
- D3: the brief's written path is `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/` with the leading slash; the live-site line writes it without. The leading-slash form passes `validateOutputPathPolicy` identically (`.spec/` prefix class, charting P3 evidence) and matches the brief verbatim, so the new lines carry the brief's form. Note for review: the brief omits the preflight line that the locked design adds; design wins, preflight gets the same pack-root bind (design Correction 2026-11-28, leaf review B V3 — same mechanism).
- D4: criterion-1 proof is one new test in `.claude/hooks/tests/handoff-resolver.test.ts` exercising the real resolver CLI (`spawnSync`, `childEnvironment` with `CLAUDE_PROJECT_DIR` at the temp root — the same real-path shape as the existing 'page-assembly real blueprint phase' test), blueprint mode, `seo/technical-seo-audit`, one draft per phase with the phase route in the overlay. Overlay values are parsed from the blueprint body's bind lines (never hand-copied); the analysis value is `resolveAnalysisDirectory(<fixture slug>)` from `scripts/prepare-analysis-directory.ts`, created by running that script in the test's temp root. Assertions per phase: `missing_fields` carries neither `deliverable_dir` nor `outputs.deliverable_dir`, and `draft_handoff.outputs.deliverable_dir` equals the bound value. The pack-root bind value is additionally asserted equal to the parent folder of `resolveAnalysisDirectory` in `/.spec/` form — derived, not hand-copied, since the script is the one source of the analysis path (signpost 1a, one home per fact). Red state before the bind lines: the parse finds no bind line, the overlays carry no outputs, every phase draft reports `outputs.deliverable_dir` MISSING (analysis also `deliverable_dir`).
- D5: criterion-2 proof is the existing case 'technical SEO analysis directory is a forward path at dispatch and exists after crawl closeout preparation' in `.claude/hooks/tests/validate-handoff-schema.test.ts` (`test:wiring-checks` lane). No new test machinery; that case already pins `resolveAnalysisDirectory` to the blueprint path. The blueprint edit is body prose only, frontmatter untouched, so it cannot move the pinned value; the case is run at planning to record green on the current head.
- D6: serial-solo run. Every wave holds exactly one unit (one unit total), so implement-issue's rule has A implement the plan itself with no workers.

## Read-first paths

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — the product file being edited; `## Handoffs` sections `Into Preflight` (new), `Preflight -> Crawl`, `Crawl -> Analysis`.
- `.claude/workspaces/seo/blueprints/live-site-audit.md` line 87 — the house bind-line form being copied.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `draft()` output-key loop (lines ~1280-1300: `outputs.deliverable_dir` MISSING unless overlay/existing supplies it) and overlay pass-through; exclusions: no edits here.
- `.claude/hooks/tests/handoff-resolver.test.ts` — host test file; `setBlueprintState`, `restoreWorkspace`, `childEnvironment`, `spawnSync` CLI pattern at the 'page-assembly real blueprint phase' test (line ~1180).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` lines ~6047-6151 — the existing criterion-2 proof case.
- `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts` — `resolveAnalysisDirectory` export and CLI.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` step C4 — prints `{ directory }`, the walk-time producer of the analysis folder.
- `.claude/workflow/orchestrator/invoke-contract.md` Step 5 — the bind-line consumer contract (orchestrator supplies outputs via overlay).
- `learnings/LESSONS.md` — reviewed; the 2026-11-21 async-expect line applies (assert thrown halts in try/catch, never `.rejects` on browser-heavy promises — not in play here, no async rejection assertions in this test); the 2026-09-29 bare-blueprint-name lesson applies in form (blueprint referenced qualified as `seo/technical-seo-audit`).

## Interfaces needed (all existing)

- `resolveAnalysisDirectory(siteSlug): string` — `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts`.
- `repoRelativePath(input): string` — `.claude/hooks/infrastructure/paths.ts` (spec-rooted absolute → `.spec/...` form for overlay values).
- `draft()` via resolver CLI — `.claude/hooks/infrastructure/handoff-resolver.ts`.
- Test harness: `setBlueprintState`, `restoreWorkspace`, `childEnvironment`, `spawnSync`, `TEST_DIR` in `.claude/hooks/tests/handoff-resolver.test.ts`.

## Checklist, waves and ownership

Wave 1 (single unit — serial-solo per D6):

- U1 owns: `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (sections `### Into Preflight` new, `### Preflight -> Crawl`, `### Crawl -> Analysis`), `.claude/hooks/tests/handoff-resolver.test.ts` (one new test case).
  - Shared test resources: none (temp project root is per-process; no live fixture, account or test site).
  - Prerequisites: none.

Doc impact: no agent or human documentation is affected — the blueprint is the product artifact itself, no other doc names its handoff bind lines (checked: `grep -rn "technical-seo-audit" .claude/workflow/orchestrator*` references only the blueprint-call example key, unchanged).

## Criterion proofs

### Criterion 1 — resolver drafts report no missing deliverable keys with bind-line values

Behavior: a resolver draft for `test-audit-technical-seo` on each of `seo-spider-preflight`, `seo-spider-crawl`, `seo-analysis` (blueprint mode, `seo/technical-seo-audit`, phase route in overlay) reports no missing `deliverable_dir`/`outputs.deliverable_dir`; preflight/crawl values parsed from the blueprint bind line; analysis value is `resolveAnalysisDirectory(<fixture slug>)` created in the temp root.

- Observation: the real resolver CLI boundary — child process of `handoff-resolver.ts draft` against the temp-root blueprint copy. State before: blueprint body holds no bind line. State after: three bind lines parse, overlay carries them, report carries no missing deliverable key and `outputs.deliverable_dir` equals the bound value. Product failure caught: #930's MISSING `deliverable_dir`/`outputs.deliverable_dir` and the hand-picked folder recurrence.
- Proof command: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t "technical SEO audit bind lines resolve deliverable_dir"` run through `akrogon run-check --name criterion1-resolver-drafts -- <cmd>`.
- New test: `test('technical SEO audit bind lines resolve deliverable_dir for preflight, crawl and analysis drafts', ...)` in `handoff-resolver.test.ts`.
- Size: seconds. Rerun trigger: any edit to `technical-seo-audit.md` Handoffs prose, resolver output-key logic, or `prepare-analysis-directory.ts` path shape; the test is deterministic, no model or outside stage — no recording, no paid call.
- Condition trace (D1/D4 against the criterion): the criterion requires the draft to report no missing key *because the blueprint carries the value*. Decisions that can reachably break it: D1's line text (wrong path, wrong form, missing line) and D4's parse. Cases: (a) missing bind lines — the natural pre-edit state, shown red at planning and recorded below; (b) wrong pack-root path in the line — caught by the derived parent-of-`resolveAnalysisDirectory` assertion in the same test (parse succeeds but value mismatches); (c) analysis line absent — the analysis draft keeps `inputs.deliverable_dir` missing only if the script-derived folder is not created or not passed; the test's parse-and-fail-fast shape means a deleted analysis line leaves the preflight/crawl failure visible first, and with preflight/crawl correct the analysis-phase assertion is the one observed. No further reachable condition: the resolver's MISSING behavior is locked existing contract (invoke-contract Step 5) that this leaf does not change.

### Criterion 2 — analysis path stays one fact between blueprint and script

Behavior: the analysis path the blueprint binds and the path `prepare-analysis-directory.ts` builds stay one fact.

- Observation: the existing case 'technical SEO analysis directory is a forward path at dispatch and exists after crawl closeout preparation' in `.claude/hooks/tests/validate-handoff-schema.test.ts` — it asserts `resolveAnalysisDirectory(slug) === rootSpecPath('workspaces','seo','deliverables','seo','technical-seo-audit',slug)` (the blueprint path) and that the prepared handoff carries no `deliverable_dir` schema error. State before/after: unchanged by this leaf (the pin already passes); the leaf must not move it. Product failure caught: blueprint/script path drift, which would scatter analysis output away from the crawl-prepared folder.
- Proof command: `bun test --isolate --timeout=120000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "technical SEO analysis directory is a forward path"`.
- No new test — existing check named by the brief.
- Size: minutes (the file's module setup copies `.claude` mirrors). Rerun trigger: edits to `technical-seo-audit.md` frontmatter path facts, `prepare-analysis-directory.ts`, or output-parity logic in `validate-handoff-schema.ts`. Deterministic; no recording, no paid call.
- Condition trace: the blueprint edit is body prose only (D1/D2); frontmatter `artifact_root`/phases untouched, so the pinned value cannot move. The case's green run at planning confirms the current head's baseline.

## No merge_checks or whole-run additions

The brief names no whole run; the plan adds none beyond the two commands above. `checks: cheap` (`bun run framework:verify:cheap`) remains the configured leaf gate.

## Red-before-green evidence

Paid calls: none (n 0, m 0) — both proofs are deterministic local runs.

### Criterion 1

- Red (natural pre-edit state, the violation of the criterion's condition as it exists on disk — the blueprint holds no bind line): `akrogon run-check --name criterion1-resolver-drafts-red -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t "technical SEO audit bind lines resolve deliverable_dir"` → exit 1, `check criterion1-resolver-drafts-red: 1 implementation/check-criterion1-resolver-drafts-red-1795883810104-89241.log`. Failing output: `error: technical-seo-audit.md must carry a bind line for outputs.deliverable_dir — Expected: > 0, Received: 0` at handoff-resolver.test.ts:3323. This is the brief's red shape: the draft would report `outputs.deliverable_dir` MISSING because the overlay has nothing to carry, since the blueprint holds no bind line to parse.
- Green spike (test-machinery proof, discarded before the test commit): the exact final blueprint edit was applied temporarily in the worktree, the same command rerun → exit 0, `check criterion1-resolver-drafts-green-spike: 0 implementation/check-criterion1-resolver-drafts-green-spike-1795883886738-102955.log` (1 pass, 17 expect() calls — all three phases resolve, `outputs.deliverable_dir` equals the bound value per phase, the analysis input carries `resolveAnalysisDirectory(seo-audit-paths-fixture)`, and the pack-root bind line equals the parent of the analysis directory the script builds). The blueprint edit was then reverted so the test committed red-first; implement re-applies the identical edit.
- Condition-trace cases beside criterion 1: (a) missing bind lines — red shown above; (b) wrong pack-root path — the derived parent assertion `pack root must equal parent of resolveAnalysisDirectory` failed safe inside the same case (it compares parse output against the script, not against itself); (c) analysis line absent — with preflight/crawl correct the analysis phase assertion fails because `inputs.deliverable_dir`/`outputs.deliverable_dir` carry nothing; covered by the same case's per-phase loop.

### Criterion 2

- Green baseline on the current head: `akrogon run-check --name criterion2-schema-path-green -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "technical SEO analysis directory is a forward path"` → exit 0, `check criterion2-schema-path-green: 0 implementation/check-criterion2-schema-path-green-1795883903750-105821.log` (1 pass, 38 expect() calls). The existing case is the brief-named proof; implement reruns it after the blueprint edit.

## Implementation notes

(empty at planning)

## Restart boundaries

Single-pass leaf: plan → red test commit → blueprint edit → green rerun → implement close. No slow or live run; no restart boundary needed beyond the committed test commit.

# Brief 5: U5 wireframe capture driver and Buffalo inputs

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u5` (detached at the lane HEAD after wave 2: U1 reader, U3 prose, U2 scripts and gates, U4 blueprints). Wave 3, single unit. You build the driver and inputs only. A runs the paid captures afterwards under the grant, writes `stages.json`, the README section and the test header comment.

## 1. Goal

Write the recording driver that captures one real `arch-create-wireframe` run per case into `fixtures/ia-spine/wireframes/<case>/`, in the layout stage 6 replays (plan D24, D25), plus the three Buffalo input files.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case buffalo|national|ecommerce [--evidence-root <dir>] [--help]` exists, built from existing parts only (D24):
   - consumer seeded from committed HEAD with tests deleted, as `capture-ia.ts` does (`createReplayConsumer`, lesson :206);
   - `captureStage` for `wireframing-prep` (route `prep`) and `wireframing-finalize` (route `finalize`), parent pin as `capture-ia.ts`;
   - `batch-lane.ts create` → `runSlots` (import from `fixtures/client-voice-spine/scripts/capture-website.ts`, pin skill `arch-template-build-batch`, phase `wireframing`) → `batch-lane.ts sync` for `wireframing`;
   - `run-verification-gates.ts --handoff` after prep and after finalize;
   - Buffalo: when the prep gate exits 1 with `THIN_READ`, `record-residue-acceptance.ts --report --answers` with `good enough`, then the gate reruns and closes.
   - Dummy DataForSEO credentials passed as `[we-c3]` does, so a missing saved content-parsing response fails instead of spending. The stage 5 evidence recording (`fixtures/ia-spine/evidence/<case>/`) is staged at the evidence deliverable so the saved responses are reused.
2. Output layout (read by `ia-spine.test.ts` lines 3752-3790 and 4113-4220; do not edit the test):
   - `wireframes/<case>/run/deliverables/architecture/evidence/<case>/` with `route-facts.yaml`, `units/`, `cards/`, `topic-map.yaml`, `counts.yaml`; `.../wireframes/<case>/` with `_section-source-map/` and `wireframes/`;
   - `meta.json` `{case, steps: [{step, exit, stdout}], ...capture-ia meta fields}`, `log.md`, `session/`.
   - Buffalo also: `inputs/scope.yaml`, `inputs/scope-first.yaml`, `inputs/gbp-profiles.yaml`, `first/deliverables/architecture/{evidence,wireframes}/buffalo/` (copied when the first `wireframing-finalize` closes), and steps named, in order, `prep-gate` (exit 1, stdout holding `THIN_READ /bed-bugs`), `accept-thin`, `wireframing`, `finalize`, `reconcile-add`, `sync-units`, `finalize-rerun`.
   - National and e-commerce stage the committed `evidence/<case>/scope.yaml` as the page plan.
3. Buffalo inputs (D25), written by you from committed fixtures:
   - `inputs/scope.yaml` = committed `fixtures/ia-spine/evidence/buffalo/scope.yaml` with the Buffalo landing page entry's `locks` set to two keys: one `offerings()` matches to an offered service and one it matches to none (the hand cases use `Wasp removal service` and `Termite control service`; `lockOffered` in U2's scripts decides, check both with it).
   - `inputs/gbp-profiles.yaml` = the committed Buffalo `facts/gbp-profiles.yaml` with the `buffalo-ny` secondary categories set to those same two keys. Check it with `check-business-facts.ts`.
   - `inputs/scope-first.yaml` = `inputs/scope.yaml` without the cockroach hub and city pages.
   - Buffalo second round: after the first finalize closes, the driver stages `scope.yaml` as the page plan, reruns `plan-units.ts`, adds the new read units with `batch-lane.ts reconcile --add`, dispatches them through `runSlots`, runs `batch-lane.ts sync --units <ids>`, then reruns `wireframing-finalize` (step `finalize-rerun`). Read `.claude/workflow/orchestrator/parallel.md` for `reconcile` and `sync --units`.
4. `bun run skills:typecheck` and `bun run hooks:typecheck` exit 0, and `capture-wireframes.ts --help` exits 0. Replaying the hand-built Buffalo inputs: `bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts` on `inputs/scope.yaml` exits 0 and prints one `LOCK_NOT_OFFERED` line for the not-offered key.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md`: D1, D3, D10, D18, D24, D25, IN1-IN7, Test build
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts` (whole: the pattern to copy), `capture-reads.ts` (meta and steps)
- `.claude/workflow/scripts/lib/phase-capture.ts` (`captureStage`, `StageSpec`, `CaptureStageDeps`)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` lines 540-700 (`runSlots`, `handoffFilesFrom`, how create and sync are run)
- `.claude/workflow/scripts/record-residue-acceptance.ts` header, `run-verification-gates.ts` header
- `.claude/hooks/tests/ia-spine.test.ts` lines 3486-3560, 3740-3822, 4113-4220 (the replay contract)
- `.claude/skills/arch-create-wireframe/SKILL.md` and `subroutines/prep/plan-units.md`, `finalize/pool-stems.md` (inputs each handoff needs)

## 4. Change list and interfaces

Owned: `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` and `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/{scope.yaml,scope-first.yaml,gbp-profiles.yaml}`. Nothing else.

These paths sit under `tests/fixtures/`, so the repo counts them as test files. Writing them is your assigned unit (plan U5, D24, D25); A adds the `Test-Change:` trailers at cherry-pick. This is the one exception to the no-test-edit rule in section 5.

Handoff inputs per phase come from `arch-create-wireframe/SKILL.md` inputs: `ia_path`, `navigation_path`, `business_type`, `output_path`, `page_plan_path`, `evidence_path`, `business_data_path`, `competition_report_path`, `competitor_marks_path`. Stage the recorded IA run (`fixtures/ia-spine/ia/<case>/run/`) and reads run as `capture-ia.ts` stages its inputs.

## 5. Do-not, reasons and exceptions

- Do not run a capture. No `--case` run, no `claude` session, no paid call. A runs them under the grant with count lines. Run only `--help`, typecheck, and the scripts in criterion 4.
- Do not edit `ia-spine.test.ts`, `stages.json`, the fixtures README, any other fixture, or any skill, script, blueprint or shared library. A needed change there is a mismatch with output and the smallest correction.
- Do not write proof machinery beyond the driver: no new test runner, no helper library. Import existing parts.
- Never open, print or write `.env` or `.env.*`. Dummy credentials go in the child environment only.
- No broad try/catch, no fallback values. A failed step writes its stdout and stderr to the failure dir and exits non-zero.

Reasons and exceptions: captures are paid and bounded by the grant that A counts; the other paths belong to landed units or A. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3.
2. Write the three Buffalo inputs and check them (criterion 3, criterion 4 script check).
3. Write the driver (criteria 1, 2).
4. Run section 7. Commit once: `test: add the wireframe capture driver and Buffalo inputs`. No co-author line.

Advisory size: 4 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u5-typecheck-skills -- bun run skills:typecheck`
- `akrogon run-check --name u5-typecheck-hooks -- bun run hooks:typecheck`
- `akrogon run-check --name u5-help -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --help`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold on your commit. Cite each `check <label>: <exit> <path>` line and the `plan-units` output lines for criterion 4. Give the exact capture command A should run per case.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

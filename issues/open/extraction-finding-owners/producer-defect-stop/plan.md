# Plan: producer-defect-stop

Serial-solo run: the leaf owns one instruction-text block inside
`finalize/coverage.md` plus its literal-pin test, so every wave holds one
unit and A implements it directly, no workers.

`finding-producer` (the blocker) is merged and on this branch: each
`check-extracted-entries.js` finding line already ends with its producer
(`producerOf` at `check-extracted-entries.js:95`).

## Read-first paths

- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — owned surface; Step 4 checker paragraph, EVIDENCE paragraph, Step 4.1 hero gate, Validation Checklist
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — finding line shape `<unit_id> <consumer_id> <kind> <source_ref> <producer>` (line 1070), `producerOf` (line 95), printed line format comment (line 68)
- `.claude/workflow/orchestrator/halt.md` — `## Producer-Defect HALT` (existing stop path the HALT routes into)
- `.claude/skills/_shared/common-boilerplate.md` — `## HALT Protocol {#halt-protocol}` (repair rule, round bound, `BLOCKING_ERROR` code, `HALT: INCOMPLETE` exhaustion)
- `.claude/hooks/tests/repair-rule-text.test.ts` — existing literal-pin test file this leaf's case extends
- `.claude/hooks/tests/fixtures/internal-gate-function/` + `learnings/LESSONS.md` — no `Subroutine: finalize/coverage` recording exists (design), so no re-record is owed
- Buffalo `61909e327` (`git show 61909e327 -- .claude/skills/dev-build-astro/subroutines/finalize/coverage.md`) — source diff the mechanics port from

## Decisions

- **D1** Owned surface is `coverage.md` finding handling only. The Buffalo diff's checker command-line hunk and `--asset-root` sentence are `checker-command` scope — not ported. No `REPAIR_OWNERS` row (design pick 4a: no dispatch sets `inputs.repair.kind: composition`). No `fidelity-gate.md` change (source-decision item 4 was dropped by the chart pick: item 4 declined).
- **D2** The routing paragraph lands after Step 4's checker paragraph and before the EVIDENCE paragraph, so the branch is stated where the finding list exists. Shape: each finding line's last field names the producing operation; only `dev-extract-batch` findings are data this finalize repairs (existing repair rule); a finding naming any other producer (`dev-build-astro` — its own component-build operation, `design-create-compositions` — the composition operation) is not data residue and returns `HALT: BLOCKING_ERROR: producer <producer>: <finding lines verbatim>` so the orchestrator's `## Producer-Defect HALT` re-dispatches that producer's operation.
- **D3** HALT code is `BLOCKING_ERROR`, not Buffalo's new `PRODUCER_DEFECT`. The locked done-criterion names no new HALT code and `common-boilerplate.md`'s reason list already carries `BLOCKING_ERROR` ("a cause the agent cannot supply") — exact fit for a defect in another agent's artifact. The producer-defect section of halt.md applies to every HALT, so the routing is unchanged. Conflict noted for review: source diff emits `HALT: PRODUCER_DEFECT:`; the lock wins.
- **D4** The paragraph also states the producer label names the producing operation and not "dev-build-astro the running skill": `dev-build-astro` findings (component Props) HALT to the component-build operation even though finalize runs under the same skill name (B R6: branch by artifact, not skill name).
- **D5** Rerun statement: after the producer's repair, the unfinished coverage operation reruns before `approved-page-data.js save` — one added clause inside the same paragraph, plus the save sentence's existing "zero findings" requirement already holds the rerun's pass. The Validation Checklist gains one line: each finding's producer branch applied — data repair for `dev-extract-batch`, the producer-named HALT otherwise, with the rerun before saving.
- **D6** No `HALT: INCOMPLETE`: that code means exhausted rounds; this HALT fires with rounds intact and names the producer, and halt.md Step 2 re-dispatches it. The test pins the negative (`expect(...).not.toContain('PRODUCER_DEFECT')`) as the only code-related negative.

## Interfaces

- Finding line (stdout): `<unit_id> <consumer_id> <kind> <source_ref> <producer>`; `unbound-unit` lines print with an `EVIDENCE ` prefix and never reach the branch — a finding-only run exits 1, an evidence-only run exits 0.
- HALT emitted by the finalize worker (return text): `HALT: BLOCKING_ERROR: producer <producer>: <verbatim finding lines>`; consumed by `halt.md ## Producer-Defect HALT` Step 2 (re-dispatch producer, fresh handoff, fresh `log_path`).
- Producer labels in scope: `dev-extract-batch` (data, stays in-flow), `dev-build-astro` (`props-unavailable`, misfit blames a missing shown prop goes to `design-create-compositions`), `design-create-compositions` (binding kinds).

## Checklist (waves)

### Wave 1 — test commit (before product code)

- `.claude/hooks/tests/repair-rule-text.test.ts` — added describe block pinning coverage.md Step 4 routing literals (D2, D3, D5). Commit carries `Test-Change:` trailer: added case, no existing expectation changed, cites this plan.

### Wave 2 — product code

- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — routing paragraph in Step 4 (D2–D4), rerun clause (D5), one Validation Checklist line (D5).

No agent or human doc is otherwise affected: `halt.md`, `common-boilerplate.md`, `SKILL.md` and `kit/contracts.md` already describe the consuming protocol; the change is one paragraph inside the existing subroutine file.

## Criterion proofs

1. **coverage.md states the branch by artifact, the HALT carrying finding lines and producing operation, the rerun after repair, and names no new HALT code.** Proof form (locked by the criterion): the reviewing seat reads `coverage.md` against `halt.md` `## Producer-Defect HALT` and the `HALT Protocol`. A literal-pin case in `repair-rule-text.test.ts` additionally proves only what runs literally: Step 4 contains `dev-extract-batch` (the producer label the checker emits verbatim, a real consumer contract) and `HALT: BLOCKING_ERROR` (the `HALT:` marker consumed by `hooks/infrastructure/halt-signal.ts` plus the existing protocol code), and no `PRODUCER_DEFECT`. Wording pins on instruction prose (`producer <producer>`, the rerun phrasing) were removed at check.fix F2 — a prose pin fails on rewording without a behavioral break, so the rerun and finding-lines requirements are proven by the reviewing seat's reading, not by the test. Command: `bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts`. Size: seconds. Rerun trigger: coverage.md or the test file changes. What stays unproven mechanically: whether a running model applies the branch correctly — that is the criterion's stated reviewing-seat reading, not a case.
   - Red at planning: the new describe fails on the current file (no routing paragraph exists); output recorded below.

## Condition checks (decisions vs done-criterion)

- **D2/D3 HALT carries finding lines verbatim** — condition: the orchestrator needs the actual lines to re-dispatch the producer with the finding. Pin `producer <producer>` plus the form `HALT: BLOCKING_ERROR:` in the same section; the reading judge verifies the lines are carried verbatim. A violation (dropping the lines) leaves the HALT with no finding evidence — caught by the reading check, not a pin.
- **D2 branch placement before EVIDENCE paragraph** — condition: on a run printing both findings and evidence, the routing must apply before evidence choices are read (the checker exits 1 on real findings, so `--coverage-log` never runs). Stated by paragraph order in Step 4; the `checkCoverageChoices` side is already keyed to `unbound-unit` only, so no cross-talk.
- **D4 producer-vs-skill distinction** — condition: a `dev-build-astro`-labelled finding must not be repaired as page data. The paragraph names the branch by label and names the producing operation; the test cannot pin semantics — the reading check covers it. Traced: `props-unavailable` findings carry `producer: dev-build-astro` from `COMPONENT_RULES`; page data cannot fix an unreadable Props form, so routing it into data repair would loop.
- **D5 rerun ordering** — condition: the rerun happens before the save, not after. The paragraph instructs rerun-before-save at the same spot that names the save (`scripts/approved-page-data.js save`), and the save already requires a zero-finding pass, so a skipped rerun cannot reach the save. Position pin is not mechanical; covered by the reading check.
- **D6 code reuse** — condition: no new HALT code. Pin `not.toContain('PRODUCER_DEFECT')`; `BLOCKING_ERROR` is already a named code in the HALT Protocol, so the pin plus existing test pins (criterion 1 block) cover it.

## Known limitations

- The producer-defect repair depends on `halt.md`'s per-HALT applicability; nothing in `coverage.md` can force the orchestrator to read halt.md — out of this leaf's surface by design (design: "no listing change").
- Dev-extract-batch data defects still first surface at finalize (design "not in scope", Fable flag, left open).

## Red evidence

`akrogon run-check --name coverage-producer-routing-red -- bun test --isolate ./.claude/hooks/tests/repair-rule-text.test.ts` on 2026-11-21, current `coverage.md` (no routing paragraph):

- `(fail) criterion 11: coverage.md producer-defect routing` — `error: Step 4 missing "dev-extract-batch"` (first pin; the `HALT: BLOCKING_ERROR`, `producer <producer>` and `rerun this coverage operation` pins are absent too, each literal only the new paragraph carries).
- 18 pass / 1 fail, 72 expect() calls; all pre-existing cases stay green.
- Kept logs: `implementation/check-coverage-producer-routing-red-1795232500213-2650015.log`.

Setup note: the worktree needed `bun install --frozen-lockfile --backend=copyfile` before the first run (missing `js-yaml`).

## Implementation notes

- 2026-11-21 — Brief done-criterion 1 requires the HALT to carry the finding lines and producer. Save every non-data finding verbatim in the failed dispatch's existing log before returning a single-line HALT that names the producer and points to that log.

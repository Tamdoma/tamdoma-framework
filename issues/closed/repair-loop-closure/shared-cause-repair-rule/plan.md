# Plan: shared-cause-repair-rule

Slot A, plan.synthesis. Sources: brief.md, design.md (#778 D1 + lock-corrections Q1, Q2 worker side).

## Decisions

- **D1.** Add one identical rule paragraph to both subroutine files, as an indented continuation line of the existing step 3 (`Change nothing else: ...`). Design architecture: "one paragraph after step 3" and "the same paragraph next to its 'Change nothing else' step"; a continuation line binds it to that clause and keeps the numbered list intact. Text, identical in both files:

  > When a flagged finding's cause sits outside the unit's page file (a shared component, util or layout under `src/`, approved data or extraction output, or the checker), change nothing for that finding and report the unit `failed`, naming the file, the missing behavior and the line when the supplied evidence shows it (otherwise the import, or the supplied finding or data citation). A route- or unit-specific branch, prop override or layout swap is not a repair.

  Brief criterion 1's "(A,B)" is read as the alternative citation forms (import vs supplied finding/data citation), not extra content.
- **D2.** Worker diction: "flagged finding" in both files — it covers failing-checks' flagged checks and rendered-review's flagged defects. "The checker" in rendered-review is the finished-site review that flagged it. No file names a remedy lane the worker runs: no `apply-change`, `gate-exits`, `Selected-page rewrite`, and the corrected-away "(kind `component`)" wording stays out (lock-corrections second-check correction). Remedy lanes belong to `repair-gate-exits`, out of scope here.
- **D3.** No script, schema or frontmatter change. Frontmatter `inputs:` of both files is untouched; `scan-skill-shape.ts` (subroutine_input_shape) and `contracts:verify` keep passing by construction.
- **D4.** Proof test: `/.claude/hooks/tests/shared-cause-repair-rule.test.ts` (committed at `9a2b45c939` before product change; corrected at check.fix for B's F2). It renders `dev-assemble-batch` handoffs carrying `failing_checks` and `rendered_review` repair units through the real `buildSlotRender` and asserts each repair kind selects its mapped `## Subroutine:` entry and that the section carries the subroutine file's own `name:` frontmatter — mechanical dispatch coverage only. Instruction semantics are proven by the reviewing seat's diff read, not by phrase or prose assertions.
- **D5.** Model-choice reading for criterion 2's live half: whether a cause sits outside the page file is the worker's choice on its evidence, and no recording of a repair worker run exists, so that behavior stays unproven in this leaf — proven only by a later live render-verify repair round (model-facing inputs: the injected subroutine text plus `repair.items`; recording: none; consumers that replay it: the repair lane parent under `repair-gate-exits`). The leaf's own proof stays `bun run hooks:verify`, which covers the injected repair context's existing bounds (checkFit via context tests in selftest, contracts:verify, scan-context-loading).
- **D6.** Serial-solo: the checklist holds one unit, so every wave holds exactly one unit → implement-issue's serial-solo rule; A implements, no workers.

## Read-first paths

- `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` — step 3 is the anchor.
- `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` — same anchor.
- `.claude/skills/dev-assemble-batch/SKILL.md` — `batch.repairs` map, worker contract, why the rule must live in the subroutine (read stage permits only work-item paths).
- `.claude/skills/_shared/scripts/context-build.ts` — `## Subroutine:` section assembly, `buildSlotRender`.
- `.claude/skills/_shared/scripts/context-pages.ts` — fit bounds (10 pages × 28,000).
- `.claude/hooks/tests/shared-cause-repair-rule.test.ts` — the proof.
- `.claude/hooks/tests/batch-library-map.test.ts` — rendered-context test pattern this test follows.
- `issues/chart/repair-loop-closure/forks/lock-corrections.md` — Q1/Q2 wording the rule implements.

## Needed interfaces

None new. `buildSlotRender` from `.claude/skills/_shared/scripts/context-build.ts` (existing export).

## Checklist

### Wave 1 — Unit 1: rule paragraph in both subroutines

- Owns: `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md`, `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` (`.claude/hooks/tests/shared-cause-repair-rule.test.ts` already committed).
- Shared test resources: none (tmpdir handoffs, in-process render).
- Prerequisites: none.
- Work: insert the D1 paragraph as an indented continuation of step 3 in each file, byte-identical text.
- Criterion: both done-criteria below.

## Done-criteria verification

### Criterion 1 — both subroutines state the shared-cause rule

- Locked proof: the reviewing seat reads the diff against the lock and corrections (non-command).
- Mechanical proof: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/shared-cause-repair-rule.test.ts` — corrected at check.fix (B F2, 2026-11-20) to dispatch coverage only: each repair kind's `## Subroutine:` header and the mapped file's `name:` frontmatter in the rendered context.
- Boundary: `buildSlotRender`-rendered `## Subroutine:` sections — the text the repair worker actually receives.
- State before: no shared-cause paragraph in either file (clause-form red log superseded by the F2 correction; instruction content is judged on the diff, not by a failing assertion).
- State after: both kinds dispatch their mapped subroutine file; the diff carries the rule paragraph.
- Product failure it catches: a repair kind dispatching the wrong or no subroutine, so the rule never reaches the worker.
- Size: seconds. Rerun trigger: any change to either subroutine file, `context-build.ts`, or `dev-assemble-batch/SKILL.md`'s repairs map.

Conditions the criterion states: change-nothing + `failed` report; file, missing behavior, line else alternate citation; the three cause classes; the not-a-repair sentence; no remedy lane; both files. These are instruction semantics the criterion's own proof assigns to the reviewing seat's diff read (corrected at check.fix, B F2), so they take no mechanical case; the mechanical test covers only the dispatch condition that the rule text reaches the worker's context at all.

### Criterion 2 — repair round with outside cause ends `failed`; injected context fits existing bounds

- Model-choice reading (D5): the worker's outside-cause judgment and its `failed` report are unproven here by the criterion's own wording; no test holds an expected value for it. The run the leaf makes anyway: none — the proof records the missing recording and names the live rerun trigger above.
- Mechanical proof: `bun run hooks:verify` — covers that the injected repair context keeps its existing bounds (context-build/checkFit paths exercised by selftest, contracts:verify, scan-context-loading --check).
- Boundary: full configured verify.
- Product failure it catches: context over the 10-page fit limit, contract/shape regression, broken tests.
- Size: minutes. Rerun trigger: at implement end and merge (`akrogon verify`).

## Affected docs

- `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` — gains the rule paragraph.
- `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` — gains the same paragraph.
- No other doc is affected: `dev-assemble-batch/SKILL.md` and `parallel.md` describe the parent-side lane owned by `repair-gate-exits`, unchanged.

## Environment / credentials

None. `akrogon status` reports `env_names: []`, no `Missing:` lines; the design names no credentials. No grants, no paid or live calls.

## Open limitation

A repair worker's behavior under the new rule (choosing `failed` over a page-file workaround) has no recording and stays unproven until a live render-verify repair round exercises it — per criterion 2 and the lock's "Not yet exercised" note.

## Implementation notes

- 2026-11-20: In both repair subroutines, require the failed report to identify the applicable cause category. Brief criterion 1 requires the report to name “which of the three it is.”

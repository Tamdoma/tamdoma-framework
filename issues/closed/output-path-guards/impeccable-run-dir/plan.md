# Plan: impeccable-run-dir

Debate off (`debate: no`); synthesized directly from brief.md and design.md.

## Decisions

- D1 — Run directory convention: `<deliverable_dir>/<handoff.phase>-<YYYY-MM-DD>-<attempt>/`. `outputs.deliverable_dir` is the skill parent `/.spec/workspaces/<ws>/deliverables/testing/test-audit-design-impeccable/`; `attempt` is the lowest unused positive integer for that phase+date prefix; date is UTC (`new Date().toISOString().slice(0, 10)`). No orchestrator-minted id; the blueprint carries no id (fork 7a, R15).
- D2 — `scripts/allocate-run-dir.ts <deliverable_dir> <phase>`: lists entries matching `^<phase>-<date>-(\d+)$` for today's UTC date, picks the lowest unused attempt, reserves it with a non-recursive exclusive `mkdirSync` (EEXIST advances to the next attempt), prints the absolute run directory path on stdout, exits non-zero with stderr on failure. Any existing directory counts as used regardless of contents (failed runs hold their attempt). Other phases' directories are ignored by the prefix match (R16).
- D3 — `scripts/resolve-run-dir.ts <run_dir>`: requires `impeccable-audit.json` and `impeccable-audit.md` inside the recorded run directory; prints `MISSING_INPUT: <filename>` and exits 2 when either is absent; prints the resolved path and exits 0 otherwise. Never scans siblings for a newest match (R17).
- D4 — SKILL.md contract: `inputs.run_root` removed from frontmatter, Required Inputs table, and startup. Startup resolves `handoff.phase` (HALT `MISSING_INPUT: phase` when absent or null) and `handoff.outputs.deliverable_dir`, then invokes D2 to mint the run directory. Output table paths become `<run_dir>/impeccable-audit.{json,md}` with the run-directory rule stated. The execution log carries a `Run directory: <path>` line and the DONE footer prints it. A blocked artifact write ends `VALIDATION_BLOCKED: anti-ai-design-smell: <reason>`; never `VALIDATION_OK` with JSON embedded in the log.
- D5 — `kit/quickref.md`: output root is `outputs.deliverable_dir` plus the run-directory rule; `run_root` removed.
- D6 — Canonical handoff example at `kit/handoff.example.json`: `$schema: handoff-v1`, `mode: blueprint`, top-level `phase`, `outputs.deliverable_dir` set to the skill parent directory, `inputs` carrying `phase_handoff_path` and no `run_root`.
- D7 — `test/run-fixtures.ts` gains helper cases executed by `bun run test:audit-design-impeccable`: allocate (empty parent → attempt 1; attempts 1 and 3 present → 2; precreated directory for the computed attempt → next attempt; failed-run directory counts as used; two concurrent claims → distinct attempts; another phase's directories ignored) and resolve (missing current pair with a complete older pair present → MISSING_INPUT; complete pair under another phase's directory does not satisfy; another blueprint run's directory does not satisfy).
- D8 — Hook tests only, no validator or window code changes: `validate-spec-path.test.ts` accepts both artifact paths under the run directory in workspace and root scope and keeps traversal rejection; `declared-output-window.test.ts` accepts writes to the pair under the declared parent and rejects a sibling skill directory, a missing declaration, and a cross-workspace target.
- D9 — Both `visual-validation.md` subroutines (design-create-mockup step 8, design-create-components step 6) state the run-directory convention, the resolve-from-record rule, and the `MISSING_INPUT` halt; checklist lines updated to match.
- D10 — Implementation report records one real-harness gate run writing the pair at the run directory with the log naming it, and one run with the write blocked ending `VALIDATION_BLOCKED` with no JSON in the log body (R18).

## Read first

- `.claude/skills/test-audit-design-impeccable/SKILL.md` — contract being edited
- `.claude/skills/test-audit-design-impeccable/kit/quickref.md`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` — fixture runner the helper tests wire into
- `.claude/hooks/tests/validate-spec-path.test.ts` — spec-path test harness (`createTempProjectRoot`)
- `.claude/hooks/tests/declared-output-window.test.ts` — window test harness
- `.claude/hooks/validation/validate-spec-path.ts:155,267` — deliverables lane patterns (accept nested descendants; no change)
- `.claude/hooks/pretool/declared-output-window.ts:22-27` — `directory_roots` authority (no change)
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` — step 8
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` — step 6
- `.claude/workflow/orchestrator/handoff-schema.md:227-242` — `deliverable_dir` authority semantics
- `issues/chart/output-path-guards/slots/leaf-merged.md` — R15–R18 resolutions

## Interfaces

- `allocate-run-dir.ts <deliverable_dir> <phase>` → stdout: absolute run dir; exit 0 on success.
- `resolve-run-dir.ts <run_dir>` → exit 0 when both artifacts exist; `MISSING_INPUT: <filename>` + exit 2 otherwise.
- Handoff: `outputs.deliverable_dir` = skill parent; top-level `phase` feeds the run-id prefix.
- Log: `Run directory: <path>` line; DONE footer prints the run directory.

## Checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `scripts/allocate-run-dir.ts` (new) | D2, brief 2 |
| 2 | `scripts/resolve-run-dir.ts` (new) | D3, brief 4 |
| 3 | `test/run-fixtures.ts` | D7, brief 2, 4 |
| 4 | `SKILL.md` | D4, brief 1 |
| 5 | `kit/quickref.md` | D5, brief 1 |
| 6 | `kit/handoff.example.json` (new) | D6, brief 1 |
| 7 | `.claude/hooks/tests/validate-spec-path.test.ts` | D8, brief 3 |
| 8 | `.claude/hooks/tests/declared-output-window.test.ts` | D8, brief 3 |
| 9 | `design-create-mockup/.../visual-validation.md` | D9, brief 4 |
| 10 | `design-create-components/.../visual-validation.md` | D9, brief 4 |
| 11 | implementation report | D10, brief 5 |

## Verification

- `bun run test:audit-design-impeccable` — fixture + helper cases pass (brief 2, 4).
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts` — hook cases pass (brief 3).
- `bun run hooks:parity && bun run hooks:selftest && bun run contracts:verify` (brief 6).
- `grep -rn "run_root" .claude/skills/test-audit-design-impeccable/` returns nothing (brief 1).

## Notes for review

- Blueprint skill-assignment tables (`local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, `advertising-landing-page.md`) still show `deliverables/testing/impeccable/` as the audit output root; the design fixes the parent at `deliverables/testing/test-audit-design-impeccable/` and blueprint edits are out of scope. Recorded here, not edited.
- Open limitation: direct-mode handoffs carry `phase: null`, so the gate halts `MISSING_INPUT: phase` outside blueprint dispatch; the run-directory convention only operates under blueprint mode.

## Operator actions

None — design names no credentials; agent-owned, no `.env` key.

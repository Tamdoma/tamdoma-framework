# Brief 3: effort oracle in contracts-verify plus fixture tests

## 1. Goal

Plan D1-D5, D9 (oracle part), D11, and implementation notes S1-S2: the verifier enforces the approved assignment table.

## 2. Numbered acceptance criteria

1. `contracts-verify.ts` exports the oracle, the frozen operator list, and a checker that takes the oracle as a parameter.
2. `verifyContracts` returns a finding (exit 1 via `toExitCode`) with the named string for each of these 13 cases: high skill set to low (`effort-mismatch`); medium skill set to high (`effort-mismatch`); skill with no `effort` (`missing-effort`); skill with no `model` (`missing-model`); skill on `claude-opus-4-8` (`model-mismatch`); slot with no pins (`missing-model`); worker pin differs from slot pin (`slot-worker-pin-mismatch`); `_template` on `claude-opus-4-8` (`template-pin-mismatch`); oracle key for a missing skill dir (`stale-oracle-entry`); operator-basis entry not in the frozen list (`unknown-operator-basis`); `paired_check` record path missing (`paired-check-record-missing`); `paired_check` record file empty (`paired-check-record-empty`); new skill not in the oracle pinned low (`non-medium-without-basis`).
3. Passing edges: a new skill not in the oracle pinned `claude-opus-5-5` / `medium` passes, and a `paired_check` entry with a non-empty record passes the mechanical check.
4. The existing `model pinned without effort` rule and all existing T01-T29 tests still pass; `bun run contracts:verify` prints `contracts: ok` on the live repo.
5. Changed-test command below passes.

## 3. Read-first list

- `.claude/workflow/scripts/contracts-verify.ts` lines 270-330 (existing frontmatter checker), 637-680 (`verifyContracts`/`toExitCode`), and the `frontmatter-utils` import
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `isFrontmatterError`)
- `.claude/hooks/tests/contracts-verify.test.ts` lines 1-120 (fixture harness `setupFixture`/`run`, `packageJson`, `blueprint`, `contracts`, `validBlocking`)
- `tsconfig.hooks.json` (this file is typechecked; tests are excluded)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `collectSkillFrontmatterFindings` walk plus the `run(tree)` fixture style with `toExitCode(report) === 1` and named-string assertions.

## 4. Change list and needed interfaces

New exports in `.claude/workflow/scripts/contracts-verify.ts`:

```ts
type Effort = 'low' | 'medium' | 'high';
type AssignmentBasis =
  | { kind: 'operator-2026-09-23'; decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice' }
  | { kind: 'paired_check'; record: string };
type ExpectedAssignment = { effort: Effort; basis: AssignmentBasis };
const EXPECTED_MODEL = 'claude-opus-5-5';
const DEFAULT_EFFORT: Effort = 'medium';
const EFFORT_ORACLE: Readonly<Record<string, ExpectedAssignment>>;
const OPERATOR_2026-09-23: Readonly<Record<string, Effort>>;
function isSlotSkillName(name: string): boolean; // matches meta-batch-slot-<n>
function collectEffortOracleFindings(root: string, oracle?: Record<string, ExpectedAssignment>, operatorList?: Record<string, Effort>): string[];
```

The 16 oracle entries (name: effort, basis decision): `admin-design-mini-blueprint` high W3/H-A; `arch-create-ia` high W3/H-A; `arch-create-wireframe` high W3/H-A; `test-audit-journey-strategy` high W3/H-A; `test-audit-technical-seo` high W3/H-A; `write-draft-landing-copy` high W3/H-A; `admin-satellite-help` low W2-A; `admin-project-status` low W2-A; `admin-factory-update` low W2-A; `arch-define-entity` low W2-A; `test-content-quality` low W2-A; `write-satellite-content` low S-A; `arch-differentiate-satellite-anatomy` low S-A; `write-satellite-publish-cadence` low S-A; `admin-apply-framework-update` low W1-A retired notice; `admin-schema-sync` low W1-A retired notice. The frozen list holds the same 16 names and efforts.

Rules: top-level `.claude/skills/<name>/SKILL.md` only (skip nested files; skip dirs without `SKILL.md`); expected effort is the oracle entry or `medium`; `_template` is read line-wise (`^model:`/`^effort:`, strip `#` comments) and must be `claude-opus-5-5`/`medium`; every `batch:` worker pin must equal every slot pin; stale oracle keys, unknown operator-basis entries, and missing/empty `paired_check` records fail with the criterion 2 strings. Missing `_template` dir or zero slots in a root means those rules skip silently (S2). Keep the existing `model pinned without effort` rule.

`verifyContracts(repoRoot?: string, overrides?: { effortOracle?: Record<string, ExpectedAssignment>; operatorList?: Record<string, Effort> })`: defaults use the real constants; `runCli` passes nothing (S1, backward compatible).

Tests in `.claude/hooks/tests/contracts-verify.test.ts`: add T30 onward using the harness. Every oracle fixture calls `verifyContracts(root, { effortOracle, operatorList })` with a small tailored oracle covering only the skills in that tree, plus `package.json` and one valid blueprint (`contracts([validBlocking])`) so coverage stays clean; omit `skill-dependencies.yaml` so the deps check skips. Fixture skill text must avoid the literal strings `handoff.subroutine` and `inputs.subroutine` (the singular-reference scan walks the fixture tree). Each failing test asserts exit 1 and its named string in `report.skillFrontmatter`; each passing test asserts exit 0.

## 5. Do-not, reasons and exceptions

- Do not change any `SKILL.md` pin. Briefs 1-2 own them. Exception: none.
- Do not change `toExitCode` semantics, the deps check, or coverage checks. Exception: none.
- Do not require exact wording or format in `paired_check` records beyond missing vs empty-or-whitespace-only. The design leaves content judgment to review. Exception: none.
- Do not change scope or any interface beyond section 4. Return a mismatch with evidence instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: pins stay owned elsewhere, existing checks keep working, record review stays human, scope stays locked unless B revises the brief.

## 6. Ordered steps

1. Write one failing fixture first (high skill set to low), run the targeted file, show red (criterion 2).
2. Implement the oracle, checker, and `verifyContracts` override in `contracts-verify.ts` (criteria 1, 2).
3. Rerun the targeted file, show green; add the remaining 12 failing fixtures plus the 2 passing edges (criteria 2, 3).
4. Run the full targeted file for T01-T29 plus new tests, then `bun run contracts:verify` on the live repo (criterion 4).
5. Run the section 7 command (criterion 5).

Targeted file: `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts` (note the `./` prefix).

Advisory size: about 2 files and under 20 turns.

## 7. Commands

Run from the worktree root:

`AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

plus the targeted test file in step 3-4 for red/green evidence only.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste the red run, the green run, the live `contracts: ok`, and the section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

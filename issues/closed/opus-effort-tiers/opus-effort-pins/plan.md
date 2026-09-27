# Plan: opus-effort-pins (synthesis, debate=no)

Direct synthesis from brief + locked design. No positions or rebuttals ran (`debate: no`).

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/workflow/AREA.md`
- `.claude/hooks/AREA.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/contracts-verify.test.ts`
- `.claude/hooks/infrastructure/frontmatter-utils.ts`
- `.claude/skills/_shared/scripts/make-batch-slots.sh`
- `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` (read only, scratch-run precedent)
- `learnings/LESSONS.md` (2026-09-18 stale-authoring-guidance, 2026-09-14 template-path-drift, 2026-09-13 bun-test-dot-slash, 2026-09-13 leaf-artifacts-authoritative-checkout, 2026-09-18 plan-named-fixture-sibling-file)

## Decisions

- D1: Oracle lives in `.claude/workflow/scripts/contracts-verify.ts`, exported. The checker takes the oracle as a parameter so fixtures pass their own.
- D2: Oracle checks top-level `.claude/skills/<name>/SKILL.md` only. Skip directories without `SKILL.md` (`_fixtures`, `_principles`, `_shared`, `admin-fetchmerge`) and files nested below a skill dir. `_template` is checked line-wise (`^model:` / `^effort:`, strip `#` comments) because its frontmatter does not parse as YAML.
- D3: Keep the existing `model pinned without effort` rule at 323-325. New findings add alongside it.
- D4: Slot = name matches `isSlotSkillName` (`meta-batch-slot-<n>`). Worker = frontmatter has a `batch:` key. Every worker pin must equal every slot pin, else `slot-worker-pin-mismatch`.
- D5: Oracle rules: stale key with no `SKILL.md` fails (`stale-oracle-entry`); `operator-2026-09-23` entries must match the frozen `OPERATOR_2026-09-23` copy exactly; `paired_check` entries fail on missing record (`paired-check-record-missing`) or empty/whitespace-only record (`paired-check-record-empty`). Non-empty passes the mechanical check only.
- D6: Edit `make-batch-slots.sh` first, then regenerate the 5 slots with the script. Never hand-edit slots.
- D7: Pin all 83 top-level `SKILL.md` files per the design table: 76 model swaps to `claude-opus-5-5` (6 to high, 8 live to low, rest stay medium), 7 adds (5 slots via D6, 2 retired notices gain `claude-opus-5-5` / `low`).
- D8: Move the 3 `meta-create-skill` scaffolds to `claude-opus-5-5` / `medium` in the same change so new skills start at the W1-A default.
- D9: Tests: oracle fixtures extend `.claude/hooks/tests/contracts-verify.test.ts`; pin-table plus regeneration live in new `.claude/hooks/tests/skill-effort-pins.test.ts`; checker fixtures live in new `.claude/hooks/tests/check-slot-scratch-run.test.ts`. All run under `hooks:selftest`. Each test asserts a named finding string, not just non-empty.
- D10: New `run-slot-scratch.ts` spawns the scratch `claude -p` run and writes the receipt; new `check-slot-scratch-run.ts` takes `--receipt <path> --child <path>`, reads `--child` directly, and writes `.temp/opus-effort-pins/slot-scratch-run.json`. `.temp/` is gitignored, artifacts are not committed.
- D11: Finding strings: `model-mismatch`, `effort-mismatch`, `missing-effort`, `missing-model`, `slot-worker-pin-mismatch`, `template-pin-mismatch`, `stale-oracle-entry`, `unknown-operator-basis`, `paired-check-record-missing`, `paired-check-record-empty`, `non-medium-without-basis`.

## Needed interfaces

```ts
type Effort = 'low' | 'medium' | 'high';
type AssignmentBasis =
  | { kind: 'operator-2026-09-23'; decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice' }
  | { kind: 'paired_check'; record: string };
type ExpectedAssignment = { effort: Effort; basis: AssignmentBasis };
const EXPECTED_MODEL = 'claude-opus-5-5';
const DEFAULT_EFFORT: Effort = 'medium';
const EFFORT_ORACLE: Readonly<Record<string, ExpectedAssignment>>; // 16 non-medium entries
const OPERATOR_2026_09_23: Readonly<Record<string, Effort>>; // frozen copy of the same 16
function collectEffortOracleFindings(root: string, oracle?: typeof EFFORT_ORACLE): string[];
function isSlotSkillName(name: string): boolean;
```

- `verifyContracts(root)` includes oracle findings in `skillFrontmatter`; `toExitCode` already fails on any entry there.
- `run-slot-scratch.ts --consumer <dir>`: spawns `TAMDOMA_CAPTURE_HOOK_STDIN=1 claude -p --output-format json --model sonnet --effort high '<invoke meta-batch-slot-1>' --dangerously-skip-permissions`, writes `.temp/opus-effort-pins/run-receipt.json` shaped `{ argv, cwd, session_id, slot, worker, handoff_path, tool_use_id, agent_id, child_transcript_path }`.
- `check-slot-scratch-run.ts --receipt <path> --child <path>`: requires `--child` equals `receipt.child_transcript_path`, every child entry matches `agent_id`/`session_id`, `argv` carries contrasting `--model` (not opus-5-5) and `--effort` (not medium), at least one assistant entry, every assistant entry has `effort` with `message.model` = `claude-opus-5-5` and `effort` = `medium`. Failures: `unrelated-child`, `no-contrasting-session`, `no-assistant-requests`, `effort-missing`, `model-mismatch`, `effort-mismatch`. Writes `.temp/opus-effort-pins/slot-scratch-run.json` shaped `{ receipt_path, argv, session_id, agent_id, slot, worker, child_transcript_path, host_version, assistant_entries: [{ model, effort, version }], pass, failure }`.
- Checker exports a pure `checkSlotScratchRun(receipt, child)` plus CLI `main()`; tests assert failure codes in-process and the CLI maps them to non-zero exit.

## Acceptance criteria (from brief, before tests)

1. `bun run contracts:verify` prints `contracts: ok` on the live repo after the pin edits.
2. Committed pin-table test asserts `claude-opus-5-5` plus the design-table effort for all 83 top-level `SKILL.md` files (6 high, 10 low, 67 medium); nested `_shared/libraries/*/SKILL.md` ignored.
3. Oracle fixtures fail (exit 1, named finding) for: high set to low; medium set to high; no `effort`; no `model`; on `claude-opus-4-8`; slot with no pins; worker pin differs from slot; `_template` on `claude-opus-4-8`; oracle key for a missing skill dir; operator-basis entry not in the frozen list; `paired_check` record path missing; `paired_check` record empty; new skill not in oracle pinned low.
4. Passing edges: new skill not in oracle pinned `claude-opus-5-5` / `medium` passes; `paired_check` with non-empty record passes the mechanical check only.
5. Regeneration test copies script, pool JSON and 5 slots to a temp git repo, runs the script, asserts every slot has `claude-opus-5-5` / `medium` and is byte-identical to the committed slot.
6. Scratch run from a different `--model`/`--effort` invoking `meta-batch-slot-1` produces `.temp/opus-effort-pins/slot-scratch-run.json` where every child assistant entry shows `claude-opus-5-5` / `medium`; checker exits 0.
7. Checker fixtures exit non-zero for: unrelated child transcript; zero assistant requests; assistant entry with no `effort`; receipt argv without contrasting `--model`/`--effort`.
8. `bun run hooks:selftest`, `bun run hooks:typecheck`, `bun run lint` pass.

Concrete scenario: `test-audit-journey-strategy` ends high, `admin-satellite-help` ends low, `write-batch` and all 5 slots end `claude-opus-5-5` / `medium` with equal pins.

## Ordered checklist

1. `.claude/skills/_shared/scripts/make-batch-slots.sh`: add `model: claude-opus-5-5` and `effort: medium` to the heredoc (lines 12-28). Crit 5.
2. Regenerate `.claude/skills/meta-batch-slot-{1..5}/SKILL.md` by running the script. Crit 1, 5.
3. `.claude/skills/_template/SKILL.md:25-26`: model to `claude-opus-5-5`, keep `effort: medium` and trailing comments. Crit 1, 2.
4. Pin the 75 live `SKILL.md` files per the design table (all models to `claude-opus-5-5`; 6 high: `admin-design-mini-blueprint`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-journey-strategy`, `test-audit-technical-seo`, `write-draft-landing-copy`; 8 live low: 5 W2-A plus 3 S-A; rest medium). Crit 1, 2.
5. Add pins to the 2 retired notices (`admin-apply-framework-update`, `admin-schema-sync`): `claude-opus-5-5` / `low`. Crit 1, 2.
6. `meta-create-skill` scaffolds to `claude-opus-5-5` / `medium`: `kit/skill-template.md:7-8`, `kit/partitioned-skill-template.md:7-8`, `subroutines/phases/whole-skill-default.md:128-129`. Prevents new-skill drift.
7. `.claude/workflow/scripts/contracts-verify.ts`: add D1/D2/D4/D5 oracle and checker, keep D3. Crit 1, 3, 4.
8. `.claude/hooks/tests/contracts-verify.test.ts`: add oracle/template/slot-worker fixtures for crit 3 plus passing edges for crit 4. Crit 3, 4, 8.
9. New `.claude/hooks/tests/skill-effort-pins.test.ts`: pin-table test (crit 2) plus regeneration test (crit 5). Crit 2, 5, 8.
10. New `.claude/workflow/scripts/run-slot-scratch.ts` and `.claude/workflow/scripts/check-slot-scratch-run.ts` per D10. Crit 6, 7.
11. New `.claude/hooks/tests/check-slot-scratch-run.test.ts`: crit 7 fixtures. Crit 7, 8.
12. Scratch consumer run in `.temp/opus-effort-pins-live/` (copy `.claude/`, add fixture worker `test-live-batch`), run runner then checker, keep `.temp/opus-effort-pins/slot-scratch-run.json` with `pass: true`. Crit 6.
13. Final gates: `bun run contracts:verify`, `bun run hooks:selftest`, `bun run hooks:typecheck`, `bun run lint`. Crit 1, 8.

No agent or human doc is affected.

## Verification

- `bun run contracts:verify` prints `contracts: ok`.
- `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts` (note `./` prefix).
- `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts`.
- `bun test --isolate ./.claude/hooks/tests/check-slot-scratch-run.test.ts`.
- `bun .claude/workflow/scripts/run-slot-scratch.ts --consumer .temp/opus-effort-pins-live`, then `bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt .temp/opus-effort-pins/run-receipt.json --child <receipt.child_transcript_path>` exits 0 and the artifact shows all assistant entries `claude-opus-5-5` / `medium`.
- `bun run hooks:selftest && bun run hooks:typecheck && bun run lint`.

## Open limitation

A present, non-empty `paired_check` record passes only the mechanical check; the W4-A comparison and accepted verdict are judged in change review, not proven by the verifier.

Dependencies: none across leaves. Internal order only: step 1 before step 2, steps 1-7 before step 13, step 10 before steps 11-12.

Credentials: none. No env check needed.

## Implementation notes (2026-09-23)

- S1: `verifyContracts` gains an optional test-only second parameter `overrides?: { effortOracle?: Record<string, ExpectedAssignment>; operatorList?: Record<string, Effort> }` defaulting to the real `EFFORT_ORACLE` / `OPERATOR_2026-09-23`. Fixtures pass small tailored oracles through it so each case stays isolated; production callers pass nothing. Refines D1. Backward compatible: the only in-repo caller besides the test file is `runCli`, which passes nothing.
- S2: A missing `_template` dir or zero slots in a fixture root means those rules skip silently. Only the live repo carries the full set. Refines D2 and D4.

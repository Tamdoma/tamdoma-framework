# Brief U1: per-skill model contract + 6 frontmatter flips

## 1. Goal

Implement plan D1, D2, D3: `contracts-verify.ts` expects the model per skill, the oracle holds the 6 moved skills at Sonnet/high under basis `operator-2026-09-29`, and the 6 skill frontmatter files read `claude-sonnet-5-5` / `high`. Covers AC1 and AC2.

Binding facts: moved skills are `write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-network-link-plan`, `write-satellite-publish-cadence`. Sonnet = `claude-sonnet-5-5`, Opus = `claude-opus-5-5`, moved effort = `high`. Delete these 3 `operator-2026-09-23` oracle entries: `write-draft-landing-copy`, `write-satellite-content`, `write-satellite-publish-cadence`. Keep the other 9. Final oracle = 15 entries. `_template` stays Opus/medium.

## 2. Numbered acceptance criteria

- C1: The 6 named SKILL.md files read `model: claude-sonnet-5-5` and `effort: high`; `git diff <base> -- '.claude/skills/*/SKILL.md'` shows changes on exactly those 6.
- C2: Oracle has 6 Sonnet/high entries with basis `{ kind: 'operator-2026-09-29', decision: 'S1-A/E1' }`; the 3 deleted entries are gone; `bun run contracts:verify` prints `contracts: ok` on the live tree with no `stale-oracle-entry`.
- C3: A moved skill flipped back to Opus fails `contracts:verify` with `model-mismatch`; an unmoved skill flipped to Sonnet fails with `model-mismatch` (demonstrate both on scratch copies, then restore).

## 3. Read-first list

- `.claude/workflow/scripts/contracts-verify.ts` (types near line 330, oracle near 346, `collectEffortOracleFindings` near 380)
- The 6 `.claude/skills/<name>/SKILL.md` frontmatter blocks (first 15 lines each)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` Verification paragraph (line ~114)
- This skill folder's `ponytail.md`
- Pattern to copy: the existing `EFFORT_ORACLE` + `OPERATOR_2026_09_23` + `collectEffortOracleFindings` shape; extend it, do not redesign.

## 4. Change list and needed interfaces

This unit lands first; it consumes nothing and produces the contract U2 and U3 build on. Owned paths: `.claude/workflow/scripts/contracts-verify.ts`, the 6 SKILL.md files, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`. No shared test resource.

Needed interfaces (create exactly these):

```ts
export type ExpectedModel = 'claude-opus-5-5' | 'claude-sonnet-5-5';
export type AssignmentBasis =
  | { kind: 'operator-2026-09-23'; decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice' }
  | { kind: 'operator-2026-09-29'; decision: 'S1-A/E1' }
  | { kind: 'paired_check'; record: string };
export type ExpectedAssignment = { model: ExpectedModel; effort: Effort; basis: AssignmentBasis };
export const OPERATOR_2026_09_29: Readonly<Record<string, { model: ExpectedModel; effort: Effort }>>;
```

Existing oracle entries gain `model: 'claude-opus-5-5'`. `collectEffortOracleFindings` keeps its `(root, oracle, operatorList)` params and gains an optional fourth for the 2026-09-29 frozen list; the model check becomes per-skill (oracle model when an entry exists, else `EXPECTED_MODEL`); the `operator-2026-09-29` basis validates against the frozen list the same way `operator-2026-09-23` does today. Slot-worker pin equality and template checks keep their logic, with the template still expecting Opus/medium.

## 5. Do-not, reasons and exceptions

- Do not touch any `*.test.ts`, trace script, batch worker, slot skill, `_template`, or `provider-capabilities.json`. Reason: other units own tests and trace; workers/slots/template stay Opus by D9. Exception: none.
- Do not change `slot-worker-pin-mismatch` semantics or runtime admission. Reason: D9 keeps them frozen. Exception: the per-skill model lookup it already depends on.
- Do not read `issues/` at runtime for authorization. Reason: the frozen list inside the shipped contract is the authorization (design). Exception: none.
- Do not widen the oracle, rename existing findings, or add new failure codes. Reason: U2 writes negatives against the existing codes. Exception: return a mismatch instead.
- On any conflict between this brief and the live code or plan, return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: stay inside the owned paths and existing failure codes because U2/U3 build on this exact interface; any needed change arrives as a revised brief.

## 6. Ordered steps

1. Red: flip one moved skill to Sonnet/high, run `bun run contracts:verify`, paste the `model-mismatch` failure (C1/C2 red).
2. `contracts-verify.ts`: add `ExpectedModel`, extend `AssignmentBasis` and `ExpectedAssignment`, add `OPERATOR_2026_09_29`, do the oracle surgery (3 deletes, 6 adds, `model` on the kept 9), per-skill model check (C2).
3. Flip all 6 SKILL.md `model`/`effort` lines, nothing else in those files (C1).
4. `satellite-network-v2.md`: update the Verification paragraph to note `write-satellite-content` moved to Sonnet/high per operator-2026-09-29 while pins on the remaining named skills stay unchanged. One sentence; leave the contracts tables alone.
5. Green: run the section 7 command; demonstrate C3 both ways on scratch copies and restore.
6. `git add` only owned paths and commit with message `sonnet-writer-pins: per-skill model contract + 6 Sonnet flips (U1)`.

Advisory size: 8 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=12a6bd0a015a99cb0120af58116c50a1adb9de94 && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install`. This is the only verification command.

## 8. Done-when, evidence and report

Done when C1-C3 hold, the section 7 command passes, and the chunk is committed. Paste the red `model-mismatch`, the green `contracts: ok`, and both C3 demonstrations. No end-to-end artifact is required from this unit. State limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

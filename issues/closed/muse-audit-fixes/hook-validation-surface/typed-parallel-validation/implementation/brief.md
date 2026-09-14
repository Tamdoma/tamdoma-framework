# Implementation brief: typed-parallel-validation

## 1. Goal

Replace the untyped `require` in the parallel-execution rule with a typed import by widening the validator's params to the real caller contract and tightening its result union, plus a rule-level regression test proving emitted diagnostics are unchanged. Implements plan decisions D1–D10 (plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/muse-audit-fixes/hook-validation-surface/typed-parallel-validation/plan.md`).

## 2. Acceptance criteria

1. `bun run hooks:typecheck` exits 0 with the typed import in place and zero `as`, `!`, or `any` added to the rule or validator.
2. New `.claude/hooks/tests/parallel-execution-rule.test.ts` runs each fixture through `runEnforcement` and asserts the captured base diagnostics byte-for-byte (`formatResult` string equality) plus deep equality of `{ allowed, blocks, warnings, notices, updatedInput }`. It passes both before the source edits (runtime is unchanged at base) and after.
3. `bun test` on `parallel-execution-mandate.test.ts`, `validate-parallel-execution.test.ts`, `registry-path-normalization.test.ts` — all green, files unedited.
4. `bun run hooks:parity` and `bun run contracts:verify` green.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write; `checksums.json` covers the three touched files.

## 3. Read-first list

- Leaf `plan.md` (absolute path above) — D1–D10, fixture set F1–F6, interface sketches.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — the rule.
- `.claude/hooks/validation/validate-parallel-execution.ts` — `ValidateParallelParams`, `ParallelValidationResult`, `readSkillFrontmatterResult`, `frontmatterFailureResult`, `hasValidParallelOverride`, `validateInternalParallelSkill`.
- `.claude/hooks/types/index.ts` — `NormalizedInvocation`, `ParsedHandoff`, `HandoffOptions`, `ParallelOverride`, `DiagnosticEntry`.
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `runEnforcement`, `formatResult`.
- `.claude/hooks/tests/registry-path-normalization.test.ts` — `diagnosticInvocation` fixture pattern to copy.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — fixture skill (parallelizable, unit_execution.batching, default route `phases/whole-skill-*`).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

**`.claude/hooks/validation/validate-parallel-execution.ts`:**
- `export interface ValidateParallelParams` with `fullSkillPath: string | null` and `skillName: string | null`; other fields unchanged.
- `ParallelValidationResult` → discriminated union on `allowed`: `{ allowed: false; message: string } | { allowed: true; message?: string }`, sharing `warning?`, `code?`, `notices?: DiagnosticEntry[]`, `overrideUsed?: boolean` on both members (base interface or inline repeat — pick the smaller diff).
- `readSkillFrontmatterResult(fullSkillPath: string | null)`: first line `if (fullSkillPath === null) return { kind: 'not-found' };` — reproduces base `existsSync(null) === false`.
- `frontmatterFailureResult(..., fullSkillPath: string | null)`.
- `validateInternalParallelSkill`: pass `context.params.skillName || String(context.fm.name || '')` to `resolveParallelEntries` (same fallback as every other consumer).

**`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`:**
- `import { validateParallelExecution } from '../../../validation/validate-parallel-execution';` replacing the `require` and its comment.
- Add `HandoffOptions` to the existing `import type` from `../../../types`.
- New helper:
  ```ts
  function parseHandoffOptions(options: unknown): HandoffOptions | null {
    if (typeof options !== 'object' || options === null) return null;
    const override = 'parallel_override' in options ? options.parallel_override : undefined;
    if (typeof override !== 'object' || override === null) return { parallel_override: undefined };
    const parallel_override =
      'reason' in override && typeof override.reason === 'string'
      && 'authorized_by' in override && typeof override.authorized_by === 'string'
      && 'applies_to_round' in override && typeof override.applies_to_round === 'string'
        ? { reason: override.reason, authorized_by: override.authorized_by, applies_to_round: override.applies_to_round }
        : undefined;
    return { parallel_override };
  }
  ```
- Call site: `handoffOptions: parseHandoffOptions(handoff?.options)`.

**`.claude/hooks/tests/parallel-execution-rule.test.ts`** — new; fixtures F1–F6 per plan D8/D9, each run through `await runEnforcement(invocation, { phase: 'pre', sessionId: null })`.

## 5. Do-not, reasons and exceptions

- Do not touch the `run()` guard or add any early allow/block — the leaf exists because the contract must admit what the rule already passes.
- Do not use `as`, `!`, `any`, or a fallback message anywhere — criterion 1.
- Do not change validator policy, codes, or message text — diagnostics must be byte-identical.
- Do not edit the three named test files, `normalize.ts`, `engine.ts`, or any skill manifest.
- Do not hand-write expected diagnostic strings — capture them from base (step 1). If a fixture produces unexpected diagnostics at base, return a mismatch with the captured output instead of adjusting the fixture to taste; the exception is a revised brief from B.
- Do not write under `issues/` in the worktree, and do not commit — B runs the full suite and commits.
- Do not widen `resolveParallelEntries`'s `skillName` param — callers supply the fallback.

Restated: no guard changes, no casts/assertions/fallbacks, no message edits, no scope creep, captured-not-authored expectations, no worktree `issues/` writes, no commits; conflicts return as mismatches pending a revised brief.

## 6. Ordered steps

1. **Capture at base (tree is clean at `4d503b6`).** Write `/tmp/capture-parallel-rule.ts`: create a temp spec root (`fs.mkdtempSync` + `mkdir orchestrator`), `const { setTestSpecRoot } = await import('<worktree>/.claude/hooks/infrastructure/paths.ts'); setTestSpecRoot(dir);` then `await import` `runEnforcement`/`formatResult` from `engine.ts`. Build the six `NormalizedInvocation` fixtures below, run each, print `formatResult(result)` and `JSON.stringify({allowed, blocks, warnings, notices, updatedInput})`. Run `bun /tmp/capture-parallel-rule.ts` from the worktree root; save output to `/home/ivan/Work/infra/tamdoma/framework/issues/open/muse-audit-fixes/hook-validation-surface/typed-parallel-validation/implementation/base-diagnostics.txt`.
2. **Write the test file** embedding the captured literals; run `bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts` — must be green at base (proves capture fidelity). `./` prefix is required.
3. **Apply source edits** (section 4). Run `bun run hooks:typecheck` — green.
4. Rerun the new test file — green. Run the three named test files — green.
5. Run the section 7 command — green.
6. `bun .claude/hooks/scripts/generate-checksums.ts` — last write. Delete `/tmp/capture-parallel-rule.ts`.

**Fixtures** (skill `test-audit-technical-seo`; `skillPath` = `path.resolve('.claude/skills/test-audit-technical-seo/SKILL.md')`; `handoffPath` = `'/.spec/orchestrator/handoffs/<name>.json'`; all other `NormalizedInvocation` fields null/`raw: {}`):

Base handoff: `{ $schema:'handoff-v1', id:'par-rule-<name>', skill:'test-audit-technical-seo', mode:'direct', inputs:{ scope:'setup', handoff:{ note:'fixture' }, business_data_path:'/.spec/shared/business/' }, verified_inputs:[], outputs:{ log_path:'/.spec/orchestrator/<name>.log', deliverable_dir:'/.spec/orchestrator' } }`.

- F1: `skillName: null`, `skillNameFromText: 'test-audit-technical-seo'`, handoff + `work: { items: ['a','b'] }`.
- F2: `skillPath: null`, base handoff.
- F3: named skill, base handoff (no `work`, no `options`).
- F4: named skill, base handoff + `work.items` + `options: { parallel_override: { reason: 'r', authorized_by: 'a', applies_to_round: '' } }` (empty string = incomplete; validator rejects).
- F5: named skill, base handoff + `work.items` + complete `parallel_override` (`applies_to_round: '1'`).
- F6: named skill, base handoff + `work.items`, no `options`.

Expected shapes: F1/F4/F6 identical mandate block; F2 zero diagnostics; F3 one `parallel-unknown` warning; F5 allowed with one `parallel-mandate-override` notice. If capture disagrees, that is a mismatch — return it.

Advisory size: 3 files plus probe, under 40 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts
bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts
bun test ./.claude/hooks/tests/validate-parallel-execution.test.ts
bun test ./.claude/hooks/tests/registry-path-normalization.test.ts
bun run hooks:typecheck
AKROGON_BASE=4d503b6780a0b230986ead2cdc54952634c9fac0 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted output; `base-diagnostics.txt` saved at the path in step 1; probe deleted; tree left uncommitted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

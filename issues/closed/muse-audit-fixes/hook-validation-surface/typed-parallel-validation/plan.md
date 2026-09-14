# Plan: typed-parallel-validation

Debate off (`debate: "no"`); synthesized directly from brief/design and the live checkout at base `4d503b6`.

## Decisions

- **D1 — Typed import, no guard changes.** In `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`, replace the `require` with `import { validateParallelExecution } from '../../../validation/validate-parallel-execution'`. The `run()` guard (`!isTamdomaSkill(invocation) || !invocation.skillPath`) is untouched; no new early allow/block, no `as`, `!`, or `any`.
- **D2 — Export and widen `ValidateParallelParams`.** `fullSkillPath: string | null` and `skillName: string | null` model what the rule actually passes (`NormalizedInvocation.skillName`/`skillPath` are `string | null`, and the narrowing in `run()` does not propagate into `runParallelCheck`). All other fields unchanged.
- **D3 — Null path maps to the existing not-found branch.** `readSkillFrontmatterResult(fullSkillPath: string | null)` gains `if (fullSkillPath === null) return { kind: 'not-found' };` and `frontmatterFailureResult` takes `fullSkillPath: string | null`. This reproduces base behavior exactly: `fs.existsSync(null)` returns `false`, so base already produced `{allowed:false, code:'skill-not-found', message:'SKILL.md not found at null'}`.
- **D4 — `ParallelValidationResult` becomes a discriminated union on `allowed`.** `{ allowed: false; message: string } | { allowed: true }`, with `warning?: string`, `code?: string`, `notices?: DiagnosticEntry[]`, `overrideUsed?: boolean` shared on both members (the rule reads `warning`/`notices` before the `allowed` check and `code` inside it). Verified against all return sites: every `allowed:false` site sets `message`; no `allowed:true` site sets `message`. This removes the TS2345 at `pushBlock(result, ..., parallelCheck.message, ...)` without a fallback message.
- **D5 — Rule-side `parseHandoffOptions(options: unknown): HandoffOptions | null`.** Non-object (incl. `undefined`/`null`) → `null`. Otherwise returns `{ parallel_override }` where `parallel_override` is carried only when it is an object whose `reason`, `authorized_by`, and `applies_to_round` are all strings (narrow via `'field' in value` + `typeof`, no casts); incomplete → `parallel_override: undefined`. The validator's `hasValidParallelOverride` remains the authority on non-empty values, so missing/incomplete override fields keep resolving to no override exactly as today. `handoffOptions: parseHandoffOptions(handoff?.options)` replaces `handoff?.options || null`. `HandoffOptions` is added to the existing `import type` from `../../../types`.
- **D6 — Internal-mode skillName fallback.** `validateInternalParallelSkill` passes `context.params.skillName || String(context.fm.name || '')` to `resolveParallelEntries` — the same fallback every other `skillName` consumer in the file already uses. Noted deviation: with a live `state.md`, base passed raw `null` into `inferPhaseDefaultSubroutines` and crashed on `skillName.toLowerCase()` (engine caught it as a `parallel-execution-error` block). The fallback resolves instead of crashing; unreachable under the test sandbox (no `state.md`), so no fixture covers it.
- **D7 — New test drives the real engine.** `.claude/hooks/tests/parallel-execution-rule.test.ts` builds `NormalizedInvocation` fixtures and awaits `runEnforcement(invocation, { phase: 'pre', sessionId: null })`. Expected diagnostics are captured verbatim from the unmodified base (see ordering dependency below) and asserted two ways: `formatResult(result)` string equality (byte-for-byte) and deep equality of `{ allowed, blocks, warnings, notices, updatedInput }`.
- **D8 — Fixture skill: `test-audit-technical-seo`.** Chosen because it is `parallelizable: true` + `unit_execution.batching`, its default route is `phases/whole-skill-*` (mandate-triggering when unit evidence is present), and its effective manifest needs only `scope` (string enum, use `'setup'` so no variant activates) plus `handoff` (object, required by each routed subroutine manifest). Handoffs are direct-mode and schema-valid so the six earlier-priority Skill/pre rules stay silent and the pipeline reaches `parallel-execution`: `$schema:'handoff-v1'`, non-empty `id`, `skill:'test-audit-technical-seo'`, `mode:'direct'`, `inputs:{scope:'setup', handoff:{...}, business_data_path:'/.spec/shared/business/'}`, `verified_inputs:[]` (manifest declares optional path inputs, so the key must exist), `outputs:{log_path:'/.spec/orchestrator/<name>.log', deliverable_dir:'/.spec/orchestrator'}` (parents exist in the preload sandbox → no warnings), `handoffPath` any non-null string.
- **D9 — Fixture set (six cases).**
  - F1 `skillName:null`, `skillNameFromText:'test-audit-technical-seo'`, `work.items` present → flows through; mandate block identical to F6 because `skill` falls back to `fm.name`.
  - F2 `skillPath:null` → rule early-returns; zero diagnostics, `formatResult === ''`.
  - F3 no `options`, no `work.items` → `allowed` with the `parallel-unknown` warning.
  - F4 `options.parallel_override` present but incomplete (e.g. missing `applies_to_round`; the test file is outside `tsconfig.hooks.json` so the literal is runtime-valid — an empty string is the type-clean equivalent) + `work.items` → mandate block identical to F6.
  - F5 complete `parallel_override` (three non-empty strings) + `work.items` → `allowed:true` with one `parallel-mandate-override` notice. Added beyond the brief's five: it proves the new parser preserves the valid-override path.
  - F6 named skill + `work.items` → `PARALLEL_EXECUTION_MANDATE_CODE` block (the disallowed case).
- **D10 — Checksums last.** `bun .claude/hooks/scripts/generate-checksums.ts` is the final write before commit and is rerun after any rebase (it covers `tests/`, so the new test file is included).

## Ordering dependency

Expected values must be captured while the worktree is still at base (HEAD is `4d503b6` = `AKROGON_BASE`, tree clean). Write a throwaway probe (e.g. `/tmp/capture.ts`, deleted after) that sets `TAMDOMA_TEST_SPEC_ROOT` to a fresh temp dir, dynamically imports `runEnforcement`/`formatResult`, runs the six fixtures, and prints `formatResult` + JSON per fixture. Run `bun /tmp/capture.ts` from the worktree root, embed the output as literals in the test, then edit source. Do not hand-write expected strings.

## Interfaces

```ts
// validate-parallel-execution.ts
export interface ValidateParallelParams {
  taskContent: string;
  fullSkillPath: string | null;
  skillName: string | null;
  workItems?: string[];
  handoffSubroutines?: string[] | null;
  handoffInputs?: Record<string, unknown> | null;
  handoffOptions?: HandoffOptions | null;
  blueprint?: string | null;
  phase?: string | null;
}

interface ParallelValidationResultBase {
  warning?: string;
  code?: string;
  notices?: DiagnosticEntry[];
  overrideUsed?: boolean;
}
type ParallelValidationResult =
  | (ParallelValidationResultBase & { allowed: false; message: string })
  | (ParallelValidationResultBase & { allowed: true; message?: string });

// parallel-execution.ts
function parseHandoffOptions(options: unknown): HandoffOptions | null
```

## Read-first

- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — the rule being converted.
- `.claude/hooks/validation/validate-parallel-execution.ts` — params/result types, `hasValidParallelOverride`, `readSkillFrontmatterResult`, `validateInternalParallelSkill`.
- `.claude/hooks/types/index.ts` — `NormalizedInvocation`, `ParsedHandoff`, `HandoffOptions`, `ParallelOverride`, `DiagnosticEntry`.
- `.claude/hooks/types/contracts.ts` — `HandoffObject` (`options?: unknown`).
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `runEnforcement`, `formatResult`, rule priorities.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `isTamdomaSkill` (`skillName || skillNameFromText`), `resolveSkillPath`.
- `.claude/hooks/tests/registry-path-normalization.test.ts` — `diagnosticInvocation`/`enforcementResult` fixture pattern.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` + `bunfig.toml` — sandboxed `.spec` root for all hook tests.
- `.claude/skills/test-audit-technical-seo/SKILL.md` + `subroutines/phases/whole-skill-*.md` — fixture skill manifest and default route.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; checksums regenerate last and post-rebase; leaf artifacts live in the registered checkout's `issues/` tree.

## Ordered checklist

1. Write and run the base-capture probe; save output.
2. `validate-parallel-execution.ts`: export `ValidateParallelParams` with widened fields; union-tighten `ParallelValidationResult`; null branch in `readSkillFrontmatterResult`; widen `frontmatterFailureResult` param; `skillName || fm.name` fallback in `validateInternalParallelSkill`.
3. `parallel-execution.ts`: typed import; add `parseHandoffOptions`; use it at the call site.
4. `.claude/hooks/tests/parallel-execution-rule.test.ts`: fixtures F1–F6 with captured expectations.
5. Verify (below).
6. `bun .claude/hooks/scripts/generate-checksums.ts` — last write.

## Verification

- `bun run hooks:typecheck` — clean; zero `as`/`!`/`any` added in rule or validator.
- `bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts` — new file green (`./` prefix required).
- `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts`, `./.claude/hooks/tests/validate-parallel-execution.test.ts`, `./.claude/hooks/tests/registry-path-normalization.test.ts` — unedited, green.
- `bun run hooks:parity` and `bun run contracts:verify` — green.
- `checksums.json` regenerated after all edits; diff shows entries for the three touched files only.

## Acceptance criteria

Brief criteria 1–5 as written. The regression test's expected diagnostics are the base-captured literals, not approximations.

## Open limitation

`fullSkillPath: string | null` is reachable only through the type: the rule's `skillPath` guard still prevents a null path at runtime, and D6's internal-mode fallback changes the never-exercised-in-tests crash path. Both are recorded here for review rather than silently absorbed.

# Brief U1: project-binding foundation (pattern, parser, resolver source)

## 1. Goal

Land the shared foundation every other unit builds on: plan D3 (one exported slug pattern plus `parseBlueprintProjectBinding` in `phase-actor.ts`) and the D2 `contracts.ts` addition (`'project_binding'` resolver source). No behavior change yet; consumers (U2 resolver, U3 entry) arrive later.

## 2. Numbered acceptance criteria

1. `PROJECT_BINDING_VALUE_PATTERN` is exported from `.claude/hooks/infrastructure/phase-actor.ts`, equals `/^[a-z][a-z0-9-]*$/`, accepts `offer-a` and rejects `../x`, `Offer A`, and the empty string.
2. `parseBlueprintProjectBinding(blueprintName: string): string | null` sits beside `parseBlueprintBindings`, returns the frontmatter `project_binding` string, and returns null when absent or non-string.
3. `ResolverSource` in `.claude/hooks/types/contracts.ts` includes `'project_binding'`.
4. `bun run hooks:typecheck` passes; the worker's changed-test command passes.

## 3. Read-first list

- `.claude/hooks/infrastructure/phase-actor.ts` around `parseBlueprintBindings` (l.340) plus its `readBlueprintFrontmatter` helper; copy that helper's null-on-missing pattern exactly.
- `.claude/hooks/types/contracts.ts` around the `ResolverSource` union (l.155-164).
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Chunks that must land first: none. Paths this unit owns: `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/types/contracts.ts`. Shared test resource: none. Consumed output: none.

Exact additions:

```ts
// phase-actor.ts, beside parseBlueprintBindings
export const PROJECT_BINDING_VALUE_PATTERN: RegExp = /^[a-z][a-z0-9-]*$/;
export function parseBlueprintProjectBinding(blueprintName: string): string | null {
  const frontmatter = readBlueprintFrontmatter(blueprintName);
  const value = frontmatter?.project_binding;
  return typeof value === 'string' ? value : null;
}
```

```ts
// contracts.ts ResolverSource: append | 'project_binding'
```

Both consumer modules already import from `phase-actor.ts`; add no new import edges. Keep names byte-exact: U2 and U3 copy them from this brief.

## 5. Do-not, reasons and exceptions

- Do not touch `handoff-resolver.ts`, `hook-state-checkpoint.ts`, or any test file: U2/U3 own those edits and parallel edits to shared files break the cherry-pick lane. Exception: none.
- Do not touch `.claude/hooks/checksums.json`: A regenerates it last after all hook-tree writes. Exception: none.
- Do not change `parseBlueprintBindings`, `normalizePhase`, or any existing export: behavior change without a consumer is dead surface. Exception: none.
- Do not widen scope into entry validation or resolver wiring: this unit is foundation only. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: foundation files only, no checksums, no existing-export changes, no scope growth without a revised brief.

## 6. Ordered steps

1. `phase-actor.ts` (AC1, AC2): add the constant and parser beside `parseBlueprintBindings`, reusing `readBlueprintFrontmatter`.
2. `contracts.ts` (AC3): append the union member.
3. Verify (AC4): run `bun run hooks:typecheck` from the worktree root, then a one-line `bun -e` assert proving the pattern accepts `offer-a` and rejects `../x`, `Offer A`, `''` (paste the output; consumer tests cover file-backed behavior later, so no new test file here).
4. Run the section 7 changed-test command.
5. Commit only the two owned files.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there. Targeted typecheck in step 3 is evidence, not a substitute.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

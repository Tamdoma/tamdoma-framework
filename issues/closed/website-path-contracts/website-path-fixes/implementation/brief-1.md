# Brief 1: workspace infrastructure lane + validator tests

## 1. Goal

Writing `.spec/workspaces/<ws>/infrastructure/deploy.yaml` matches a valid workspace lane, so the write raises no unmatched-lane advisory. Plan D1, D2; criteria C1, C2.

Binding facts: `decideSpecPath` matches `buildValidSpecPatterns` output before any advisory (validate-spec-path.ts:605-639). `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` is not the place for this lane. The pattern entry goes in `buildWorkspaceOutputPatterns` (validate-spec-path.ts:156-226).

## 2. Numbered acceptance criteria

1. `validateSpecPath('<repo>/.spec/workspaces/<ws>/infrastructure/deploy.yaml')` returns `allowed: true` with no `advisory`, using the real validator on a temp project root with `<ws>` active.
2. A path under an unknown workspace lane still returns `allowed: true` with an unmatched-lane advisory.
3. A traversal path (containing `..`) is still rejected with `allowed: false`.
4. Protected shared infrastructure paths (`.spec/shared/infrastructure/...` malformed or non-allowlisted writes) are still protected.

## 3. Read-first list

- `.claude/hooks/validation/validate-spec-path.ts` (pattern list, `decideSpecPath`, `SpecPatternFamily`)
- `.claude/hooks/tests/validate-spec-path.test.ts` (copy an existing case block as the pattern)
- `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/hooks/validation/validate-spec-path.ts`: add `infrastructure` to `SpecPatternFamily`; add one `prefixedPattern` entry matching `infrastructure/deploy\.yaml` in `buildWorkspaceOutputPatterns`, scope `workspace`, family `infrastructure`, `extractAgent: () => null`, with `displayPattern` following the existing `.spec/workspaces/[workspace]/...` style.
- `.claude/hooks/tests/validate-spec-path.test.ts`: four cases covering criteria 1-4, driving the real `validateSpecPath` on a `createTempProjectRoot` checkout.

Signatures: `validateSpecPath(filePath: string): { allowed: boolean; message: string; advisory?: string }`, `createTempProjectRoot(prefix: string): { root: string; cleanup(): void }`.

## 5. Do-not, reasons and exceptions

1. Do not add `infrastructure` to `FRAMEWORK_OWNED_FAMILIES` or `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`; framework-owned means writes are blocked, and this lane must allow writes. No exception.
2. Do not edit the five producer docs (four website blueprints, dev-cf-workers-deploy); the design excludes moving the path or the docs. No exception.
3. Do not change `decideSpecPath` matching logic or any other pattern; the fix is one entry plus one family member. Exception: a revised brief from B.
4. Do not change scope or an interface on mismatch; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.

Reasons restated: framework-owned lands block writes, so touching those maps inverts the fix; producer docs are locked out of scope; matching logic is shared surface where a small change is a second bug; mismatches go back to B because only B can revise the contract.

## 6. Ordered steps

1. In the test file, add the four cases from section 2 (criterion 1-4). Run the targeted test; criterion 1 must fail first (advisory present today), criteria 2-4 pass.
2. In `validate-spec-path.ts`, add the family member and the one pattern entry (criterion 1).
3. Rerun the targeted test; all four cases pass.
4. Run the section 7 gate.

Advisory size: 2 files, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Gate (run from the worktree root):

```sh
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted evidence runs:

```sh
bun test ./.claude/hooks/tests/validate-spec-path.test.ts
```

## 8. Done-when, evidence and report

Done when all four section-2 criteria hold with pasted command results. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

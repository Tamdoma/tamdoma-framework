# Brief 1: derived-schema-placeholder — exempt root `.spec/schema.md` from placeholder gate

## 1. Goal

Make `shouldEnforcePlaceholders` in `.claude/hooks/validation/validate-placeholders.ts` return false for the exact root artifact `.spec/schema.md` (repo-root-scoped), so `admin-select-blueprint` Step 3 can Write the derived blueprint schema without the placeholder gate blocking on legitimate `[YYYY-MM-DD]` / `lorem ipsum` blueprint content. Implements plan decisions D1–D4.

## 2. Numbered acceptance criteria

1. `validatePlaceholders('<root>/.spec/schema.md', content)` where content contains `[YYYY-MM-DD]` and `lorem ipsum` returns `allowed: true`.
2. `validatePlaceholders('<root>/.spec/workspaces/website/deliverables/x/schema.md', same content)` returns `allowed: false`.
3. `validatePlaceholders('<root>/.spec/config.md', same content)` returns `allowed: false`.
4. `preWriteValidation('.spec/schema.md', content)` returns `allowed: true` (end-to-end Write path; `.spec/schema.md` is orchestrator-owned and control-plane, so no other gate blocks it).
5. The existing spawned-hook test `spec-bash-write-unresolved` (write-lane-reachability.test.ts, the test asserting `spec-bash-write-unresolved` diagnostics on interpreter stdin forms) still passes unchanged.
6. `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/validation/validate-placeholders.ts` — `shouldEnforcePlaceholders` (~:133), `isTemplatePath` (~:124), `validatePlaceholders` (~:201)
- `.claude/hooks/infrastructure/paths.ts` — `normalizeRepoRelative` (:84)
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `matchesSpecPath` (:82), `isOrchestratorOwnedPath` (:288, exact `.spec/schema.md` at :292) — the pattern to copy
- `.claude/hooks/tests/write-lane-reachability.test.ts` — temp-root harness (:10-19), existing `require` block (:21-36), direct-validator test style
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`

## 4. Change list and needed interfaces

**`.claude/hooks/validation/validate-placeholders.ts`:**

- Add `import { normalizeRepoRelative } from '../infrastructure/paths';` (already exported; no import cycle — `infrastructure/paths.ts` imports only `frontmatter-utils`, `hook-logger`, `_shared/libraries/repo-paths`).
- In `shouldEnforcePlaceholders`, add one early return before the existing `.spec/` check:

```ts
export function shouldEnforcePlaceholders(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  // The derived blueprint schema is copied verbatim; its placeholders are intentional.
  if (normalizeRepoRelative(normalized) === '.spec/schema.md') return false;
  return normalized.includes('/.spec/') || normalized.startsWith('.spec/');
}
```

`normalizeRepoRelative` strips the repo root, the test spec root, leading slashes and `./`, so `<root>/.spec/schema.md`, `/.spec/schema.md`, `./.spec/schema.md`, `.spec/schema.md` all normalize to `.spec/schema.md`. A path outside the repo root keeps interior segments (`/other/repo/.spec/schema.md` → `other/repo/.spec/schema.md`), so the exemption cannot leak to foreign roots — that is what makes it root-scoped. Do NOT use `endsWith('/.spec/schema.md')` on the raw path: it would exempt any root's schema.md.

**`.claude/hooks/tests/write-lane-reachability.test.ts`:**

- Add `const { validatePlaceholders } = require('../validation/validate-placeholders') as typeof import('../validation/validate-placeholders');` beside the existing requires.
- Add one `test(...)` asserting criteria 1–4. `tempRoot` is already defined at module scope; build paths as `path.join(tempRoot, '.spec', 'schema.md')` etc. Content fixture: a string containing `[YYYY-MM-DD]` and `lorem ipsum`.

## 5. Do-not, reasons and exceptions

- Do NOT change `classify-spec-bash-mutation.ts`, `hooks/index.ts`, `validate-spec-path.ts`, or `admin-select-blueprint/SKILL.md` — design forecloses them; the Bash rule at :976 is intended.
- Do NOT widen the exemption to the whole control-plane family (`config.md`, `partner.yaml`, `shared/business`) — foreclosed by design; criterion 3 pins `config.md` still blocked.
- Do NOT use a bare suffix match (`endsWith('schema.md')` or `endsWith('/.spec/schema.md')` on the unnormalized path) — it exempts nested or foreign-root schema.md files, violating the root-scoped requirement.
- Do NOT weaken or edit the existing `spec-bash-write-unresolved` test.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: the exemption is exactly one file, matched exactly, at the repo root; everything else in `.spec/` keeps deliverable placeholder enforcement. Any conflict with these constraints is a mismatch return, not a scope change.

## 6. Ordered steps

1. Write the failing test first in `write-lane-reachability.test.ts` (criteria 1–4). Run it: criterion 1 and 4 must fail red (placeholder gate currently blocks), 2 and 3 pass.
2. Edit `validate-placeholders.ts` per section 4. Re-run: all four green.
3. Run the changed-test command (section 7).

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command (run from the worktree root):

```bash
: "d6e72a03015913ca91dd87ffcc5e7f7af1b064ac" && bun run hooks:parity && bun run contracts:verify
```

For the red/green loop you may run the single file directly: `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` (note the `./` prefix — without it bun treats the path as a name filter and runs zero tests green).

## 8. Done-when, evidence and report

All six acceptance criteria hold with pasted command output. Evidence required: the red run before the source edit (criteria 1/4 failing), the green run after, and the changed-test command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

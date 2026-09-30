# Brief U4: schema, frontmatter cross-check, blueprint binding (crit 1, 9)

## 1. Goal

Implement plan D8 and D14: `blueprint.schema.yaml` gains optional `bindings` and `project_binding`, `validate-yaml-frontmatter.ts` refuses a `project_binding` that names an undeclared binding, and `advertising-landing-page.md` declares the `offer_slug` binding and documents later-offer entry. Covers acceptance criteria 1 and 9.

## 2. Numbered acceptance criteria

1. Schema defines optional `bindings` (array) and optional `project_binding` (string) with no version bump; all existing blueprints still validate.
2. A fixture blueprint whose `project_binding` names an undeclared key fails `validateYamlFrontmatter` with a message naming the offending key; `project_binding` without `bindings` also fails.
3. `advertising-landing-page.md` frontmatter declares `bindings: [offer_slug]` and `project_binding: offer_slug`, and its body has a `### Later offer` paragraph in the Workflow Diagram section naming `/admin-select-blueprint advertising-landing-page` with a new `offer_slug`, running `enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.
4. New tests in `validate-yaml-frontmatter.test.ts` prove AC2 (red before the validator change, green after) and that the bound advertising frontmatter passes; `bun run hooks:typecheck` and the section 7 command pass.

## 3. Read-first list

- `.claude/schemas/blueprint.schema.yaml` (full file; note `extension_points` optional-array shape).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`: the `parallel-with` cross-item check is the pattern to copy for the post-check; note the generic array validator assumes object items, so the schema must NOT set `item_fields` on `bindings`.
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`: inline blueprint-content cases are the test pattern to copy.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` frontmatter plus its `## Workflow Diagram` section.
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: none. Paths this unit owns: `.claude/schemas/blueprint.schema.yaml`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. Shared test resource: none.

Validator post-check shape (gated on `schemaFile === 'blueprint.schema.yaml'`, after the field loop):

```ts
const projectBinding = frontmatter.project_binding;
if (typeof projectBinding === 'string') {
  const bindings = frontmatter.bindings;
  if (!Array.isArray(bindings) || !bindings.includes(projectBinding)) {
    errors.push(`project_binding: "${projectBinding}" must name a declared binding`);
  }
}
```

Non-string `project_binding` is already caught by the `type: string` rule; do not duplicate it.

## 5. Do-not, reasons and exceptions

- Do not bump the schema version: additive optional fields need no bump (browser-packs precedent), and a bump would flip every existing blueprint into compatibility mode. Exception: none.
- Do not put `item_fields` on `bindings`: the generic item validator indexes `item[field]` assuming objects, which misfires on string items. Exception: none.
- Do not touch resolver, checkpoint, receipt, or replay-test files: other units own them. Exception: none.
- Do not touch `.claude/hooks/checksums.json`: A regenerates it last. Exception: none.
- Do not reword unrelated blueprint body text: the diff stays frontmatter plus one paragraph. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: no version bump, no `item_fields`, no foreign files, no checksums, no extra prose without a revised brief.

## 6. Ordered steps

1. `validate-yaml-frontmatter.test.ts` (AC2, AC4): write the failing tests first (undeclared key refuses, missing `bindings` refuses, bound advertising frontmatter passes) and show red.
2. `blueprint.schema.yaml` (AC1): add the two optional fields.
3. `validate-yaml-frontmatter.ts` (AC2): add the gated post-check; show the new tests green.
4. `advertising-landing-page.md` (AC3): frontmatter plus `### Later offer` paragraph; confirm the full file still validates.
5. Run `bun run hooks:typecheck`, the targeted test file with `bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, and the section 7 command.
6. Commit only the four owned files.

Advisory size: 4 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted red/green and command output. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

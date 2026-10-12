# Sub-brief U2: `approval_required` phase field declaration path

Worktree: `/home/ivan/.akrogon/worktrees/framework/skip-advances-phase-u2`

## 1. Goal

A blueprint phase field `approval_required` marks a checkpoint as approval-only: parsed onto `ParsedPhase`, declared in both schemas, marked on `backlink-review`, and enforced at frontmatter validation so an unknown or misspelled phase key fails instead of being silently dropped. Plan decisions D4, D5.

## 2. Numbered acceptance criteria

1. `ParsedPhase` gains `approval_required?: boolean`; `normalizePhase` sets `approval_required: phase.approval_required === true`. Baseline blueprint phases and extension-inserted phases both go through `normalizePhase`, so the field parses in both.
2. `.claude/schemas/blueprint.schema.yaml` `phases.item_fields` gains `approval_required` (`type: boolean`, `required: false`, one-line description); `.claude/schemas/extension.schema.yaml` `phases.item_fields` gains the same. Both files' top-level `version` bump 1.0.1 → 1.0.2 (`test:schema-version-bumps` requires it).
3. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` phase `backlink-review` carries `approval_required: true`.
4. `.claude/hooks/validation/validate-yaml-frontmatter.ts`: inside the `rules.type === 'array' && rules.item_fields` loop, when the array field name is `phases`, any item key not declared in `itemFields` pushes an error `phases[<i>].<key>: unknown phase field`. No other array/field gets the check. Misspelled keys like `approval_reqired` then error at write validation instead of being dropped by `normalizePhase`.

## 3. Read-first list

- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` (~47), `normalizePhase` (~271), `composeEffectivePhases` (~432, extension phases reuse `normalizePhase`).
- `.claude/schemas/blueprint.schema.yaml` — `phases.item_fields` (~38–90) for field shape.
- `.claude/schemas/extension.schema.yaml` — `phases.item_fields` (~42–60).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — the item_fields loop (~301–365); the unknown-key check belongs next to the per-field type checks.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — `backlink-review` phase block (~26).
- `.claude/hooks/tests/checkpoint-skip.test.ts` — test `approval_required parses from the real blueprint frontmatter` reads `review.approval_required === true` via `parseBlueprintPhases('seo/backlink-portfolio-audit')` (read, never edit).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/extension.schema.yaml`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

Interface produced:
```ts
// ParsedPhase: approval_required?: boolean   // true when blueprint marks the phase approval-only
```

Prerequisites: none. Shared test resource: `checkpoint-skip.test.ts` is verified by unit U1's changed tests too; run only your section-7 commands.

## 5. Do-not, reasons and exceptions

- Do not write or edit any `*.test.ts` or fixture: leaf tests are already committed and workers write no tests. A validator-behavior test that turns red because it relied on unknown phase keys is a mismatch returned to A with the test name. Exception: none.
- Do not touch `hook-state-checkpoint.ts`, `userprompt-controls.ts` or checkpoint-gate code: unit U1 owns the SKIP mechanism; your field is read there through `gatedPhase.approval_required`. Exception: a revised brief.
- Do not apply the unknown-key check to arrays other than `phases`: bindings and other arrays carry non-object items that the check would misjudge, and the design scopes it to blueprint phase fields. Exception: a revised brief.
- Do not reject extension phases missing the field: it is optional everywhere; only `backlink-review` is marked in this leaf. Exception: none.
- Return a mismatch (conflicting requirement + evidence + smallest brief correction) instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `phase-actor.ts`: field + normalize. Criterion 1.
2. Both schemas: `approval_required` item_field + version bump. Criterion 2.
3. `backlink-portfolio-audit.md`: mark `backlink-review`. Criterion 3.
4. `validate-yaml-frontmatter.ts`: unknown-phase-key error inside the item_fields loop, gated on the field being `phases`. Criterion 4.
5. Quick self-check (no test file written): `bun -e` a `parseBlueprintPhases('backlink-portfolio-audit')`/`seo/backlink-portfolio-audit` call printing `approval_required` for `backlink-review`, and a `validateYamlFrontmatter` call on a snippet with `approval_reqired: true` printing the error. Criteria 1, 4.
6. Run section 7 commands.

Advisory size: 5 files, under 25 turns.

## 7. Commands

```sh
cd /home/ivan/.akrogon/worktrees/framework/skip-advances-phase-u2
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3 bun run test:changed
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Criteria 1–4 hold; `parseBlueprintPhases` shows the mark on `backlink-review`; unknown phase keys error in the validator; typecheck clean; changed tests pass or their red is reported as a mismatch. Commit only your owned files in one commit, message `feat(skip-advances-phase): approval_required phase field` (or similar), and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

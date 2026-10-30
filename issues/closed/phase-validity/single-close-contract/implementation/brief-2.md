# Unit 2 brief: drop parallelizable from the two render-verify phases; schema note + version bump

## 1. Goal

Implement plan decisions D4 and D7: `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md` declares `repairs_with: dev-assemble-batch` without `parallelizable`, matching `local-business-website.md`; `blueprint.schema.yaml` records the mutual exclusion and bumps its version.

## 2. Acceptance criteria

1. In `.claude/workspaces/website/blueprints/national-brand-website.md` and `.claude/workspaces/website/blueprints/ecommerce-website.md`, the `development-render-verify` phase block no longer contains `parallelizable: true` and still contains `repairs_with: dev-assemble-batch`. Byte-for-byte diff: exactly one line removed per file — no other phase's flags change, no prose changes (both files' prose never calls that phase parallelizable; verify by grep before editing).
2. `.claude/schemas/blueprint.schema.yaml`: the `parallelizable` field description gains a sentence stating a phase declaring `parallelizable` must not also declare `repairs_with` (composition refuses it); the `repairs_with` description gains the matching sentence; top-level `version` changes `1.0.2` → `1.0.3`. No other schema content changes.
3. `bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` passes in full — the committed test `every shipped blueprint resolves its effective phases and no phase declares parallelizable with repairs_with` is red before your change and must be green after.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/national-brand-website.md` — the `development-render-verify` block around line 196 (`parallelizable: true` at ~line 200).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same block around line 196.
- `.claude/workspaces/website/blueprints/local-business-website.md` — the reference shape at ~line 207 (no `parallelizable` on that phase).
- `.claude/schemas/blueprint.schema.yaml` — `parallelizable` at ~line 54, `repairs_with` at ~line 70, `version` at line 2.
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — the committed red sweep test.
- `ponytail.md` in this skill folder — smallest diff wins.

## 4. Change list and needed interfaces

- `national-brand-website.md`: delete the single `parallelizable: true` line inside the `development-render-verify` block only. That phase's block sits between `development-forms-declaration` and `seo-validation`; the earlier `development-page-assembly` phase keeps its `parallelizable: true` — do not touch it.
- `ecommerce-website.md`: identical single-line deletion inside its `development-render-verify` block.
- `blueprint.schema.yaml`: description text additions plus `version: "1.0.3"`. The version bump is required by the schema-producer gate, which refuses changed schema bytes at an unchanged version.
- Files this unit owns: the three named files only. No test files. Nothing else.
- Prerequisite: none. Parallel unit u1 edits `phase-actor.ts`; your targeted test (`blueprint-checkpoint-cadence.test.ts`) is already fully green after your own edits because `parseAllSelectablePhases` resolves dual blueprints on this base — the compose refusal lands with u1 on the lane later.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is red because its expectation is wrong returns as a mismatch with evidence.
- Do not touch `local-business-website.md` — it is already correct and serves as the reference.
- Do not reformat, reorder, or edit any other line in the blueprints or schema; the diff must be surgical. If you find prose asserting the phase is parallelizable (grep should show none), return a mismatch naming it.
- Do not bump the blueprint files' `version` frontmatter field if one exists inside the `.md` files — the schema version is the only version this unit changes. If a blueprint md carries its own version and you are unsure, return a mismatch instead of guessing.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into the worktree and install deps once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Run `bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` and confirm the new sweep test is red with both `development-render-verify` violations listed.
3. Grep each blueprint for `parallelizable` near `render` to confirm no prose depends on the flag, then delete the two lines.
4. Edit `blueprint.schema.yaml` descriptions and version.
5. Rerun the same test file; expect 9/9 green.
6. Commit on the detached HEAD with a message like `fix(blueprints): development-render-verify keeps repairs_with only; schema records the exclusion`.
Advisory size: 3 files, under 12 turns.

## 7. Commands

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Targeted commands:

```sh
akrogon run-check --name u2-tests -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts
akrogon run-check --name u2-diff -- git diff HEAD -- .claude/workspaces/website/blueprints/ .claude/schemas/blueprint.schema.yaml
```

Run no other suite; A runs criterion proofs, the schema-producer gate and `checks` separately.

## 8. Done-when, evidence and report

Cadence test green (9 pass, 0 fail), diff shows exactly one removed line per blueprint plus schema text+version changes, commit ID, `check` lines cited.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

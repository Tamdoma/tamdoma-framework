# Brief 5 — U5: `landing_copy_path` producer declaration (wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u5 (detached at leaf HEAD)

## 1. Goal

Plan D3: `write-draft-landing-copy` declares `landing_copy_path` so drafts bind it from the artifact walk (done-criterion 1's producer half). Without this, `landing_copy_path` cannot resolve even though the contract requires it.

## 2. Acceptance criteria

- `.claude/skills/write-draft-landing-copy/SKILL.md` `produces:` gains `landing_copy_path` whose `pattern` is the real deliverable dir (`/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/`) with the right `format` (match `design_system_path`'s declaration shape in `design-create-design-system`'s produces).
- `.claude/workflow/skill-dependencies.yaml` regenerated via the repo's generator so `landing_copy_path` exists as a key with producer `write-draft-landing-copy`; the existing `note`, `prerequisite: wireframes_path`, `fallback_option` are preserved if the generator carries them (the generator is source of truth — do not hand-edit entries it regenerates).
- `bun test ./.claude/hooks/tests/landing-composition.test.ts` — the `composition-maps-prep`/`composition-maps-finalize` draft tests (criterion 1) resolve `landing_copy_path` → `/.spec/workspaces/<WS>/deliverables/writing/landing-page-copy/<project>/`. If the phase names are still missing on your HEAD (U4 lands in parallel), the drafts stay red on phase resolution — that is A's later concern; your job ends when the producer declaration regenerates correctly.
- `bun test ./.claude/hooks/tests/dependency-graph.test.ts` (or the test file that covers `skill-dependencies.yaml` generation — find it via `fffind skill-dependencies`) stays green.

## 3. Read-first

- `.claude/skills/write-draft-landing-copy/SKILL.md` `produces:` frontmatter.
- `.claude/skills/design-create-design-system/SKILL.md` `produces: design_system_path` — declaration-shape precedent (pattern + format).
- `.claude/workflow/skill-dependencies.yaml` — current `landing_copy_path` entry (its `inputs:` already list write-draft-landing-copy's phase).
- The generator: search for `generate:deps` in `package.json` and run it (`bun run generate:deps`).
- `ponytail.md` at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md.

## 4. Change list and interfaces

Owns: `.claude/skills/write-draft-landing-copy/SKILL.md`, `.claude/workflow/skill-dependencies.yaml` (generated).

- `produces` entry shape (match an existing sibling): `landing_copy_path: {pattern: '/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/', format: 'directory'}` — verify `format`'s accepted values in the generator or a sibling (`design_system_path` uses `file`; if landing copy needs `directory` and the schema supports it, use it; if the schema only accepts `file`, return a mismatch).
- The `prerequisite: wireframes_path` on the regenerated entry is ignored by `resolveDependencyEntry` (dependency keys only) — leave it; producer-walk-check owns it.

## 5. Do-not

- Do not hand-edit `skill-dependencies.yaml` where the generator can emit the change.
- Do not touch contracts, blueprint, or tests.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Add the `produces` entry (AC1).
2. Regenerate `skill-dependencies.yaml`; diff it (AC2).
3. Targeted tests (section 7).

Advisory: 2 files, under 10 turns.

## 7. Commands

- `bun run generate:deps` (or the script name `package.json` actually declares).
- `bun test ./.claude/hooks/tests/landing-composition.test.ts` — record whether `landing_copy_path` binds; criterion-1 failures on missing phases are U4's, not yours.
- `bun test` on the file(s) covering dependency-graph generation (locate by name; e.g. `dependency-graph*.test.ts`).

## 8. Done-when / report

Producer declared, deps regenerated, producer tests green. Commit both files with a `feat(landing-composition):`-style message.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

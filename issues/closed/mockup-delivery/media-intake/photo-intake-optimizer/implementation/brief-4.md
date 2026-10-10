# Brief-4: U4 consumers (wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/photo-intake-optimizer-u4`
Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/media-intake/photo-intake-optimizer/plan.md`

## 1. Goal

Switch `media_path` consumers to the managed tree and README "Best For" mappings
to map resolution. Binding decision: D12. Proves C8.

## 2. Numbered acceptance criteria

- AC1: all four consumer docs point photo reads at the managed tree
  (`.spec/shared/business/media/web/photos/`) and name `photo-map.json` as the
  resolution path; no doc still teaches globbing originals as the photo source.
- AC2: the D12 resolution rule (source basename lookup in map entries, then the
  entry's `output_path`) is stated in the two README-reading docs
  (page-planner, whole-skill-default).
- AC3: the test asserts fixed literal paths only (managed-tree path and map path
  present; originals-glob instruction absent by the literal originals path), never
  prose wording, per the discovery-prose-assertions lesson.
- AC4: one deliberate break (e.g. point one doc back at originals) turns the test
  red, then revert; no mutation score.

## 3. Read-first list

- Leaf `plan.md` decision D12.
- U1's landed `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (path
  constants; the literals asserted come from there).
- The four consumer docs as they stand (see section 4).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`.
- `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md`.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`.
- `.claude/hooks/tests/photo-intake-resolve.test.ts` (new).

When a doc example legitimately shows the originals path as the intake location
(as opposed to the consumption source), keep it and scope the AC3 absence check
to consumption instructions so the test does not false-positive on intake prose.

Chunks landing first: U1 (path constants). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the optimizer, validator, checkpoint, gate, blueprints, or spine:
  sibling units own those paths. Exception: none.
- Do not change any consumption logic beyond the source switch: minimal doc diff.
  Exception: return a mismatch with evidence instead.
- Do not assert prose wording: wording checks couple tests to editing and rot.
  Exception: none (fixed literal paths only).
- Restated: stay inside the five owned paths because parallel units share the lane;
  return a mismatch with evidence rather than changing scope; only a revised brief
  from A authorizes such a change.

## 6. Ordered steps

1. Test file: write AC1-AC3 path assertions first, watch them fail on current docs.
2. Edit the four docs (AC1-AC2 green).
3. Deliberate-break check (AC4), then revert.
4. Run the section 7 command.

Advisory size: about 5 files, under 16 turns.

## 7. Commands

Run from the worktree root only:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus targeted proof during development:
`bun test --isolate ./.claude/hooks/tests/photo-intake-resolve.test.ts`.
A runs full criterion proof and every `checks` command separately; do not run them.

## 8. Done-when, evidence and report

Done when AC1-AC4 pass and the section 7 command is green. Commit only the owned
paths. New test file needs no cited source and no trailer. Return the commit ID
with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief U1: remove `handoff` input declarations — technical SEO + meta-create-skill

Worktree: /home/ivan/.akrogon/worktrees/framework/audit-phase-inputs-u1

## 1. Goal

Remove the invocation-envelope `handoff` input declaration from five phase subroutines (plan D1): technical SEO's four `phases/whole-skill-*` files and meta-create-skill's `phases/whole-skill-default.md`. The validator reads `inputs[input.key]`, so a declared `handoff` input can never be satisfied; removing it makes the phases dispatchable.

## 2. Acceptance criteria

1. `grep -nE 'key: *"?handoff"? *$'` over the five files returns zero hits.
2. Each file keeps every other `inputs` content byte-identical: `optional` sections, `variants`, and remaining `required` entries unchanged. Where `handoff` was the sole `required` entry the block becomes `required:` followed by an empty list (write `required: []`).
3. The `inputs:` frontmatter block itself is never deleted — absent `inputs` makes `loadSubroutineInputs` return null and the validator substitutes the whole skill manifest.
4. No body text is edited (plan D6: only backlink files carry `| handoff |` input tables).

## 3. Read-first

- The five owned files (below), frontmatter only.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff.
- `/home/ivan/.akrogon/worktrees/framework/audit-phase-inputs-u1/.claude/hooks/infrastructure/subroutine-registry.ts:168` — why the `inputs:` block stays.

## 4. Change list

Owned paths:
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`

Change: delete exactly the `required:` list item `- key: handoff` plus its `type:`/`description:` continuation lines. Examples of the result:

- setup/crawl/meta-create-skill: `inputs:\n  required: []` (for crawl/meta, `inputs` then has only `required`; setup keeps its `optional:` target_url entry).
- planning: `required:` keeps the `scope` entry, variant block untouched.
- validation: `required: []`, `optional:` keeps `prior_meta_mapping` and `dist_root`.

No prerequisites inside the wave; no shared test resources.

## 5. Do-not

- Do not delete the `inputs:` key or leave `required:` dangling with no list (write `required: []`) — absent `inputs` flips manifest resolution to the skill manifest, which is a silent contract change.
- Do not touch `outputs`, `outputs_written`, `context_loading`, or any body line mentioning `handoff` (e.g. `handoff.outputs.log_path` reads are envelope reads and stay).
- Do not write, edit, or delete any test file; the planned admission tests are A's.
- A test that is red on your head is expected — return a mismatch only if it fails for a reason other than `Missing required input: handoff` persisting.

Restated: scope is frontmatter `key: handoff` list-item deletion only; everything else returns to A as a mismatch.

## 6. Ordered steps

1. For each of the five files: read the frontmatter, remove the `handoff` list item, keep indentation style. (5 files)
2. `grep -nE 'key: *"?handoff"? *$' <the five files>` → empty output.
3. `git diff` sanity: each file's diff touches only the removed list item.

Advisory size: 5 files, under 25 turns.

## 7. Commands

Run after editing:

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=23cd3d8c949af473e4149891b251131ce530754b`. Both parity and contracts must exit 0 on your worktree.

## 8. Done-when, evidence and report

All five files edited, greps clean, changed-test command green, single commit on the worktree's detached HEAD. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>

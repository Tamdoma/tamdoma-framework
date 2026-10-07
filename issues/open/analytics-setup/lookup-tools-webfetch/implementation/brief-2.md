# Brief 2 — Tool declarations (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lookup-tools-webfetch-u2`

## 1. Goal

Every agent doing documentation lookups declares `WebSearch` and `WebFetch` in its tool surface. Plan decision D4. Proves done-criterion 2.

## 2. Acceptance criteria

- AC1: `arch-create-analytics-config/SKILL.md` `tools:` (:15) and `allowed-tools:` (:20) include `WebSearch` and `WebFetch`.
- AC2: `dev-build-astro/SKILL.md` `tools:` (:9) and `allowed-tools:` (:244) include both.
- AC3: `dev-cf-workers-deploy/SKILL.md` `allowed-tools:` (:12) includes both.
- AC4: `dev-assemble-batch/SKILL.md` `allowed-tools:` (:9) includes both (frontmatter only — another worker owns this file's body).
- AC5: `meta-batch-slot-1/SKILL.md` … `meta-batch-slot-10/SKILL.md` `allowed-tools:` (:9) each include both.
- AC6: `.claude/skills/_shared/scripts/make-batch-slots.sh` generated `allowed-tools:` line (:24) includes both, so future generated slots declare them.
- AC7: `.claude/skills/_template/SKILL.md` batch allowed-tools comment (:139-141) gains a lookup clause teaching WebSearch/WebFetch.
- AC8: `bun run contracts:verify` and `bun run hooks:parity` stay green; frontmatter still parses.

## 3. Read-first

- `.claude/skills/arch-create-analytics-config/SKILL.md` :10-25 (existing `tools:`/`allowed-tools:` pair)
- `.claude/skills/arch-create-wireframe/SKILL.md` :9-16 — the existing pattern to copy: `tools: Read, Write, Glob, Grep, Bash, WebSearch` / `allowed-tools: [..., WebSearch]`
- `.claude/skills/_shared/scripts/make-batch-slots.sh` (whole file)
- `.claude/skills/_template/SKILL.md` :130-150
- `.claude/schemas/skill.schema.yaml` — confirm `tools:`/`allowed-tools:` field names
- This skill folder's `ponytail.md`

## 4. Change list and interfaces

Owned paths (no other worker touches these):

- `.claude/skills/arch-create-analytics-config/SKILL.md` — append `, WebSearch, WebFetch` to `tools:` (:15) and `allowed-tools:` (:20).
- `.claude/skills/dev-build-astro/SKILL.md` — same on `tools:` (:9) and `allowed-tools:` (:244).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `allowed-tools:` (:12).
- `.claude/skills/dev-assemble-batch/SKILL.md` — `allowed-tools:` (:9) only; do not edit anything else in this file.
- `.claude/skills/meta-batch-slot-1..10/SKILL.md` — `allowed-tools:` (:9) each.
- `.claude/skills/_shared/scripts/make-batch-slots.sh` — the `allowed-tools: [Read, Write, Bash]` heredoc line (:24).
- `.claude/skills/_template/SKILL.md` — extend the batch allowed-tools comment (:139-141) with a third line: batch workers that do documentation lookups add `WebSearch, WebFetch` (choose wording consistent with the file's existing comment style).

Ordering inside lists: append at the end, matching the `arch-create-wireframe` precedent (`WebSearch` before `WebFetch`).

## 5. Do-not

- Do not edit the body of `dev-assemble-batch/SKILL.md` (below the closing `---`) — owned by another unit.
- Do not regenerate meta-batch-slot files by running `make-batch-slots.sh` — edit the ten SKILL.md files and the generator line directly; running the generator could rewrite more than this diff.
- Do not add tools to skills beyond the list — scope is the named surfaces only.
- Do not touch `orchestrator/parallel.md` — another unit owns it.
- Conflicting requirement → return a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. Edit the four non-slot skills' frontmatter (AC1-AC4).
2. Edit the ten slot SKILL.md files (AC5).
3. Edit `make-batch-slots.sh` :24 (AC6) and `_template/SKILL.md` comment (AC7).
4. Run the changed-test command below; confirm green (AC8).
5. Sanity grep: `grep -l "WebFetch" .claude/skills/*/SKILL.md .claude/skills/_shared/scripts/make-batch-slots.sh` covers every expected file.

Advisory size: ~15 files, under ~40 turns.

## 7. Commands

Changed-test command (run inside your worktree):

```bash
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when / report

All ACs green, diff confined to owned paths, one commit. Report commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

No existing test/fixture files are touched, so no `Test-Change:` trailer is expected; if you do modify one, add the trailer per file.

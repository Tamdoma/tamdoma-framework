# Implementation brief: template-write-procedure

## 1. Goal

Rewrite the spec-template copy instructions in `.claude/skills/admin-project-init/SKILL.md` so a worker Reads each template and Writes identical content (never a shell copy), and add a `cmp` verification step that halts on any difference. Plan decisions D1-D6; limitation L1 stands.

## 2. Acceptance criteria

1. `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` shows no instruction to copy with a shell command.
2. The skill contains a Read-then-Write step per template file and a comparison step that halts on any difference.
3. Dry run on a temporary project directory following the skill text produces files identical to the templates (`cmp` exits 0 for each).
4. `bun run skills:scan` exits 0.

## 3. Read-first list

- `issues/open/workspace-bootstrap-writes/template-write-procedure/plan.md` (decisions D1-D6)
- `.claude/skills/admin-project-init/SKILL.md` — owned surface; Step 2 bullets at lines 58-60 are the rewrite target
- `.claude/workflow/.spec-template/config.md`, `orchestrator/state.md`, `patches/.gitkeep` — the three template sources (`.gitkeep` is 0 bytes)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` lines 71, 940-953 — `cp`/`mv`/`tee` into a schema-bound `.spec/` path is blocked; `cmp` is not a mutation command
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` lines 76-104 — `state.md` and `config.md` destinations are schema-bound
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-project-init/SKILL.md`.

- Replace the three "copy it byte-for-byte from …" bullets in Step 2 with per-file instructions: Read the template file, then Write the identical content to the destination. Keep "If present, preserve it" and the never-overwrite rule.
- Insert a new "Step 3: Verify Written Files" after Step 2: for each of the three files run `cmp <destination> <template>`; on any difference halt and report the differing path instead of the success summary.
- New wording must not contain `byte-for-byte` or `cp ` (criterion 1 greps both). Use "identical content" / "the same bytes".
- `.gitkeep` is empty; the instruction must still cover it (Read returns empty content, Write empty content, `cmp` confirms).

No new interfaces. Tools used: Read, Write, Bash (`cmp`, `mktemp`, `cp -r` for fixture setup only).

## 5. Do-not, reasons and exceptions

- Do not edit `classify-spec-bash-mutation.ts`, `validate-spec-path.ts`, or any hook — design forecloses widening the validator or adding a copy lane. Exception: none.
- Do not touch any other skill file — grep confirmed no other skill copies from `.spec-template`. Exception: none.
- Do not use `cp`, `mv`, `tee`, or redirection to create the `/.spec/` files in the skill text or the dry run — the hook blocks schema-bound copy destinations. Exception: `cp -r` to populate the temp fixture's `.claude/workflow/.spec-template/` is allowed (not a `.spec/` destination).
- Do not weaken or renumber the acceptance criteria. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: hook files and other skills are out of scope because the design forecloses them; shell copy into `.spec/` is forbidden because the hook blocks it; criteria are fixed. The only exception path is a revised brief from B.

## 6. Ordered steps

1. Edit `.claude/skills/admin-project-init/SKILL.md`: rewrite the three Step 2 bullets as Read-then-Write (criteria 1, 2).
2. Edit the same file: add Step 3 verify-with-`cmp`, halt on difference (criterion 2).
3. Run `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` and confirm no shell-copy instruction remains (criterion 1).
4. Dry run (criterion 3): `TMP=$(mktemp -d)`; create `<tmp>/CLAUDE.md`; `mkdir -p <tmp>/.claude/workflow && cp -r .claude/workflow/.spec-template <tmp>/.claude/workflow/`; then follow the skill text — Read each template under `<tmp>/.claude/workflow/.spec-template/`, Write identical content to `<tmp>/.spec/config.md`, `<tmp>/.spec/orchestrator/state.md`, `<tmp>/.spec/patches/.gitkeep`; run `cmp` per file, expect exit 0 each. Record the temp path and the three exit codes.
5. Run `bun run skills:scan` (criterion 4).

Advisory size: 1 file, under 8 turns.

## 7. Commands

Changed-test command (run as work lands):

```sh
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394`.

Also run the criterion commands in section 6 (grep, dry run with `cmp`, `bun run skills:scan`).

## 8. Done-when, evidence and report

All four criteria verified with pasted command output; the dry run records the temp path and three `cmp` exit codes as the end-to-end artifact.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

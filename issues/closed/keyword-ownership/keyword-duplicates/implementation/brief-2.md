# Brief 2: route text for the keyword duplicate check

## 1. Goal

Make every arch-create-ia route run the keyword duplicate check on the written IA and fix-and-rerun on refusal before reporting done. Plan decision D6. Leaf criterion 3.

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-create-ia/SKILL.md` gets one new section placed immediately before `### Return Format (CC2.x Uniform)`, titled like `### Keyword Duplicate Check (BLOCKING, every route)`. It states:
   - it runs on every route: `default`, `ecommerce`, `national-brand` and `targeted`, after the IA deliverable is written or edited;
   - the command, in the repo's script-call style: `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts" <ia_path>` where `<ia_path>` is the written IA file;
   - on a non-zero exit, each `KEYWORD_DUPLICATE` line names a shared phrase and the routes holding it; change the keyword in the IA so each URL keeps its own query (per `kit/contracts.md`), then run the check again; repeat until it exits 0;
   - do not return DONE until it exits 0.
   Keep it short (about 6-10 lines).
2. In SKILL.md `## Subroutine Execution Contract`, the sentence "When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing." gains a clause that the Keyword Duplicate Check is not skipped on any route. Minimal wording change.
3. `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` `## Domain Notes` gets one bullet: after editing the IA, run the same command on the edited IA; on a non-zero exit fix the named keyword and rerun until it exits 0, before returning.
4. `grep -n check-keyword-duplicates .claude/skills/arch-create-ia/SKILL.md .claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` shows both files.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-create-ia/SKILL.md` (routes in frontmatter lines 157-181, contract at line ~241, Return Format at ~335)
- `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`
- `.claude/skills/arch-create-ia/kit/contracts.md` lines 128-137 (keyword rules)
- Pattern for the script call: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:712`

## 4. Change list and needed interfaces

- Edit SKILL.md body (two places). Do not change frontmatter (routes, version, `_schema_version`).
- Edit apply-change.md Domain Notes (one bullet).

Interface consumed (built by brief 1 in parallel; do not wait for it): `bun .claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts <ia_path>`; exit 0 clean; exit 1 with stderr lines `KEYWORD_DUPLICATE "<phrase>" | <route> | <route>...`.

Owned paths: those two files. Shared test resource: none. Prerequisites: none. Wave 1 with brief 1.

## 5. Do-not, reasons and exceptions

- Do not edit process kits (`kit/process-*.md`), contracts.md or other subroutines. Reason: the design excludes process files from this leaf. Exception: none.
- Do not change SKILL.md frontmatter. Reason: routes are unchanged; version gates may trip. Exception: if the configured cheap check or `skills:scan` demands a version bump, return a mismatch with the output.
- Do not create the script or touch `.ts` files. Reason: brief 1 owns them. Exception: none.
- No tests to write. Reason: criterion 3 is route text, proven by diff review and grep.

Restated: no process kits or other subroutines (design exclusion), frontmatter untouched unless a check demands it (mismatch), no code (brief 1). Any scope change returns a mismatch to A; a revised brief from A is the only exception.

## 6. Ordered steps

1. Edit SKILL.md (criteria 1, 2).
2. Edit apply-change.md (criterion 3).
3. Run the section 7 commands.
4. Commit both files in one commit. Message: `docs(arch-create-ia): run the keyword duplicate check on every route before done`. Do NOT add any Co-Authored-By line.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `grep -n check-keyword-duplicates .claude/skills/arch-create-ia/SKILL.md .claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`
- `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` then `akrogon run-check --name u2-skills-scan -- bun run skills:scan` and `akrogon run-check --name u2-sections-scan -- bun run sections:scan`

## 8. Done-when, evidence and report

Grep shows both files; both scans exit 0 (cite `check <label>: <exit> <path>` lines). Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

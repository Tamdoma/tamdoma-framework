# Brief 4: apply true-row fixes for design-create-design-system

## 1. Goal

Commit every `true` row in `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/rows.md`, one commit per row (plan D5), and write `fixes.md` — the commit log the report needs.

## 2. Numbered acceptance criteria

1. Every `true` row gets exactly one `git commit` containing every occurrence of the losing side inside `.claude/skills/design-create-design-system/`, changed to state only the winning side. Message names the row (e.g. `fix(skill): design-system row 2 — drop Google Font mandate`); `k4-policy:` prefix for judge-picked rows, `k4-tie:` for count-rule ties (rows.md marks them).
2. Rows classed `look-alike`, `unsure` or `cross-boundary seed` change no file.
3. Never edit: the contrast tables in `libraries/wcag-contrast.md` (sibling leaf owns them — verify a proposed diff doesn't touch table rows; prose in that file is in scope only if a true row's losing side sits there), the skill `description:` frontmatter value, any file outside `.claude/skills/design-create-design-system/`.
4. Minimal replacement only: change the losing wording to the winning side's wording. No rewording beyond the replacement the row names.
5. If a true row's fix would change a test, fixture or byte-stable client text: stop, record both runs of the K4 two-direction proof (old test on new text fails; new test on old text fails) plus a count check (test/assertion/fixture counts do not shrink) in fixes.md, and only then commit. If the proof cannot be produced, leave the row unfixed and record it as blocked with the reason.
6. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/fixes.md`: per true row — id, winning side, every file:line changed, commit hash, commit message, prefix used; plus a list of rows skipped/blocked with reasons.
7. Worktree ends clean: all edits committed, `git status` empty.

## 3. Read-first list

- `implementation/rows.md` (final decisions), `implementation/scan.md` `## Candidates` (quotes), `implementation/judge.md` (picks) at the leaf path above
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/plan.md` decision D5
- The cited files in your worktree
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: every file under `.claude/skills/design-create-design-system/` except the D2 exclusions. Shared test resource: none. Prerequisite: `rows.md` (waves 1–3 done).

No new interfaces. Prose edits only.

## 5. Do-not, reasons and exceptions

- Do not bundle two rows into one commit — one commit per row is a done-criterion; exception: none.
- Do not fix a look-alike/unsure/cross-boundary row even if it looks wrong — the class is final; exception: none.
- Do not touch `libraries/wcag-contrast.md` contrast-table rows, the `description:` value, or files outside the skill — exclusions named in design; exception: none.
- Do not add tests for prose-only fixes — no vanity tests; exception: none.
- Do not write artifacts inside your worktree under `issues/` — leaf path only; exception: none.
- Return a mismatch with evidence instead of changing scope or a row's class; the exception is a revised brief.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Read `rows.md`; list the true rows and the losing side's every occurrence (`grep -rn` each losing phrase under the skill).
3. For each true row: edit all occurrences → `git add` → commit with the row-named message (and prefix). Repeat per row.
4. If a step hits the K4 proof requirement, follow criterion 5.
5. Write `fixes.md`; confirm `git status` clean.

Advisory size: ~4-6 commits, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — run after your last commit and paste results.

## 8. Done-when, evidence and report

Done when every true row is committed, no out-of-scope file changed, `fixes.md` exists. Report commit hashes per row and the changed-test output. Fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

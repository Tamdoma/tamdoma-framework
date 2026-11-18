# Sub-brief 1: drop key-inputs/key-outputs cells from 44 SKILL.md catalogs

## 1. Goal

Remove the `key inputs`, `key outputs` and `key inputs/outputs` columns from every `## Subroutines` catalog table in your owned files (plan decisions D1-D2, leaf criterion 1). Every other column and every row stays byte-identical except losing its key-cells.

## 2. Numbered acceptance criteria

1. In each owned file, the `## Subroutines` table header, separator and every data row lose exactly the key-inputs/key-outputs cells and nothing else.
2. Every `| `id` |` data row is preserved verbatim in the first cell — no row deleted, added, reordered or rewritten.
3. After your edits, `grep -niE "key inputs|key outputs|key_inputs|key_outputs" <file>` returns nothing for each owned file.

## 3. Read-first list

- `.claude/skills/test-verify/SKILL.md` (lines ~312-330: a standard 6-column catalog — copy this pattern)
- `.claude/skills/dev-create-pitch/SKILL.md` (:117-125: combined-column shape)
- `.claude/skills/dev-cf-workers-setup/SKILL.md` (:48-55: trailing `key outputs` shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (44 files, all under `.claude/skills/` in this worktree):

admin-emdash-fleet, admin-satellite-network-decommission, arch-create-analytics-config, arch-create-ia, arch-create-wireframe, arch-design-landing-wireframe, arch-discover-providers, arch-extract-competition-data, arch-research-keywords, cast-draft-changelog, cast-satellite-status-report, design-bootstrap-image-slots, design-create-components, design-create-compositions, design-create-design-system, design-create-mockup, design-satellite-homepage, dev-build-astro, dev-build-emdash, dev-build-redirects, dev-cf-domain-purchase, dev-cf-pages-deploy, dev-cf-workers-deploy, dev-cf-workers-setup, dev-create-pitch, dev-index-urls, dev-lens-connector, dev-render-satellite, meta-create-extension, meta-create-skill, test-audit-backlink-portfolio, test-audit-deliverable, test-audit-design-impeccable, test-audit-journey-strategy, test-audit-satellite-network, test-audit-technical-seo, test-verify, write-content, write-draft-landing-copy, write-network-link-plan, write-research-voc, write-review-copy, write-satellite-content, write-satellite-publish-cadence — each as `.claude/skills/<name>/SKILL.md`.

Three header shapes:

- Standard (41 files): `| id | purpose | use when | multi-fit | key inputs | key outputs |` → `| id | purpose | use when | multi-fit |`. Drop the last TWO cells of every `|`-row in the table (header, `|---|…` separator, data rows).
- Combined (dev-create-pitch, dev-index-urls): `| id | purpose | use when | key inputs/outputs | multi-subroutine fit |` → `| id | purpose | use when | multi-subroutine fit |`. Drop the FOURTH cell only.
- Trailing-only (dev-cf-workers-setup): `| id | purpose | use when | key outputs |` → `| id | purpose | use when |`. Drop the LAST cell only.

The table starts at the `| id |` header line after `## Subroutines` and ends at the first non-`|` line or blank line. Only edit lines inside that table. A data row is any line starting with `| `` ` `` (backtick id) — its first cell must survive unchanged.

Chunks that must land first: none. Shared test resource: none. Worker worktree created at lane HEAD `1e182f02d2`.

## 5. Do-not, reasons and exceptions

- Do not edit `meta-update-skill-subroutines/SKILL.md`, `_template/SKILL.md`, any `meta-create-skill/kit/*` or `subroutines/*` file, `.claude/skills/_shared/*`, `.claude/workflow/*` or `learnings/*` — other units own them; touching them collides with parallel commits.
- Do not touch any `.jsonl` file — recorded transcripts keep old catalog text by design.
- Do not reword, reorder or reflow any cell content — the leaf's C2 proof diffs every catalog id base-vs-head and flags any extra change.
- Do not run `git stash` — all worktrees share one stash. To set work aside, commit WIP then `git reset --soft 1e182f02d2` and make your single returned commit.
- Do not write or edit tests — a wrong or red planned check returns a mismatch to A.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

Restated: edit only your 44 listed SKILL.md files, only inside their `## Subroutines` tables, only removing the key cells.

## 6. Ordered steps

1. For each of the 41 standard files, drop the last two cells of every table row in the `## Subroutines` table (criterion 1). A safe recipe: within the table range only, apply `sed 's/|[[:space:]][^|]*|[[:space:]][^|]*|[[:space:]]*$/|/'` to lines starting with `|` — verify per file that header and separator also became 4 cells.
2. For dev-create-pitch and dev-index-urls, drop the fourth cell of every table row (header, separator, data).
3. For dev-cf-workers-setup, drop the last cell of every table row.
4. Run the section-7 checks; fix any file they flag.

Advisory size: 44 files, ~10 turns — most edits are one mechanical sed per file plus spot verification.

## 7. Commands

Run inside this worktree:

- `akrogon run-check --name u1-grep -- sh -c '! grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude/skills/*/SKILL.md'` (note: `meta-update-skill-subroutines` is not yours — scope this to your 44 files, e.g. grep -l list minus that file; simplest is `grep -rniE ... <your 44 paths>` returning nothing).
- `akrogon run-check --name u1-idrows -- sh -c 'for f in .claude/skills/admin-emdash-fleet/SKILL.md .claude/skills/test-verify/SKILL.md .claude/skills/dev-create-pitch/SKILL.md .claude/skills/dev-index-urls/SKILL.md .claude/skills/dev-cf-workers-setup/SKILL.md .claude/skills/meta-create-skill/SKILL.md; do awk -v f="$f" "/^## Subroutines/{t=1;next} /^## /{t=0} t&&/^\\| \`/{print f\": \"\$0}" "$f"; done'` and eyeball that first cells are intact backticked ids.
- `bun run skills:scan` and report the Summary line (shape findings are report-only; exit 0 expected — a new catalog finding on a file you touched means a broken table).

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 44 files edited, grep clean on your files, id cells intact, one commit on your worktree HEAD containing only these 44 files. Commit message like `docs(catalog-columns): drop key-inputs/key-outputs catalog cells from 44 skill catalogs`. No Test-Change trailer needed (no test files touched).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

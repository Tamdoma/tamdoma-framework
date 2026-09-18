# Brief 1: handoff-skill SKILL.md sweep

## 1. Goal

Rewrite the 58 handoff-kind SKILL.md files to the single-inject-line contract and add `argument-kind: handoff` frontmatter (plan D4). Mechanical, scriptable sweep.

## 2. Numbered acceptance criteria

1. Each of the 58 listed files contains exactly one line starting with `!`, and that line is:
   `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill-name> "$ARGUMENTS"` ``
   where `<skill-name>` is the file's `name:` frontmatter value.
2. Each file's frontmatter contains `argument-kind: handoff`.
3. Zero occurrences of `ARGUMENTS#/` remain under `.claude/skills/` after this unit and brief-2 land; for this unit, zero remain in the 58 files.
4. No `|| true` and no `cat "$(git rev-parse` line remains in the 58 files.
5. No other content changes: frontmatter gains one line, the two `!` lines become one, nothing else.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/argument-kind/argument-kind-frontmatter/plan.md` (D4, N6)
- `.claude/skills/arch-create-ia/SKILL.md` — canonical handoff-skill shape (two `!` lines at :183 area, `argument-hint` present).
- `.claude/skills/admin-create-resume-state/SKILL.md` — handoff skill with no `argument-hint`.
- `.claude/skills/_shared/test-fork-probe/SKILL.md` — do NOT touch; belongs to brief-2.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

The 58 files (all under `.claude/skills/<name>/SKILL.md`):

admin-apply-framework-update, admin-bootstrap-operator-ds, admin-create-resume-state, admin-design-mini-blueprint, admin-satellite-network-decommission, arch-create-analytics-config, arch-create-ia, arch-create-wireframe, arch-define-entity, arch-design-landing-wireframe, arch-differentiate-satellite-anatomy, arch-discover-page-schema, arch-template-build-batch, cast-draft-changelog, cast-satellite-status-report, design-bootstrap-image-slots, design-compose-batch, design-create-components, design-create-compositions, design-create-design-system, design-create-mockup, design-pick-from-pool, design-shape-extraction-batch, design-variant-batch, dev-anonymize-dom, dev-assemble-batch, dev-build-astro, dev-build-redirects, dev-cf-domain-purchase, dev-cf-pages-deploy, dev-cf-workers-deploy, dev-cf-workers-setup, dev-create-pitch, dev-extract-batch, dev-index-urls, dev-lens-connector, meta-create-blueprint, meta-create-extension, meta-create-skill, meta-update-skill-subroutines, test-audit-backlink-portfolio, test-audit-deliverable, test-audit-design-impeccable, test-audit-journey-strategy, test-audit-satellite-network, test-audit-technical-seo, test-check-batch, test-content-quality, test-meta-tag-batch, test-schema-batch, test-verify, write-batch, write-content, write-draft-landing-copy, write-draft-pitch-copy, write-network-link-plan, write-satellite-content, write-satellite-publish-cadence.

Per file:

1. Frontmatter: insert `argument-kind: handoff` on its own line. Placement: immediately after the `argument-hint:` line when present, else after the `allowed-tools:` line when present, else as the last frontmatter line before the closing `---`.
2. Body: replace the two `!` lines (the `cat` line and the `inject-context` line, which sit on consecutive odd lines separated by blank lines) with the single inject line from criterion 1, keeping the surrounding blank-line layout (one `!` line, then blank lines, then `# <title>`).

Write a small script (bun or python) to do this; verify with grep; delete the script before finishing (plan N6).

## 5. Do-not, reasons and exceptions

- Do not touch the 21 positional skills, `_template/SKILL.md`, `_shared/test-fork-probe/SKILL.md`, or any `_shared/libraries/` SKILL.md — other units own them; touching them double-applies the transform.
- Do not change any other frontmatter key or body text — the sweep is mechanical; extra edits break the minimal-diff contract.
- Do not edit hook code, tests, or docs — later units own them.
- Do not leave helper scripts in the tree — iteration tooling is deleted before commit (N6).
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: only the 58 files, only the two mechanical changes, no helper scripts left behind; conflicts come back as a mismatch, not a scope change.

## 6. Ordered steps

1. Write the sweep script; dry-run it printing the per-file diff summary (files changed, `!` count before/after).
2. Apply to all 58 files.
3. Verify: `grep -c '^!' .claude/skills/<each>/SKILL.md` = 1 for all 58; `grep -l 'ARGUMENTS#/'` over the 58 = empty; `grep -L 'argument-kind: handoff'` over the 58 = empty; `grep -l '|| true'` over the 58 = empty.
4. `git diff --stat` sanity: 58 files, ~2 insertions/2 deletions each.
5. Delete the script.
6. Run the commands in section 7.

Advisory size: ~58 files, under 30 turns (script + verification, not 58 manual edits).

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/argument-kind-frontmatter
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All 58 files transformed, grep gates green, parity and contracts green, script deleted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

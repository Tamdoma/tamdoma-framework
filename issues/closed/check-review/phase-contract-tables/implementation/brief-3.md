# Sub-brief U2: delete `## Phase Contracts` sections from the 13 blueprint files

## 1. Goal

Implement plan decision D5 on the blueprint side: remove the whole `## Phase Contracts` block from 13 blueprint files and two stray prose pointers in `journey-strategy-audit.md`.

## 2. Numbered acceptance criteria

1. Each of the 13 files below no longer contains a `## Phase Contracts` heading or anything under it (Blocking/Advisory/No Blocking tables, the `Upkeep owner …` line).
2. In `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, line ~257 loses the phrase "in `## Phase Contracts` (Blocking) one-for-one" and line ~325 loses "and Phase Contracts".
3. No other content changes. `git diff --stat` touches only the 13 files.
4. `! grep -rln "Phase Contracts" <the 13 files>` exits 0 after your edits.

## 3. Read-first list

- Each file's `## Phase Contracts` block. Start-of-block marker: `^## Phase Contracts$`; end-of-block: the line before the next `^## ` heading or EOF.
- `journey-strategy-audit.md` lines 257 and 325.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these 13 files):

1. `.claude/workspaces/global/blueprints/_template.md`
2. `.claude/workspaces/global/blueprints/fixture-extension-proof.md`
3. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
4. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
5. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
6. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
7. `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
8. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
9. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` (also the two prose edits)
10. `.claude/workspaces/website/blueprints/ecommerce-website.md`
11. `.claude/workspaces/website/blueprints/local-business-website.md`
12. `.claude/workspaces/website/blueprints/national-brand-website.md`
13. `.claude/workspaces/website/blueprints/technical-seo-fix.md`

Shared test resource: none. Depends on: nothing. Must land before: U4's sweep.

The mechanical rule for the 12 files other than `journey-strategy-audit.md`: delete the contiguous block starting at the `## Phase Contracts` line and ending at the line before the next `## ` heading (or EOF). The deleted block contains `### Blocking`, `### Advisory`, `### No Blocking Cross-Phase Contract` subsections, table rows, and the `Upkeep owner for the section-shape-alignment row:` line where present.

`journey-strategy-audit.md`: same mechanical deletion AND remove " in `## Phase Contracts` (Blocking) one-for-one" from line ~257 (keep the rest of the sentence) and " and Phase Contracts" from line ~325 (keep the rest).

## 5. Do-not, reasons and exceptions

- Do NOT delete any other `## ` section — Phase Contracts is never the last or only heading; the next heading exists in every file.
- Do NOT delete `### ` subsections that are NOT inside the Phase Contracts block.
- Do NOT delete PCC-* failure codes elsewhere (they are outside the section and stay — design exclusion).
- Do NOT edit `extension.md` files, skills, or docs — other units own them.
- Exception: if a file's `## Phase Contracts` block contains content clearly NOT about phase contracts, return a mismatch with the file and line.

## 6. Ordered steps

1. For each file, locate the `## Phase Contracts` line and the next `## ` line; delete that range.
2. Verify the file still parses (no dangling table fragments, no orphan `Upkeep owner` line).
3. Apply the two prose edits in `journey-strategy-audit.md`.
4. Run the `! grep` command from criterion 4.

Advisory size: 13 files, ~15-18 turns.

## 7. Commands

- `! grep -rln "Phase Contracts" .claude/workspaces`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- `! grep -rln "Phase Contracts" .claude/workspaces` exits 0.
- `git diff --stat` shows only the 13 files changed, all deletions.
- Commit on this detached worktree with message `chore(phase-contract-tables): delete ## Phase Contracts sections from blueprints`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

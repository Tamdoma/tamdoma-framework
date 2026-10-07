# Brief 3: Migrate blueprint callers and fix model-read prose (plan D2/D3, W1)

## 1. Goal

The three blueprint phases that call `design-create-components` with `route: prep` migrate to `route: default`, the landing blueprint's stale `**Subroutines:**` bullet is rewritten to the surviving path, and two skill subroutine docs stop describing batch execution. Plan decisions D2, D3; leaf plan at `issues/open/components-shape-batch/shape-batch-retire/plan.md`.

## 2. Acceptance criteria

1. `advertising-landing-page.md` `design-components` phase frontmatter reads `route: default` (~line 80); its `**Subroutines:**` list under Phase 3c (~line 661) names `/.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` (the route that now owns shape extraction) instead of `prep/compute-batch-assignments.md`.
2. `ecommerce-website.md` `design-components` phase frontmatter reads `route: default` (~line 100). Same for `national-brand-website.md` (~line 101).
3. `local-business-website.md` is untouched (already `route: default`) — verify and note it.
4. `analysis/shape-merge.md` line 9 no longer says "batches": it states it runs during Step 4c after the inline `prep/content-shape-extraction` extraction over the sampled pages completes (match surrounding tense; keep `deliverable_dir` parenthetical at :97 unchanged).
5. `prep/content-shape-extraction.md` drops batch-execution claims: frontmatter description and the Purpose sentence read as inline logic executed over the stem-sampled set (no "one agent processes a batch", no "parallelizable prep subroutine" claim). The `## When to Use` line keeps referencing Step 4b but drops any "Round 1, parallel" phrasing.
6. No other line in any of the five files changes; `design-create-compositions`' own `prep` route and `dev-build-astro`'s `compute-batch-assignments` remain untouched.

## 3. Read-first list

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (:75-90 frontmatter, :640-665 Phase 3c)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (:95-102) and `national-brand-website.md` (:95-103)
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md` (:1-15)
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` (:1-30)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` Step 4b (:154-193) — the inline wording to mirror
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/shape-batch-retire-u3`):

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md`
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md`

No interfaces. `route: default` resolves to `phases/whole-skill-default` which already contains the inline extraction — behavior is one dispatch that does the full sequence.

## 5. Do-not, reasons and exceptions

- Do not edit `design-create-components/SKILL.md`, `compute-batch-assignments.md`, the batch skill folder, any test file, or `local-business-website.md` — other workers own them or they are already correct.
- Do not rewrite the `PXM-*`/`PCC-*` phase-contract rows (`validate-parallel-execution` stays a boundary hook on that phase) and do not alter phase names — contracts coverage checks bind on exact names.
- Do not touch `design-create-compositions` `route: prep` usages — a different skill's own route, explicitly kept.
- If a blueprint's phase YAML differs from this brief (extra keys, different order), keep every key and change only the `route:` value — exception: a revised brief from A.
- If `shape-merge.md` or `content-shape-extraction.md` contains more batch claims than listed here, fix those lines too and record them — the criterion is zero surviving batch-execution claims in these two files; anything larger (e.g. a whole batch section) returns as a mismatch.

Reasons and exceptions restated: route values plus two prose fixes only; contract rows and phase names are load-bearing elsewhere; surprises return as mismatch.

## 6. Ordered steps

1. Edit the three blueprint `route: prep` → `route: default` on `design-components` phases only (criteria 1-3).
2. Rewrite the landing blueprint `**Subroutines:**` bullet (criterion 1).
3. Edit `shape-merge.md:9` and `content-shape-extraction.md` frontmatter/Purpose/When-to-Use (criteria 4-5).
4. Grep the five owned files for `batch` and `compute-batch-assignments` — expected zero hits except none; paste output.
5. Commit: `refactor: migrate design-components phases to default route` — no Test-Change trailer (no test file changes).

Advisory size: 5 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7` — run once at the end; `contracts:verify` checks blueprint routes against the skill's live `routes:` map, so it will still flag `phase-route-unknown` until wave-mate W1's SKILL.md commit lands; a failure that only names `phase-route-unknown` on `design-create-components` is that cross-worker dependency — report it, do not repair.

## 8. Done-when, evidence and report

Done when the three phases read `route: default`, the stale bullet names `phases/whole-skill-default`, the two subroutine docs carry no batch claims, and the commit sits on your detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>

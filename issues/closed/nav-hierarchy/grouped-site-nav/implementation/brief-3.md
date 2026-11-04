# W1-U3 — Contract rules text + design/writer instructions

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u3`
Lane: leaf `grouped-site-nav` of repo `framework`; sibling workers u1/u2 run in parallel on disjoint paths.

## 1. Goal

Implement plan decision D7: the published package rules name the renderer-owned group hooks, and the design and writer lanes name groups (plan "Locked Design Decisions" item 3's instruction leg + criterion 8).

## 2. Acceptance criteria

- `sitePackageRules()` in `.claude/skills/_shared/libraries/site-design.ts` gains the hooks sentence: the renderer also emits `details.site-nav-group` disclosures with a `summary` per group in `{{{nav_links}}}` — renderer-owned hooks a package may style. Put it in or beside the `SITE_PACKAGE_HEADER` line.
- `subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` re-paste `SITE_PACKAGE_RULES` verbatim in their fenced blocks (the verbatim check `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0).
- `units/site-design.md`: nav-treatment paragraph names grouped menus (dropdown/mega-panel/rail flyout) and the "Renderer-owned hooks" bullet names `details.site-nav-group` + `summary`.
- `units/network-plan.md` item 5 (nav treatment variety) names grouped menus among desktop treatments.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` selection contract gains: a selected route whose sitemap parent is also selected shows inside that parent's group.

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-design.ts` — `sitePackageRules` :107-169, `SITE_PACKAGE_RULES` :169.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — rules block, nav paragraph (:66 area), hooks bullet (:113 area).
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — item 5 (:38 area).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — verbatim rules block (:38-55 area).
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — selection contract (:11-19).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: the five files in §2 only. No test edits. `checkSubroutines` enforces verbatim equality between `SITE_PACKAGE_RULES` and the fenced blocks — paste the rendered output, don't paraphrase.

## 5. Do-not, reasons, exceptions

- No test edits; a red or wrong planned test is a mismatch return.
- Do not change `SITE_PACKAGE_CLIENT_LINK`'s text — another open leaf (`footer-link-block`) owns it; exceptions: if it already changed on the branch, paste whatever `SITE_PACKAGE_RULES` renders now.
- Do not add new rule ids or rename existing ones — the locked contract forbids it.

## 6. Ordered steps (~5 files, under 20 turns)

1. Add the hooks sentence to `sitePackageRules()` in `site-design.ts`.
2. Re-paste the rendered `SITE_PACKAGE_RULES` into both `.md` fenced blocks verbatim.
3. Extend the `site-design.md` nav paragraph + hooks bullet; `network-plan.md` item 5; `chrome-copy-instruction.md` selection contract.
4. Install deps (section 7), run the targeted tests; iterate until green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```
Targeted tests via `akrogon run-check --name <label> -- <cmd>` (cite `check <label>` lines):
```
bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts
bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts
bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts
bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines
```
All must pass / exit 0.

## 8. Done-when, evidence and report

Commit only your chunk (`feat(nav-groups): publish group hooks in package rules and lanes`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

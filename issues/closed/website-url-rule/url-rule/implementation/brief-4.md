# Brief 4: files outside arch-create-ia (U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/url-rule-u4`

## 1. Goal

The two website blueprints, the R1-R7 method library and the technical-SEO site architecture guide stop stating the old URL depth rule or `/services/<x>` example URLs. Each points to the URL Rule in arch-create-ia `kit/contracts.md` where the reader needs it. Plan decision D10.

The new rule lives only in `kit/contracts.md` (already landed on this branch, section `## URL Rule`): at most 2 non-empty path segments, main services at root `/<service>`, `/services` is a hub page.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion [23]"` passes in full once your commit is on top of the landed wave 1 (it already holds U1-U3).
2. Pointer wording outside arch-create-ia: "the URL Rule in arch-create-ia `kit/contracts.md`".
3. `site-architecture-guide.md` changes only in URL spellings plus one pointer line. Its Site Depth table rows, thresholds and click-depth wording stay byte-identical (locked decision Q7).
4. `r1-r7-execution-method.md` line 82 ("site depth mostly within 4 levels", click depth) stays.

## 3. Read-first

- The four files in section 4
- `.claude/skills/arch-create-ia/kit/contracts.md` section `## URL Rule`
- `.claude/hooks/tests/url-rule.test.ts` criteria 2 and 3
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

Owned paths. Prerequisite: wave 1 landed (it is in your worktree's HEAD). No shared test resource.

- `.claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md`:
  - Good URL examples: `/plumbing/drain-cleaning`, `/blog/how-to-fix-leaky-faucet`.
  - Bad URL example `/Services/PLUMBING/Drain%20Cleaning` becomes `/Plumbing/Drain%20Cleaning`.
  - Add one line after the bad examples: "Path depth follows the IA's URL Rule (arch-create-ia `kit/contracts.md`)."
  - Calculating Click Depth: Level 3 `/plumbing`, Level 4 `/plumbing/drain-cleaning`. Levels 1, 2 and 5+ unchanged.
  - Orphan example lines: `/emergency-repair`, `/water-heater-install`, `/gas-line-repair`.
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md` line 164 becomes `- **URL depth**: follows the URL Rule in arch-create-ia \`kit/contracts.md\`.`
- `.claude/workspaces/website/blueprints/national-brand-website.md` line 708 "Deeper URL hierarchy (3-4 levels vs 2-3)": replace with a line that keeps the difference that is still true (solution, industry and resource hubs) and points to the URL Rule, no level count.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` line 719 `structure/url-design -- URL hierarchy (max 3-5 levels for deep catalog)` becomes `structure/url-design -- URLs per the URL Rule in arch-create-ia \`kit/contracts.md\``; line 727 "Deeper URL hierarchy (3-5 levels ...)" becomes a line saying catalog depth lives in taxonomy, breadcrumbs and navigation, not the URL path, with the pointer.

## 5. Do-not

- Do not edit any other file (other units own them; no exception).
- Do not change audit thresholds, severities or click-depth measurement wording (Q7, operator's call).
- Do not edit any test (return a mismatch with output).

Reasons and exceptions restated: ownership (none); audit behavior is the operator's (Q7); tests are A's (mismatch).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit the four files (criteria 2-4).
3. Run section 7 (criterion 1).
4. Commit: `docs(url-rule): blueprints, R1-R7 and site-architecture guide point to the URL Rule (url-rule D10)`. No co-author line.

Advisory size: 4 files, under 18 turns.

## 7. Commands

`akrogon run-check --name u4-c23 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion [23]"`

## 8. Done-when and report

Criteria 2 and 3 green, commit made. Cite the `check u4-c23: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

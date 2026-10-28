# Implementation report: renderer-target-chrome

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` (AKROGON_BASE at implement; branch already current, refresh a no-op).
Head: `2a9f0880b` — three commits on the leaf branch.

## Mode

`implement: subagents`, wave W1 = 2 units → delegated run, two workers in detached worktrees, landed by cherry-pick.

## Commits

- `3576c2029` — planning test commit (criteria red): design-prep.test.ts + chrome-gate.test.ts, with `Test-Change:` trailers.
- `0453dfb37` — U1 product: design-prep.ts intent narrowing, plan-only write removal, chrome migration; SKILL.md + runbook.md lines.
- `2a9f0880b` — U2 product: check-chrome-set.ts renderer/source on refusal rows; prep.md line.

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `site_ids` = package-carrying or admitted sites whose build record pins below `PACKAGE_MIN_RENDERER` (D1); plan-only branch no longer writes the file (D2); per-admitted-unit chrome migration: `resolveRendererVersion` → `siteUsesNavRoutes` → `loadSitemap` → roots-parse eligibility → `nav_routes` = section roots in sitemap order → routes re-parse → `CHROME_MIGRATION_REFUSED` halt on refusal (D3).
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — `ChromeSetFailure` gains `renderer`/`source`; `checkSite` derives source by the resolver's precedence; `formatFailure` appends `renderer=<v> source=<s>` only on `ChromeCopyHalt` rows (D4).
- `.claude/skills/design-satellite-homepage/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/write-satellite-content/subroutines/phases/prep.md` — one-line updates for narrowed `site_ids`, migration note, refusal-line fields (D6).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — planning-era criterion tests (D7); unchanged at implement.

## Worker returns

- U1 (`sa-1`, worktree `renderer-target-chrome-u1`, commit `7ad3af34`): all 17 design-prep tests green. Limitation noted: C5 refusal unreachable under strict roots eligibility — matches plan D3/C5 trace.
- U2 (`sa-2`, worktree `renderer-target-chrome-u2`, commit `f274d683`): 16/17 chrome-gate green in isolation; the e2e test's red was the missing U1 migration (expected, stated in brief). Both worktrees removed after cherry-pick; combined suite green on the lane.

## Commands and proof results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name impl-design-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | 2a9f0880b | `check impl-design-prep: 0` (17 pass) |
| `akrogon run-check --name impl-chrome-gate -- bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | 2a9f0880b | `check impl-chrome-gate: 0` (17 pass) |
| `akrogon run-check --name c5-halt-break -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (deliberate break: appended `/bogus-route` to emitted nav_routes before the routes re-parse; reverted uncommitted) | 2a9f0880b + temp edit | `check c5-halt-break: 1` — `CHROME_MIGRATION_REFUSED: site=site-1 field=nav_routes:/bogus-route`, exit 1 naming site and refused field (criterion 5 halt proven firing) |
| `akrogon verify` (fresh checkout, configured cheap checks) | 2a9f0880b | `verify leaf 2a9f0880bb6dd0ce705cd1c883d4e74004cbb2b1: green` |

## Criterion → proof

1. Built below-floor admitted site → listed at `RENDERER_VERSION`, `nav_routes` = roots in sitemap order, labels unchanged, `parseChromeJson` routes + `loadSiteInputs` accept, real gate run exits 0, no content phase: "an admitted below-floor site is listed at RENDERER_VERSION and its chrome migrated" (design-prep.test.ts) + "a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate" (chrome-gate.test.ts) — green.
2. Never-built admitted site migrated, not listed: same first test's `site-2` half + "a run whose only admissions are never-built emits an empty site_ids" — green.
3. ≥floor unadmitted package site unlisted, bytes and resolution unchanged: "an unadmitted package site at or above the floor is unlisted, chrome and resolution unchanged" — green.
4. Plan-only run leaves existing file byte-identical, absent stays absent: "a plan-only run leaves an existing renderer-upgrade.json byte-identical and absent stays absent" — green.
5. Routes refusal halts naming site and field: committed invariant "every roots-shape chrome migrates to a routes-parseable selection" proves the precondition unreachable; the halt path proven by the deliberate break above (`CHROME_MIGRATION_REFUSED: site=site-1 field=nav_routes:/bogus-route`, exit 1) — green + break recorded.
6. Each nav refusal names renderer+source: "each nav contract refusal line names the resolved renderer and its source" covers `upgrade_intent`, `build_record`, `current` — green.

## Known limitations

- Criterion 5's halt is a guard: under strict roots-parse eligibility the routes rule cannot refuse the emitted doc (traced: roots are unique, in-sitemap, non-noindex; nav_labels already covers exactly that set). It ships per locked design and its firing is proven by the break above.
- Unadmitted package-carrying sites pinned below the floor remain listed (they still build through the intent) but keep roots chrome — same pre-leaf behavior; only admitted sites migrate, per locked design.
- No unverified criteria. Docs updated: SKILL.md :51, runbook.md :65, prep.md :56.

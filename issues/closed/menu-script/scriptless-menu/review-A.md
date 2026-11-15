# Review A: scriptless-menu — check.review

Base `25067ae595254ea1b3bd5c7bddaf7d204270800c`, reviewed head `5448f2f3afde8d76845a3f1103b5dfd50ebd4301` (9 commits + 2 trailer-only). Judged against plan D1–D9, brief criteria 1–9, design exclusions.

## Verification evidence

- Full diff read: emitters (scripts gone, `name="site-nav"` via exported `NAV_GROUP_NAME`), `PANEL_FOCUS_GUARD_RULE` matches D2's exact selector, `RENDERER_VERSION` 1.17.3, frozen `renderers/1.17.3/` + expectations, manifest re-capture, docs, `skill-dependencies.yaml` regen, test rewrites with `Test-Change:` trailers on every changed test file.
- `akrogon verify` green on `65bad5dc3` (trailer commits since touch nothing but messages).
- Criterion proofs green on/near head: nav-groups, scriptless-menu browser suite, package-menu, package-freeze, site-package-render, run-render-sites (post-manifest head `15edc225b8`), record-expectations, rules-context, package-desktop-nav (c9 capture), page-measure. No AREA.md in diff. Doc surfaces followed: rubric line stays true (LR-1), run.md's `1.17.2+` stays true.
- Grant audit: no grants in readiness.yaml; one worker launch (U5) consistent with `check-<name>-*.log` files and timings.jsonl; no paid/live stages.

## Findings

### Fix

- **F1 — SKILL.md version claim left stale.** `.claude/skills/dev-render-satellite/SKILL.md:141` still reads "New sites use 1.17.2." while `render-sites.ts` RENDERER_VERSION is `1.17.3`, so a consumer rendering a new site from this doc is told the wrong current version. Source: the version-bump commit `c65520123a` did not update the line (the doc diff touched script claims only). Consequence today: any reader — the render lane or an operator pinning a version — records the stale current version. Hits plan D8's "Implement updates every doc the diff makes stale" and the doc-review rule (a wrong claim on a changed behavior's own doc page). Repair: `1.17.2` → `1.17.3`.

### Nits

- **N1 — manifest `versions.chrome` moved down to `153.0.8010.12` (was `156.0.8078.79`)** at capture time on this host; left as written because the file is machine-bound and `assertChainEvidence`/recorded replay verifies green in `akrogon verify`. Deferred: no reachable mismatch today — replay on a host whose capture tools resolve differently would re-capture rather than fail. Promote to Fix if a replay run fails on a host holding a different chrome revision.
- **N2 — brief-5's literal verify command lacked the `./` prefix** (`bun test .claude/...` matched no files, worker exited 1, reran with `./` green). Brief-text nit only; A's own lane rerun used the correct form and is the evidence of record. No product or proof consequence today.

## Verdict

`fix` — F1.

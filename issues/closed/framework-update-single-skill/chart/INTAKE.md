# Intake: framework-update-single-skill

## Scope
One operator-invoked skill, `admin-factory-update`, performs the whole framework update: remote repair, exact-SHA preflight, merge of `tamdomasource/release`, consumer-owned path preservation, protected root artifacts and lockfile, delta scan, schema gates, workspace runtime-state reconciliation, one report. The four helper skills (`admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update`) are retired as entry points; their tested scripts move under the one skill. One chart, one destination; seed charts stay separate.

## Provenance
- Operator: 2026-09-18 session messages (below)

## Source: operator 2026-09-18
it shouldn't be fetchmerge, it should be admin-update-factory, no? The fetchmerge is just a part of it. In fact, I think we need a chart to make it just one skill admin-update-factory, and simplify it without sacrificing anything that needs to be done.

yes, the skill has to be fast, elegant and work. 1 - use slot B, 2 - you pick, I'd keep everything separate and consolidated into groups for easier understanding for me.

## Agent findings
- Five skills: 5 SKILL.md (702 lines), 8 scripts (2,720 lines), 5 fixture suites (1,986 lines). Nothing outside the five invokes the helper skills as skills; package.json:57-62,88, contracts-verify.ts:259-267, four hook tests, orchestrator.md:128 and four docs files name them.
- `admin-apply-framework-update` is the only forked one (context: fork, handoff JSON via handoff-resolver); its core `run-reconcile.ts` is deterministic and implements body skill-rename repair only; the phase-table rebuild promised in SKILL.md:186-196 is prose, not code.
- `admin-fetchmerge` commits the merge before factory-update runs delta scan, schema sync and reconciliation.
- Merge ref is `tamdomasource/release` since 2026-09-18 (release branch = main tree minus issues/, main as parent); fetchmerge fixtures still build `tamdomasource/main`.
- Consumer checkouts that received `issues/` from an earlier main-based merge can get clean deletions of unmodified issue files on the first release merge; conflict-only `ours` handling does not cover that.
- The reporter of seeds #30/#32 ran a consumer at least five days behind main, which is the case this skill must make cheap.

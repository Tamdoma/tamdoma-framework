# Opening map, merged (A, B, C)

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the slots that wrote a line. A spot-checks marked "checked".

## Agreed facts

- Little is dead at file level; the weight is in whole unused products, tests, walk control and long text (B T1; A, C lists agree it is small).
- Unreached code (A,B,C): hook modules with no live caller `check-skill-deps-sync.ts`, `phase-precondition.ts`, `effort-preflight.ts`, `validate-write-lane-reachability.ts`, `validate-producer-consumer-bindings.ts`, `validate-handoff-fixtures.ts`, browser-pack validators (B,C); browser-packs subsystem superseded by blepsis (C); one-off `run-*-proof.ts` runners, 12 files 417 KB (B,C); package scripts outside verify (A 24, B 34, C); stray root files `fix-A-report.md`, `wireframe-change.md` (C); dead exports in live files such as the cohort tracker and `advancePhase` (A,B); docs naming 14 skills that do not exist (B).
- Skills no blueprint calls (A,B,C): `arch-design-landing-wireframe`, `test-audit-deliverable` + `test-check-batch`, the `meta-create-*` and `meta-update-skill-subroutines` authoring skills, six satellite skills the v2 blueprint no longer calls (B), `admin-satellite-reject/-republish/-resume/-status` with no reference (A,B).
- Consumers (A,B,C, counts differ by method): A 49 repos by release marker; B 92 carry the framework, 51 with a marker; C 94, 67 active. All agree on rank: local-business-website most used (A 18, B 25, C 16+), technical-seo-fix (11-15), satellite-network-v2, technical-seo-audit, advertising-landing-page; national-brand 4, ecommerce 3, data-led-pr-campaign 1. Zero recorded runs: live-site-audit, client-pitch-presentation, journey-strategy-audit (C counted strategy deliverables; A checked three: they hold only the shipped `7r-audit` reference pack, so B's zero stands), backlink-portfolio-audit has report folders in 1-2 repos (B,C). Local blueprints exist in consumers (`shopify-simple-store`, `shopify-headless-commerce`, `promos`); a live walk sits at phase 23 of 51 in face-med-store (B).
- Walk control has no phase-end record; the advance deletes the closed phase's dispatch records (`hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords`) (B). Size: A 10.5k core lines; B 11.5k plus ~9k helpers, 26 tracked concepts, 11 outcome vocabularies; C 47k TS lines counting every connected module.
- Tests (A,B,C): 257 MB fixtures, 8,696 files (A checked); 3,760 byte-identical fixture copies, 44.8 MB (B); ~95 test files assert doc or source text (A), 45-58 pure (B), 104 md pins + 23 source pins (C); verify red about half the time with no recorded cause per test (A,B,C).
- Checks (A,B,C): 53 blocking gate entries in 9 `verification-gates.json` (dev-build-astro 21, dev-build-emdash 17); some hook checks already only warn under the default profile (B: body-blocks, section-contract, yaml-frontmatter, log-size, skill-naming, tool-budget); a crashing hook blocks (A: 73 of 134 real blocks in 7 weeks; B: index.ts and engine.ts fail closed while Read and Bash hooks fail open).
- Duplicates (A,B,C): website trio, 44 identical phases (B), 65-74% identical lines (A); 11 slot skills generated from one pool (A,B,C); batch writers 50-71% identical (A); Cloudflare Pages and Workers deploy overlap (C); `dev-build-emdash` reuses 13 `dev-build-astro` gate scripts (B,C).
- Context: 781 `inject-context` lines in 78 SKILL.md files, 10 spawns per dispatch (B,C); dev-build-astro loads 226 KB per dispatch (B).
- Satellite: 51 MB of 26 frozen renderer versions re-tested every verify (C).

## Candidate charts (merged names)

1. scoreboard (A M1, B C1, C C0)
2. removals (A M2, B C2, C C1)
3. tests and verify (A M3, B C3, C C2)
4. walk control (A M4, B C4, C C3)
5. checks by class (A M5, B C5, C C4)
6. quality judges to evidence, the 4a rule (A M5 part, B C6, C C5)
7. website build lane, dev-build-astro and -emdash (A M6, B C7, C C5/C7)
8. one website blueprint (A M7, B C8, C C7)
9. batch fan-out and context overhead (A M8, B C11, C C6)
10. shared libraries (A M7 part, B C12, C C8)
11. skill and subroutine text (A M6 part, B C10, C C9)
12. deliverable record and outbox (A M9, B C13, C C10)
13. thin and duplicate skills (B C9, C C7 part)
14. satellite estate and frozen renderers (B C14, C C11)
15. shipping deletions to consumers (B C15, C C1 fork 2)

## Where slots differ

- X1 order: checks by class before walk control (B: each removed check is one less behavior to rebuild) vs after (A, C: walk-state checks move into the rebuild).
- X2 who advances a phase: only the advance command, hooks admit and record (B); one decide function (A); a thin hook dispatcher plus phase engine (C).
- X3 effort evidence: record and do not stop (B); frontmatter plus a light pre-check (C); A silent.
- X4 leaf verify: leaf runs cheap plus touched-folder tests, full verify at merge (B); A and C keep full verify at leaf.
- X5 recorded transcripts: keep in git, dedupe and trim by script (B); trim to under 15 MB keeping one full replay per spine (C); replace with outcome-and-invariant goldens (A). The operator's 2026-12-03 correction (few fast headless end-to-end tests; X post on digital twins) bears on all three.
- X6 freeze meaning: delete from main under a git tag (B); keep but stop testing (C 11b option); A silent.
- X7 merge thin operator skills: yes (C); not now, cold and small gain (B).
- X8 page assembly in dev-build-astro by script for standard pages (B, low); others silent.
- X9 checksums.json retire (C); Read/Grep/Glob hooks dropped where permissions.deny covers secrets (C); others silent.
- X10 satellite: own chart for renderer pins (C); out of scope unless the operator opens it (B).
- X11 dead-check method: B lists 7 check classes V1-V7 including "already only warn" and "cannot run"; C lists three tiers; A lists P/O/Q/F/S counts.

## Open questions and fog (merged)

- Whether the host still serializes same-name Skill calls and its `!` output limit (B G4, C fog 3); decides slot skills and 10-page injection.
- Which consumers use extensions, especially emdash (B G1).
- Live block counts by code and client-run minutes and tokens (A, B G2-G3): scoreboard chart.
- Cause of verify and merge reds (A, B G11).
- The 83-91 KB body of each website blueprint, unread (B G6).
- Whether built client sites import `_shared` code (B G7).
- How `admin-factory-update` treats upstream deletions and local additions (B G8, C fog 5).
- Pinned satellite renderer versions per consumer (C fog 2).

## After rebuttals (A, 2026-12-03)

- E1 (B, checked by A): `.claude/hooks/checksums.json` is already gone (commit 70cb76dfcc, 2026-10-08; `git ls-files` finds none). X9 first half drops.
- E2 (B): the Read/Grep/Glob hook also blocks `file-read-scope-outside` and `business-read-undeclared`, which are protection checks; only its `artifact-size` rule is a cut candidate. X9 second half narrows to that rule.
- X4 settled by evidence (C, checked by A): `issues/config.yaml` runs `cheap` at leaf and `verify` at merge. Of the 1,928 `verify` rows in `issues/timings.jsonl`, 1,768 are leaf scope in phase `merge`. The 48-50% red rate is the merge verify, so B's leaf-verify change has no target; the fix is the merge suite itself (chart 3).
- E5 (B): `dev-build-emdash` is reached only by the `emdash-cms` and `emdash-add-offer` extensions; its fate is an N1 mark before chart 7.
- E6 (B): 245.5 MB in bytes, 257 MB on disk.
- X1: B splits it: check classes that touch no walk state go right after the test chart; walk-state checks move into the rebuild. C holds the literal 1a order. A takes B's split: removing a class is a removal, and porting a check into the rebuild only to delete it later is wasted work.
- X2: B and C both want one pure decide function; they differ on the trigger (only the advance command vs a thin hook boundary). Fork of the walk-control chart.
- X3: C keeps a ~50-line pre-dispatch check for objective model or effort misconfiguration and deletes the 1,376-line transcript scraper; B records only. Fork of the walk-control chart.
- X5: B dedupes 44.8 MB and replaces recorded service answers with seeded fakes; C trims to under 15 MB keeping one replay per spine before the rebuild. Fork of the test chart; both keep replays through the walk-control rebuild.
- X6: C's "keep but stop testing" applied only to satellite renderer versions; B's delete-under-tag stands for the removals chart.
- X7, X8: forks of their charts (C wants operator commands merged; C rejects script page assembly under the 4a rule).
- X10: renderer versions in every verify: B puts them in the test chart; C keeps an own chart. Split question.
- Dropped and restored: keep list (`integrations/portal/`, cast-* skills, metadata boundary); consumer version spread (1 of 51 marked consumers on release head, 41 without marker, 11 first layout); 256 subroutines and 101 routes no blueprint reaches; 22 one-consumer `_shared` libraries; 38 test files no verify runs; `apps` and `global` workspaces and `fixture-extension-proof`; `migrate-to-baseline.js`; 109 skill checker scripts; external `skill: blepsis`; open leaf `walk-exits/deferral-unit-supersede`; akrogon boundary for merge waits and `/learn-issues` seeds.

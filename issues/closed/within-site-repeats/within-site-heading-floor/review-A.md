# Review A: within-site-heading-floor

2026-12-03, slot A, check.review of the initial diff. Blind review — B not contacted, B's review not read.

## Base, head, diff

- Base: `563656203535d191cc6be1de5fcbcb320706c4ba` (origin/main at review time, verified unmoved since implement).
- Reviewed head: `41460027dc5acb768ed9d99d908b3fcc5c92fa7f`.
- Diff: 10 files, +311/−10 — network-text/index.ts (grouping function, bare-name heading exemption), verify-network.ts (emission), finding-records.ts (record), three docs, three test files (planned red-first cases plus A's three cited corrections).

## Verification evidence read

- `check ws-floor-red-rebased: 1` (implementation/check-ws-floor-red-rebased-1796304187988-3462143.log) — on the rebased pre-implementation head exactly the three planned within-site tests fail; read the log, failure lines match the planned assertions.
- `check ws-final-changed-tests-r1: 0` (implementation/check-ws-final-changed-tests-r1-1796306077806-281111.log) — 1012 tests, 0 fail, 28.76 s on the reviewed head; superset of the plan's per-file proof commands, run after the latest change to every test file it contains, so the proof-timing rule is satisfied. Worker file-scoped runs (`u1-final-network-text`, `u1-final-verify`, `final-green`) predate A's test corrections and are corroborating only, as the report states.
- `check ws-crit4-text-gate: 0` (implementation/check-ws-crit4-text-gate-1796306087592-288085.log) — 14/14 on the reviewed head; criterion 4.
- `akrogon verify` receipt: `verify leaf 41460027dc5acb768ed9d99d908b3fcc5c92fa7f: green`, setup 0, cheap 0.
- Deliberate-break evidence: the plan records the violating-edit reds (`ws-floor-violating-red`, `ws-floor-neg-red`) produced at planning with the violating edit reverted before commit; the one structurally unbreakable condition (single-page repeat) carries a traced reason. Bug-fix fail-before/pass-after: red-first logs above.
- Harness-timeout incident: run 6097cd3b died at the 600 s tool timeout mid-suite under host load 13–14 with no `check` line; recovery record implementation/cleared-6097cd3b-8802-4a92-b8af-899634a5e8e6.md exists and is non-blank, no external effects exist for these in-process tmp-fixture tests, and the single retry passed in 28.76 s. Recovery handled per rule; `inconsistent` recorded in report.

## Diff inspection findings

Read in full: `withinSiteHeadingRepeats`, the `collectSite` heading exemption, the emission loop, the finding record, all three doc diffs, and every test diff. Traced live surfaces: `pushEntry` argument order (home-display headline entries carry `page: null` and field `'headline'`/`'lines[i]'`, correctly never joining the grouping); site-package headings carry element field names, not the literal `'heading'` field, so the grouping covers markdown body headings exactly as the brief states; `bareNameNorms` is network-wide (client + all dossier providers), matching the rule file's "never a repeat on any page kind"; keeper non-carrier preference matches criterion 2's read-only-page semantics; `isCarrier` byte-identical, verified in the diff; the `within` dedupe key cannot collide with the cross-site keys; emission runs in `networkTextFindings` independent of verdict state like the cross-site floor. No AREA.md files exist in the diff's areas. Docs: the changed behavior's pages are exactly the three edited files, all updated; `SKILL.md`, `kit/quickref.md` and `docs/reference-index.md` carry no restated rule text or finding-code lists — verified by grep — so no documented behavior changed elsewhere.

No defect meeting the Fix bar found. Specifically checked and cleared: keeper fallback order (collection order == manifest order within a site), empty-flagged groups emit nothing, two same-norm items on one page dedupe to one, cross-site and within-site items coexist correctly on one page, read-only peers in `compared` but not the walk are skipped like cross-site carriers, the package/home-display lanes cannot join the grouping, and no test mocks the unit under test (all boundary tests run the real verify script in-process).

Test-correction judgment (the three `Test-Change:` trailer commits): each corrects one wrong expectation with a cited brief criterion — the body_h1 fixture's incidental `## a section` pair and the `## House style` pair are precisely the defect brief criterion 1 mandates flagging, and the occurrence probe quoted wording criterion 5 mandated rewriting. The corrections preserve each test's contract (h1 assertions untouched; cross-site heading assertions untouched plus the new within-site assertion added; the once-per-context count probe still count-once). Green runs proving them postdate the corrections.

## Nits

- **N1** — verify.md's Purpose line still reads "judge cross-site copy against the shared rule" while criterion 5 names Purpose among the surfaces that follow the widened rule. Concern: a judge reading only the Purpose sentence could under-scope to cross-site. Deferred because the operative Judge step explicitly instructs within-site framing judgment, so no behavior fails today; promotion evidence would be a verify session scoping out within-site framing while citing the Purpose wording.
- **N2** — the rule file's second bullet still describes a `cross_site_copy_review` finding as "repeated across sites", while within-site framing findings now use the same code (design: code kept). Concern: description narrower than usage. Deferred because the design locked the code and the bullet verbatim, the operative rule bullet and verify.md are correct, and no judge has misrouted a finding because of it; promotion evidence would be a judge declining to report within-site framing citing this bullet.
- **N3** — the `within_site_heading_repeat` detail lists the keeper among the "repeated on" pages, moved last (`repeated on page-02, page-01, kept on page-01`). Accurate but redundant — the repair worker only needs the non-kept carriers and the keeper's name. Deferred as cosmetic with no consumer consequence; the plan pinned no list order.

## Operator actions

None.

## Verdict

`nits` — no Fix found; three Nits recorded above. All five done-criteria carry green proof on the reviewed head through the plan's commands; `checks` green through `akrogon verify`; no missing evidence material to correctness.

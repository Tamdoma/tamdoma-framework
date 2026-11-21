# Slot B review

Phase `check.review`, 2026-11-21. Verdict `fix`.

Base `0977bcd96ba7f169a6514377834a76e9af3b7c81`. Reviewed head `97c185d0f1b14efd1768ad91e3366065cbc95b45`.

## Fixes

- **F1. Step 8 omits the existing-components-only constraint.** The normal `page-assembly-finalize` route loads `finalize/page-assembly-finalize` through `.claude/skills/dev-build-astro/SKILL.md:292`. For a project without a panel, Step 8 at `subroutines/finalize/page-assembly-finalize.md:183` tells the author to base the panel on the design's opening hero and use only defined tokens. It leaves the author free to introduce new supporting components while following those instructions. Generated status pages consume that panel, so the missing constraint directly affects what the normal finalize route may ship. Criterion 2 requires Step 8 to carry all of locked D2, including existing components only. Add that constraint to Step 8.
- **F2. The no-write checks miss a generated panel.** Criterion 1 requires both P and the Korvat-shaped K run to write nothing on `STATUS_PANEL_MISSING`. At `scripts/generate-status-pages.mjs:559` and `:570`, the cases check selected page and data paths and leave the missing panel path unchecked. In K the next step writes a panel over whatever is there. I made an isolated copy of the generator create `src/components/StatusPanel.astro` immediately before throwing the same error. The mutated CLI left the file on disk and the full self-test still exited 0 with both no-write checks green. Extend both cases to detect writes to the fixture, including the panel, and show that a write before the throw turns them red. Current production code throws before the write sites. Evidence: `check review-b-panel-write-probe: 0`, `implementation/check-review-b-panel-write-probe-1795216766865-2847424.log`.

## Verification

The generator removes the shipped panel and report field, checks for the panel before layout resolution or any writes, and preserves authored targets. The architecture self-test writes its panel before spawning the generator. Both lead-trigger fixture panels have Buffalo's blob `e8a02933b7449bc6fb509c74a24ef81e407543c3`. The finalize output obligation still resolves through `collectRouteObligations`. The skill index and routed finalize page were checked against the generator; F1 is the documentation defect in scope. The #752, #769 and #762 changes remain outside this diff.

| Command | Evidence |
| --- | --- |
| Planned generator self-test | `check gen-self-test: 0`, `implementation/check-gen-self-test-1795216545027-2596415.log`. Current baseline green after the last generator test edit. Planning log `check-gen-self-test-1795216311456-2449718.log` catches the old missing-panel and report behavior. `check-gen-self-test-violation-1795216317187-2451711.log` turns K's 404-preservation checks red. F2 records a separate uncovered failure within criterion 1. |
| Planned architecture source checks | `check sb-arch-source-checks: 0`, `implementation/check-sb-arch-source-checks-1795216560557-2613818.log`, including `404-emitted-passes`. |
| Planned lead-trigger tests | `check lead-trigger: 0`, `implementation/check-lead-trigger-1795216575361-2619801.log`. Both changed fixtures generated, built and passed their Chromium tests. |
| Configured checks | Green leaf verify receipt `48c1d2a9-f696-42c5-b08a-96df1c28e83a` on the reviewed head, `implementation/check-cheap-1795216630344-2640216.log`. |

The implementation ran the planned commands after the last relevant changes. The runner configuration and planned cases are present. There were no proof-command changes. Readiness lists zero grants. The checked log and timing entries show local tests and builds.

## Test-Change citations

- `82919badaf` lists four `Test-Change:` lines in its message. `scripts/generate-status-pages.mjs` cites D1/D3 and Buffalo for the two deleted expectations of generator-authored panels and the new missing-panel cases. `scripts/verify-astro-architecture.js` cites D3 for seeding the panel in the existing not-found self-test. Both new fixture paths cite D3 and match Buffalo. Git recognizes only the final `shared-gtm` line as a trailer because the lines are separated with blank paragraphs. The path rule covers both new files and they were frozen at planning with their current blobs. The two scripts are outside the path rule. The final state has no missing required citation.
- `3acc44e9d3` cites the U1 self-source failure for splitting the matched literals in `scripts/generate-status-pages.mjs`. Kept output `implementation/check-gen-self-test-u1-1795216438775-2501769.log` confirms the report check passed after removal while the source check still self-matched.
- `542ffa3e29` cites the remaining self-match in the report-check name in the same script. Kept output `implementation/check-gen-self-test-1795216527847-2571843.log` confirms that isolated failure after splitting the literals. The rename preserves the assertion and the final planned run passes it.

## check.repair — 2026-11-21

- **F1 repaired** in `195ac0219f4150bdf6ac5499ce6f5e2f048dec8e`. Step 8 previously said “with defined design tokens only.” It now says “Use only defined design tokens and existing components.” The full Step 8 paragraph matches locked D2, including authoring before generation, the hero source, the single `data` prop and the missing-panel halt. This also addresses Slot A’s N1.
- The planned generator self-test passed on the repair commit. `check gen-self-test: 0`, `implementation/check-gen-self-test-1795216872383-2891731.log`. The architecture and lead-trigger inputs were unaffected by the Step 8 prose edit, so their prior green logs still apply. Criterion 1’s missing assertion remains F2.

### Handed to A

- **F2** is a correction to the existing P and K no-write expectations for criterion 1. Use the planned `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` command and the existing fixtures. Check that a missing panel stays absent after both failures, before K writes its authored panel. Replay the isolated write-before-throw break from the review log to show both checks fail, then run the same planned self-test clean.

## check.review after repair — 2026-11-21

Verdict `ready`. Base `0977bcd96ba7f169a6514377834a76e9af3b7c81`. Reviewed `97c185d0f1b14efd1768ad91e3366065cbc95b45..db52632b0fb443280ae473d688bb241fd13cd7a5`. The base is unchanged and the repair contains two commits.

- **F1 closed** in `195ac0219f`. Step 8 explicitly limits the panel to defined design tokens and existing components, as D2 requires.
- **F2 closed** in `db52632b0`. P and K both check that the panel stays absent after the missing-panel failure. K checks this before writing the authored panel for its success case. The `Test-Change:` trailer cites the original probe, which exposed the missed write, and the replayed deliberate break. In `implementation/check-gen-self-test-f2-violation-1795216932680-2911833.log` both no-write assertions failed and the self-test exited 1. The clean post-repair run in `implementation/check-gen-self-test-1795216938345-2913615.log` passed. The existing page, data and 404-preservation assertions are intact.

On the committed repair, the planned generator, architecture and browser checks passed again.

| Check | Kept evidence |
| --- | --- |
| `check gen-self-test: 0` | `implementation/check-gen-self-test-1795217028162-2957592.log` |
| `check sb-arch-source-checks: 0` | `implementation/check-sb-arch-source-checks-1795217030111-2957593.log` |
| `check lead-trigger: 0` | `implementation/check-lead-trigger-1795217035051-2957591.log` |
| Configured `cheap` check | Green leaf verify receipt `b2d3f5a6-1fd9-4f76-9a27-eb258567b627` for the reviewed head. `implementation/check-cheap-1795216973526-2916699.log` |

The planned commands and cases are intact. No new findings.

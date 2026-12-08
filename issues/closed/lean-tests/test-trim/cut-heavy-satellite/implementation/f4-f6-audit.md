# F4/F6 audit — heavy-file deletions and fast-logic relocation, criterion 4 + 6

Produced during check.fix round 1 in answer to review F4 (mixed files) and F6 (nomination
holes). Inputs: `heavy-cases.json` (before record, invocation-level), `heavy-cases-after.json`
(after record, same scan on the final tree), `check-repair-final-lanes-*.log` and
`check-repair-final-lanes-percase-*.log` (post-cut lane measurements).

## F6 verdict on the nomination

The original nomination was a one-level grep whose tokens misfired on fixture directories and
unindented lines; several runner lines cited no measured seconds. The redo:

- before record: heavy-out's traced evidence (real file:line spawn/launch call following)
  for the 41 files it covers, supplemented by an invocation-level scan of the extracted base
  tree for owned files it does not cover. Import-closure references are recorded separately
  as closure, never as execution evidence. Runner lines cite heavy-out's akrogon run-check
  measurements where they exist; `test:audit-satellite-network:integration`,
  `test:renderer-expectations` and `test:renderer-sweep-gate` were never measured by any
  green run and are stated explicitly as unmeasured instead of fabricating numbers.
- after record: invocation-level scan of every tracked test-side source file plus the
  transitive import/spawn closure. Result: zero build/boot/browser invocations in any
  recurring owned test file or runner. The only surviving invocations are inside the L1
  capture tooling (`record-expectations.ts` renderSiteDist at :735 for freeze-renderer.ts;
  `run-fixture-network.ts` renderSites at :568/:612 for capture-chain-evidence.ts and
  record-fixture-weave.ts), which no test invokes — both are product capture paths, and
  `test:renderer-expectations` is `true` in package.json.
- post-cut per-case run (`check-repair-final-lanes-percase-1796633522806-3270989.log`):
  759 cases, zero failures, slowest case 3.87 s — nothing at or over 5 s remains.
- surviving owned custom runner `test:photo-relevance-rule` measured green in
  `check-repair-runner-photo-relevance-1796633548166-3282494.log` (wall under 2 s).

## F4 verdict on fast logic inside heavy files

The audit partitioned the leaf's 85 changed test-area paths:

1. 41 fully deleted files carry direct invocation evidence (heavy-out trace or the
   invocation scan): each spawned render/fixture harnesses, launched browsers, or chained
   into the capture machinery. Six files that import no heavy harness directly
   (favicon-e2e, renderer-pair-release, package-menu, package-scriptless-menu,
   page-measure-case-browser, one-client-link-e2e) were checked individually — each spawns
   the frozen render.js/render-fixture-run harness or launches chromium (heavy-out trace
   lines cited in heavy-cases.json); their assertions bind to rendered dist trees or browser
   state, which is precisely the heavy behavior the brief cuts. No relocation candidate.
2. 15 deleted files with no evidence row are support assets (fixture bodies, JPEGs, the
   chain-test.ts timeout shim, deleted-runner-only helpers like photo-fixtures.ts,
   text-gate-fixture.ts, transient-fs.ts, byte-identical.ts, one-client-link fixture
   inputs). Not tests; they exist only to feed deleted heavy harnesses.
3. 15 deleted files reached only by closure classification were inspected manually. All are
   fixture-chain spine files (phases/*.ts, chain-evidence.test.ts, run-fixture-network.test.ts,
   phases-run-fixture-network.test.ts, chain-font-fixture.ts, record-model-artifacts.ts,
   one-client-link-e2e-runner.ts, site-design-chain.test.ts) whose cases run chain steps over
   the seeded fixture network — heavy-bound by construction. Two notes:
   - `site-nav-routes.test.ts`: the nav-routing rule it chained is covered post-cut by the
     relocated packageNav cases in `variant-assignment.test.ts` (F2) plus the fast SEO
     `nav-routes.test.ts` survivor in the serial lane.
   - `boundary-test.ts` (persona→sitemap handoff): its two assertions re-run the real
     generators in-process. Both generators carry their own contract suites
     (`arch-define-entity/test/generate-persona.test.ts`,
     `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — generateSitemap is
     exercised across site types there). The cross-generator combination was a chain-context
     integration assertion; the generator handoff contract itself (HandoffInputs consumed by
     generate-sitemap) is type-level and unit-covered. Judged not a distinct fast behavior
     worth a new file.
4. Mixed surviving files: `network-plan.test.ts` replan c10 (83.9 s) is replaced under F3
   with a 2.9 s crash-recovery case. The remaining edits to surviving files
   (rework-content-review, body-binding, satellite-ledger-concurrency, about-titles-plan,
   appended-page-records-e2e, topic-ownership-fixtures) remove obsolete explicit timeouts —
   no case content deleted. The satellite-ledger-concurrency interleave cases (a data-loss
   risk row) survive intact and run in 2.4 s.
5. `chain-timeout.test.ts` (62.5 s + 14.5 s pre-cut): its deadline enforcement tested the
   chain harness's own teardown, which no longer exists. Nothing to relocate.
6. `chain-capture-private-browser.test.ts` browser-binary resolution order (CDP_BROWSER_BINARY
   then CHROMIUM_PATH) is product behavior owned by the capture library in
   `_shared/libraries/`, outside this leaf's area (the hook-shared leaf's zone); the
   slow cases that exercised it required real browser launches.

Conclusion: no deletable fast logic was lost. The one compact replacement the brief required
(c10 crash recovery) exists; the zero-invocation after record and the sub-5 s per-case log
close criteria 3, 4, 6, 7.

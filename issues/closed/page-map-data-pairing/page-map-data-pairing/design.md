# Design: page-map-data-pairing

## Binding decisions, verbatim

### Signposts (issues/chart/built-output-gates/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Gate evidence (issues/chart/built-output-gates/forks/gate-evidence.md, Taken)

A's picks under full autopilot, not operator words.

- F6: as merged. `render-paragraph-coverage` reads `(route, data_file)` pairs from `.page-map.json` and never walks unmapped files. It handles `data_file` with or without `_approved/` once, keeps `data_file: null` skipped and `.ts` in `skippedFiles`, and keeps the halt for a mapped file that is missing or has no built page. The `ANALYTICS_SINK_PATH` skip and the two #458 fixtures go. `approved-page-data.js` is unchanged. Limit stated in the leaf: no gate proves an unbound JSON file was meant as a page. Dissent: C (stop mirroring the sink and `ui/`).

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `route-pairing.ts`, and `coverage-core.ts` where it consumes them.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/**`, including deleting `halt-analytics-sink-nested-same-name/` and `halt-analytics-sink-unmapped-json/` and updating `pass-analytics-sink-skipped/expected.json` and `pass-restored/expected.json`, whose unbound skipped files are no longer discovered (B).
- `.claude/hooks/tests/analytics-sink-skip.test.ts`, which pins the deleted analytics skip and both unmapped-file halts: rewritten to the page-map property or deleted with its reason (signpost 4a) (B,D).

Consumers of the changed state:
- `.page-map.json` is written by `kit/pattern-page-map-writer.cjs`. Completeness of the map stays with `verify-page-map.js` and `verify-composition-coverage.js`. Limit: no gate proves an unbound JSON file was meant as a page.
- `.claude/hooks/tests/approved-render-coverage.test.ts` calls the extractor directly (`extractDataFiles`, `skippedFiles`). It stays passing, and changes only where it pins the removed walk (B,D).
- `dev-build-astro/scripts/approved-page-data.js` keeps mirroring into `_approved/` as today. Readers in `dev-build-emdash` resolve through `_approved/`.

Excluded:
- `approved-page-data.js` (C's change to stop mirroring the sink and `ui/` was rejected).
- `image-slot-coverage` `slot-discovery.ts` (off route, unverified).

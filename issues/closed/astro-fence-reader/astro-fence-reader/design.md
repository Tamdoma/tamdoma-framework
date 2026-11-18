# Design: astro-fence-reader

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

- F7: as merged. `verify-href-gate.js` `frontmatterPrerendered` and `composition-checks.js` `extractRenderOrder` use `splitFrontmatter`. The splitter accepts a closing fence at end of file and an empty block, keeps today's no-match result for an unclosed fence (no throw, since its callers are unguarded), and a file with no fence stays valid. No dissent.

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` `splitFrontmatter`.
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` `frontmatterPrerendered`. `built-link-orphans` also edits this file (exporting the anchor walk), which is a merge-order matter only.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` `extractRenderOrder`.
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/**`, the `test:sb-scan-helpers` cases, and Check 16 cases in `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` through `checkCompositionParity`, since `extractRenderOrder` is private (B,D).

Consumers of the changed state:
- Other `splitFrontmatter` callers (`structure-checks.js`, `css-checks.js`, `generate-status-pages.mjs`) destructure `{frontmatter, body}` unguarded, so the return shape and the no-throw behavior stay.
- A charting probe showed `@astrojs/compiler` gives no diagnostic for an unclosed fence, so the build does not catch it either.

Excluded:
- A Babel retry loop over candidate fences, and a lone `---` line inside a template literal (outside #654).
- `dev-build-emdash/scripts/lib/route-families.ts`.

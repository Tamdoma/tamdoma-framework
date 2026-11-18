# Design: schema-route-identity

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

- F2: Q1 O1, Q2 O1 as reshaped over three rounds.
  - Route keys go through `readUrlPolicy` and `fileUrl` from `dist/.build-origin.json`.
  - Tokens follow the injector's order. Defaults cover only `site-url` and `home-url`, as `new URL('/', record.site).href`, and `binding.tokens` override. Route-fact tokens get no default because they come from page data the verifier cannot rebuild.
  - Any expected id or `required_relationships` endpoint that still holds a token is unproven. It prints a recorded skip grouped by token name with a route count, never `SCHEMA_MISSING_ID` or `SCHEMA_PLANNED_CONTENT_MISSING` against a bracket literal. A real emitted bracket is still caught by `SCHEMA_RESIDUAL_TOKEN`.
  - The existing wildcard matcher runs first. Literal ids compare as WHATWG URLs when both parse as absolute URLs, otherwise as exact strings. Same-page `collectIds` stays exact.
  - All seven `scripts/fixtures/schema-conformance/*` fixtures whose record and dist disagree are rebuilt so record, plan tokens and emitted ids agree.
  - No producer doc is edited. Rejected: build record wins (contradicts the injector), plan-wide token map and parser refusal (a second owner and a second check), B's facts-file read (standalone `build-verify` has no facts file). Dissent: B (O3), E (refusal).

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (`resolveTokens`, `idMatcher`, `inspectRoutes`, `verifyPlannedContent`, route keying and the summary).
- `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/**`, all fixtures: the seven whose file shape contradicts their record, and those whose record `site` disagrees with their plan and HTML (`dangling-id`, `double-jsonld`, `residual-token`, `unreadable-binding`, `wrong-scope`) (C).

Consumers of the changed state:
- `_shared/libraries/file-route` `readUrlPolicy` and `fileUrl` are reused as they are. They read the record `kit/pattern-build-origin.cjs` writes.
- `_shared/scripts/inject-schema-facts.ts` merges `{...globals, ...routeFacts, ...binding.tokens}`. The verifier mirrors that order and does not import or change the injector.
- `.claude/hooks/tests/schema-spine.test.ts` runs recorded worker pages that emit `https://spine.example.com#organization`. URL comparison keeps them passing.
- `SCHEMA_RESIDUAL_TOKEN` in `inspectRoutes` still catches a page that emits a bracket literal, so the unproven skip hides no real defect.

Excluded:
- The schema producer docs, `_shared/libraries/schema-plan`, `inject-schema-facts.ts` and `check-seo-plan.ts` (no producer or plan change, so no `schema-spine` re-record).
- A plan-wide token map, a parser refusal for unbound tokens, and reading the facts file (rejected in F2).

# Design: deployed-redirect-check

## Binding decisions, verbatim

From issues/chart/redirect-continuity/forks/deployed-check.md, "## Taken" (A's picks under full autopilot, 2026-11-12):

- 1: 1a. Decided by 3a (one verdict, two callers, existing probe and contribution mechanism) and 7a (checked at go-live, not by hand later). Rejected 1b, 1c.
- 2: 2a. Decided by 2a's evidence and 4a (host behavior has no producer in this lane, and a temporary hop reaches production silently). Rejected 2b. Standing dissent: C (host hops report-only).
- Dependency: blocked by exact-final-urls (D): without it, maps frozen today fail this check after cutover. No dependency on deploy-lane transport (C, D).
- Change to what blocks (N4 late item): go-live halts on a failing old URL or a temporary or non-canonical host hop when the extension's map is present.

Correction, 2026-11-12 (A, leaf drafting, after the contribution-gate finding; binds where it changes 1a):
- The extension's go-live contribution stays (one mechanism, 3a). The manifest check in `extension-verify-gates.test.ts` changes from "the target phase exists in every attaching blueprint" to "the target phase exists in at least one attaching blueprint", which still catches a misspelled target and matches the documented gate list and the runtime merge. This narrows a check, so it joins this fork's N4 late item.
- In `technical-seo-fix`, which has no go-live, the standalone command named in the extension text is the live check (1a's second caller), unchanged.
- Rejected: declaring `approved_redirect_map_path` on `deployment-go-live` in the three website blueprints with "run when the file exists" (three blueprint edits that know this extension's path, and a missing file silently skips the check); a per-blueprint `blueprints:` field on contributions (a new manifest field).
- A no on the N4 late item cuts the go-live call and the halt; the standalone command after go-live stays the check for every blueprint.

Correction, 2026-11-12 (A, leaf-review exchange with B, C, D; binds where it changes 1a and 2a):
- Host forms are the non-canonical names the deploy declares (go-live: `config.worker.custom_domains`; standalone: `--host`), not a guessed www/apex twin; the sample row is the first `redirect` or `merged` row with a same-site target by sorted source, and only the root is sampled when none exists (B, D).
- A URL that cannot be observed fails as "not observed", named apart from a wrong answer (C, D).
- The standalone command is a script named in the extension text with no new skill route (A, C).
- The go-live probe honors each hop's scheme, host and port, pinned to the verified address the readiness collection returns; the readiness collection returns that address and its resolver instead of the old-URL paths joining the readiness probe, since `excluded` rows answering 404 would fail readiness (A, B).
- Every go-live result states `old_url_check: run | not requested | skipped (dry run)`; a halt's context carries the full verdict; the way forward after a halt reruns the standalone command (B, C, D).
- #601 is delivered in parts: its retention parts land in leaves supplied-url-inventory and reasoned-map, and this leaf delivers its live check and recrawl step (C).

The options those answers chose, from the same fork's Question:

- 1a: one verdict function owned by `test-verify`, fed observed hops: go-live calls it when the extension contributes `approved_redirect_map_path`, using `createRouteProbe` extended to return every hop; a `test-verify` command runs it standalone with plain fetch for `technical-seo-fix` and reruns, named as a step in the extension text. Rejected 1b: only a standalone script after go-live (skipped under launch pressure). Rejected 1c: check on workers.dev at bring-up (review mode runs a Worker in front of assets, which bypasses `_redirects`).
- 2a: `redirect` and `merged` rows, each emitted source form: exactly one 301 whose Location is the target, and the target answers 200 directly; `external` rows: the 301 and exact Location, the outside page observed only; `live-route` rows: 200 directly; `excluded` rows: requested and their status reported, not judged; `http://` and the www/apex twin of `/` and of one redirect source: every hop 301 or 308, ending at the canonical https target answering 200, hop count reported. Any failure halts go-live completion naming each URL (a new block, N4). Rejected 2b: host hops reported only (a temporary host hop ships unseen).
- Pitfalls avoided: failures after cutover cannot be undone, so the check reports every failing URL at once and the way forward is decisions, emit, rebuild, redeploy and rerun; requests are public and unauthenticated on the canonical host from the deploy record, never a guessed host.

From issues/chart/redirect-continuity/forks/retention-recrawl.md, "## Taken": 2: 2a (an operator step in the extension text and in the go-live summary when the map is present: submit the old URLs, inventory path named, to Search Console as a temporary sitemap). Rejected 2b: a hosted sitemap or API submission (needs hosting choices and account access, N8). N8 stays pending for the operator; automation is deferred. Home: this leaf.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 3a (one shared part), 4a (a new block only where no producer guarantees the property; the operator decides), 5a (outside behavior proven by recorded real replies), 7a (no late surprise after an irreversible step). This leaf waits on the N4 late item (go-live halt, pending); a no cuts the go-live call, the halt and the manifest-check change (criterion 6, the go-live parts of criterion 7 and the extension contribution), and the standalone command after go-live is the check for every blueprint (correction below).

Exclusions, each owned elsewhere: exact final URLs and emitted forms (leaf exact-final-urls, prerequisite); the shared DNS query and pinned-fetch moves in deploy-lane leaves pages-public-liveness and shared-dns-query, which also edit `domain-readiness.ts` (file overlap, not a dependency); Search Console automation (deferred, N8); a guard against a build that skips the extension (Off route).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: no live call during the leaf. The platform answers the verdict judges were observed at charting (production GETs on a live consumer site and probe P1); the leaf's proofs replay those shapes as recorded hops (criteria 1 to 3) and as local HTTP and TLS listeners, which are the real HTTP boundary for the standalone command (criterion 4) and the extended probe (criterion 5). Go-live (criterion 6) is proven through `runGoLive`'s existing dependency seams in `dev-cf-workers-deploy/test/deploy-core.test.ts` (injected readiness dependencies and route probe), not by a real cutover. Each new verdict rule shows one deliberate break turning its case red. Criterion 7's manifest part is proven by `extension-verify-gates.test.ts` with a two-blueprint fixture; the merge of contributions into the go-live handoff is done by the orchestrator agent while drafting (no code composes contributions), observed once in a real consumer run (forks/deployed-check.md Findings) and not re-proven by the leaf. Fixture hosts are `example.com` names (N6 default).

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-verify/scripts/`: one verdict module (pure: map, canonical host, declared hosts, emitted forms, observations in; verdict out) and the standalone command `verify-deployed-redirects.ts`; the emitted-forms rule is test-verify's own copy from leaf exact-final-urls, never imported from the emitter.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`: `createRouteProbe` (returns the hop list per path, follows each hop's scheme, host and port; the readiness verdict keeps reading the final status) and `collectCustomDomainReadiness` (returns the verified address and its resolver for the old-URL call); `deploy-core.ts` `runGoLive` (the call after `assertReadyCustomDomain`, the new halt through `writeFailure` with the verdict as context, the evidence and summary lines including `old_url_check`); `scripts/libraries/halt-codes.ts` (one new code); `scripts/libraries/contracts.ts` (`RouteObservation`, `GoLiveHandoff`, `GoLiveEvidence`); `data/deploy-handoff.schema.json` (two optional inputs; the schema uses `unevaluatedProperties: false`) and `data/deploy-log.schema.json` (the verdict in go-live evidence); `dev-cf-workers-deploy/SKILL.md` handoff keys and `subroutines/phases/go-live.md` (optional inputs `approved_redirect_map_path`, `existing_url_inventory_path`).
- `.claude/extensions/redirect-continuity/extension.yaml` (`contributions[]` to `deployment-go-live`) and `extension.md`.
- `.claude/hooks/tests/extension-verify-gates.test.ts` `contributionTargetFindings` (at least one attaching blueprint holds the target phase) and a two-blueprint fixture under `.claude/hooks/tests/fixtures/extension-verify-gates/`.
- Tests: the verdict and command cases beside the redirect-continuity fixture suite; probe and go-live cases in `dev-cf-workers-deploy/test/deploy-core.test.ts`, where `createRouteProbe` is tested today.

Literal interfaces:
- Observation: `{ url, hops: [{ status, location? }], error? }` per requested URL; `error` marks "not observed".
- Verdict: `{ verdict: "PASS" | "FAIL", urls: [{ url, row_source, disposition, hops, result: "pass" | "fail" | "recorded" | "not observed", reason? }] }`.
- Standalone CLI: `--approved-map <path> --canonical-host <host> [--host <name>]... [--inventory <path>]`.
- Go-live result line: `old_url_check: run | not requested | skipped (dry run)`.

States this change alters and their consumers:
- `createRouteProbe` result gains hops. Consumers: `collectCustomDomainReadiness` and `classifyReadiness` read final status; `RouteObservation` comes from `scripts/libraries/contracts.ts`. Readiness evidence for existing projects stays unchanged; hops enter only the go-live old-URL evidence.
- The `http://` forms need a plain request on port 80 and host forms change host mid-chain; the probe pins every hop on the deploy's declared hosts to the verified address and refuses a hop to any other host as a failure, so requests stay on the deploy record's names.
- Go-live gains a halt after cutover. Consumers: the go-live phase's operator flow and its halt reporting; the way forward is decisions, emit, rebuild, redeploy, then the standalone command.
- Contributions: the extension now targets `deployment-go-live`, present in the three website blueprints and absent from `technical-seo-fix`. The manifest check accepts a target phase present in at least one attaching blueprint; the runtime merge already skips blueprints without the phase, so `technical-seo-fix` composes as today and its live check is the standalone command.
- Open for the plan: join mode (`runJoinGoLive`, the early return on an offer slug) either runs the check or records `old_url_check: not run (join mode)`, never silent; how the standalone command's subprocess test reaches a local TLS listener (for example `NODE_EXTRA_CA_CERTS` or a port seam).

Dependencies: blocked by exact-final-urls (consumes its emitted-forms rule and exact maps). Waits on the N4 late item before handoff.

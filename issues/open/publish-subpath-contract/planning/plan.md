# Planning Brief

Imported seed: `issues/open/publish-subpath-contract.md`

## User Intent Snapshot

Requested change: Turn the mockup publish path's unstated subpath-safety assumption into a stated, enforced contract so a publish whose artifacts cannot render under the per-client serving prefix fails deterministically instead of reporting success.
Outcome sought: The framework can never hand an operator a client review link to a surface that cannot resolve its own stylesheets, images, or internal links.
Why this matters now: A real client review round served a structurally broken page — every subresource 404'd under the prefix — while both blocking publish gates passed and the operator was told the publish succeeded.
Constraints and exclusions: The consumer's choice of what to publish, its hosting/deploy configuration, the annotation-widget decision, and the site's own content defects are out of scope. Existing upload mirror semantics, empty-folder refusal, remote-set equality, and the two-tier reachability/identity liveness model must not be weakened.
Decision trigger: The four structural forks (enforcement location, integrity mechanics, rejection-vs-rewrite, scan breadth) are operator-locked below; planning must settle the typed-halt placement and the concrete check design within those locks.

## Scope

Three framework surfaces:

1. **The publish contract's input precondition** — `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` never states what must be true of caller-supplied artifacts for them to be safely servable under `/<client_slug>/`.
2. **The upload command's pre-validation hook** — `validateMockupFiles` in `integrations/lens/shared.ts` rejects on filename/size/path shape only; it never reads file content, so root-absolute references pass untouched. Operator-locked: this hook is where the subpath-safety scan lives, extended to read HTML content and reject root-absolute reference values in HTML attributes (`href`, `src`, `srcset`, `poster`, `action`, and equivalent reference-carrying attributes). CSS `url()` contents and JS path literals are out of scan scope.
3. **The liveness contract's tiers** — reachability (doctor) and identity (publish Step 5, one-URL round-trip) are both implemented and both structurally blind to a published surface whose every reference 404s. Operator-locked: the integrity tier closes via the static pre-transport scan only; Step 5 stays a one-URL identity round-trip, and the publish contract records that surface integrity is proven pre-transport by the enforced precondition rather than by post-upload subresource fetches.

## Non-Goals

- The app-local decision about what artifact the consumer should publish.
- The consumer's hosting and deploy choices.
- Whether the delivery surface should carry the annotation widget.
- The reviewed site's own content defects.
- Weakening the upload command's empty-folder refusal, mirror semantics, remote-set equality check, or the two-tier reachability/identity liveness model.
- The opt-in rewrite lane (root-absolute → prefix at upload time). Operator-locked out of this issue: rejection is the only behavior shipped; the publish contract may document rewriting as a possible future opt-in lane, never a default.
- Scanning CSS `url()` contents or JS path literals; the scan covers HTML attribute references only.
- Post-upload subresource fetching in the liveness step.

## Deliverables

- Publish contract prose stating the subpath-safety precondition, citing the gallery generator as the reference implementation.
- A subpath-safety check that deterministically rejects a publish whose artifacts carry root-absolute subresource or link references, with a typed halt naming the offending references.
- An integrity-tier closure so the blocking liveness step distinguishes "entry document returned bytes" from "published surface resolves its own references."
- A fixture asserting the gallery generator's relative-href property.
- Fixture coverage for the failure shape: a root-referencing artifact is rejected or flagged, never silently published as success.

## Inputs Reviewed

- Seed report: `issues/open/publish-subpath-contract.md` (imported; `seed_path` in `state.yaml`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — publish contract, Step 3 upload composition, Step 5 identity round-trip.
- `.claude/skills/dev-lens-connector/SKILL.md` — two-tier liveness invariant, halt-code inventory.
- `integrations/lens/commands/upload.ts` and `integrations/lens/shared.ts` (`validateMockupFiles`) — mirror semantics and the content-blind pre-validation hook.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — relative-href reference implementation.
- `.claude/docs/reference-index.md` — lens connector and integration rows.

## Findings

- The pre-validation hook (`validateMockupFiles`, `integrations/lens/shared.ts`) checks extension, byte size, and path shape only. It has no content reader. Confirmed live.
- The identity round-trip (publish Step 5) fetches exactly one URL — the gallery index — and matches title plus variant-link markers. Confirmed live.
- The gallery generator emits `href="./<file>"` relative links, and `verify-connector-fixtures.ts` already asserts those relative hrefs for multi-variant and single-variant galleries. The remaining fixture gap is contract-level coverage across every generated reference form plus the upload rejection path. Confirmed live.
- `MOCKUP_CONTENT_NOT_SERVED` exists in the SKILL.md halt inventory with context `{ url, status?, expected_title, expected_link_marker, miss_class? }` — the vocabulary for a served-content integrity failure is in place; the check scope is the gap.
- Upload pre-validation failures throw plain `Error`s in the integration command, not typed connector halt codes; the typed-halt boundary today lives in the connector subroutines.

## Decision Framing

Operator-locked in the planning grill (settled; not to be re-opened):

1. **Enforcement location** — the scan lives in upload command pre-validation (`validateMockupFiles`), guarding every caller of the mirror command.
2. **Integrity tier mechanics** — static pre-transport scan only; Step 5 stays a one-URL identity round-trip.
3. **Rejection vs rewrite** — reject-only in this issue; the rewrite lane is deferred and documented as a future opt-in option at most.
4. **Scan surface breadth** — HTML attribute references only; CSS `url()` and JS literals excluded.

Remaining forks for consultant planning:

1. **Typed-halt placement** — upload pre-validation throws plain `Error`s; typed halt codes live at the connector boundary. Where does the "artifact not subpath-safe" typed halt materialize: a new halt code in the connector inventory mapping the command's rejection, reuse of `MOCKUP_CONTENT_NOT_SERVED` (whose "served" semantics fit poorly pre-transport), or a typed violation shape inside the command surfaced through the connector?
2. **Reference classification rules** — the exact predicate for "root-absolute": values starting `/` versus allowed forms (relative, `./`, `../`, `#fragment`, `https://`/`//` external, `mailto:`/`tel:`, `data:`). Including how to treat a root-absolute value that already begins with the serving prefix.
3. **HTML parsing approach** — full parser dependency vs bounded regex/tokenizer lane consistent with the integration's existing dependency posture.

## Detailed Checklist

To be expanded by consultant planning passes; inherited from seed acceptance criteria:

- [ ] State the subpath-safety precondition in the publish contract, citing the gallery generator as the reference implementation and recording that integrity is proven pre-transport.
- [ ] Extend `validateMockupFiles` to read HTML file content and reject root-absolute values in reference-carrying HTML attributes, naming each offending file and reference.
- [ ] Settle and implement the typed-halt placement for the rejection (remaining fork 1).
- [ ] Fixture-assert the gallery generator's relative-href property.
- [ ] Fixture the failure shape: root-referencing artifact rejected at pre-validation, never a silent success; plus passing fixtures for relative, fragment, external, and non-HTML uploads.

## Acceptance Criteria

- [ ] The publish contract states the subpath-safety precondition for artifacts it serves under a path prefix.
- [ ] A publish whose artifacts carry root-absolute subresource or link references fails deterministically, with a typed halt naming the offending references — rather than succeeding and serving a broken surface.
- [ ] "Publish succeeded" entails "the published surface resolves its own HTML references under the prefix," proven by the enforced pre-transport precondition (operator-locked mechanics: static scan only; the one-URL identity round-trip is unchanged).
- [ ] The gallery generator's relative-href property is asserted by fixture, not merely observed.
- [ ] Fixture coverage for the failure shape: a root-referencing artifact published under a prefix is rejected at pre-validation and does not report success.
- [ ] No rewriting behavior ships in this issue; if the publish contract mentions rewriting, it names it as future opt-in only — the operator is never told they published one artifact while a different one is served.

## Done Means

A publish round can no longer report success while serving a page whose HTML references cannot resolve under the client prefix; the precondition is written in the publish contract, enforced by the upload pre-validation scan before transport, and covered by fixtures on both the rejection and the gallery's relative-href guarantee.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for the lens connector skill, its scripts, and the integration surfaces (partial read: Skills and Integrations rows for lens; other sections irrelevant to this issue).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - the publish contract: serving prefix, gallery generation, upload composition point, identity round-trip scope.
- `.claude/skills/dev-lens-connector/SKILL.md` - two-tier liveness invariant and `MOCKUP_CONTENT_NOT_SERVED` halt inventory.
- `integrations/lens/commands/upload.ts` - mirror pipeline: pre-validation call site, batched POST, prune, remote-set equality authority.
- `integrations/lens/shared.ts` - `validateMockupFiles`, the content-blind pre-validation hook.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` - relative-href reference implementation (`href="./..."`).
- `.claude/docs/llm-context.md` - framework vocabulary for integrations, skills, subroutines, and typed blocking contracts.
- `.claude/docs/framework-overview.md` - integration ownership and client-review workflow context.
- `integrations/docs/integration-contract.md` - runner-command ownership and integration module contract.
- `integrations/_runner.ts` and `integrations/_internal/errors.ts` - command failure serialization boundary; thrown error messages are emitted to stderr without structured error fields.
- `integrations/tests/lens.test.ts` - existing upload helper, zero-network pre-validation, mirror, and error-context coverage.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - existing typed-halt and gallery fixture coverage, including current relative-href assertions.
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - executable connector halt-code inventory and `ConnectorHalt` type.
- `package.json`, `bun.lock`, and `node_modules/node-html-parser/dist/nodes/html.d.ts` - installed HTML parser dependency and attribute traversal API.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` - existing repository use of `node-html-parser` for HTML attribute inspection.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` and `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` - existing parse5 traversal is skill-local, confirming it should not become an integration dependency solely for this issue.

## Doc/Code Tensions

Seed-inherited tensions, each re-resolved against live surfaces during this import pass:

1. **Confirmed** — subpath-safety is documented as a gallery-generator property (`publish.md` Step 2, `generate-gallery.ts` header comment) and never stated as a precondition on caller-supplied artifacts anywhere in `publish.md` or `SKILL.md`.
2. **Confirmed** — `publish.md` Step 5 language ("confirm content round-trip") reads as a published-surface check; the implementation scope is one URL with two content markers. The equivalence holds only for single-document artifacts and the contract does not mark where it ends.
3. **Confirmed** — `validateMockupFiles` (`integrations/lens/shared.ts`) rejects on extension, size, and path shape; it never opens file content.
4. **Terminology carried forward** — mockup host, review link, start URL, publish connector subroutine, upload runner command, variants vs refined canon; "mockup" refers only to the client-review artifact.
5. **New, minor** — the seed calls the pre-validation rejection surface a "typed error"; live upload.ts throws plain `Error`s. Typed halt codes live at the connector-subroutine boundary, not in the integration command. Planning must place the new typed halt accordingly.
6. **Corrected during the independent-position pass** — the imported brief said the gallery generator's relative-href property lacked fixture coverage. Live `verify-connector-fixtures.ts` already checks `href="./<variant>"` for both multi-variant and single-variant output. Implementation should preserve that coverage and extend it to the complete generated-reference contract rather than claim to add the first href fixture.

## Addendum Log

- 2026-07-13: Imported from portable seed `issues/open/publish-subpath-contract.md`; all seed-asserted contracts re-confirmed against live surfaces.
- 2026-07-13: Planning grill round 1 — operator locked enforcement at upload pre-validation, static-scan-only integrity, reject-only (rewrite deferred), and HTML-attribute-only scan breadth.

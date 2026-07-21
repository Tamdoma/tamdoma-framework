# Position

The implementation should be a narrow two-boundary repair: make the audit judge final page-local DOM truth, and make the weaver prove the exact source and manifest it owns. The approved planning decisions are technically compatible with the existing architecture and do not require a readiness schema migration.

The audit repair must start by deleting its producer-invalid top-level `LinkPlan.links` path. The live producer schema requires `pages`, requires every page's `client_link`, and closes both object shapes against undeclared properties; continuing to tolerate `links` would preserve the fixture-only contract that caused the false pass. (`.claude/skills/write-network-link-plan/link-plan.schema.json`)

The check should return its own typed `CheckResult`. Today `runNamedCheck` discards check-specific success evidence, `checkLinkPayload` searches concatenated HTML with `includes(url)`, and `failPerSite` serializes `checks: []` after a halt. A rich result plus a specific halt subtype is the smallest change that preserves evidence without refactoring unrelated checks. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`)

Page resolution needs one explicit adapter: planned `home` maps to built `index`; every other plan slug is matched against the existing sorted HTML inventory. The planner's shipped examples use `home`, while `slugForHtml` names root output `index`, so omitting this adapter would turn the soundness fix into a home-page false failure. (`.claude/skills/write-network-link-plan/examples/link-plan.example.info_or_blog.json`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`)

DOM matching should use the already installed and audit-version-gated `node-html-parser`, compare normalized full `URL.href` values, and classify position by `<footer>` ancestry. Origin-only comparison is not acceptable because the shared normalizer intentionally returns only scheme/host/port. (`package.json`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`; `.claude/workspaces/seo/satellite-network/lib/origin.ts`)

The weave repair should extend `assertNoSilentlyDroppedClientLinks`, not introduce a second validation abstraction. Dispatch currently writes pages, manifest, and refusals but never invokes that guard; the documented post-weave procedure only checks manifest-or-refusal presence and therefore does not prove emitted source bytes. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`; `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`; `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`)

# Recommended Direction

1. **Pin audit behavior first.** Add a scoped producer-valid fixture builder and cases for all-present, one/all missing, wrong page, wrong position, raw Markdown, full-URL differences, and planned `home` versus built `index`. Keep unrelated shared fixtures stable because the existing `makeSite` helper drives many independent audit cases. (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`)
2. **Return rich link-check results.** Make `checkLinkPayload` produce deterministic planned/present/missing evidence for pass and fail. Let `runNamedCheck` return it directly. Carry the failed result through a specific halt subtype so only this evidence-aware failure changes `failPerSite`; other halt behavior remains untouched. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`)
3. **Use existing readiness fields.** Serialize stable evidence into `details` and leave `evidence_paths` empty at the current bounded scale. The closed schema already permits those fields and fixes `_schema_version` at `1.0.0`; adding a property or size threshold would be unnecessary scope. (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json`)
4. **Emit explicit footer HTML.** Replace `<footer>[text](url)</footer>` with an escaped `<footer><a href="url">text</a></footer>`. Preserve body Markdown sentinel replacement and refusal behavior exactly. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`; `.claude/workflow/protocols/editorial-justification.md`)
5. **Validate actual emitted source.** Extend the existing no-silent-drop guard with page bytes and invoke it after dispatch writes pages/manifest/refusals. Update the post-weave procedure to describe source/manifest/refusal parity. (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`; `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`)
6. **Use boundary regressions unless the peer identifies a production-equivalent renderer harness.** No Markdown renderer is present in the directly relevant dependencies/tests, and Bun 1.3.4 does not expose `Bun.markdown`; adding a renderer solely to demonstrate a CommonMark rule has more net complexity than asserting explicit escaped footer HTML at weave and rendered DOM truth at audit. (`package.json`; `bun.lock`; `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`)

# Risks

- Extending every `AuditHalt` with nullable evidence would weaken the error contract. Prefer a specific evidence-carrying subtype and branch on that real runtime state.
- Reusing `normalizeOrigin` would accept wrong paths, queries, or fragments; use full URL normalization locally.
- Mutating the global audit fixture shape could produce unrelated failures and hide whether the client-link matrix itself is correct.
- Source substring checks can be fooled by unrelated prose. Match the exact representation emitted by the injection helper and separately rely on final DOM audit for rendered truth.
- Direct footer HTML without context-specific escaping creates malformed markup or injection risk for hostile plan data.
- A new Markdown-renderer dependency may not match the actual Astro renderer and could create false confidence rather than closing the production boundary.

# Simpler Alternative

Do not create evidence artifact files, do not bump schemas, and do not add a general check-runner result framework. Keep evidence inline, special-case the one rich check in `runNamedCheck`, preserve all existing generic checks, emit explicit footer HTML, and validate at the existing weave/audit boundaries.

# Checklist

- [ ] Replace legacy top-level link-plan typing and fixtures with required per-page placements.
- [ ] Add explicit `home` → `index` page resolution and missing-page evidence.
- [ ] Parse each planned page independently with `node-html-parser`.
- [ ] Match full normalized URL and footer ancestry; never aggregate HTML or inspect anchor text/type.
- [ ] Return deterministic pass evidence and retain deterministic fail evidence through the halt path.
- [ ] Keep readiness schema/version unchanged.
- [ ] Emit escaped explicit footer anchors while preserving body sentinel/refusal semantics.
- [ ] Extend and invoke the existing post-weave guard on emitted page bytes, manifest, and refusals.
- [ ] Update post-weave contract text.
- [ ] Run content-weaver tests, audit fixtures, hook typecheck/verify, and framework verification.

## Rebuttal Addendum

Claude and I agree on the behavior, sequencing, fixtures, DOM matching, evidence fields, schema stability, and weave/audit ownership split. The peer review improves one part of my original shape, but I disagree on two execution details.

### 1. Evidence should travel on a specific halt subtype, not an optional field on every `AuditHalt`

Claude correctly identifies the two missing carriers: `runNamedCheck` manufactures pass results, and `failPerSite` discards failed-check evidence. I agree that `checkLinkPayload` must return its own pass `CheckResult` and that the fail path must carry the failed result into readiness. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`, `AuditHalt`, `failPerSite`)

I do not agree that `AuditHalt` itself should gain `checkResult?: CheckResult`. That makes every halt legally carry an unrelated check result even though only evidence-aware check failures have one. A small `CheckResultAuditHalt extends AuditHalt` with a required `checkResult` keeps the state representable in the type system: ordinary halts still have exactly code/message, evidence halts always have a result, the existing `instanceof AuditHalt` catch still accepts the subtype, and `failPerSite` can branch on `instanceof CheckResultAuditHalt`. No existing halt constructor changes. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `AuditHalt`, `runPerSite`, `failPerSite`)

This is not a general evidence framework. It is the smallest typed channel that satisfies the approved pass/fail evidence contract without adding a nullable member to every failure.

### 2. Keep manifest/refusal drop detection and emitted-source parity as two composed pure checks

Claude is right to challenge my proposal to widen `assertNoSilentlyDroppedClientLinks`. The existing function has one clear job: compare plan rows against manifest rows and explicit refusals. Emitted source parity is a distinct question and requires page bytes plus exact source representation. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertNoSilentlyDroppedClientLinks`)

The better implementation is to keep that guard unchanged, add one pure `assertClientLinkSourceParity` beside it, and invoke both from `runPerSiteDispatch` after the files and manifest/refusal structures exist. This composes with the existing drop logic without duplicating it or turning one helper into a multi-mode validator. Dispatch currently invokes neither guard, so both calls belong in its success path. (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` `runPerSiteDispatch`; `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` `## Procedure`)

### 3. Do not claim the blueprint Stage A test is a production Markdown renderer

Claude correctly keeps the renderer-backed regression as the one unresolved execution risk. The configured dependencies contain no Markdown renderer, and the content-weaver tests exercise source transforms and dispatch output rather than Markdown-to-HTML rendering. (`package.json`; `bun.lock`; `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`)

The runbook says Stage A may use a fixture Astro builder and directs operators to `bun run test:satellite-network-blueprint`, but the indexed runner only verifies that `per-site-build` maps to `dev-build-astro`; it does not spawn a build or render Markdown. Treating that test as the requested renderer-backed proof would be success-shaped but false. (`.claude/workspaces/seo/satellite-network/runbook.md` `## Fixture Replay`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `expectedPhases`)

My recommendation remains: do not add a mismatched Markdown library merely to label the test “renderer-backed.” Prove the weaver-owned boundary with exact escaped `<footer><a>` source plus source/manifest parity, and prove the shipped boundary with page-local DOM audit fixtures. If implementation synthesis insists on a before/after rendering oracle, it must name and wire a real production-equivalent Astro build harness; the currently registered Stage A test is not that harness.

### 4. Two audit details must remain explicit

- Planned `home` must map to built `index`; Claude's reuse of `htmlFiles`/`slugForHtml` is sound only with that producer-to-build alias because live planner examples emit `home`. (`.claude/skills/write-network-link-plan/examples/link-plan.example.info_or_blog.json`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `slugForHtml`)
- Keep all evidence inline for this issue. The readiness schema already carries `details`, while `checkLinkPayload` has no audit-output path and no demonstrated overflow case. An optional “if too large” artifact branch would add an ungrounded threshold and IO mode. (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` `checks`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `checkLinkPayload`)

With those adjustments, the execution brief is nearly settled: adopt Claude's composed two-guard weave structure, retain the specific evidence-halt subtype, make the home alias explicit, keep evidence inline, and resolve the renderer proof honestly rather than treating the structural blueprint test as a build.

## Addendum Log

- Scaffold created during portable seed import of `client-link-enforcement`.
- Added Codex's independent implementation position from the approved planning synthesis without reading the peer implementation position.
- Implementation rebuttal round 1: accepted separate composed source-parity/drop guards; retained a specific evidence-halt subtype, explicit `home`→`index`, inline-only evidence, and rejected treating the structural Stage A blueprint test as a renderer.

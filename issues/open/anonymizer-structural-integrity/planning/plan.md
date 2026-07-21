# Planning Brief

Seed: `issues/open/anonymizer-structural-integrity.md`

## User Intent Snapshot

- Requested change: Make the DOM anonymizer structurally safe — anonymized pages must stay well-formed and keep their stylesheet references — and make `verify-post-anonymization` actually fail when they do not.
- Outcome sought: No anonymizer run can ship a structurally corrupted or unstyled page under `status: "ok"`; every HTML-mutating pass is constrained by a shared guard that attributes any structural loss to the producing pass.
- Why this matters now: One site shipped every page missing its stylesheet `<link>`, `</head>`, `<body>` open, and `<header>` open while the run's summary artifact reported `ok` and verification passed.
- Constraints and exclusions: The one-off dist patch on the affected site is out of scope. Existing fingerprint/`_astro`/primitive-class checks must not be weakened. Cross-site pairwise audit stays out of the hot path.
- Decision trigger: The verifier check set, guard placement, stylesheet semantics, and detection mechanism were locked by the operator during the planning grill pass. Both consultants have converged on how to execute those locked decisions through one rebuttal round plus an operator-requested second round; planning is decided.

## Scope

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — one typed checked serializer replacing direct `serializeHtml` use in the four HTML-mutating passes, performing both a raw structural byte-signature comparison and a policy-aware canonical tree comparison; a canonical tree-shape helper beside `collectDomShape`.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`, `hash-css-classes.ts`, `re-salt-inner-content-hashes.ts`, `permute-non-semantic-dom.ts` — routed through the checked serializer with per-pass declared mutation policies.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — remove the superseded aggregate `shapePreRewrite`/`shapeBeforePermutation` gate (retain the final report `dom_shape_hash`); add the in-memory per-page stylesheet-count baseline capture/compare.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — add `html_structure_intact` and `stylesheets_resolvable` to the existing `checks` object.
- `.claude/skills/dev-anonymize-dom/test/` — new fixtures under the existing `_fixtures` tree and new/extended flat Bun test files.

## Non-Goals

- Re-patching the already-remediated site's dist artifacts.
- Weakening or restructuring the existing verifier checks.
- Adding cross-site comparison or any new hot-path audit machinery.
- Exact-pass attribution of the original incident: no reproducing pre-anonymization build is obtainable, and the round-2 live probe showed the observed corruption bytes cannot be emitted by parse5 full-document serialization at all, so attribution is unprovable from output evidence. The class-wide shared guard replaces it.
- A persisted baseline artifact, a configurable policy registry, a new schema, a second failure mechanism, a general DOM-diff framework, or an `HtmlNode` source-location extension.

## Deliverables

- Checked serializer in `dom-utils.ts` with three discriminated mutation policies, dual byte-signature + tree comparison, and halt via `AnonymizerHaltError` carrying one structural-integrity error code, the producing pass in `failedPass`, the relative page path, and a concise expected/actual delta.
- All four HTML-mutating passes wired through the checked serializer; superseded aggregate shape gate removed from `run-pipeline.ts`.
- Two new verifier predicate checks — `html_structure_intact` and `stylesheets_resolvable` — failing through the existing `haltPipelineFailed` lane.
- In-memory parser-backed per-page stylesheet-count baseline (captured before strip, compared after permute, before standalone verification).
- Fixture set in the existing `_fixtures` tree with three roles: observed-corrupt page (verifier coverage), deliberate deletion/reparenting page (guard coverage), malformed-comment page (labeled hypothesis probe only); plus an intact page proven through the full pipeline.

## Inputs Reviewed

- Seed report `issues/open/anonymizer-structural-integrity.md` (imported; also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` rows for the anonymizer skill and handoff schema.
- Both consultant files (`planning/claude.md`, `planning/codex.md`): independent positions, rebuttal round 1 each, and operator-requested rebuttal round 2 each.
- Live anonymizer surfaces re-confirmed during synthesis: `dom-utils.ts`, `verify-post-anonymization.ts`, `run-pipeline.ts` shape-gate lines.
- Live probe (rebuttal round 2): `parseHtml` → fingerprint-comment removal → `serializeHtml` on an unclosed-comment page.

## Findings

- `verify-post-anonymization.ts` `checks` covers exactly: `generator_fingerprints_absent`, `astro_references_absent`, `primitive_classes_absent`, `summary_schema_valid`, `report_schema_valid`, `failure_schema_valid_when_present`, `ledger_path_configured`. No structural or stylesheet assertion exists; all existing keys are boolean predicates, which the new check names follow.
- All four HTML passes round-trip through the shared `parseHtml`/`serializeHtml` in `libraries/dom-utils.ts`; `serializeHtml` is a one-line unguarded `parse5.serialize` wrapper — the single boundary the locked decision 2 names.
- `run-pipeline.ts` already computes `domShapeHash` per run, but the baseline is captured only after the strip pass, compared once before permutation, and the post-permutation `shapeAfter` is recorded into the summary without ever being compared — strip and permute sit outside the enforced window.
- `dom-utils.ts` exports `collectDomShape(source): string[]` — a flat tag-sequence walk. It is the right primitive to build on but insufficient alone: a flat ordered sequence rejects legal sibling shuffles, and a tag multiset cannot detect reparenting; the guard needs a canonical tree shape preserving parentage with order normalization scoped to declared permutation targets.
- parse5 auto-repairs malformed documents: `parse5.parse` synthesizes `<head>`/`<body>` and `parse5.serialize` always re-emits the head/body boundary while the tree-construction stage drops unmatched end tags. Two consequences: (a) a parse-based verifier check alone cannot detect the observed byte corruption — raw-byte checks must run on untouched bytes before parsing; (b) the observed corruption pattern (missing boundary tokens with surviving `</div></header>` closers) cannot be emitted by any of the four round-tripping passes as currently written.
- The unclosed-comment mechanism (a stray `<!--` swallowing the link/head/body/header span into one comment node that strip then deletes) is parse-time-invisible to both tree and byte-signature guards and, per the live probe, still serializes to a balanced document — it remains an unproven hypothesis, not attribution.
- Stylesheet `href` values change legitimately mid-pipeline (`hash-asset-filenames.ts` renames the asset directory), so the baseline compares presence/count, never exact hrefs. A `<link>` swallowed into comment text was never an active stylesheet, so the baseline is parser-backed: no pass "lost" a working reference, and the final `stylesheets_resolvable` check rejects the unstyled output without falsely attributing it to a pass.
- Failure semantics already exist: `AnonymizerHaltError` carries `failedPass`/`errorCode`/`errorContext`, and `runPipeline`'s catch quarantines the dist and emits `anonymizer-failure.json`. The anonymizer test tree already has `_fixtures/build-dist-fixture.ts` and flat Bun test files establishing fixture, quarantine, and failure-artifact patterns.

## Judge Synthesis

Both consultants agreed from the start on the skeleton: reuse the existing halt/quarantine lane, two new verifier checks, in-memory stylesheet baseline, no persisted artifacts, no policy registry. The debate resolved four real forks, each on evidence rather than authorship:

1. Guard placement — Codex's checked serializer in `dom-utils.ts` won over Claude's `runPipelineFromParts`-hosted compares: it matches the locked decision wording literally, gets producing-pass attribution free via `failedPass`, and avoids repeated whole-dist rescans. Claude conceded in round 1.
2. Tree comparison — Codex's canonical tree shape (parentage preserved, sibling order normalized only under declared permutation targets) won over Claude's per-file tag multiset, which cannot detect reparenting. Claude conceded in round 1.
3. Parse-blindness repair — Claude's round-1 pushback won: an element-tree-only guard (even two-boundary) is blind to parse-invisible byte loss. Codex adopted the repair in round 2 in its shipping form: the checked serializer also runs the raw structural byte-signature comparison (input bytes vs output bytes, scanner shared with the verifier, no extra parse) beside the tree comparison.
4. Incident attribution and the stylesheet baseline — Codex won both in round 2, settled by Claude's own live probe: the unclosed-comment theory cannot reproduce the observed bytes (fixture demoted to hypothesis probe; attribution recorded as unprovable), and the raw-byte stylesheet baseline was withdrawn for parser-backed counting (raw substring counts false-positive on commented/script text).

Minor convergences: predicate-style check names (`html_structure_intact`, `stylesheets_resolvable`), fixtures in the existing `_fixtures` tree (Claude withdrew a parallel folder), and dropping the `HtmlNode` source-location extension as redundant once raw-byte checks exist. Both round-2 texts declare no remaining fork. Host-codebase fit is clean: every piece reshapes or extends an existing primitive (serializeHtml boundary, collectDomShape, AnonymizerHaltError, checks object, _fixtures tree); nothing parallel is introduced.

## Decision

Execute the four locked decisions as follows:

1. **Checked serializer (dom-utils.ts).** One typed function taking original source bytes, mutated document, file path, pass identity, and a discriminated mutation policy. It performs, in order: (a) policy check of the in-memory mutation via canonical tree comparison — tag names and parentage preserved; sibling order normalized only beneath parents the pass declared as permutation targets; (b) serialization; (c) raw structural byte-signature comparison of input vs output bytes — literal `</head>` and `<body` present exactly once, balanced open/close counts for `html`/`head`/`body`/`header`/`main`/`footer` — using a narrow source-token scanner (ignoring comments and raw-text element contents) shared with the verifier. Policies: `strip-generator-fingerprints` (attributes/comments free; only configured generator `<meta>` nodes may disappear), `hash-css-classes`/`re-salt-inner-content-hashes` (attributes/text free; element tree identical), `permute-non-semantic-dom` (tree and parentage identical; order free only under selected targets). No policy permits structural-token loss.
2. **Halt semantics.** Guard failure throws `AnonymizerHaltError` with one structural-integrity error code, the producing pass in `failedPass`, the relative page path, and a concise expected/actual delta in `errorContext`; the existing `runPipeline` catch quarantines and emits `anonymizer-failure.json`. No new failure path.
3. **Pipeline reshape.** Remove the `shapePreRewrite`/`shapeBeforePermutation` aggregate gate as superseded; keep computing the final `dom_shape_hash` for the summary/report contracts. Capture the parser-backed per-page stylesheet-count map (keyed by dist-relative HTML path) before `stripGeneratorFingerprints`; after permutation require the same page-key set and same per-page count, then run the standalone verifier.
4. **Verifier checks.** Add `html_structure_intact` (raw token/count checks on untouched bytes before parsing, then parse-based `html > head`/`html > body` ownership and foster-parenting sanity — no source-location extension) and `stylesheets_resolvable` (≥1 `<link>` whose `rel` token set contains `stylesheet` and whose local `href`, stripped of query/fragment and containment-checked, resolves to a file beneath `distPath`; root-relative from dist root, page-relative from the page directory; external URLs don't satisfy). Place them after the content-residual checks, before the artifact-schema checks; keep the boolean `checks` report and include the first failing page and reason in the halt context.
5. **Fixtures and tests.** Under the existing `_fixtures` tree, wired in the existing flat Bun test style: extend `post-anonymization-validation.test.ts` with the observed-corrupt page (both new check names exposed on failure); add a guard test that deliberately deletes/reparents a structural node and proves `AnonymizerHaltError` with correct `failedPass`; run the corrupt page through `runPipeline` proving failure-artifact emission plus quarantine while an intact paired page completes successfully; keep the malformed-comment page as a byte-signature fixture explicitly labeled a hypothesis probe, never a reproduction claim; rerun determinism, `ALREADY_ANONYMIZED`, `DIST_DRIFT_DETECTED`, permutation, and failure-separation suites.

Status: awaiting operator approval to begin implementation planning.

## Detailed Checklist

- [ ] Checked-serializer workstream (`libraries/dom-utils.ts`)
  - [ ] Define the discriminated mutation-policy union (three policy shapes, exactly the mutations the four passes perform today).
  - [ ] Add the canonical tree-shape helper beside `collectDomShape` (parentage-preserving; order normalization scoped to declared permutation targets); keep it internal, not a general DOM-diff API.
  - [ ] Add the shared structural byte scanner (literal `</head>`/`<body` counts; balanced html/head/body/header/main/footer open/close counts; ignores comments and raw-text element contents).
  - [ ] Implement the checked serializer: tree-policy check → serialize → input-vs-output byte-signature check; throw `AnonymizerHaltError` (structural-integrity code, `failedPass`, page path, delta) on violation.
- [ ] Pass-wiring workstream (four HTML passes)
  - [ ] Route `strip-generator-fingerprints.ts` through the checked serializer with its policy (only configured generator metas may disappear; comment removal shape-invisible and permitted).
  - [ ] Route `hash-css-classes.ts` and `re-salt-inner-content-hashes.ts` with the tree-identical policy.
  - [ ] Route `permute-non-semantic-dom.ts` with its selected permutation-target parents passed to the policy.
  - [ ] Leave `hash-asset-filenames.ts` outside the guard (no HTML serialization).
- [ ] Pipeline workstream (`scripts/run-pipeline.ts`)
  - [ ] Remove the `shapePreRewrite`/`shapeBeforePermutation` compare; retain final `dom_shape_hash` in summary/report.
  - [ ] Capture the parser-backed per-page stylesheet-count map before strip; compare page-key set and counts after permute; loss halts the run before standalone verification.
- [ ] Verifier workstream (`scripts/verify-post-anonymization.ts`)
  - [ ] Add `html_structure_intact`: raw-byte checks on untouched bytes (shared scanner), then parse-based head/body ownership + foster-parenting sanity.
  - [ ] Add `stylesheets_resolvable`: parsed `link[rel~=stylesheet]` with local href resolving on disk under `distPath`, containment-checked; escaping paths fail rather than probe outside the dist.
  - [ ] Order: after content-residual checks, before artifact-schema checks; keep all existing checks intact; failures via `haltPipelineFailed` with first failing page + reason in halt context.
- [ ] Regression workstream (`test/`)
  - [ ] Build observed-corrupt, deliberate deletion/reparenting, malformed-comment (hypothesis-probe-labeled), and intact fixtures under the existing `_fixtures` tree.
  - [ ] Extend `post-anonymization-validation.test.ts` for both new check names.
  - [ ] Add the guard test proving `AnonymizerHaltError` with correct `failedPass` on deliberate structural loss.
  - [ ] Add the full-pipeline test: corrupt page → failure artifact + quarantine; intact page → success.
  - [ ] Rerun determinism, `ALREADY_ANONYMIZED`, `DIST_DRIFT_DETECTED`, permutation, and failure-separation suites unchanged.
  - [ ] Run `bun test ./.claude/skills/dev-anonymize-dom/test` and `bun run hooks:typecheck` for changed `.ts` surfaces.

## Acceptance Criteria

- [ ] Every HTML-mutating pass serializes only through the checked serializer; any policy or byte-signature violation halts as that pass (`failedPass`) into quarantine + `anonymizer-failure.json`, never success artifacts.
- [ ] After anonymization, every page passes `html_structure_intact` and `stylesheets_resolvable`; a run with a structurally corrupted or stylesheet-less page never reports `status: "ok"`.
- [ ] The per-page stylesheet-count baseline detects partial loss on multi-stylesheet pages between strip and permute.
- [ ] The observed-corrupt fixture fails the pre-fix verifier state and fails loudly post-fix under the new checks; the deliberate deletion/reparenting fixture trips the guard with correct pass attribution; the intact fixture passes the full pipeline.
- [ ] The superseded aggregate shape gate is removed with the final `dom_shape_hash` report field intact; existing fingerprint/`_astro`/primitive-class checks, determinism, idempotency, drift, and failure/quarantine semantics are unweakened.

## Done Means

The anonymizer cannot emit a structurally corrupted or stylesheet-less page as a success: every pass's serialization is checked against its declared policy at both the tree and byte level with pass-level attribution, the standalone verifier independently rejects bad output, and fixtures prove both the failure and healthy paths.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index rows for `dev-anonymize-dom` skill and handoff schema; vocabulary for pipeline pass names and artifact names.
- `.claude/skills/dev-anonymize-dom/SKILL.md` — alignment contract ("keep parser-backed rewrites aligned"), named bad outputs, failure/quarantine semantics.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — live `checks` object the new predicate keys extend; `haltPipelineFailed` failure lane.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — comment/meta/attribute mutations; the strip policy's permitted deletions.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — selected-parent reordering; source of the order-normalization scope.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` / `re-salt-inner-content-hashes.ts` — attribute/text-only mutations; tree-identical policies.
- `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts` — disk-rename-only; excluded from the guard; source of legitimate href drift.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `parseHtml`/`serializeHtml` boundary the checked serializer wraps; `collectDomShape` primitive.
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` — `AnonymizerHaltError` (`failedPass`, `errorCode`, `errorContext`) and `haltPipelineFailed`.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — aggregate shape gate being removed; pass order; catch-lane quarantine.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` — fixture convention the new fixtures follow.
- `issues/.scripts/lifecycle.ts` — lifecycle state authority for this issue.

## Doc/Code Tensions

- Seed anchor re-resolution: all five seed anchors confirmed against live code (verifier check-set gap, strip/permute/hash-asset rule-outs as explicit deleters, SKILL.md alignment contract). No seed-asserted contract resolved to nothing.
- Seed narrowing tension: the seed attributed the suspect set to the class-hash and re-salt passes, but all four HTML passes serialize through the same `dom-utils.ts` round-trip; under the round-trip-artifact hypothesis all four were exposed, and the existing-guard evidence (below) then inverted the narrowing toward strip before the round-2 probe made attribution unprovable entirely.
- `SKILL.md` quality contract ("keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references"; bad output "rewrite only part of a reference graph") is not executable anywhere: no pass or verifier enforces it, which is the systemic gap this issue closes.
- Verifier-name tension: `verify-post-anonymization.ts` presents as the post-anonymization gate but cannot detect a page that lost its `<link>` or head/body boundary; its parse-based approach inherits parse5 auto-repair, which masks exactly this corruption class — hence the raw-bytes-before-parse rule in the new check.
- Brief/live divergence found during Claude's independent position pass: the pre-synthesis brief stated no in-pipeline structural guard exists, but `run-pipeline.ts` already computes `domShapeHash` and halts on `dom_shape_hash changed` — with the baseline captured only after the strip pass and the post-permutation shape recorded but never compared. This gate is now removed as superseded by the per-pass checked serializer.
- Probe finding from rebuttal round 2: a live `parseHtml` → comment-removal → `serializeHtml` probe shows parse5 full-document serialization always re-synthesizes the `</head>`/`<body>` boundary and drops unmatched end tags, so the observed corruption pattern (missing boundary tokens with surviving `</div></header>` closers) cannot be emitted by any of the four round-tripping passes as currently written. The seed's implicit narrative that a pipeline pass wrote the observed bytes is in tension with live serializer behavior; exact-pass attribution is unprovable from output evidence, confirming the locked class-wide defense posture.
- Synthesis re-confirmation: `verify-post-anonymization.ts` `checks` keys, `dom-utils.ts` `serializeHtml`/`collectDomShape`, and the `run-pipeline.ts` `shapePreRewrite`/`shapeBeforePermutation`/uncompared-`shapeAfter` gate were re-read live during synthesis and match the consultant assertions.

## Addendum Log

- Imported from portable seed `issues/open/anonymizer-structural-integrity.md`; anchors re-resolved live; planning grill requested by operator at import.
- Planning grill round 1: operator locked repro depth (no repro, class-wide defense), guard placement (shared dom-utils round-trip guard), stylesheet semantics (verifier presence + pipeline baseline), and detection mechanism (byte tokens + parse shape); brief sharpened in place.
- Both independent consultant positions plus rebuttal round 1 written; operator requested a deeper debate; rebuttal round 2 written by both sides, settling attribution (unprovable), the stylesheet baseline (parser-backed), and the dual byte-signature + tree-comparison checked serializer.
- Planning synthesis: brief rewritten as the converged decision; all four forks resolved on evidence; awaiting operator approval to begin implementation planning.

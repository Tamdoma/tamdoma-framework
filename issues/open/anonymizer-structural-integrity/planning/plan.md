# Planning Brief

Seed: `issues/open/anonymizer-structural-integrity.md`

## User Intent Snapshot

- Requested change: Make the DOM anonymizer structurally safe — anonymized pages must stay well-formed and keep their stylesheet references — and make `verify-post-anonymization` actually fail when they do not.
- Outcome sought: No anonymizer run can ship a structurally corrupted or unstyled page under `status: "ok"`; the pass responsible for the observed head→body span deletion is identified and constrained.
- Why this matters now: One site shipped every page missing its stylesheet `<link>`, `</head>`, `<body>` open, and `<header>` open while the run's summary artifact reported `ok` and verification passed.
- Constraints and exclusions: The one-off dist patch on the affected site is out of scope. Existing fingerprint/`_astro`/primitive-class checks must not be weakened. Cross-site pairwise audit stays out of the hot path.
- Decision trigger: The verifier check set, guard placement, stylesheet semantics, and detection mechanism were locked by the operator during the planning grill pass; planning is decided when both consultants have converged on how to execute those locked decisions.

## Scope

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — add a byte-token + parse-shape structural-integrity check and a stylesheet-presence check alongside the existing check set.
- Shared `libraries/dom-utils.ts` round-trip surface — one shared post-serialize structural guard covering all four HTML-mutating passes (`strip-generator-fingerprints.ts`, `permute-non-semantic-dom.ts`, `hash-css-classes.ts`, `re-salt-inner-content-hashes.ts`), comparing pre-pass vs post-pass structural shape modulo each pass's declared mutations and halting into the existing failure/quarantine lane on unexpected loss.
- Pipeline-level per-page stylesheet-reference baseline: capture counts before the first mutating pass, compare after the last, as part of the run's own verification.
- A regression fixture synthesized from the observed corruption pattern (page losing its stylesheet `<link>` and head→body boundary), exercised through the pipeline and both check layers.

## Non-Goals

- Re-patching the already-remediated site's dist artifacts.
- Weakening or restructuring the existing verifier checks.
- Adding cross-site comparison or any new hot-path audit machinery.
- Diff-based root-cause of the exact offending pass: the operator confirmed no reproducing pre-anonymization build is obtainable, so exact-pass attribution is not required; the class-wide shared guard replaces it. Root-cause attribution lands only if the synthesized fixture happens to reproduce the original deletion.

## Deliverables

- Extended `verify-post-anonymization.ts` check set — structural integrity (byte tokens + parse shape) and stylesheet presence — that fails the run instead of reporting `ok`.
- Shared post-serialize structural guard in `dom-utils.ts` applied by every HTML-mutating pass, halting into the existing failure/quarantine lane.
- In-pipeline per-page stylesheet-count baseline compare (pre-mutation vs post-mutation).
- Regression fixture, synthesized from the observed corruption pattern, that fails before the fix and passes after.

## Inputs Reviewed

- Seed report `issues/open/anonymizer-structural-integrity.md` (imported; also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` rows 89–90 (anonymizer skill + handoff schema).
- All five seed grounding anchors re-resolved against live code (see `## Doc/Code Tensions`).
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` and `scripts/run-pipeline.ts` serialization usage.

## Findings

- `verify-post-anonymization.ts` `checks` covers exactly: `generator_fingerprints_absent`, `astro_references_absent`, `primitive_classes_absent`, `summary_schema_valid`, `report_schema_valid`, `failure_schema_valid_when_present`, `ledger_path_configured`. No structural or stylesheet assertion exists — the seed's verifier-gap claim is confirmed.
- All four HTML passes round-trip through the shared `parseHtml`/`serializeHtml` in `libraries/dom-utils.ts` (`parse5.parse` full-document → `parse5.serialize`). The seed narrowed the suspect set to the class-hash and re-salt passes, but under its own round-trip-artifact hypothesis, strip and permute are equally exposed — they were ruled out only as explicit deleters.
- `dom-utils.ts` already exports `collectDomShape(source): string[]` — an existing primitive that walks a parse and returns the tag-name sequence. Any per-pass shape-invariance guard can build on it instead of introducing a parallel comparator.
- parse5 auto-repairs malformed documents: `parse5.parse` always synthesizes `<head>` and `<body>` nodes even when the source bytes lack them, and `parse5.serialize` re-emits them. A parse-based "well-formed" verifier check therefore cannot detect the observed missing-`</head>`/missing-`<body>` byte-level corruption on its own; detection strategy is a real planning fork (raw-byte token checks vs DOM-shape comparison vs stylesheet-presence proxy).
- Stylesheet `href` values change legitimately mid-pipeline (`hash-asset-filenames.ts` renames the asset directory), so any "still references its pre-anonymization stylesheet(s)" check must compare presence/count, not exact hrefs — or capture its baseline at a defined pipeline point.
- Failure semantics already exist: `haltPipelineFailed` plus `anonymizer-failure.json` and dist quarantine. New checks should reuse this lane, not invent a parallel one.

## Decision Framing

All four planning forks were resolved by the operator during the planning grill pass and are settled; consultants must not re-open them.

1. Repro depth — settled: no reproducing pre-anonymization build is obtainable. Defend class-wide; skip exact-pass attribution; synthesize the regression fixture from the observed corruption pattern.
2. Guard placement — settled: one shared round-trip guard at the `dom-utils.ts` serialization boundary used by every pass, comparing pre-pass vs post-pass structural shape (building on the existing `collectDomShape` primitive) modulo each pass's declared mutations, halting into the existing failure/quarantine lane on unexpected loss.
3. Stylesheet check semantics — settled: both layers. The standalone verifier asserts every HTML page references at least one resolvable stylesheet (no pre-state needed); the pipeline additionally captures per-page stylesheet counts before mutation and compares after, catching partial loss on multi-stylesheet pages.
4. Structural-integrity detection — settled: byte tokens + shape. Raw-byte assertions per page (literal `</head>` and `<body` present exactly once; structural open/close tag counts balanced for html/head/body/header/main/footer) plus a parse-based check that body content was not foster-parented into head.

Remaining consultant-level questions (execution shape, not re-litigation): how each pass declares its permitted mutations to the shared guard, exact check naming/ordering in the verifier `checks` object, where the pipeline baseline is stored during a run, and fixture placement/wiring.

## Detailed Checklist

- [ ] Verifier workstream (`verify-post-anonymization.ts`)
  - [ ] Add a structural-integrity check per page: raw-byte assertions (literal `</head>` and `<body` exactly once; balanced structural open/close counts for html/head/body/header/main/footer) plus a parse-based foster-parenting sanity check.
  - [ ] Add a stylesheet-presence check per page: at least one stylesheet reference that resolves to a file on disk.
  - [ ] Keep all existing checks intact; new checks fail via the existing `haltPipelineFailed` lane and appear in the `checks` report object.
- [ ] Shared-guard workstream (`libraries/dom-utils.ts` + the four HTML passes)
  - [ ] Add a post-serialize structural guard comparing pre-pass vs post-pass shape, building on `collectDomShape`, parameterized by each pass's declared permitted mutations.
  - [ ] Wire all four HTML-mutating passes through the guard; unexpected structural loss halts into `anonymizer-failure.json` + quarantine, never success artifacts.
  - [ ] Ensure only explicitly targeted fingerprint nodes may be removed by any pass.
- [ ] Pipeline-baseline workstream (`run-pipeline.ts`)
  - [ ] Capture per-page stylesheet-reference counts before the first mutating pass and compare after the last; count loss fails the run.
- [ ] Regression workstream
  - [ ] Synthesize a fixture page from the observed corruption pattern (stylesheet `<link>` + `</head>` + `<body>` + `<header>` open missing, closers surviving) that the pre-fix verifier passes and the post-fix verifier fails.
  - [ ] Prove the healthy path: an intact fixture page passes all new checks through the full pipeline.
  - [ ] Verify determinism, idempotency (`ALREADY_ANONYMIZED`), and drift (`DIST_DRIFT_DETECTED`) behaviors are unregressed.

## Acceptance Criteria

- [ ] After anonymization, every page passes the byte-token + parse-shape structural checks and references at least one resolvable stylesheet; the pipeline's per-page stylesheet-count baseline compare detects any partial loss.
- [ ] Post-anonymization verification fails the run when a page loses structural integrity or its stylesheet reference; such a run never reports `status: "ok"`.
- [ ] The shared round-trip guard covers all four HTML-mutating passes, so any pass producing unexpected structural loss halts into the failure/quarantine lane (exact-pass attribution of the original incident is explicitly not required).
- [ ] A regression fixture synthesized from the observed corruption pattern fails pre-fix and passes post-fix, and an intact page passes the full pipeline.
- [ ] Existing fingerprint/`_astro`/primitive-class checks and failure/quarantine semantics are unweakened.

## Done Means

The anonymizer cannot emit a structurally corrupted or stylesheet-less page as a success: either the pass preserves structure or the verifier fails the run, and a fixture proves both.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index rows for `dev-anonymize-dom` skill and handoff schema; vocabulary for pipeline pass names and artifact names.
- `.claude/skills/dev-anonymize-dom/SKILL.md` — alignment contract ("keep parser-backed rewrites aligned"), named bad outputs, failure/quarantine semantics.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — live check set the new assertions extend.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — confirmed comment/meta/attribute-only mutations; also confirmed it serializes.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — confirmed reorder-only mutations; also confirmed it serializes.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — full-document round-trip pass (suspect set).
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — full-document round-trip pass (suspect set).
- `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts` — confirmed disk-rename-only; source of legitimate href drift for the stylesheet check.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — shared `parse5.parse`/`serialize` round-trip and existing `collectDomShape` primitive.
- `issues/.scripts/lifecycle.ts` — lifecycle state creation for this import.

## Doc/Code Tensions

- Seed anchor re-resolution: all five seed anchors confirmed against live code (verifier check-set gap, strip/permute/hash-asset rule-outs as explicit deleters, SKILL.md alignment contract). No seed-asserted contract resolved to nothing.
- Seed narrowing tension: the seed attributes the suspect set to the class-hash and re-salt passes because they round-trip every page, but live code shows all four HTML passes serialize through the same `dom-utils.ts` round-trip — under the seed's own parse→serialize-artifact hypothesis, strip and permute are also exposed.
- `SKILL.md` quality contract ("keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references"; bad output "rewrite only part of a reference graph") is not executable anywhere: no pass or verifier enforces it, which is the systemic gap this issue closes.
- Verifier-name tension: `verify-post-anonymization.ts` presents as the post-anonymization gate but cannot detect a page that lost its `<link>` or head/body boundary; additionally, its parse-based approach inherits parse5 auto-repair, which masks exactly this corruption class.
- Brief/live divergence found during Claude's independent position pass: this brief's Findings stated no in-pipeline structural guard exists, but `run-pipeline.ts` already computes `domShapeHash` and halts on `dom_shape_hash changed` — with the baseline captured only after the strip pass and the post-permutation shape recorded but never compared. The seed's suspect-set narrowing inverts under this evidence: class-hash/re-salt corruption would have tripped the existing compare, so the `ok` outcome places the corruption in the strip pass (the only node-deleting pass, via fingerprint-comment removal) inside the guard's blind spot.

## Addendum Log

- Imported from portable seed `issues/open/anonymizer-structural-integrity.md`; anchors re-resolved live; planning grill requested by operator at import.
- Planning grill round 1: operator locked repro depth (no repro, class-wide defense), guard placement (shared dom-utils round-trip guard), stylesheet semantics (verifier presence + pipeline baseline), and detection mechanism (byte tokens + parse shape); brief sharpened in place.

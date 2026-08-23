Archived: imported into anonymizer-pipeline-integrity/anonymize-contrast-carrier-conflict on 2026-08-23
# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the satellite blueprint's DOM-anonymization phase and its deploy-readiness contrast check satisfiable together, so a network built through the documented phase order can pass the rendered-contrast gate.

**Outcome sought:** A satellite site that is built with the framework's semantic contrast carriers, anonymized, and then audited passes `check-rendered-contrast` on the anonymized dist — the artifact that actually deploys. The anonymizer continues to erase cross-site fingerprints without destroying the vocabulary the audit depends on.

**Why this matters now:** The framework merge that introduced `satellite-design-contrast-carrier` (DCC-SAT-001) made the gate unsatisfiable in the blueprint's own phase order. Phase 12 `per-site-dom-anonymize` hashes the exact class names phase 13 `per-site-audit` requires. No re-run, rebuild, or token change clears it.

## Observed Symptom

`validateStaticSemanticCarrier` requires every text-bearing element in the audited dist to resolve to exactly one `bg-surface-{base|card|elevated}` ancestor class and exactly one `text-role-{body|heading|muted|link|inverse}` class, matched by literal prefix. `dev-anonymize-dom`'s `hash-css-classes.ts` hashes every class token it encounters except a single reserved entry:

```
const reservedClasses = new Set(["motion-visible"]);
```

The carrier classes are not reserved, so anonymization renames them to opaque site-salted hashes. The audit then reports `expected exactly one semantic surface class, found 0` and `expected exactly one semantic foreground role class, found 0` for every text element on every page, halting `CONTRAST_BACKGROUND_UNRESOLVED` before any contrast is measured.

The two skills were merged in the same upstream revision. `dev-build-astro`'s templates emit the carriers; `test-audit-satellite-network` requires them; `dev-anonymize-dom` was not given a corresponding reservation.

## Expected Behavior

The anonymizer should preserve the closed semantic vocabulary that the deploy-readiness gate is contractually entitled to read, or the gate should evaluate the pre-anonymization artifact and state that it does so. Either way, a network that follows the documented phase order should be able to reach a contrast verdict rather than an infrastructure halt.

## Violated Intent

- The blueprint's phase order promises that each phase's output is a valid input to the next; phase 12's output cannot satisfy phase 13's precondition.
- The contrast check's stated purpose — validate WCAG AA on the artifact that deploys — is not served, because it cannot read that artifact at all.
- The anonymizer's intent is fingerprint erasure, not vocabulary destruction; the carrier classes are a universal framework vocabulary shared by every site, so hashing them removes no cross-site signal while breaking a downstream contract.

## Why This Is Systemic

The carrier vocabulary, the hashing filter, and the phase order are shared surfaces used by every satellite network on every run. The conflict is not data-dependent: it reproduces for any network whose sites are built with the merged `dev-build-astro` and anonymized before audit, regardless of content, design system, or theme mode. A network that avoids the failure can only do so by skipping anonymization or skipping the contrast check.

There is a second-order effect: because the carrier classes are identical across all sites by construction, reserving them is also the only option that keeps the anonymizer honest — hashing a universal vocabulary produces per-site names for a non-distinguishing signal, which adds ledger entries without adding differentiation.

## Broken Systemic Contract

The blueprint promises a per-site pipeline whose phases compose, and a deploy-readiness gate whose verdict describes the deployable artifact. The merged framework instead pairs a build phase that emits a required vocabulary, an anonymization phase that destroys it, and an audit phase that halts without it — so the gate's verdict for any complete run is an infrastructure halt rather than a statement about contrast.

## Scope Of The Problem

In scope (systemic): which class vocabularies the anonymizer must preserve and how that reservation set is declared; whether the contrast check reads the pre- or post-anonymization artifact; whether the carrier contract is stated anywhere both skills can read.

Out of scope: the contrast evaluator's colour math and WCAG thresholds, which are correct; the token-model parsing contract, which is a separate concern; the anonymizer's asset-filename and inner-hash paths, which do not touch class vocabulary.

## Recommended Direction

- Reserve the carrier vocabulary from class hashing by prefix (`bg-surface-`, `text-role-`), not by enumerating individual names, so the reservation cannot drift as roles are added.
- Source the reserved set from a contract both skills read, rather than a literal set inside the anonymizer, so a future vocabulary change cannot silently break the audit again.
- State the carrier contract where `dev-build-astro`, `dev-anonymize-dom`, and `test-audit-satellite-network` all reference it, with the closed role and surface enumerations named once.
- Add a regression fixture that anonymizes a carrier-bearing page and asserts the carriers survive, so the two skills are locked together by a test rather than by convention.

## Acceptance Criteria

- A site built with the merged `dev-build-astro`, anonymized, and audited reaches a contrast verdict — pass or fail on measured ratios — rather than `CONTRAST_BACKGROUND_UNRESOLVED`.
- The anonymizer's cross-site verification still passes, and the filename/class ledger shows no loss of per-site differentiation from the reservation.
- The reserved vocabulary is declared in one place and consumed by both skills.
- A fixture fails if a future change hashes a carrier class.

## Constraints And Exclusions

- Do not clear the conflict by removing or weakening the carrier requirement in the audit; the carrier contract is what makes static contrast checkable.
- Do not resolve it by auditing the pre-anonymization dist unless the readiness document states plainly which artifact was measured.
- Do not reserve classes by adding one-off literals per incident; that is the pattern that produced the current single-entry reservation set.

## Sanitized Evidence Summary

Running `check-rendered-contrast` against a satellite site built before the merge returned `CONTRAST_BACKGROUND_UNRESOLVED` with paired findings per text element (`expected exactly one semantic surface class, found 0`; `expected exactly one semantic foreground role class, found 0`) across all sampled routes. The merged `dev-build-astro` kit templates (`pattern-layout-template.astro`, `pattern-page-template.astro`, `pattern-button-template.astro`) do emit `bg-surface-*` and `text-role-*`, so newly built sites would carry them. `hash-css-classes.ts` filters its rename set only against `reservedClasses`, which contains one entry unrelated to contrast, so carrier classes are renamed on any anonymization run. The observed audit failure is from pre-merge markup that never had carriers. The anonymizer's destruction of carriers on post-merge markup was subsequently reproduced against a dist fixture carrying `bg-surface-card` and `text-role-body`: both classes were renamed to site-salted hashes, and the post-anonymization residual-primitive check additionally rejected them because the carrier prefixes match its `^(bg|text|...)` pattern.

## Grounding Anchors

- .claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts
- .claude/skills/test-audit-satellite-network/scripts/contrast-core.ts
- .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
- .claude/workspaces/seo/satellite-network/runbook.md

## Doc/Code Tensions

- The runbook orders `per-site-dom-anonymize` (12) before `per-site-audit` (13) and describes the audit as writing deploy-readiness evidence, while the merged contrast check can only read pre-anonymization markup — the documented order and the check's precondition disagree.
- `dev-build-astro` documents the carrier classes as a build contract, but no skill contract states that they must survive later phases, so the anonymizer has no declaration to honour.
- `hash-css-classes.ts` treats `motion-visible` as a special case with an inline comment about a specific reveal mechanism, implying reservation is an exception rather than a contract surface — the code's shape and the framework's dependency on preserved vocabularies disagree.

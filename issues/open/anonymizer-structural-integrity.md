# Seeded Issue

## User Intent Snapshot

An operator ran the DOM anonymizer over built Astro sites to produce deployable, fingerprint-stripped `dist` artifacts, expecting each anonymized page to stay structurally intact and render identically to its pre-anonymization build. Instead, one site's pages shipped structurally corrupted and completely unstyled, and the anonymizer's own success artifacts reported the run as `ok`.

## Observed Symptom

Every page of one anonymized site was missing a contiguous span at the head→body boundary: the stylesheet `<link>`, the `</head>` close, the `<body>` open, and the `<header>` open tag were all absent, while their matching `</div></header>` closers survived later in the document. With no stylesheet reference, every page rendered completely unstyled. The site's anonymizer summary artifact recorded `status: "ok"`, and post-anonymization verification passed.

## Expected Behavior

The anonymizer must preserve document structure and the page's reachable style/asset reference graph: after anonymization each page must still be well-formed (balanced head/body and structural elements) and still reference its stylesheet(s), so it renders equivalently to the pre-anonymization build. If any pass cannot guarantee that, post-anonymization verification must detect the loss and fail the run rather than emit `status: "ok"`.

## Violated Intent

Two contracts are violated at once:

1. An anonymizer pass removed live structural nodes and the stylesheet reference — a structural / reference-graph mutation far beyond the skill's stated job of rewriting fingerprints and class/asset tokens while keeping references aligned.
2. The post-anonymization verifier certified the corrupted output as passing. Its check set contains no structural-integrity or stylesheet-presence check, so a page with no `<link>` and an unbalanced head/body passes every check and the run reports success.

## Why This Is Systemic

Both the corruption and the false-pass live in shared anonymizer code, not in site content. Any page whose DOM hits the same edge case in the offending pass loses the same span; and because the verifier has no structural/stylesheet check, any such loss ships as `ok`. The verifier gap in particular is unconditional — it will never catch a dropped stylesheet link or malformed head/body on any site, regardless of which pass caused it.

## Broken Systemic Contract

- **Structural preservation.** The anonymizer's passes are contracted to rewrite tokens/references while keeping the reference graph aligned ("keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references"). Deleting a head→body span that includes the stylesheet link is the opposite: it drops part of the reference graph and breaks document structure — the skill's own named bad output ("rewrite only part of a reference graph").
- **Verification completeness.** `verify-post-anonymization` is the gate meant to catch a broken artifact, but its checks cover only generator-fingerprint absence, `_astro/` reference absence, primitive-class absence, artifact-schema validity, and ledger configuration. None assert "document still well-formed" or "every page still links its stylesheet(s)," so the corrupted page passes.

## Scope Of The Problem

- The exact pass that deletes the span is **not isolated** in this report: the pre-anonymization build was unavailable to diff. Three passes were inspected and ruled out as the direct deleter: the fingerprint-strip pass removes only comments, generator `<meta>`, and fingerprint attributes; the non-semantic-DOM permutation pass only reorders the children of explicitly-marked (`data-permutable` / `data-role`) containers and never removes nodes; the asset-filename pass only renames the asset directory on disk and does not edit HTML. That narrows the structural loss to an HTML class/content rewrite pass (the class-hashing and inner-content re-salting passes each do a full `parseHtml` → `serializeHtml` round-trip on every page). A plausible mechanism is a parse5 parse→serialize round-trip artifact on this site's specific markup rather than an explicit node deletion — several passes round-trip every page, so a single fragile-markup parse would propagate.
- The verifier gap is **precisely locatable**: `verify-post-anonymization` has no structural-integrity or stylesheet-presence assertion, so it cannot catch this class of corruption regardless of which pass causes it.

## Recommended Direction

1. **Add a structural-integrity + reference-presence check to post-anonymization verification.** Assert each page parses to a well-formed document (balanced head/body and structural elements) and still references at least the stylesheet(s) it referenced pre-anonymization; fail the run (not `ok`) when violated. This closes the false-pass regardless of which pass is at fault, and is independently valuable.
2. **Root-cause the span deletion** by diffing a pre- vs post-anonymization build of a reproducing page, then constrain the offending pass to never remove or reorder structural boundary nodes (head/body/header) or asset-reference links; only fingerprint nodes it explicitly targets may be removed.
3. **Add a regression fixture**: a page that exercises the offending pass and asserts the stylesheet link and head/body structure survive.

## Acceptance Criteria

- [ ] After anonymization, every page is well-formed (balanced head/body/structural tags) and still references its pre-anonymization stylesheet(s).
- [ ] Post-anonymization verification fails the run when a page loses structural integrity or its stylesheet reference; such a run never reports `status: "ok"`.
- [ ] The pass responsible for dropping the span is identified and constrained to not remove or reorder structural boundary nodes or asset-reference links.
- [ ] A regression fixture reproduces the original loss before the fix and passes after.

## Constraints And Exclusions

- The observed site was remediated locally by re-injecting the stylesheet link and re-closing head / opening body in the built artifacts; that dist patch is a one-off remediation and out of scope. Capture only the forward constraint: the anonymizer must not emit structurally corrupted pages, and its verifier must catch them if it does.
- Root-cause-pass identification is unconfirmed in this report and is part of the work, not a precondition. The verifier-completeness fix (direction 1) is independently valid and can land first.
- Do not weaken the existing fingerprint/primitive/`_astro` checks; add the structural checks alongside them.

## Sanitized Evidence Summary

- One anonymized site shipped every page missing the stylesheet `<link>`, `</head>`, `<body>`, and `<header>` opening (matching `</div></header>` closers survived), rendering completely unstyled, while the site's anonymizer summary recorded `status: "ok"`.
- The post-anonymization verifier's checks are limited to fingerprint absence, `_astro/` reference absence, primitive-class absence, artifact-schema validity, and ledger configuration — none assert structural integrity or stylesheet presence.
- The fingerprint-strip pass removes only comments, generator `<meta>`, and fingerprint attributes; the structural/stylesheet loss originates elsewhere in the pipeline (pass unconfirmed).

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`
- `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts`
- `.claude/skills/dev-anonymize-dom/SKILL.md`

## Doc/Code Tensions

- `dev-anonymize-dom/SKILL.md` quality contract claims parser-backed rewrites are "kept aligned across HTML, CSS, JS, and asset references" and names "rewrite only part of a reference graph" as a bad output. The observed result drops the stylesheet reference and the structural boundary entirely — the exact bad output the contract names — yet the pipeline reported success.
- `verify-post-anonymization.ts` presents itself as the post-anonymization gate, but its `checks` object contains no structural-integrity or stylesheet-presence assertion. The gate's name implies coverage its implementation does not provide: it cannot detect a page that lost its `<link>` or its head/body boundary.

Grounding: .claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts (confirmed: no structural/stylesheet check), .claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts (confirmed: removes only comments/generator-meta/attributes — ruled out), .claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts (confirmed: only reorders marked children, no deletion — ruled out as direct deleter), .claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts (confirmed: only renames the asset dir, does not edit HTML — ruled out), .claude/skills/dev-anonymize-dom/SKILL.md (confirmed: alignment contract)

# Merged: leftover owners (Q24-Q26)

Sources: left-A.md, left-B.md, left-C.md. 2026-10-04, HEAD 89714d0ae.

## Q24 r0-substrate-verify

- (A,B,C) No existing route checks a substrate. Add test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, and the phase names it. Empty route and existing routes rejected.
- (A,B) Real run: tamdoma website 2026-07-07 (`website/.spec/workspaces/strategy/logs/test/test-verify/2026-07-07-r0-substrate-verify.md`) improvised "verify/substrate-coverage (local-planned)" with five checks (slot coverage, provenance, measured data, labeling, fork seeds). (C) found only the 2026-06-20 Codex reference pack (three made-up lines, no fork). C missed the July run.
- Content source split: (A) the five checks from the July run. (B) the substrate ontology and R0 source doctrine, all material claims and figures, gaps allowed, no exact-word checks, no diffusion-curve requirement. (C) the producer's own check list `r0/synthesize-substrate.md:46-51`, about 5K. (C R2) the "16 input slots" list is written nowhere in the skill; (A) the July run took it from `r0-intel-method/input-distillation.md`.
- (C R1) `journey-strategy-audit.md:378` says further verifiers "remain a 09s decision". 5a refuses the blueprint until the route exists, so the file lands with 5a.
- (C F2) `report-verify` also lacks `route: report-coverage`. Already approved as row N2 in 6a.

## Q25 fixture-evidence-review

- Split. (A,B) `route: fixture-final`, same as capture, docs claim structure only. (C) `route: invariant-adherence` (smallest, 4.2K) plus one test asserting the review phase receives `verify/invariant-adherence` and not render coverage. Reason: two inserted phases with different routes catch a bug where every inserted phase gets the first one's route.

## Q26 Analytics site component

- (A,B,C) Owner: page-assembly-prep, after layouts, before the pre-page gate and batch assignments. Matches D&R 2026-09-10 and Above N Beyond 2026-05-20 (C, B), and 9a (single writer of BaseLayout). Remove analytics duties from page-assembly prose and page workers (B).
- (A,B,C) The `analytics` route today delivers apply-config, which says "Invoke: analytics/gtm" etc. for files it does not deliver (`apply-config.md:170-204`).
- Route shape split:
  - (A, C O12) list all four as route entries (apply-config, consent-lifecycle, gtm, ga4-direct). C: about 80,900 for `analytics`.
  - (B 4a) fold consent and both provider bodies into apply-config under its provider conditions. Route stays one entry. Reason: under "delivered and run exactly", listing gtm and ga4-direct makes both mandatory ordered steps, and only one may run. (B 4b) split routes by provider instead.
- (B) ID readiness. apply-config resolves the public ID from fresh `outputs.json`, then committed `src/data/analytics.public.json`, then asks the user, and halts on missing, malformed or denylisted IDs (`apply-config.md:130-148`). In local-business-website, `analytics-apply-execute` (provider API that creates the container) runs after page assembly. D&R wrote the denylisted placeholder `GTM-XXXXXXX`, which today halts. So at prep there is no real ID unless the operator supplies one. (C M2) An open consumer issue `analytics-id-provisioning.md` covers writing real IDs after execute.
- (C R4) offer runs pass through page-assembly-prep: analytics follows the Layouts skip sentence for shared BaseLayout. (C R6) check every blueprint with page-assembly-prep sends `analytics_config_path`.
- (C M1) the post-build gate passes when no analytics output exists (`verification-gates.md:308-309`).

## Open after merge

- X1 Q24 content source.
- X2 Q25 route.
- X3 Route shape: four entries vs folded executor vs provider routes.
- X4 Sequencing: prep with operator-supplied ID or halt, vs a separate site-analytics phase after `analytics-apply-execute`, vs prep installs the component with no ID and a later step writes it.

## After rebuttals

Sources: left-rebuttal-B.md, left-rebuttal-C.md. A checked `common-boilerplate.md:87` and the blueprint phase order.

Agreed now:
- (A,B,C) X1: `verify/substrate-coverage` = the July run's five checks (slots, provenance, measured data, labeling, fork seeds) plus the producer's `source-choice.json`/`## Capabilities` carry and six diffusion fields (`synthesize-substrate.md:47,50`). Every quoted claim and figure, not a sample. No exact-word checks, no diffusion-curve output. Libraries: `audience-concept-substrate.md`, `input-distillation.md` (slot list at `:13-34`; C withdrew F5, F6, R2).
- (A,B,C) X2: review phase `route: invariant-adherence`, plus one injector test that it receives that route and not render coverage. B changed, A changes. Docs claim structural route resolution only.
- (A,B,C) X3 fact: a worker may not skip a route entry (`common-boilerplate.md:87` "Do not substitute, reorder, skip, or fall back", `dev-build-astro/SKILL.md:420`). gtm and ga4-direct each start by creating `Analytics.astro`, so listing both as written runs both.
- (A,B,C) X4 fact: in all four blueprints with page-assembly-prep, `analytics-apply-execute` runs after deployment bring-up, 9 phases after prep. On a first run there is no real public ID at prep unless the operator has one. (C) D&R installed a null-gated component at prep and the real ID was written by hand eight days later (commit `03d7e5746`). (B) execute's route does not write `outputs.json` (`execute-api-sequence.md:67-72`, writer is `write-deliverables.md:141-160`). Advertising uses an existing container and offer-import writes no `outputs.json`.

Still split:
- S1 Route shape. (C, A changes to this) four entries, each provider file opens with a guard on `container.type` that ends the step as not applicable and logs it, plus one boilerplate sentence allowing an entry to end itself through its own written guard. The same rule covers 9a's `setup` (runs only on "NO project") and `prep/offer-reservation` (offer runs only), which have the same problem. (B) fold consent and both providers into apply-config as one conditional executor. Provider routes are the third choice for both.
- S2 Missing ID at prep. (C, A agrees) prep installs the component, consent and mount with no ID, the component renders nothing until a valid ID exists, the halt stays for malformed and placeholder IDs, the ladder reads the operator's integrations file (`check-credentials.md:118`) before asking. Writing the ID after execute needs an owner: its own issue (`analytics-id-provisioning.md`). (B) prep requires a valid ID or halts. If the ID comes later, use a separate install step after the ID exists.

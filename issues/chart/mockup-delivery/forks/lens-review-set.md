# What the client sees in Lens

## Question
Q1: After an operator selection or with a variant count other than 3, which designs are published to Lens for the client, and how does the lens-client-review route regression get fixed?

### Carries
- phase-outcomes/forks/selection.md answer.
- L01.
- pre-selection-review correction 2026-09-23: Lens-specific testing dropped, Lens-safe output rules stay.

## Findings
- Raised in Round 1 challenge check (A). Route regression at local-business-website.md:94 (A).
- Round 5 exchange (2026-10-06): A view slots/lens-review-set-A.md, B blind round slots/lens-review-set-B.md, merged slots/lens-review-set-merged.md (B rebuttal F1-F3 applied), rebuttal slots/lens-review-set-rebuttal-B.md.
- Binding without a question (A,B): restore `route: default` on the mockup lens-client-review phase in 4 blueprints (e9e8fa5df regression) plus a conformance check that the publication route includes connectors/publish; gallery, staging and evidence read the active set; initial-vs-refine by provenance; Lens upload mirrors and prunes, not atomic; pending Lens mirror/link proof.
- Q1 hub always (B; A after ensure-review-link.ts:18-71) vs direct link for one design. Q2 save relayed pick at relay (A,B) vs after pull.

## Taken
Operator 2026-10-06: "1a | 2a"

- Route repair (binding): mockup lens-client-review declares `route: default` (doctor, provision, publish) in local-business-website.md:91-94, national-brand-website.md:89-92, ecommerce-website.md:89-92, advertising-landing-page.md:69-72, reverting e9e8fa5df's `site-review`. A blueprint conformance check asserts the mockup publication route includes connectors/publish, keeping legal same-phase pull and earlier-phase resolve overrides (validate-handoff-schema.ts:1390-1401). The built-site site-client-review stays site-review.
- Publication (binding): gallery, staging and review evidence read the selection S2 active set by explicit artifact identity, never a directory scan, filename glob or round number. Initial vs refine publish is decided by provenance. Lens stays a file transport. Excluded designs are omitted from later publishes and pruned by a successful mirror; selection alone does not revoke published URLs; an interrupted mirror stays unresolved.
- Q1-1a: the review link always opens one hub at /<client_slug>/ listing exactly the active designs (one card for one design), so the link is stable through selection and refinement (ensure-review-link.ts:18-71).
- Q2-2a: a relayed client pick is saved through the selection script at relay, resolved against the published path and hash. The checkpoint stays pending until edits-done, annotation pull and approval; a failed pull keeps the pick. The orchestrator rechecks the selection before refine dispatch and derives chosen_variant_path from it with the matching whole annotation snapshot; no caller-supplied path overrides it.
- Required pre-handoff proof (pending): on a disposable scoped Lens project, upload mirror/prune and review-link reuse behave as stated, with cleanup checked.

Foreclosed: site-review route for mockups; publishing a directory census; direct link for a single design (1b); saving the pick only after pull (2b).

## Door proofs (2026-10-06)
- lens-mirror and review-link: passed 2026-10-07. See "Lens write proofs (2026-10-07)" below.

## Lens write proofs (2026-10-07)

Run by B in Codex from the framework root, because A's Bash guard blocks Lens runner writes.

- Target: project "Lens Upload Verification", slug lens-upload-verification, id 012e1556-e25e-45c8-8630-233b30214988. It is the retained proof project per the operator decision of 2026-10-07 and replaces framework-proofs.
- Identity: `LENS_PROJECT_API_KEY_PROD` and `LENS_PARTNER_API_KEY_PROD` from the framework .env. Values were never printed. Review-link URLs were redacted before any artifact write.
- Lens 84f6433 (local), production API and mockups workers.

Results:

1. Pre-check: list showed 200 and 0 files.
2. Mirror 1, `bun run integration lens upload --dir set1 --agent-acknowledged-write true --connector-handoff <file>`:
   - exit 0
   - written a.html (130 bytes) and index.html (160 bytes)
   - remoteAfter [a.html, index.html]
3. Mirror 2, the same command with set2:
   - exit 0
   - written index.html (138 bytes)
   - deleted [a.html]
   - remoteAfter [index.html]
   - This shows prune and set equality.
4. Served `https://mockups.tamdoma.ai/lens-upload-verification/index.html`:
   - 200 with text/html, 201 bytes.
   - After removing the one injected widget `<script src=... defer></script>` (lens workers/mockups/src/index.ts:180 injectWidget), the sha256 equals the local v2 file (cc4319cf…).
   - a.html returned 404.
   - Raw served HTML never equals the uploaded bytes. Any byte-equality check on served HTML must strip the widget tag first. Run 1 failed only on this assertion.
5. `bun run integration lens ensure-domain --agent-acknowledged-write true --connector-handoff <file>`: exit 0, created true, domainId 0b4cddf8-0403-40a2-b66e-aedc7275c799, host mockups.tamdoma.ai, mode exact.
6. `ensure-review-link --start-url .../index.html --label proof-20261007`, run twice: the first run returned created true with id c829ab55-f3d7-4783-809e-464592f6d185. The second run returned created false with the same id.
7. Cleanup:
   - DELETE review link: 200, remaining [].
   - DELETE domain: 200, remaining {"domains": []}.
   - DELETE `?path=index.html`: 200.
8. Read-back: list showed 200 and 0 files, and served index.html returned 404.

Limits:
- The review-link check was immediate reuse with the same start URL. It does not cover expiry, rotation, concurrent creation or revocation behavior.
- Cache propagation beyond the immediate read-back was not tested.
- The domain did not exist before this run and was deleted after, so the project is back to its earlier state.
- Lens API: review links have DELETE and revoke routes, and domains have DELETE (lens v1Routes.ts). Only projects lack a DELETE route.

Operator 2026-10-07, handoff review, "1a": approved the lens-review-hub-publish grant extension. The leaf may create and delete its own domain and review link on Lens Upload Verification, in addition to uploads and path deletes.

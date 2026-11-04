# Slot C leaf review: about-identity-title, 2026-11-03

## D1: readiness.yaml has no grant

readiness.yaml (`slots/leaf-draft/about-identity-title/readiness.yaml:3`) declares `grants: []`, but criterion 4 and the fork's Taken both require one fresh write-satellite-batch session under an operator grant. Under standing-design's fresh-call rule the seat then hits the operator-blocker stop. The leaf needs a declared grant entry like custom-page-unit's (`issues/chart/custom-page-unit/slots/leaf-drafts/readiness.yaml:3-15`): principal, account, credential, targets, operations.

## D2: link-allocator missing from consumers

design.md "State altered" lists schema-mapper, prepare-briefs, site-package-render and the dilutor hash, but `link-allocator.ts:174, :287` derives link subjects/anchor copy from `page.display_title`, so the about title change also moves link-plan output on fresh plans. New-plan diffs are legitimate, but the design should name it so the implementer does not rediscover it mid-leaf.

## D3: persona schema compatibility decision left open

persona.schema.json is `additionalProperties:false` with `_schema_version` const `1.1.0`, and recorded peers may be 1.0.0 (network-plan.ts:236-240). If `about_title` lands required under the same const, kept personas fail validation; the brief's own criterion-3 fallback path then contradicts the schema. The design defers this to the plan, but the fork already decided "field added" plus "recorded personas keep titleize", which resolves it: optional field (or new version) — say so now so the implementer cannot pick required+same-version.

## D4: criterion 3 and the eligibility binding

`pagesHash` binds `dilutor-eligibility.json` and covers `display_title` (dilutor-contract.ts:151-161). Snapshot titles keep it stable, but criterion 3 proves only title retention and drift check; name the eligibility binding explicitly (or state why excluded) so a replan test cannot pass while the verdict reads STALE pages.

## D5: criterion 2 normalization undefined

"after normalization" names no function (case-fold? punctuation?). The catalog check is the writer/checker agreement under standing-design, so the brief should pin the normalization the check applies, else the refuse/accept split is unverifiable.

## Accepted

Criterion shape, target-size proof (20 real identities against 10 sites), no named test files or counts, consumers named otherwise correct, fork quoted verbatim.

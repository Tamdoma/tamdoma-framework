# Slot B disagreement-only rebuttal

All evidence below was read 2026-11-12. HEAD: `49522eb576`.

## Verified

- F1: B did not prove “no writer or reader at HEAD” repository-wide for the legacy JSON keys. My search covered the named build kit/subroutines, Lens connector and selected shared libraries. Keep the bounded finding rather than attributing a universal absence to B. T1: `slots/map-B.md`, F3.
- F2: The merged map omits a current producer issue: `site-media-publisher.ts` puts `site-media-map.json` and its `.published.json` list under `public/`, with framework source identities in the map. Its current photo/video lanes already copy bytes locally. This matters more than treating external R2 media as the universal starting point. T1: `dev-build-astro/scripts/site-media-publisher.ts`, `mapPathOf`/`publishMedia`; `subroutines/phases/site-media-map.md`, Step 2; my F6.

## Mechanism

none

## Options

- D1: B did not endorse refusing every trace/secret-shape scan hit before zipping. My pick is an approved file manifest and known transformations, with judgment on unresolved content. A term match alone does not establish a secret or unwanted framework trace, and arbitrary embedded credentials cannot be ruled out by shape scanning. T1: `slots/map-B.md`, Q3–Q4 and A4. This also corrects the “Traces” and “Scan hits” B tags.
- D2: B rejects general hash/comment normalization. Match fingerprinted assets by identity and ignore only enumerated noise/evidence, while checking explicit approved changes. Broad normalization can conceal changed scripts/content and erase licence notices. T1: `slots/map-B.md`, Q8/R7; `dev-build-astro/kit/pattern-build-origin.cjs`, emitted timestamp/hash fields; T1 provider: [OFL FAQ](https://openfontlicense.org/ofl-faq/).
- D3: “Gate once after a preview run” is not my pick if that includes unexplained residual differences. Approve the discovered scope/dispositions before producing the export, then review the actual archive and comparison evidence. An unexplained difference is unfinished verification, not an expected substitution the operator implicitly approved. T1: `slots/map-B.md`, Q8–Q9.

## Evidence

- F3: Remove B from categorical bucket-transfer claims, especially “impossible across accounts without keys.” My cited R2 source establishes an S3-compatible object interface, not bucket ownership-transfer capability. Keys can enable object copying, which is distinct from transferring ownership. T1 provider: [R2 S3 interface](https://developers.cloudflare.com/r2/get-started/s3/); `slots/map-B.md`, Q6/R2.
- F4: B's GTM source establishes export/import, not “no container move, grant then remove.” That stronger statement needs its own primary evidence and a distinction between a dedicated client account and a shared agency account. T1 provider: [GTM export/import](https://support.google.com/tagmanager/answer/6106997?hl=en); `slots/map-B.md`, R5.

## Pitfalls and what removes each

none

## Open questions

- D4: The N4 attribution is reversed. I explicitly left new export-only refusal policies to N4 and did not say a new flow is exempt. Correct the merged question to record disagreement, then let the operator decide the exact proposed blocks. T1: `slots/map-B.md`, Q9, A4; `forks/signposts.md`, Needs N4; `slots/map-brief-B.md`, Locks.

## Differences

- D5: CSP pick after seeing the alternatives: use the shipped static `_headers` as the export baseline and the existing CSP parser/evaluator for approved origin removal, preserving unrelated rules/headers. Recompiling from missing/incomplete legacy inputs can silently discard required permissions and headers. Do not add a second compiler. T1: `_shared/libraries/csp/scripts/write-policy.ts`, `collectContributions`/`renderHeaders`; `_shared/libraries/csp/effective-policy.ts`, parser imports; my F7/F10.
- D6: My Botpoison removal pick is conditional on disconnecting it and proving it unused. A transfer disposition that retains the integration retains the needed dependency. “B yes” without that condition overstates my position. T1: `slots/map-B.md`, Q7. Kit cleanup deferral and one-leaf split: none.

# Fit scope

## Question
Does conversion add a fit check with a minimum contract, a migration, or preserve integrations?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 4a: fit check before the first write
- [form-uploads upload scope](../../form-uploads/forks/emdash-scope.md) Taken 2026-10-15: a site with a recorded `worker.uploads` is refused until EmDash has forms and attachments. Deploy halts it with `UPLOAD_SCOPE_UNSUPPORTED` as the backstop. The fit check should list it up front, and a later path that keeps uploads proves old email links still work. EmDash sites have no forms today (no form block in `dev-build-astro/kit/emdash/block-map.json`).

## Findings
- Fails after 12 phases (A,B,C) [map-merged](../slots/map-merged.md)
- Fit round 2026-10-16 [fit-merged](../slots/fit-merged.md) Q1: one read-only check lists every incompatibility and refuses before the first write, run by launch-preflight before it writes `worker.runtime: emdash` (`dev-build-emdash/scripts/launch-core.ts:213-223`) and again by write-profile first, because convert can run without preflight. The contract is the check list in code, judged on files, with no date or version gate. No migration and no merging of the site's own config or layout (A,B,C).
- v1 list (A,B,C unless tagged): literal `siteTitle`; `site-chrome.json`, navigation and brand files; static build evidence (C); every section role mapped with one renderer; no `src/data` import left, tsconfig `paths` aliases resolved and unresolvable ones listed (fixes the guard at `write-profile.ts:586-591`); route families per [route-families](route-families.md); `astro.config.mjs` integrations, adapters and Vite plugins beyond the kit config and a hand-written `src/middleware.ts`; workspace `forms.yaml` entries (refused until #269) and a recorded `worker.uploads`.
- Replaced files (B rebuttal F1, A agrees): every file conversion replaces (`src/worker.ts`, BaseLayout, home, 404, sitemap and family routes, `write-profile.ts:479-504,510-538`) is checked for components or behaviour the kit replacement would drop, such as a cart drawer mounted in the layout, and each is listed. On a converted rerun the generated marker (`write-profile.ts:51`) picks the rerun form of the checks, but a generated file changed since generation is still a finding (B).
- Consequence (A): forms are refused until #269, so every lead-taking blueprint site is refused until then, which matches #269's workaround "keep lead-taking sites on the static runtime".
- Slots differ on chrome components outside the three files `rewriteChrome` handles (`write-profile.ts:551-557`): C widens the rewrite to any `src/components/**` file using only shared imports it already handles; A and B list such a file as a finding.
- Open for the operator (B, C): v1 refuses the reporting Shopify site (seebeyond-medicine) and every site with forms, each with a full work list, versus this chart converting such sites.

## Taken
Operator 2026-10-16: "1a | 2a"

Q1, 1a: check first, change nothing, list every problem at once. Reason: no site is half-converted or silently loses behaviour, and lead-taking sites stay on the working static runtime until #269. Binding:
- One read-only fit collector, called by launch-preflight before it writes `worker.runtime: emdash` and review off (`dev-build-emdash/scripts/launch-core.ts:213-223`) and by write-profile before its first write. It reuses the converter's own helpers and path constants and returns every finding with the fix it needs. Any finding refuses. (A,B,C)
- The minimum contract is the check list in code, judged on files; no date or version gate. (A,B,C)
- v1 checks: literal `siteTitle`; `site-chrome.json`, navigation and brand files; static build evidence (dist, `.build-origin.json` with `site`, `csp-policy.json`, `.page-map.json`); every section role mapped with exactly one renderer; no `src/data` import left, tsconfig `compilerOptions.paths` aliases resolved and unresolvable ones listed (closes the skip at `write-profile.ts:586-591`); route families per [route-families](route-families.md); `astro.config.mjs` integrations, adapters and Vite plugins beyond the kit config, and a hand-written `src/middleware.ts`, each by name (an unreadable integrations value is itself a finding); workspace `forms.yaml` entries, refused until #269; a recorded `worker.uploads`, refused per [form-uploads emdash-scope](../../form-uploads/forks/emdash-scope.md).
- Every file conversion replaces (`src/worker.ts`, BaseLayout, home, 404, sitemap, root and family `[slug]` routes) is checked for components or behaviour the kit replacement would drop, each listed (B).
- On a converted rerun the generated middleware marker (`write-profile.ts:51`) selects the rerun form of each check; a generated file changed since generation is still a finding (B).
- Done-criteria shape: several findings reported in one run; project and deploy files byte-unchanged after a refusal; a direct convert without preflight refused the same way; a current-kit fixture accepted; a converted fixture rerun with zero findings; existing conversion behaviour otherwise unchanged (B,C).
- Foreclosed: converter-side migration of old sites; keeping or merging a site's own integrations, layout or middleware; warn and proceed; a single gate.

Q2, 2a: a header or footer component outside the three files `rewriteChrome` handles (`write-profile.ts:551-557`) that reads the replaced chrome data is a named finding. Reason: nothing guessed, and the finding names the file to move. `rewriteChrome` keeps its three files. Foreclosed: widening the rewrite to any `src/components/**` file (C).

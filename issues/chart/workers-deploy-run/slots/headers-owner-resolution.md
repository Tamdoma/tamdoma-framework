# Headers owner, A's resolution of the final check (2026-10-16)

Inputs: headers-owner-final-shape.md, headers-owner-final-check-B.md, headers-owner-final-check-C.md.

Adopted without change:
- C F1: the ~15-line `security.headers` shape parse moves into the csp library (sync, on the already-loaded YAML). deploy-core keeps `loadAnalyticsHeaders` as a wrapper for `dev-build-emdash/scripts/write-profile.ts:570`, each caller raising its own error type. Merge, case-insensitive override and reserved-name refusal live only in write-policy's render step, failing through write-policy's existing `fail(filePath, detail)`. EmDash never sees the refusal.
- C F2 second half: the exported render takes the parsed `security.headers` map as its own input beside the contributions, so writer and verifier render the same text from the same `--analytics` file.

A1. B F1 (prep consumes an unchecked dist). Proposed: prep stops writing `public/_headers`. `deploy-core.ts:1886-1895` becomes a byte-equality check for static runtime: `<dist_root>/_headers` must exist and equal `<project_root>/public/_headers`, else halt `HEADERS_STALE` naming both paths. Reason: with write-policy the only author, the copy is a no-op when fresh and the harm when stale. No new prep inputs are needed (prep does not hold the forms, font and embed paths a full render needs). Closed csp-contribution-compiler criterion 4 ("ships those built headers byte-equal and does not recompile", brief.md:22) still holds: what ships is checked equal to what was built. Its `run-prep.ts dry_run` proof (design.md:90) keeps passing when dist and public match. The `csp_headers_absent` warning becomes the halt for static runtime. EmDash prep is unchanged.

A2. B F2 vs C F2 (when the full-file check runs). Proposed: B's form, made safe by one setup change.
- `setup.md:88` runs write-policy on every static build, with whichever inputs exist (none is valid: `collectContributions` starts from `BASELINE`, write-policy.ts:332-348, so the file still gets the baseline CSP, constants and the workers.dev noindex rule).
- The post-build full-file check always runs for static builds. A missing `<dist_root>/_headers` fails `HEADERS_STALE`. The no-input/no-record success shortcut (`verify-csp-freshness.ts:148-150`) no longer covers the full-file compare.
- Cost C named: a site built before this change, rebuilt without rerunning setup, fails the gate once. The existing remediation already applies (post-build-gate.md:334: rerun the pre-build write-policy step, rebuild). Those sites ship today with no noindex on workers.dev and no baseline headers, which is the defect #254 reports, so failing them once is the point, not a regression.
- Rejected: C's condition (compare only when a CSP block is recorded). It leaves exactly the sites with no `_headers` unprotected.

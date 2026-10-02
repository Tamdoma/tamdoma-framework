# EmDash compare runtime: merged A and B

Inputs: A findings (forks/emdash-compare-runtime.md), B blind round (emdash-compare-runtime-B.md). Tags: (A), (B), (A,B).

## Agreed
- (A,B) Cause: prep captures static dist only, EmDash dist has no HTML, notBuilt never fails, pass is diffs-only (unchanged-output.ts:139-154, 713-755; deploy-core.ts:1605-1622).
- (B, A accepts) add-offer's schema compare surrounds schema, media and draft writes, before the route commit (add-offer.ts:612-621, 725, 731). Only the served compare runs after publish (:999-1004). Neither compares candidate code before deployment.
- (A,B) captureSite records requested paths even for error pages (unchanged-output.ts:532-533, 593-605). Any runtime option must require successful responses per route, including for optional-route emission.
- (B, A accepts) 1b as written is wrong: a version upload or version URL runs the candidate against production D1, KV and R2. Isolated Cloudflare Previews are a separate mechanism that needs separate bindings, an explicit switch on existing Builds installs, and the deployment-specific URL (Cloudflare previews docs, read 2026-10-02). Live-domain baseline also needs proof it serves the live SHA (deploy-core.ts:1390 has no such correlation).
- (B) Refusal checks route identities on both sides, excluding declared joining routes, with no count threshold.

## Disagreement
- (B) 1a recommended: refuse on EmDash with a named error. Accepts that EmDash joins stop at prep until a runtime exists. 1d rejected: it cannot replace a pre-deploy guarantee.
- (A) 1a re-blocks emdash-offer-join, the leaf #120 is meant to unblock: every add-offer runs join prep first. A recommends 1d (record `compared: false` with the uncompared routes, never `pass`) if the operator wants EmDash joins to keep working now, and 1c (local runtime on two copies of one hub snapshot) if prevention before deploy is required. 1d meets the chart destination ("does not claim a pass") without claiming a guarantee it lacks.
- (A,B) If prevention is required now, 1c over 1b, since 1c never runs the candidate against production storage.

## Rebuttal (B, emdash-compare-runtime-rebuttal-B.md)
- B1: chronology corrected above.
- B2 (A accepts): the intake asks to compare or refuse (INTAKE.md:4,30). 1d does neither, so it is a reduction of the issue, not delivery. A withdraws 1d as a recommendation. Remaining choice: 1a (refuse, EmDash joins stop at prep) or 1c (local runtime, joins keep working).

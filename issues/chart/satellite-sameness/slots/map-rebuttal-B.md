# Slot B disagreement-only rebuttal

2026-10-28. Read only map-merged.md for this exchange. Source evidence below was inspected during my opening map at main `1e5d7595748d2ea77722c131f74b62c9c6f0de8d`; no new source reads or measurements were performed.

## System view

None.

## D1 · QA draws

None.

## D2 · Anchor target

**B-R1:** An all-hidden heading set must not fail merely because a source regex found an h2. That repeats the reported defect for another valid design. The existing capture already omits the anchor job when no h2 ID exists. A page with no rendered eligible heading should likewise have an explicit absent anchor case, without fabricating a successful anchor measurement. A published link to a hidden target is a different, real navigation defect; the synthetic capture target does not establish such a link exists.

Evidence: better-than-training, 2026-10-28, `_shared/libraries/satellite-site-capture.ts:245-246,366-370` selects and gates on source presence; `_shared/libraries/page-measure.mjs:389-399` correctly measures the selected target. Operator-tier intake #463 explicitly permits a rendered target or not-applicable treatment on a correct page. Keeping firstHeadingId as an inexpensive candidate gate is acceptable only if it does not force a failing job after browser selection finds no eligible target.

## D3 · Process talk

**B-R2:** “Never describes ... the writer's method” is too broad. The defect is narration of drafting inputs and production constraints. Useful ranking methodology and source attribution must remain possible. Likewise, allowing self-reference on about/thank-you/disclaimer/chrome surfaces must not exempt those surfaces from reader purpose or cross-site authored-framing judgment.

Evidence: better-than-training, 2026-10-28, `write-satellite-content/kit/quickref.md`, Writing brief, requires publisher attribution for stated topic facts; `subroutines/shared/cross-site-copy-rule.md`, Rule, applies across page kinds. My opening map explicitly preserved useful methodology and attribution rather than proposing a general method ban.

**B-R3:** Keeping a mandate that every thank-you page narrates non-delivery preserves one of the reported repeated frames. Keep the truthful prohibition against claiming delivery, receipt or storage. Remove the requirement to explain that fact on every page. “Write it in different words” does not remove repeated framing.

Evidence: operator, 2026-10-28, intake #464 identifies this mandated idea as a contributing cause. Better-than-training, same date, `subroutines/targeted/page-kind-thank_you.md`, LLM Template, explicitly requires the statement; its Validation section already separately prohibits delivery/receipt claims. The negative truthfulness constraint therefore survives removal of the positive mandate.

**B-R4:** Deterministic agreement and exemption tests prove instruction delivery and mechanical filtering, not the requested editorial behavior. A source change can pass both while the model keeps producing the reported prose. Do not close a behavioral criterion on a promise to observe the next customer network.

Evidence: better-than-training, 2026-10-28, standing-design.md requires fresh evidence when model-facing inputs change and known-acceptable/unacceptable cases for model-judged network rules. `verify-network.ts:1383-1395` omits general body passages from the judge evidence, so its current judge cannot itself prove detection of interior process talk.

I accept using write-review-copy for the single-page defect instead of automatically widening cross-site evidence. That supersedes my whole-body-judge proposal if the editor actually receives the canonical rule and reads those passages. Prove the route with a bad interior passage and an acceptable topic/methodology passage through the real editor consumer. A judge-only case pair does not also prove writer/editor compliance. Use the smallest fresh interactions under a covering grant, record their outputs, and replay real consumers. If the proposed leaf is intentionally instruction-only, state that narrower outcome rather than claiming the observed behavior fixed.

## D4 · Historical copy limit

None. Remove the lifetime gate and recorder, retain legacy rows inert, and use the common repair protocol. A clear command preserves the obsolete blocker and creates recurring maintenance.

## D5 · Content pruning

**B-R5:** “The slug set prep writes briefs for” is unsafe as the authority in a partial update. Prep can write briefs only for selected ideas while other current sitemap pages must survive. The keep-set must explicitly include every current sitemap slug plus any legitimately pending update-page slug. It must not be inferred from emitted briefs or selected manifest units. Narrow briefs/repairs cleanup to obsolete page units and distinguish choice briefs.

Evidence: better-than-training, 2026-10-28, `prepare-briefs.ts:669-711` takes the whole-sitemap path for an initial build and the idea-driven path for an update; `finalize-network.ts:193-197` demonstrates why directory extras are not authority. My opening map's partial-update caveat required retaining valid sitemap pages even when not selected for rewriting.

**B-R6:** “Never delete on a same-request resume” is not my proposed rule. Idempotent reconciliation may remove an obsolete owned file on a resume. The required protection is preserving current/pending pages and validating authoritative inputs before removal. My opening map asked for unchanged-slug rerun coverage, not a blanket resume exemption.

## D6 · Contact fields

**B-R7:** Do not attribute the stronger “draw distinct profiles” decision to B as an already shared pick. I identified that differing layouts do not prove field-set variety, but recommended a target-size contract rather than universal uniqueness. Enforcing distinct profile IDs also requires enough profiles for the actual target network and an explicit shortage outcome. Eight existing profiles are insufficient for a ten-site uniqueness criterion. Different IDs alone do not establish different rendered field shapes.

Evidence: better-than-training, 2026-10-28, `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts:36-115` has eight profiles and two layouts, yielding sixteen pairs. Operator-tier intake #464 describes a ten-site network. My opening map required proof at the intended scale and warned against promising unique forms for arbitrary network sizes. I accept the shared-profile contract and renderer version/freeze route.

## Leaf split

None on six independent product leaves. The attribution to B in the final proof note is incomplete: my opening map also flagged standing design's Playwright/trace requirement and the need to establish a compatible existing proof path before locking browser criteria. Existing CDP behavior tests identify useful coverage, but do not establish that requirement is met. If missing proof machinery is necessary, the affected leaf has a real prerequisite; “no blocked-by” remains conditional on that check.

Final position: D2 skips an explicit no-rendered-target case; D3 removes mandatory thank-you narration, uses the real write-review-copy route and fresh recorded behavioral proof; D4 removes the lifetime limit; keep six parallel product leaves, with prerequisites only for demonstrably missing required proof machinery.

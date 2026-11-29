# Review A: review-html-no-store

Date: 2026-11-28. Seat: A, check.review, blind initial review.

Base: `70c01326cb` (origin/main). Reviewed head: `3674ca9aca8abbfb7e13020839a0675c1b05f3a3`.

## Diff inspected

Two files, +102/-2:

- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (+10/-1): copied `Headers` with `if-none-match`/`if-modified-since` deleted, `new Request(request, { headers })` to ASSETS for every non-media path; `cache-control: no-store` set and `etag` deleted on the rewritten HTML response before `HTMLRewriter.transform`.
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (+92/-1): `style.css` staging, the shared-directory passthrough oracle boot, the four criterion tests.

## Judgment against criteria, plan and design

- Criterion 1 (conditional HTML GET answers 200 with both Lens scripts): the implementation strips both conditional headers before ASSETS, so no 304 is reachable on non-media paths; the test exercises exactly the criterion's scenario at the real boundary — real workerd, real kit wrapper, real ASSETS over a staged `dist`, `run_worker_first: true` — with the page's true asset etag learned from an oracle sharing the same directory. Red-first evidence `Expected: 200, Received: 304` on the base, green on the head. Proven.
- Criterion 2 (GET and HEAD carry `cache-control: no-store` and no `etag`): both set/delete happen on `reviewResponse` before transform, method-independent, no guard — both tests red on base (`public, max-age=0, must-revalidate`) and green on the head. Proven.
- Criterion 3 (non-HTML passthrough unchanged): the non-HTML branch still returns the ASSETS response untouched; the test compares body byte-for-byte and etag/cache-control exactly against the oracle. Deliberate-break red recorded at planning (`no-store` over-application caught exactly on the cache-control assertion). Proven.
- Plan decisions D1–D8 all implemented as planned; no deviation found. Design exclusions respected: no touch of `review-csp-contract.ts`, `deploy-log.schema.json`, `deploy-core.test.ts`, go-live, or `upload-review-rejection.test.ts`. Interface preservation holds: `RUNTIME_URL`/`WIDGET_URL`/`reconcilePolicy` exports unchanged, media branch and `serveMediaRange` untouched (all 28 pre-existing media tests stay green in the proof).
- Consumers: deploy-core reads status/content-type/scripts/CSP only (verified live); the kit byte-match `assertReviewWrapperMatchesKit` makes consumer drift blocking by design, so consumers pick this up through prep. No migration needed, as the design states.

## Verification evidence

- `akrogon verify` receipt on the reviewed head: `verify leaf 3674ca9aca8abbfb7e13020839a0675c1b05f3a3: green` (setup 0, cheap 0; logs under `implementation/`).
- Criterion proofs: `check media-range-criteria: 0 implementation/check-media-range-criteria-1795909417782-1336575.log` — exit 0, 32 pass 0 fail, 1114ms. This run predates the second rebase but the report demonstrates leaf content byte-identical across the replay (`git diff b146ddf20d 3674ca9aca` over owned paths empty) and I verified independently that the two bases differ only in `admin-factory-update` files the harness never reads, so the green carries.
- Specific-concern check run in this review (collateral damage in other tests exercising the wrapper, which `checks: cheap` never executes): `check cf-workers-deploy-suite: 0 implementation/check-cf-workers-deploy-suite-1795909665355-1855923.log` — the full `test:cf-workers-deploy` suite on the final reviewed head, 639 pass 0 fail across 11 files in 28.8s, covering `deploy-core.test.ts` and `upload-review-rejection.test.ts` alongside `media-range.test.ts`. No collateral damage.

## Adversarial pass — defects sought and not found

- Stale `content-length` on rewritten responses: pre-existing HTMLRewriter behavior, unchanged by this leaf, and deploy-core never reads it; no consequence today.
- HEAD keeps the asset `content-length` while GET drops it after rewrite: no consumer reads it, no cache behavior depends on it; no consequence today, not introduced by this leaf's logic.
- `if-modified-since` stripping unobservable in the harness: documented limitation in plan D6 and the report; workerd assets carry no `last-modified`, so no test can distinguish; accepted by design.
- Unconditional strip costing non-HTML 304s during review mode: the cost explicitly accepted in binding decision 1a.
- Oracle validity: self-validating by the base red — a mismatched etag could not have produced the recorded 304.
- No model choice anywhere in the leaf; nothing decides pass/fail by model-written text; function checks intact.
- Report completeness: commands, results, base/head, refresh records, limitations all present; criterion proofs use the exact commands plan.md names.

## Docs

No documented behavior changed: `SKILL.md` and all docs describe the wrapper's existence, copying and phase flow but make no claim about caching semantics or validators; nothing in the diff stales a documented statement. No AREA.md files in the diff.

## Findings

None. No Fixes, no Nits.

## Lessons

One reusable lesson recorded in the registered checkout (uncommitted, left for the operator): workerd asset etags derive per file path, not per content — `learnings/LESSONS.md` line plus `learnings/history/2026-11-28-workerd-asset-etag-per-file-path.md`. No existing line matched (the miniflare-dispatchfetch lesson covers a different mechanism). Not checkable as a fixed pattern, so no seed filed.

## Verdict

**ready** — all three done-criteria proven at the real boundary with red-first evidence, verify green on the reviewed head, full deploy suite green, no defects found.

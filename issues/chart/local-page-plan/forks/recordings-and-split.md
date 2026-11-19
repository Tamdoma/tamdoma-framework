# Recordings and leaf split

## Question

Q1. Which ia-spine recordings go stale, and which leaf re-records them so main stays green and nothing is paid twice?
Q2. How do the outcomes split into leaves, and what blocks what?

### Carries

Signposts 1a, 4a, 6a; needs N1 (paid model launches, supplied by operator words). Host limit: the permission classifier denied a paid capture launch (writer-follows-spec forks/writer-spec-lock-findings.md "Charting observation 2026-11-19").

## Findings

- Research (tier: code, 2026-11-19): ia-spine README stage 4 re-records on any arch-create-ia change; stages 5 to 7 re-record when the case page plan, IA or wireframes change, and stage 6 also when `plan-units.ts` output changes (`.claude/hooks/tests/fixtures/ia-spine/README.md` stages 4 to 7). Stage 7 recordings fail #707 item 6 on 6 Buffalo rows and 1 National row (C rebuttal, probe 2026-11-19).
- B: one re-record after the rule leaves pays once, and parallel leaves cannot merge recordings. C: activating item 6 before stage 7 is re-recorded turns main red. D: a trailing re-record leaves the fixture stale in between.
- Notes: slots/map-merged.md K6; slots/map-rebuttal-{B,C,D}.md.

## Taken

A's pick under full autopilot, 2026-11-19 (signposts 4a, 6a; operator values: price, speed). Proposed final shape, pending the peers' check.

1. Six leaves change no recorded model output. Each one regenerates only script outputs, such as the page-plan stamp, `plan.yaml` and `phrases.yaml`, and keeps every replay green.
2. The #707 leaf comes last and is blocked by the other six, because its re-record records their contract text. It lands the #707 text and check, then re-records stage 4 (buffalo, national, ecommerce, plus the two audit cases), then every later stage case whose replay or README trigger goes stale, one real run per case, never hand-patched. This follows A's reading of 4a: one real run after the input changes, not one per changing leaf.
3. Leaves and blocked-by. Each is consumed output, never file overlap.
   - page-plan-carries-identity (#694): none.
   - market-region-pick (#697): none.
   - one-main-keyword (#696): blocked by market-region-pick.
   - segment-pages-are-services (#703): blocked by status-pages-get-a-writer (writer-follows-spec, #718 maps SECONDARY).
   - geo-service-pages (#703): blocked by page-plan-carries-identity and one-main-keyword.
   - multi-office-home (#704): none.
   - seo-targets-ia-keyword (#707): blocked by all six.
4. The #707 leaf's paid launches wait on the same host allowance as writer-follows-spec. The other six hand off now.

Rejected: a re-record in each leaf (C, D; up to six paid cascades, and recordings do not merge); a separate trailing re-record leaf with #707 after it (stage 7 would be recorded twice, or main would go red in between).

### Correction 2026-11-19 (A's, after the final-shape check and cost reading)

- Stage 5 evidence is a paid DataForSEO content-parsing batch (`.claude/hooks/tests/fixtures/ia-spine/README.md` stage 5, `--max-cost 0.05`). A fresh Buffalo IA run re-marks every saved result, so `parse-list.yaml` can change, and new pages then need a paid parse. N2 says none, so this is late need N9 (forks/signposts.md `## Needs`). The #707 leaf takes the operator-blocker stop when `parse-list.yaml` changes and N9 is not approved.
- Point 2 narrowed: stage 4 re-records only Buffalo plus the two audit cases, because the keyword and place rules these leaves change are local-route rules. National and e-commerce IA outputs only gain stamped fields from a script run after the session. The leaf adds that exception to the README, like the existing stage 2 exception. Stage 7 re-records all three cases (title tag rules apply to every scope). Stage 6 re-records Buffalo (its stage 4 input changes), and stage 5 re-records Buffalo only when `parse-list.yaml` changes.
- Estimate from recorded `meta.json`: Buffalo IA $1.82 and 4.0 min, audits $1.02 and 2.1 min, Buffalo wireframes $6.51 and 17.5 min, stage 7 three cases $7.77 and 20 min. That is about $17 and 44 min run one after another, plus parsing at most $0.05.
- Between the six leaves' merges and this leaf, stage 4, 6 and 7 recordings are formally stale (README triggers) while their replays stay green. This leaf removes that.

### Charting observation 2026-11-19 (A, framework 1b553644e)

Free key-part observation for the six script leaves: `bun test ./.claude/hooks/tests/ia-spine.test.ts` run in the framework working tree by door seat A, with no credential and bun 1.4.4. Result: 131 pass, 0 fail, in 22.3 s. Every stage replay, including check-page-plan, plan-pages, build-phrases, plan-units and check-seo-plan on the recorded cases, passes at HEAD. Cleanup: none needed, since the test writes only temp dirs. Limits: it shows the recordings and checkers the leaves build on are valid today, not the leaves' new behavior. No capture driver was launched, so the paid re-record operations of seo-targets-ia-keyword are unobserved. That leaf waits on the same host allowance as writer-follows-spec (forks/writer-spec-lock-findings.md there, "Charting observation 2026-11-19") and on N9.

### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Split (point 3) changes. one-main-keyword: none. market-region-pick: blocked by one-main-keyword. geo-service-pages: blocked by page-plan-carries-identity only. seo-targets-ia-keyword: blocked by all six.
- Re-record order (B R7, C 7): after the Buffalo IA re-record, re-cut `evidence/buffalo/scope.yaml` and the two Buffalo wireframe input scopes (README hand edits reapplied as documented inputs, not recordings), rebuild the $0 stage 5 files (`digests.yaml`, `reads.yaml`, `counts.yaml`, the `thin_min_usable_page1` source), and only then compare `parse-list.yaml`. Tests pinned to cockroach routes follow the new routes.
- Stage 8 and 9 (D LR3): a downstream replay that only a capture not named in the grant could fix takes the operator-blocker stop, the same as stage 5 without N9.
- N9 widened to one search-volume task for market-region-pick (`--max-cost 0.1`) and one content-parsing batch for this leaf (`--max-cost 0.05`).

### Charting observation 2026-11-19, second (A, framework 1b553644e)

Paid operation proof for N9: `bun --env-file=.env integrations/_runner.ts dataforseo search-volume --input <scratch>/tasks.json --out <scratch>/out --max-cost 0.1`. The task was `[{keywords: [pest control western new york, pest control buffalo niagara], location_code: 21167, language_code: en}]` and the identity was the framework repo DataForSEO credentials (names only). Not run: the host's permission classifier denied the launch ("Destructive or Unwanted Actions"). No call reached DataForSEO and no file was written, so no cleanup was needed. A does not retry or route around it. Limits: nothing about the task, cost or answer shape is observed. market-region-pick and seo-targets-ia-keyword wait for the operator's allowance of paid launches on this host.

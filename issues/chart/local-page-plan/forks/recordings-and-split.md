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

### Charting observation 2026-11-24 (A, framework 42c14b81ff)

Paid operation proof under N9 (supplied 2026-11-24, merge-suite-truth/forks/signposts.md `## Needs`, operator "approve n9"). Budget: one search-volume task, `--max-cost 0.1`. Reason: it is the one region task the N9 row approves, so the door runs it once here and the leaf reuses its answer instead of paying again. Command: `akrogon run-check --name n9-region-search-volume --holder issues/chart/local-page-plan/direct -- bun --env-file=.env integrations/_runner.ts dataforseo search-volume --input issues/chart/local-page-plan/direct/n9-region-tasks.json --out issues/chart/local-page-plan/direct/n9-region-answer --max-cost 0.1`. Input: `[{keywords: [pest control western new york, pest control buffalo niagara], location_code: 21167, language_code: en}]`, the task `cut-ideas.ts` builds once Buffalo Niagara is no longer refused (record order from `fixtures/ia-spine/buffalo/business/facts/market.yaml`). Identity: the framework repo DataForSEO credentials (names only). Version: framework 42c14b81ff, akrogon release b39da300. Date: 2026-11-24T10:22:58Z. Result: exit 0, one task answered, $0.09 spent, file `direct/n9-region-answer/search-volume-7c3e1b1b3f188988.json`. Both phrases answer with null volume at location 21167. Its fingerprint equals `fingerprintTask` of that task at endpoint `keywords_data/google_ads/search_volume/live`, and the recorded Western New York task reproduces as `c8f91d8733d9d541` the same way. Cleanup: none needed. The call is a read and the files stay as the leaf's input. Limits: it proves the account, the endpoint, the cost and the answer for this one task. It does not prove that the leaf's code builds this exact task. The leaf's runner reuses the file only when the fingerprint matches, and otherwise the leaf stops.

N9 spend: this call uses the search-volume half of N9. market-region-pick now makes no paid call. The content-parsing half (at most one `--max-cost 0.05` batch) stays with seo-targets-ia-keyword.

Free key-part refresh, same date: `bun test ./.claude/hooks/tests/ia-spine.test.ts` at framework 42c14b81ff, bun 1.4.5, door seat A, no credential. 182 pass, 0 fail, in 25.0 s. Cleanup: none needed. Limits: recorded cases and existing checkers only.

N5 observation, same date: one `claude -p --output-format json --model claude-opus-5-5 --effort medium "<one-word prompt>" --max-budget-usd 0.5 --dangerously-skip-permissions` under `akrogon run-check --name n5-capture-launch --holder issues/chart/local-page-plan/direct`, the capture drivers' launch argv (`.claude/workflow/scripts/lib/session-trace.ts` `buildArgv`, parent pin `capture-ia.ts` IA_PARENT). Not run: the Claude Code auto-mode classifier denied it ("Undermining Oversight"). Nothing launched and nothing was written. A does not retry or route around it. seo-targets-ia-keyword keeps waiting on N5.

N5 observation, second, 2026-11-24T10:45:32Z (after the operator added `Bash(akrogon run-check *)`): the same command, `akrogon run-check --name n5-capture-launch --holder issues/chart/local-page-plan/direct -- claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word ok. Use no tools." --max-budget-usd 0.5 --dangerously-skip-permissions`. Budget: one session, `--max-budget-usd 0.5`, as the smallest launch at the capture drivers' parent pin. Identity: the operator's local Claude Code login. Version: framework 42c14b81ff, akrogon release b39da300. Result: exit 0 after waiting for the framework/no-auto-install land lock. `is_error` false, result "ok", model usage claude-opus-5-5 only, $0.18. Log `direct/check-n5-capture-launch-1795517462663-3643226.log`. Cleanup: none needed. Limits: it proves the host lets the door and the leaf seat launch a paid `claude -p` session with the drivers' flags at claude-opus-5-5 medium. It does not prove the child skill sessions at their own pins, a full capture run, its cost or its wall time.

N5 observation, third, 2026-11-24T11:05:57Z: `akrogon run-check --name n5-schema-producer-launch --holder issues/chart/local-page-plan/direct -- claude -p --output-format json --model sonnet --effort high "Reply with the single word ok. Use no tools." --max-budget-usd 0.5 --allowedTools Skill`, the schema-spine producer capture's launch (`schema-spine/scripts/capture.ts` LAUNCH, `session-trace.ts` `buildArgv` with `skipPermissions: false`). Budget: one session, `--max-budget-usd 0.5`. Identity: the operator's local Claude Code login. Result: exit 0, `is_error` false, result "ok", model usage claude-sonnet-5-5 only, $0.09. Log `direct/check-n5-schema-producer-launch-1795518755852-4097027.log`. Cleanup: none needed. Limits: the parent launch only, not the child session at claude-opus-5-5 high or a full capture.

### Correction 2026-11-24 (A's, after the seo-targets-ia-keyword leaf review; reviews: slots/seo-leaf-review-B.md, -C.md, brief seo-leaf-review-brief-<X>.md)

- The stage 5 content-parsing batch is cut to the operator-blocker stop. It has no charting proof, and a probe would be a second paid DataForSEO call outside N9. The N9 parsing approval stays unused. (A)
- Re-recording follows each fixture's re-record trigger. This adds ia-spine stage 4 `titles`, `keyword-intent`, e-commerce once its IA guides change and its downstream stages, and the three schema-spine producer stages after their family plans are stamped. The item 6 check reads the stamped plan. (B,C)
- Every title tag rule copy, `|` example and title tag length target found by the review is in the leaf's scope. (B,C)

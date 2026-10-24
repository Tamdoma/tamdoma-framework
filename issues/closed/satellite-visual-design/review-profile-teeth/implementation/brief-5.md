# Implementation brief 5 — case library: prior reviews and full site inputs

## 1. Goal

Land review-profile-teeth plan decision D7: `rendered-review-case.ts` loads and seeds `prior-review.json` for every site (not only the reviewed one), seeds the extra build/persona/sitemap input directories the committed 15-site cases carry, and `assertCaseResult` proves the profile-finding shape for `p2_fail` cases.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u5

## 2. Numbered acceptance criteria

1. Loader validation: for every config site id, `sites/<id>/08-review/prior-review.json` — when present — is validated like the reviewed site's today (parse, `site_id === <id>`, every `p2[].compared_with[].site_id` restricted to the case's other site ids); a `prior-review.json` under a directory not named in `network-config.json` is already refused by the existing `sites/` enumeration check.
2. `seedSite` copies from `sites/<id>/` into the consumer site tree: the whole `07-build/` directory when present (dist + build-record.json as today, plus `variant-assignment.json`, `favicon-assignment.json` and any other files the case commits — copy the directory, then apply the existing record rebind); `01-persona/`, `03-ia/`, `02-schema/`, `04-content/`, `05-design-system/`, `06-images/` when present (copy the directory verbatim). The existing behavior for build-record/dist/capture is unchanged.
3. For every site with a `prior-review.json`, `seedRenderedReviewCase` seeds it as that site's `08-review/site-review.json` using the reviewed site's existing rebind logic (`build_record_hash`, `dist_tree_hash`, `capture_manifest_hash`, and every `compared_with[].capture_manifest_hash` rebound to seeded values; `parseSiteReviewValue` validates before write). Extract the rebind into a helper used by all sites.
4. `assertCaseResult` for `expected.p2_fail` additionally requires: the recorded review's `findings` contains an `assignment` finding whose `profile.peer`, `profile.page_kind`, `profile.region` equal the expected tuple, and every `p1[].result` is `pass`. Keep the existing refusal messages working — the `expected fail makes the replay refuse` test asserts `expected fail p2[...]` and `recorded result=pass` still appear; add the new refusals alongside, e.g. `${label}: expected profile finding [peer,kind,region]` and `${label}: expected all p1 pass`.
5. The stub case must still load and seed byte-identically (the `stub case seeds byte-identical pre-launch inputs` test asserts file sets; peer prior-review seeding is additive — stub's peer has no prior-review.json so nothing new is written for it).

## 3. Read-first list

- `.claude/workflow/scripts/lib/rendered-review-case.ts` — `loadRenderedReviewCase` (peer prior-review validation at ~155), `seedSite` (~272), `seedRenderedReviewCase` (~380), `assertCaseResult` (~420)
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — the machinery tests that pin existing behavior (`stub case seeds byte-identical`, `a second case ... is refused`, `expected fail makes the replay refuse`)
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/` — the layout the loader must keep accepting
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `rendered-review-case.ts` only.

Prerequisites that landed: none needed beyond wave 1's parser (`parseSiteReviewValue` already imported there). Owned path: that one file. Shared test resource: `check-unit-outcome-proof.test.ts` (read-only).

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture under `tests/fixtures/` — the committed cases are produced by a later unit (U6); yours is the machinery only.
- Do not touch `run-unit-outcome-proof.ts` or spine tests.
- Do not loosen any existing validation — prior reviews for peers get the same checks the reviewed site's gets.
- Do not change `assertCaseResult`'s pass-case lock (`expected pass` locks only `review.result`).
- Do not write `site-review.json` for a site whose prior-review.json is absent — absence stays absence (the stub peer relies on its recording mirror).

Restating: the exception to every exclusion is a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: 1 file, under 25 turns.

1. Extract the prior-review rebind+write block in `seedRenderedReviewCase` into a `seedPriorReview(consumerRoot, siteRel, siteId, priorPath, peerHashes)` helper; call it for every site with a prior.
2. Extend the loader's prior-review validation loop to all sites (criterion 1).
3. Extend `seedSite` for whole-`07-build` copy + the six input dirs (criterion 2).
4. Extend `assertCaseResult` (criterion 4).
5. Run section 7's test.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile   # once, first
akrogon run-check --name u5-case-lib -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
```

Expected: the whole file passes EXCEPT `rendered-review case set`, which fails for the still-absent `distinct-15`/`lookalike-15` dirs — that failure is correct and expected; everything else must be green. If any other test fails, that is a real break — fix or return a mismatch.

## 8. Done-when, evidence and report

Criteria met; `u5-case-lib` shows only the expected `rendered-review case set` failure; commit on the detached HEAD, message `feat(review-profile-teeth): peer prior reviews and full site inputs in case library`. Cite `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

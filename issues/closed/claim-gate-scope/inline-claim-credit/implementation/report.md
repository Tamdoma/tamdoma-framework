# Implementation report: inline-claim-credit

Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779` (AKROGON_BASE, unchanged through the pass; refresh fetched origin, `origin/main` already at base, branch already rebased — no refresh moved the branch).
Committed head: `f15959ac785dd17dbc06fac2d4975ec01f5e5316`.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (worker U1, commit `5fbc2dfc56`, cherry-picked; A repairs in `f15959ac78`):
  - `urlHost` lowercases and strips a leading `www.` (D5); feeds `providerByWebsiteHost`/`targetHost` and `bindingHost`.
  - `printedNumbers(text)`: dossier-figure scan skips digit runs whose left neighbour is a letter or a hyphen after a letter (D1); reused for the section-credit scan.
  - `maskProviderNames(text, geography)`: offset-preserving name mask applied in `assertClaimBindings`' `reviewText` and `assertFieldClaimCoverage`'s prose (D2).
  - `googleForm`/`namesHost`: credit form per binding — Google kinds of a profiled provider or `source_url === gbp.value` need the inline profile link; everything else names its normalized source host inside the sentence with optional `www.` and case-insensitive match (D3/D4). Replaces the old `websiteForm` body-wide match (host must now be in the sentence's own text).
  - Heading sections via `findBodyHeadings`: a heading sentence's figure is covered by a non-heading same-binding sentence inside the section (through the first later heading of equal or higher level); `sharedProviders` keeps covering (5a).
  - A-side repair `f15959ac78`: `googleForm` gained `google_review_count` (worker had dropped it; design 3a lists both Google kinds) and the section-end scan now finds the first subsequent heading of level ≤ current rather than only testing the next heading (a `## → ### → ##` shape wrongly swallowed the trailing `##` section).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (worker U2, commit `1e49359b7e`, cherry-picked): `satelliteBody.link_targets` records sorted deduplicated targets; `comparePage` normalizes `before.link_targets` at compare time so multiset-shaped before-records read correctly (D6).
- Test files committed at plan pass (`97f47d15ba`) and A's correction (`04a63941e1`, `Test-Change:` trailer): `content-weaver-contract.test.ts` inline-claim-credit describe, `review-copy-edit.test.ts` satellite link-target set describe, `home-display.test.ts` display-field case. The correction set `google_business_profile: null` on Beta Cooling in the no-Gbp geo (the planned case wrongly kept the profile, contradicting design 3a's "provider has a profile" condition) and added the profile-pinned review_count case plus the `## → ### → ##` boundary case.

## Worker returns

- U1 `69b27a8a74` (picked as `5fbc2dfc56`): `check u1-contract: 0 .../check-u1-contract-1793870652455-2064469.log` (69 pass), `check u1-display: 0 .../check-u1-display-1793870654361-2066285.log` (16 pass). Flagged in its report that its `googleForm` omitted `google_review_count` because the planned test let a count pass host credit on a profiled provider — resolved as a wrong planned-test expectation corrected by A (`04a63941e1`) plus the one-line product repair (`f15959ac78`).
- U2 `d78998ab4e` (picked as `1e49359b7e`): `check u2-review-edit: 0` — 11 pass, 0 fail.
- Both worktrees removed (`git worktree list` clean of `-u1`/`-u2`).

## Proof results (each on head `f15959ac78` unless noted)

- `check u2-lane: 0 .../check-u2-lane-1793870803513-2134501.log` — review-copy-edit.test.ts 11 pass after picking U2's commit.
- `check u1-lane: 0 .../check-u1-lane-1793870807261-2136887.log` — content-weaver-contract.test.ts 69 pass after picking U1's commit.
- `check u1-fixes: 0 .../check-u1-fixes-1793870829619-2151500.log` — 69 pass after A's googleForm/section-end repair + test correction; `bun run hooks:typecheck` clean.
- Criterion 1 (`crit1-digits`): `check crit1-digits: 0 .../check-crit1-digits-1793870848206-2153543.log` — name/code digits exempt, standalone and token-leading figures fail.
- Criterion 2 (`crit2-heading`): `check crit2-heading: 0 .../check-crit2-heading-1793870850452-2154042.log` — in-section credit passes; different binding, outside-section, formless, and `##/###/##` boundary fail.
- Criterion 3 (`crit3-host`): `check crit3-host: 0 .../check-crit3-host-1793870850609-2154144.log` — bare/www./uppercase host credit; wrong host and later-sentence host fail; Google-form needs the profile link; no-profile count credits by host.
- Criterion 4 (`crit4-review`): `check crit4-review: 0 .../check-crit4-review-1793870850924-2154219.log` — second same-target link and Source-move pass; last-link loss and multiset before-record behave as specified.
- Criterion 5 (`crit5-source-display`, `crit5-display-field`): `check crit5-source-display: 0 .../check-crit5-source-display-1793870851108-2154384.log`, `check crit5-display-field: 0 .../check-crit5-display-field-1793870851392-2154459.log` — page-level Source covers a heading figure; display fields share the digit rules.
- `akrogon verify` on `f15959ac78`: `verify leaf f15959ac785dd17dbc06fac2d4975ec01f5e5316: green` (all `checks` commands on a fresh checkout).

All proof commands are seconds-size; no slow or live runs, no grants consumed.

## Known limitations

- Sentence-scoped host credit means a trailing `Source: host, date.` prose sentence no longer credits a prior sentence's non-Google figure (design's "within that sentence's own text"); page-level linked `Source:` credit is untouched.
- `verify-network.ts` keeps its own `urlHost` (out of scope, unrelated consumer).
- Heading-sentence figures whose only credit is inside the heading line itself still fail — deliberate per design 2a (non-heading sentence required).

## Unverified criteria

None — all five done-criteria proven green, plus full `checks` green.

## check.fix repairs (2026-11-05)

Input: B's `check.repair` handed two items to A (`review-B.md` newest entry): B-F2 missing last-link-loss case for criterion 4, and A-F1 stale body-wide host-credit expectation in `review-page-contracts.test.ts`. B's own F1 repair landed first (`ddabfc032d` reproduction test, `a74adfa21b` heading-sentence classification — pre-rebase SHAs).

Repairs (pre-rebase → rebased commits):

- `397e58a8dc` → `3ac789de5a`: last-link-loss case in `review-copy-edit.test.ts` — record a target, remove its final link, expect exit 1 with `link_targets_changed`. Shown red under a deliberate break (comparator filtering `before` to surviving targets): `check fix-b-f2-red: 1 .../check-fix-b-f2-red-1793871514907-2230146.log`, green after revert: `check fix-b-f2-green: 0 .../check-fix-b-f2-green-1793871519401-2230394.log`. `Test-Change:` trailer cites the B-F2 handoff.
- `50d57f4fbd` → `9aa77d2467`: expectation correction in `review-page-contracts.test.ts` — `phoenix-reviews.example` moved inside the claim sentence (design 3a scopes host credit to the sentence; the old body-wide footer sentence legitimately fails `CLAIM_BINDING_WRONG_PROVIDER: 4.9`). `Test-Change:` trailer cites design 3a. `check fix-a-f1-test: 0 .../check-fix-a-f1-test-1793871526487-2231017.log`.

Refresh: after the repair commits, `origin/main` advanced to `155e9a1137` (docs commit of purchase-account-deploy's merge); leaf rebased cleanly onto it — prior base `5f400c0e5f`, new base `155e9a1137`, prior head `50d57f4fbd`, new head `9aa77d2467`. All nine leaf commits replayed bit-identically (trivial rebase).

Proof on the rebased head `9aa77d2467`:

- `check fix-contract-final: 0 .../check-fix-contract-final-1793871558854-2245366.log` — content-weaver-contract.test.ts 70 pass (covers criteria 1–3, 5 including B's heading-sentence reproduction).
- `check fix-review-edit-final: 0 .../check-fix-review-edit-final-1793871560576-2245911.log` — review-copy-edit.test.ts 12 pass (criterion 4 incl. last-link loss).
- `check fix-display-final: 0 .../check-fix-display-final-1793871561242-2249994.log` — home-display.test.ts 16 pass.
- `check fix-satellite-suite-final: 0 .../check-fix-satellite-suite-final-1793871598692-2254615.log` — the suite A's review found red now 677 pass, 0 fail.
- `akrogon verify` on `9aa77d2467`: `verify leaf 9aa77d2467f9f9e40d89b002a5047977389ddbfd: green`.

All commands seconds-size (suite ~35s, verify minutes; wall time recorded by the run logs). No grants, env, or operator actions involved.

## Merge repair M1 (2026-11-05)

Context: B's merge attempt `548683e9-97e6-4836-9f1d-58209c107291` rebased the leaf onto `78ee9bb65c` (new base; head `1b640671ba`, nine commits range-diff equal) and ran `merge_checks` (`bun run framework:verify`) — red on `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` 'B-F3: ...session-limit grant': the copied recorded pages carry trailing/standalone `Source: maps.example, 2026-05-01` attribution, which fails the shipped gate's sentence-scoped host rule inside `synthesizeEvidence` before the session-limit path. Handed to A as a fixture/test correction.

Reproduced on rejected head `1b640671ba`:

- `akrogon run-check --name merge-m1-repro -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'B-F3: a three-handoff copy repair refuses before launching beyond its one-session grant'` → `check merge-m1-repro: 1 .../check-merge-m1-repro-1793872279161-2688971.log` (`CLAIM_BINDING_WRONG_PROVIDER: 4.9`).

Repair `e429308afb` (test-only, `Test-Change:` trailer): `recordingFixture` now runs `normalizeRecordedAttribution` on each copied `04-content` — merges `. Source: maps.example, 2026-05-01.` into its preceding sentence as `, per maps.example.`, injects the same credit into any sentence containing a rating (`x.y`) or 3-digit count that still lacks the host (covers mid-paragraph claims, table rows, list items), drops bare `Source:` lines, and restamps `generation.body_sha256`/`anchor_judgments_body_sha256`. The byte-preservation baseline is taken after normalization, so the fixture-integrity assertions stay intact; no recorded fixture or product code changed.

Green evidence on head `e429308afb` (base `78ee9bb65c`):

- `check merge-m1-green2: 0 .../check-merge-m1-green2-1793872788872-2752704.log` — same command as the repro, 1 pass.
- `check merge-m1-file: 0 .../check-merge-m1-file-1793872808244-2753330.log` — whole file, 7 pass.
- `akrogon verify` on `e429308afb`: `verify leaf e429308afb88cc067e2d299964a9519a8dd02725: green`.

The merge suite itself (`bun run framework:verify`) cannot run through run-check (refused by akrogon) and reruns under the next merge attempt.

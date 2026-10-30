# Implementation report: copy-repair-directions

Serial-solo run (plan wave 1, unit U1): every wave holds one unit, so A implemented the plan itself per implement-issue.

## Base and head

- Base (AKROGON_BASE): `37a3263d573c5cbb693b703eefd9892b7b9eb0c7`
- Refresh: `git fetch origin` + `git rebase origin/main` — branch already up to date, base unchanged.
- Committed head: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`
- Branch commits: `e782e17bf` tests (plan.synthesis), `22cc522ca` product + docs, `ce988010e` test fixture correction.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `CopyVerdictPage.direction?: string`; `isCopyVerdictPage` rejects a present non-string direction as wrong shape; `routeCopyVerdict` computes routed members first (peers and unknown pages behave as before), then rejects any routed member whose direction trims to empty with `COPY_VERDICT_INVALID` naming `<site>/<slug>`, and appends the direction verbatim to that page's `cross_site_copy_review` item detail (D1–D4).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — Verdict step: `direction` in the example plus the contract sentence (distinct structure and shapes to avoid per routed page; unrouted members need none). Rerun step: a routed page left without a direction rejects invalid naming the page.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — the `cross_site_copy_review` item resolution tells the writer to follow the verdict's `direction` for this page in the site's own voice.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — criterion tests (plan.synthesis commit `e782e17bf`); routing-fixture directions added (`ce988010e`).

## A's test correction (implement exception)

Commit `ce988010e`: the pre-existing `copy verdict routing` test wrote a findings verdict whose routed members carried no `direction`; under brief criterion 1 that verdict is invalid input, so the members now carry directions (peer members still carry none, which doubles as the unrouted-exemption case). No expectation changed; `Test-Change:` trailer on the commit cites criterion 1.

## Commands and results

- `check direction-criterion-tests-red: 1` (head `e782e17bf`, product code absent) — both planned tests red on the missing behavior: missing direction accepted (exit 0), item lacks the direction. `implementation/check-direction-criterion-tests-red-1793322660384-3544180.log`.
- `check v1-direction-on-peers: 1` — violation edit demanding direction on all members rejects `peer-9/q1`; unrouted-exemption case proven. `implementation/check-v1-direction-on-peers-1793322676738-3544552.log`. Edit discarded.
- `check v2-empty-only-direction: 1` — `=== ''` accepts whitespace `'   '`; non-empty boundary proven. `implementation/check-v2-empty-only-direction-1793322686161-3544754.log`. Edit discarded.
- `check v3-wrong-member-direction: 1` — first member's direction appended to every item fails verbatim (escaping breaks p1, p2 gets p1's). `implementation/check-v3-wrong-member-direction-1793322694252-3544909.log`. Edit discarded.
- `check v4-reject-without-page: 1` — rejection without the page name fails `toContain('site-1/p1')`. `implementation/check-v4-reject-without-page-1793322701367-3545126.log`. Edit discarded.
- `check direction-criterion-tests: 0` (head `22cc522ca`) — both criterion tests pass. `implementation/check-direction-criterion-tests-1793322771123-3546878.log`.
- `check satellite-content-suite: 1` (head `22cc522ca`) — the one failure was the pre-existing routing fixture now invalid under criterion 1; corrected per above. `implementation/check-satellite-content-suite-1793322785026-3547021.log`.
- `check satellite-content-suite-rerun: 0` (head `ce988010e`) — `bun run test:satellite-content`, 512 pass / 0 fail, ~12 s. `implementation/check-satellite-content-suite-rerun-1793322811714-3548666.log`.
- `check doc-direction-contract: 1` — planned proof command wrong (see correction). `implementation/check-doc-direction-contract-1793322813919-3550073.log`.
- `check doc-direction-contract-v2: 0` — corrected command; `verify.md:82` shows `"direction"` in the verdict example, `repair-paragraphs.md:33` shows the writer contract. `implementation/check-doc-direction-contract-v2-1793322841487-3550549.log`.
- `akrogon verify` run `570eaf39-e327-465e-a70b-bb519cd491b2` on head `ce988010e`: green (`verify leaf ce988010…: green`). Wall time ~19 min (record created 01:14:03, status 02:14:22 local).

## Proof-command correction (plan.synthesis rule)

- Criterion: C3 (docs state the direction contract).
- Old command: `grep -n 'direction: ' verify.md && grep -n "verdict's .direction" repair-paragraphs.md` — red while the criterion's result holds, because `direction: ` never occurs in `verify.md` (the JSON key is `"direction"`).
- New command: `sh -c "grep -n '\"direction\"' verify.md && grep -nE \"verdict's .direction\" repair-paragraphs.md"` (logged above).
- Equivalence guard: same result observed (the judge contract present in `verify.md`, the writer contract in `repair-paragraphs.md`); same file, no tests swapped. Break evidence: on base `37a3263d` both patterns match zero lines, so removing the contract still fails the command.

## Criterion proofs

- C1: `bun run test:satellite-content` on `ce988010e`, green (suite-rerun log); criterion tests cover missing/whitespace/non-string rejections naming the page, no `repairs.json`, no repair briefs, unrouted members needing none, and bound-pass acceptance.
- C2: same suite run; the verbatim test asserts each routed item carries its own page's direction verbatim beside the passage detail and not the other page's (p1's direction contains an inner double-quote to pin verbatim).
- C3: `doc-direction-contract-v2` green; prose meaning judged by check.review.

## Known limitations

- Direction quality from a real judge is unproven (design correction): the script checks presence and propagation only; the implementation report states this per the design note.
- The sibling leaf copy-judgment-bound will move routing to its changed/recorded rule; this leaf's check attaches to whatever `routeCopyVerdict` routes at merge, so the rebase is mechanical.
- On an invalid-verdict halt the emit step's `gate-repairs: cannot parse findings file` line is printed after the halt message (pre-existing emit behavior on halt); the page name still reaches stderr first.

Doc impact as planned: `verify.md`, `repair-paragraphs.md`; no agent doc, no AREA.md affected.

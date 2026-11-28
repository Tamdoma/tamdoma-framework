# Implementation report: contact-forms-take-a-message

Slot A, implement, 2026-11-25. Serial-solo: every plan wave holds one unit, so A implemented U1 then U2 itself, with no workers.

- Base: `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8` (`AKROGON_BASE`, equal to `origin/main` at both refresh points, so the branch never moved).
- Committed head: `d75ffa8b427924cce7dce13f8f074c890c87657b`.
- Commits: `1aac21d5a4` tests (plan.synthesis, `Test-Change` for `site-draws-preview.test.ts`), `c4730a3f64` U1, `d75ffa8b42` U2 (`Test-Change` for `plumbing-plan-baseline.json`).

Log paths are relative to this folder.

## Changed files

- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`: new `drawableContactPairs()`, which is `contactPairs()` filtered to profiles with a `message` field (D1).
- `.claude/skills/_shared/scripts/site-draws.ts`: `openContactPairs` holds the profile-then-pair rule. `drawContactPair` takes `readonly ContactPair[]` and keeps the lesson-50 retry. `peerDrawState` returns whole pairs. Reservations and the blacklist hold pairs. The guard counts drawable pairs (D2-D5). Stale comments now say "pair".
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: the guard counts drawable pairs (D5).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: the fallback is `drawableContactPairs()[0]` (D7).
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:115`: the fallback wording now says the first drawable pair, whose profile has a message field (the plan's doc line).
- `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`: re-recorded (D10). Only the four `site-N/03-ia/sitemap.json` hashes moved, plus one `_note` sentence. Drawn pairs: site-1 `standard:two-column`, site-2 `compact:stacked`, site-3 `split_message:two-column`, site-4 `phone_first:stacked`. Trace: the drawn pair enters the sitemap only at `generate-sitemap.ts:755`, so no other sitemap field depends on it.

The capture script (D10) ran from the session scratchpad and was deleted after use: `check-capture-baseline-1795566629461-2378056.log` (exit 0, moved = the four sitemaps, gone = none). It waited about 5 minutes in akrogon admission behind the `satellite-pages-derive-currency` land.

## Criterion proofs

| Criterion | Command (label) | Commit | Result | Log |
| --- | --- | --- | --- | --- |
| C1 message pairs at 5/10/15 | `bun test T -t "criterion 1: a"` (c1) | U1 tree = `c4730a3f64` | 3 pass | `check-c1-1795566216994-2367108.log` |
| C2 exact guard, 15- and 20-site plans | `bun test T -t "fires exactly\|network plans without"` (c2) | `c4730a3f64` | 3 pass | `check-c2-1795566218916-2367217.log` |
| C3 peer blocking, both tiers and paths | `bun test T -t "criterion 3: (a trailing\|a preceding\|once peers)"` (c3) | `c4730a3f64` | 3 pass | `check-c3-1795566219906-2367369.log` |
| C4 no-message replay | `bun test T -t "criterion 4: a recorded no-message"` (c4) | `c4730a3f64` | 1 pass | `check-c4-1795566220505-2367493.log` |
| C5 sitemap fallback | `bun test F` (c5) | `c4730a3f64` | 1 pass | `check-c5-1795566220670-2367602.log` |
| C6 baseline re-recorded | `bun test T -t "plumbing fixture outputs"` (c6) | U2 tree = `d75ffa8b42` | 1 pass | `check-c6-1795566664760-2728733.log` |
| C7 writer brief unchanged | `git diff --exit-code $AKROGON_BASE -- page-brief.ts page-kind-contact.md` (c7) | `d75ffa8b42` | exit 0 | `check-c7-1795566677262-2729951.log` |

C1-C5 ran on the U1 working tree, which was committed unchanged as `c4730a3f64`. U2 changed only the baseline fixture, which only the C6 case reads, so C1-C5 were not rerun.

Planning-time evidence (base reds and deliberate breaks V1-V10) is recorded in `plan.md` beside each condition.

## Checks and regression

- `akrogon verify` on `d75ffa8b42`: green, `check-cheap-1795566771554-2747724.log`, 23 s wall time. It includes `test:satellite-fixture-network`: determinism 353 files, 0 mismatches. The contract, boundary, negative, pools, rendered-pairs, working-title and chain-negative checks all passed.
- Owned suites (`T`, `network-plan.test.ts`, `F`) on `d75ffa8b42`: 141 pass, 0 fail, `check-regress-owned-1795566743431-2730043.log`.
- Consumer suites under `--isolate` (dev-render, page-records e2e, appended-page-records e2e, site-design): 395/395 on the planning draft (`check-plan-draft-consumers-1795565913118-2261772.log`). U1's product files match that draft except for comments, so this run was not repeated.
- `bun run hooks:typecheck`: exit 0.

## Limitations

- `network-plan.ts` halts `identity_pool_exhausted` (pool of 20) before its contact guard. So the plan guard's firing side (23 or more sites) is not observed through `runPlan`. Its expression is the same as the preview guard, which is proven on both sides (22 and 23 sites). The 20-site plan proves it no longer fires at 16.
- No paid run and no credentials. No recording's model-facing input changed (plan D8).

## Test changes and removals

- Test commit `1aac21d5a4`: three deleted `contact-form-profiles criterion 5` cases (plan D9). No check, gate or driver step was removed as a model-choice proxy.
- U2 `d75ffa8b42`: baseline fixture re-record with its `Test-Change` trailer.

## check.fix 2026-11-25

Prior reviewed base and head: `32ce6d03d3` / `d75ffa8b42`. B's check.repair handed off at `fb3034e6c8` (A.F1 `acd13ca41e`, B.F2 `0b5350e710`, B.F3 `fb3034e6c8`). Refresh: `origin/main` is still `32ce6d03d3`, so the branch did not move. Handed-off base and head after this pass: `32ce6d03d3` / `553b613270e96b7c36337359b1cf7abf2cff4231`.

Handed to A: B.F1 (C2), where `runPlan` at 23 sites halted `identity_pool_exhausted` in place of `CONTACT_PAIRS_EXHAUSTED`.

- `4f743ec1db` test: the new case `criterion 2: a network one site over the drawable pairs halts the plan with CONTACT_PAIRS_EXHAUSTED` (23-site `runPlan`) and one comment reworded. It carries a `Test-Change` trailer citing criterion 2. It is red on `fb3034e6c8` with `identity_pool_exhausted ... pool has 20 records but 23 are needed`: `check-fix-c2-red-head-1795567367367-2864006.log`.
- `553b613270` fix: `network-plan.ts` runs the contact guard before the identity guard.
  - Green: `check-fix-c2-green-1795567385977-2865320.log` (the new case plus the 22/23 preview boundary and the 15- and 20-site plans, 4/4).
  - Deliberate break: the plan guard disabled turns the new case red: `check-fix-c2-break-1795567400617-2866438.log`.
- Owned suites on the fix tree: 143 pass, 0 fail, `check-fix-regress-owned-1795567470352-2868822.log`. This includes B's added C5 case and the C6 baseline comparison.
- C7 on `553b613270`: exit 0, `check-c7-1795567522526-2916409.log`.
- B's C4 design-prep case: not rerun, because `design-prep.ts` does not import `network-plan.ts` and none of its inputs changed since B's green run.
- `akrogon verify` on `553b613270`: green, `check-cheap-1795567512844-2891502.log`, 29 s wall time.
- C2's open limitation (earlier under Limitations) is resolved: the plan guard's firing side is now observed.
- Docs: no doc describes the guard order (`git grep` for `identity_pool_exhausted` in `*.md`).

# Review B: early-check

Date: 2026-11-13
Base: `917c8811715f82720cc2b0ad3b2aedec8f878d4e`
Reviewed head: `652c2a2ce928d38225d9d15a91e945b258e98c4c`
Verdict: **fix**

Initial blind review of the whole diff. No peer review read or contact made.
No code changes or commits made.

## Fixes

### F1: A missing account token does not stop all Registrar calls

Location: `.claude/skills/dev-cf-domain-purchase/libraries/early-check.ts:98-131`.

Source and trace: C1 explicitly requires fresh init with one assigned token
unset to send no Registrar call. Fresh `runInit` constructs the two assigned
sites and calls `checkEarlyDomains` at `init.ts:375`. Step 1 collects the
missing token but retains other accounts in `callable`. Step 2 then POSTs
those accounts' new-mode names before returning the halt. A two-account
network with A missing and B present therefore still sends B's request.
This also affects the manual entry, since both share the function.

Observed: an offline probe with two pending new-mode sites, pinned to separate
accounts, injected A-missing/B-present token reads, and a counting fetcher
returned `registrar_calls: 1` and failed the C1 zero-call assertion. No live
request was made. This is the criterion's named scenario, not a speculative
input. The defect is introduced by this leaf.

Evidence, read back with `akrogon log`:

`check review-b-no-call: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-review-b-no-call-1794532886985-3653358.log`

The command ran locked `bun install --frozen-lockfile --backend=copyfile`
first, then a temporary Bun script importing the real shared function.
The script and its finished helper terminal were removed afterward.

Required repair: finish collecting every missing token, then return the
combined missing-token result before entering any request loop. Add a
regression that observes zero total fetch calls with mixed token presence.
`init-early-check.test.ts:168-179` currently never inspects the fetch log.
The manual library case in `check-domains.test.ts` even expects account B to
be verified while A is missing. Correct that expectation using brief C1 and
design Taken Q2 as the source. Plan D1's choice to keep calling other
accounts conflicts with that binding requirement and must be corrected.

### F2: C1's actual rename-and-rerun outcome is not proven

Location: `.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts:184-205,291-314`.

Criterion/gap: C1 requires changing the taken config name to a recorded
available name and completing init on the same hosting accounts. Both tests
called rename tests leave `preferred_name` unchanged. They replace the taken
reply with an available reply for the exact same names. The in-process case
proves assignment reuse for an unchanged config. The spawned case also
recreates the in-memory hosting ledger for each process. Neither observes
assignment adoption after the required config edit.

Consequence today: the report claims the name-edit recovery is verified,
but a regression that rejects a changed config after the early halt can
pass all six tests. No other test in the criterion file covers that result.
This is a missing proof of a named done outcome, not an extra coverage case.

Required repair: use the existing `runInit`/`InitDeps.hosting` test harness to
halt on a recorded taken name, preserve the original config bytes for the
no-write assertion, change that site's config `preferred_name`, rerun using
the same hosting ledger and key, and assert both the new domain in the
published state and identical site/account assignment rows. Run the planned
`bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts`
after the latest test/helper change and record its deliberate-break proof.
The existing tools can run this case. No new proof machinery or live action
is needed. Under the repair split, the missing criterion case belongs to A.

## Verification audit

Read `brief.md`, `design.md`, `plan.md`, `implementation/report.md`, the
skill references, configured checks, affected code and docs, and the
purchase reader/registrable/account-assignment contracts. Followed
`docs/reference-index.md` to the affected skill entry points.

The existing final proof logs were read back through `akrogon log`:

- `implementation/check-c12-init-early-final-1794532727120-3588502.log`:
  6 pass, 0 fail. This run follows the latest `652c2a2ce9` test edits,
  but its green result does not cover F1 or the actual rename in F2.
- `implementation/check-c345-check-domains-final-1794532728345-3588879.log`:
  13 pass, 0 fail, after the final preload/helper edits.
- `implementation/check-cheap-1794532755245-3591180.log`: configured cheap
  check exit 0. Verify receipt `b4f49530-c5b9-413d-93d7-b52749f1561a`
  records reviewed head `652c2a2ce928d38225d9d15a91e945b258e98c4c`
  and status 0. No full check rerun was needed.

The report uses both criterion commands named by the plan. No runner,
filter, disable, or proof-command substitution skips a planned test.
The final init proof and check-domains proof ran after their latest changes.
The new F1 red has a direct cause in this diff, so the unrelated-red retry /
known-red procedure does not apply.

Docs: reviewed the changed launch lines, dry-run route, purchase skill,
quickref, preflight, form-integration citation and operator token guide,
plus the init route's existing behavior description. The documented
three-file launch chain and manual check point to existing script paths.
No `AREA.md` is changed or deleted, so no AREA path-listing audit applies.
No lesson line is removed by this diff. No additional blocking documentation
finding or reusable Nit is held.

## Test-Change trailer audit

Applied the installed akrogon `src/test-files.ts` path rule. The following
trailers occur in base..HEAD:

```text
b5230e598e
Test-Change: .claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts plan: criterion tests for the check-domains script entry, the env-file launch rule and the deleted surface (early-check)
Test-Change: .claude/skills/dev-cf-domain-purchase/test/check-preload.ts plan: spawned-CLI transport stub feeding the replies map to check-domains.ts (early-check)
Test-Change: .claude/skills/dev-cf-domain-purchase/test/replies-stub.ts plan: replies-map FetchLike shared by early-check tests and preloads (early-check)
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts plan: criterion tests for the early check at the init boundary (early-check)

ccc698d2dd
Test-Change: .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts implement: plan D7 deletes the exercised symbols, so the cases go with them (early-check)
Test-Change: .claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs implement: corruption anchor moved off the deleted idempotency case onto the atomic-index case (early-check)

90c264e595
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-preload.ts implement: INIT_CHECK_FIXTURE seam plus the hoisted real transport binding (early-check)
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts implement: depsFor stubs the early check and spawnInitCli carries INIT_CHECK_FIXTURE=ok; no existing expectation changed (early-check)
Test-Change: .claude/skills/dev-cf-domain-purchase/test/check-preload.ts implement: hoist the real cloudflareTransport binding so the cf-transport mock cannot recurse (early-check)
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts implement: execNetworkInit passes the passing-check stub (early-check)

652c2a2ce9
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts implement: the inline spawnSync gains INIT_CHECK_FIXTURE=ok, matching the spawnInitCli wrapper (early-check)
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts implement: fix deps2.deps to deps2 so the renamed init gets the stubbed deps (early-check)
```

Judgments:

- `b5230e598e`: all four paths are newly added criterion tests/helpers.
  Their brief C1-C5 source is valid. F1/F2 describe missing outcomes rather
  than an unjustified change to an old expectation.
- `ccc698d2dd`: the deleted fixture cases exercise precisely the helpers
  design Taken Q4 and plan D7 delete. The two-error meta test retains its
  runner-failure check using the surviving atomic-index and spend-cap cases.
  The deletion/replacement source is valid.
- `90c264e595`: the old init tests and fixture-network caller inject the
  passing check at the seam required by design's existing-consumer list and
  plan D5. Their old behavior assertions remain. The new preload's hoisted
  transport binding fixes its mock recursion. These changes are justified.
- `652c2a2ce9`: the direct spawn gets the same D5 fixture env as the wrapper,
  and `deps2.deps` becomes the actual `InitDeps` value. These repair harness
  wiring without weakening an old assertion. Sources and reasons are valid.

All changed pre-existing test-matched files have trailers. Extra trailers
for new files cause no defect.

## Live operations and count audit

No live or paid proof is authorized or required by this leaf's corrected
design, and none was launched during review. No missing env names were
reported by `akrogon status early-check`. The report identifies its three
implementation workers separately from proof grants.

The implementation folder's 30 `check-*.log` files (including this review's
one offline probe) match 30 `check_end` records for this leaf in
`issues/timings.jsonl`, with no missing file or unmatched log. The names are
planning reds/baselines, worker and final local tests, setup, cheap and the
offline review probe. No unexplained live/paid activity, bound overrun,
abandoned check, or operator action was found.

## Operator actions

None.


## check.repair — 2026-11-13

Input head: `652c2a2ce928d38225d9d15a91e945b258e98c4c`.
Repaired head: `7885a81bd54429f126b2c146cf65654c0b723d69`.
Read both initial reviews. References below qualify A's findings as A-F1 /
A-F2 and retain B's F1 / F2 meanings above.

### Repairs committed

- B-F1 / A-F2, product repair: `53045216709c6a524e94cd121b7fa1a19fb00d7b`
  adds one fresh-init reproduction, exposing the existing replies fetcher's
  call log. With one assigned token missing and the other present, the test
  was red on the reviewed product: one POST reached the second account.
  The commit's `Test-Change` trailer cites brief C1 and B-F1. No existing
  assertion or expected output was changed.
- B-F1 / A-F2, root fix: `829c56de23d9fe13a5498d5e0a02d2c9ccc7246b`
  returns the complete missing-token list after all account tokens have
  been read and before entering the shared request loop. The caller search
  found fresh `runInit` and manual `runCheckDomains` both use this function,
  so the single change covers both. The reproduction goes green, with zero
  total calls and no published config, seeds or ledger. Added one dated
  implementation note to `plan.md`, citing brief C1 and design Taken Q2,
  to make the global stop explicit without changing other plan text.
- A-F1, documentation repair: `7885a81bd54429f126b2c146cf65654c0b723d69`
  documents the gate, `EARLY_CHECK_FAILED`, the no-publication boundary,
  token setup, name editing, and adoption of held assignments under Route
  init. Before, the route said "The labeled config is schema-validated,
  published by temp file + rename, and hashed" and contained no
  `EARLY_CHECK_FAILED`. After, the added paragraph states "A missing token,
  rejected name, failed call, or unreadable reply halts `EARLY_CHECK_FAILED`
  before the labeled config, persona seeds, or ledger are written" and
  gives the recovery steps. The existing launch-line/doc checks pass in the
  C3-C5 run below. This Fix has its own docs-only commit.

### Kept verification

Every run used `akrogon run-check` with locked
`bun install --frozen-lockfile --backend=copyfile` before the exact planned
Bun test command. All cited logs were read back with `akrogon log`.

1. Reproduction before product repair, same init proof command:
   `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-repair-b-f1-red-1794533071459-3685309.log`
   — six original cases pass, new reproduction fails on one POST to
   account `00000000000000000000000000000002`.
2. After product repair:
   `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-repair-b-f1-green-1794533103593-3686932.log`
   — 7 pass, 0 fail, including the new zero-call regression and all six
   existing A-authored planned init cases.
3. Final committed head, planned C1/C2 command
   `bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts`:
   `check repair-b-c12-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-repair-b-c12-final-1794533154609-3688283.log`
   — 7 pass, 0 fail. This does not close the rename-proof gap B-F2.
4. Final committed head, planned C3/C4/C5 command
   `bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`:
   `check repair-b-c345: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-repair-b-c345-1794533155017-3688253.log`
   — 12 pass, 1 fail. The only failure is the pre-existing assertion at
   line 426 demanding account B's verified price while account A's token
   is missing. The corrected product returns `verified: []`, as brief C1
   and design Q2 require. The manual CLI, file-loading, launch-line,
   deleted-surface and negative-input cases pass. The suite is red and
   must be rerun after A corrects that expectation.

Both reds have a direct cause in this leaf and are explained above. No
unrelated-red retry or known-red filing applies. No configured full check
or merge check ran in this handoff pass. The prior verify receipt predates
these repairs and is not claimed as current proof.

### Handed to A

- B-F1 / A-F2, test-expectation portion: correct `check-domains.test.ts:424-426` so mixed token presence requires zero total requests and no verified names, then rerun the unchanged planned command. The old assertion contradicts brief C1 and design Q2. Exception: the [check-issue skill](/home/ivan/.codex/skills/check-issue/SKILL.md) reserves "any correction of a test expectation" for A.
- B-F2: prove C1's actual config-name edit followed by rerun on the same hosting assignments, using the existing `runInit` / `InitDeps.hosting` / `memoryHostingLedger` harness in `init-early-check.test.ts`, then rerun its unchanged planned command after the latest edit and record the deliberate-break result. Exception: the skill sends a criterion proof missing only a case that existing tools can run to A.

No change to locked brief/design decisions, new proof machinery, widened
live action, or operator action is required. B held no reusable Nit to
record. No live or paid operation ran. Finished helper terminals were
removed, the worktree is clean, and the repair diff passes whitespace
validation. Outcome: ready for `check.fix`, not merge.


## Re-check after check.fix — 2026-11-13

Prior reviewed base: `917c8811715f82720cc2b0ad3b2aedec8f878d4e`.
Prior reviewed head: `652c2a2ce928d38225d9d15a91e945b258e98c4c`.
Handed-off/reviewed base: `0345a2e6e9ca1f363397906106c60405b23dcc4b`.
Handed-off/reviewed head: `b7c5932bfd79f1b739006975b65bde7805d6e124`.
Verdict: **ready**.

### Scope and rebase audit

Computed the required range-diff independently:

`git range-diff 917c8811715f82720cc2b0ad3b2aedec8f878d4e..652c2a2ce928d38225d9d15a91e945b258e98c4c 0345a2e6e9ca1f363397906106c60405b23dcc4b..b7c5932bfd79f1b739006975b65bde7805d6e124`

`check review-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-review-b-range-diff-1794533418583-3865974.log`

Read the kept log with `akrogon log`. All seven originally reviewed commits
are patch-equivalent (`=`). Four commits are added: `2626ad8fb9`
(reproduction), `7f1bd795d3` (global missing-token stop), `3960f0cab5`
(init halt docs), and `b7c5932bfd` (A's handed-off test repairs).
Reviewed those four commits through `77de95c9d9..b7c5932bfd`, including
all four changed files. No changed original commit or conflict-resolution
patch was found. Main's commits were not reviewed as repairs.

### Earlier findings

- B-F1 / A-F2 closed: the shared check collects every token miss, then
  returns before any request. B's fresh-init reproduction remains present
  and green. A corrected the conflicting manual library expectation to
  require zero total calls and zero verified names, citing brief C1 and
  design Taken Q2. The previously red suite now passes on the rebased head.
- B-F2 closed: the new recovery case preserves the pre-halt config bytes,
  checks the no-write boundary, changes site-1's `preferred_name`, then
  runs init with the same hosting ledger and network key. It observes
  successful completion, two held rows, and the edited name in the
  published ledger. The adjacent existing case still compares the
  site/account pairs before and after adoption. Traced the shared call:
  `init.ts` passes only network key, site ids, pins and exclusions to
  `hostingLedger.assign`; the domain name is not an assignment input.
  `hosting-ledger/index.ts`'s adopt-on-conflict branch returns the stored,
  unreleased rows for the same site set and pins. The actual name edit
  therefore exercises that same adoption contract without resetting it.
- A-F1 closed: Route init documents `EARLY_CHECK_FAILED`, the publication
  boundary, token recovery, name editing and reuse of held assignments.
  Reopened the current skill text and matched it to the repaired code.

No new defect introduced by these repairs was found. No `AREA.md`, lesson
retirement, runner configuration, or planned command changed in the repair
diff. No additional documentation change is needed.

### Current proof and freshness

Read the following kept logs with `akrogon log`:

- `check a-fix-rename-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-a-fix-rename-break-1794533294345-3749352.log`
  — the deliberately broken early-check result makes the new edited-name
  recovery case fail at its second `runInit`. The temporary break is absent
  from the final tree. This supplies the missing negative proof.
- `check a-fix-init-early-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-a-fix-init-early-rebased-1794533372318-3819059.log`
  — exact planned C1/C2 command, 8 pass, 0 fail, including the zero-call
  reproduction and actual config-name-edit recovery.
- `check a-fix-check-domains-rebased: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-a-fix-check-domains-rebased-1794533373461-3819649.log`
  — exact planned C3/C4/C5 command, 13 pass, 0 fail, including the corrected
  mixed-token expectation.
- `implementation/check-cheap-1794533360747-3774165.log`: configured
  `cheap` check exit 0. Verify receipt
  `14db141c-c689-4380-9d19-f4b6095ad84d` records head
  `b7c5932bfd79f1b739006975b65bde7805d6e124`, tree
  `1e5cd3cd877e0d11e31ce8c7185907bc3493fa1d`, base
  `0345a2e6e9ca1f363397906106c60405b23dcc4b`, and status 0.

The current commit is timestamped 01:28:39 UTC. Both final criterion runs
completed afterward, at 01:29:32 and 01:29:33 UTC. No newer test, helper,
fixture, config, or product edit exists in the clean worktree. Commands
match the plan and no case was skipped, filtered or disabled. No
proof-command correction or merge-red ending occurred. Existing evidence
is current, so no test or full-check rerun was necessary during re-check.

### Repair Test-Change trailers

The seven replayed commits retain the original audited trailers unchanged.
The added repair commits contain these trailers:

```text
2626ad8fb9
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts brief C1 and review-B F1 require zero Registrar calls when any assigned token is missing; expose the existing fetch log and add the fresh-init reproduction

b7c5932bfd
Test-Change: .claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts check.fix: mixed token presence requires zero requests and no verified names, per brief C1 and design Taken Q2 (early-check)
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts check.fix: added the preferred_name-edit recovery case for brief done-criterion 1 on the existing runInit/hosting-ledger harness; shown red on a deliberate break; no existing expectation changed (early-check)
```

All three trailers cite the relevant criterion and cover their changed
pre-existing test paths under `src/test-files.ts`. The zero-call test adds
a reproduction without weakening an old assertion. A's replacement of the
old partial-call expectation is justified by brief C1/design Q2. The new
rename case covers the handed-off result and changes no old expectation.
The two product/docs repair commits change no test-matched file.

### Operations and disposition

The leaf now has 42 `check-*.log` files and 42 corresponding `check_end`
records in `issues/timings.jsonl`, including the range-diff, with no unmatched
log or missing file. The new activity is local test, deliberate-break,
setup, configured cheap verification and range-diff work. No live or paid
proof ran, and no operator action is open. No reusable Nit is held by B.
All earlier Fixes are resolved. Requesting `merge` with verdict `ready`.


## Merge attempt — 2026-11-13

Attempt: `079ce5e9-4b5a-4483-b4e4-6617fe63acbb`.
Applied rebase target: `108a31001bcdda74ed271507f9b03505aeb8c055`.
Previously reviewed head: `b7c5932bfd79f1b739006975b65bde7805d6e124`.
Rejected top: `986782b95cad0156ec069382644cd6d1207c15d0`.
Initial verify: `14b77e69-38ae-4526-806e-ab1a2dba1ef6`, exit 1.

The command had already applied the rebase. No fetch, rebase or push was
run by B. The worktree was clean at the recorded top.

### Red judgment and mechanical repairs

Configured failing command, exactly invoked: `bun run framework:verify`.

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-verify-1794538883570-1944745.log`

Read this log via `akrogon log` and traced the failing suite entries to
their caller code. The runner ended with its own exit 1 verdict. Causes:

- M1: six offline fixture dependency builders did not supply the new
  `InitDeps.earlyCheck` seam. Their real fresh `runInit` therefore stopped
  with `HALT: EARLY_CHECK_FAILED: missing_token CF_PAGES_A_API_TOKEN`
  (or the fixture account's analogous variable) before their planner,
  provider, anatomy or identity assertions. Affected commands inside the
  configured suite are `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`,
  `bun test --isolate ./.claude/skills/arch-discover-providers/test/`,
  `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/`,
  and `bun test --isolate ./.claude/skills/arch-define-entity/test/`.
- M2: `hooks:selftest`'s existing verify-closure guard reported
  `unwired: [".claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts"]`.
  The new init test was already reached by the satellite test directory.
  The purchase unit command's explicit file list omitted the manual-check
  test. The narrow guard invocation is
  `bun test ./.claude/hooks/tests/verify-aliases.test.ts`.

Both causes belong to this leaf's integration changes, so the unrelated-red
retry/known-red procedure does not apply. No operator credential is missing:
these are offline fixtures, not live Registrar proofs.

Mechanical repairs committed under the merge skill's allowance:

- `adb20d600`: add the existing passing `earlyCheck` dependency to the six
  fixture builders. The caller audit also found the direct
  `one-client-link-e2e-runner.ts` setup, which gets the same dependency.
  Production code, assertions and expected outputs are unchanged. Each of
  the seven pre-existing test-matched paths has a `Test-Change` trailer
  citing this merge's real `EARLY_CHECK_FAILED` output and the wiring fix.
- `7e55d0757`: append `check-domains.test.ts` to the existing
  `test:cf-domain-purchase:unit` file list. The configured verify command
  and planned criterion commands are unchanged. No test is removed,
  filtered or skipped, and no expectation is corrected.

Rerun launched on committed repaired head
`7e55d075768667e62434113b35cd6bc4cc4209b8`:
`akrogon verify --attempt 079ce5e9-4b5a-4483-b4e4-6617fe63acbb`.
Run id: `9ba4d645-7982-46cf-8bd2-b922ccc17135`.
Outcome pending below. No live or paid proof was launched by B.


### Merge verification result

`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/domain-lane/early-check/implementation/check-verify-1794539574183-2241851.log`

Read the kept green log through `akrogon log`. Receipt
`9ba4d645-7982-46cf-8bd2-b922ccc17135` records the repaired head
`7e55d075768667e62434113b35cd6bc4cc4209b8`, tree
`12964296037b6ce84a96e64662b5a823d3ddb7b0`, the current attempt, merge
scope, configured `bun run framework:verify`, and status 0.
The previously failing anatomy, identity, planner and provider suites now
pass (27, 51, 275 and 146 tests respectively), and the verify-closure guard
accepts the manual-check test wiring. No expectation was changed.

`akrogon phase early-check merged --slot B --check --attempt 079ce5e9-4b5a-4483-b4e4-6617fe63acbb`
returned `ok`. The tested head descends from the recorded top, the worktree
is clean, and the repair diff passes whitespace validation. Finished verify
helper terminal removed.

Read the domain-lane completion owner's `ISSUE.md` and both leaf briefs
(`purchase-command`, already merged, and `early-check`) before requesting
the command-owned fast-forward push and completion.

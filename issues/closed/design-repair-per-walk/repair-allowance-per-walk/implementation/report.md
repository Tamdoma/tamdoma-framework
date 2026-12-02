# Implementation report: repair-allowance-per-walk

Base: `96538b7d29894834c5ad8096ce2191eb6dca6dce` at implement start; refreshed mid-pass to `18b8df3f7c` (`test(stop-excluded-worker): synchronize the mid-window write`) — rebase clean, no conflicts. Committed head: `398e8c0df50910c4bccfff863ab06320d09abf3f`. Delegated run (two waves: W1 = U1+U5, W2 = U2+U3+U4), not serial-solo.

## Changed files and reasons

- `.claude/skills/_shared/libraries/homepage-design.ts` — `holdsDesignRepairAllowance` exported beside `DESIGN_REPAIR_ALLOWANCE` (D1). Commit `67c624a2b8` (worker U1 `d62988917d`).
- `.claude/skills/_shared/libraries/site-design.ts` — `repair_cycle_id` on `SitePackage` with parse rules (D2); omitted from the hashed object in both hash functions (D3); `checkPackageSpecAgreement` exported with revision gate and per-key stand-down; rule text lines (D6). Same commit.
- `.claude/skills/_shared/libraries/network-text/index.ts` — `SITE_PACKAGE_DECL` gains `repair_cycle_id: 'not text'`. Same commit.
- `.claude/workflow/scripts/lib/homepage-lookalike.ts` — destination-spec alignment of `cycle`/`repair_cycle_id` by key presence, hard fail on parse error, header comment (D7). Commit `48c91aaa0e` (worker U5 `521566f74b`).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — loose stamp read, per-site open cycle id, D6 through the shared function, per-kind spec emission, constant import dropped (D4). Commit `2c7637716e` (worker U2 `2df4d000c3`).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `repair_cycle_id` in `SITE_KEYS`. Same commit.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — copy sentence + example manifest (D8). Same commit.
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — copy sentence (D8). Same commit.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — shared-function delegation, per-member merge routing with walk re-scoping, `mergeSites` entries (D5; see constraint note in `plan.md` Implementation notes). Commit `398e8c0df5` (worker U3 `0aded6640a`, after A's correction of the first revision — see worker section).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step-5 sentence (D9). Same commit.
- `.claude/skills/_shared/scripts/check-site-design.ts` — spec bookkeeping extraction with key presence preserved, `checkPackageSpecAgreement` wired beside pinning, header sentence (D6). Commit `a23c62e2c2` (worker U4 `1fce1cb2e5`).

## Commands run with results

Criterion proofs on the committed head `398e8c0df5` (post-refresh), each through `akrogon run-check`:

- C1/C2/C3 — `proof-prep`: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — exit 0, 90 pass / 0 fail (all 7 per-walk cases + every pre-existing case). `implementation/check-proof-prep-1796126163299-1648789.log`.
- C4 — `proof-vrr`: `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — exit 0, 32 pass / 0 fail. `implementation/check-proof-vrr-1796126167153-1701009.log`.
- C5 — `proof-copies`: `! grep -n DESIGN_REPAIR_ALLOWANCE <the two scripts>` — exit 0 (no hits). `implementation/check-proof-copies-1796126207467-1709930.log`. The review-verified half (call sites route through the shared function) is in the diff.
- C6 — `proof-hash`: `bun test ./.claude/skills/_shared/libraries/site-design.test.ts` — exit 0, 48 pass / 0 fail (pinned digest `d3b31032…` holds unstamped, stamped null/string, both key positions, sync and async). `implementation/check-proof-hash-1796126169125-1701144.log`.
- C7 — `proof-csd`: `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` — exit 0, 55 pass / 0 fail (all 6 spec-agreement cases including the deliberate-break fixture). `implementation/check-proof-csd-1796126200464-1702262.log`.
- C8 — `proof-instr`: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — exit 0, 21 pass / 0 fail; `proof-ctx`: `site-package-rules-context.test.ts` — exit 0 (no subroutine carries a rule copy; the sweep enforces the pairing). `implementation/check-proof-instr-1796126206962-1709436.log`, `implementation/check-proof-ctx-1796126207168-1709764.log`.
- D1 truth table — `proof-fnc`: `homepage-design.test.ts` — exit 0, 8 pass / 0 fail. `implementation/check-proof-fnc-1796126200674-1709024.log`.
- D7 alignment — `proof-hlp`: `lib-homepage-lookalike.test.ts` — exit 0, 6 pass / 0 fail. `implementation/check-proof-hlp-1796126207352-1709851.log`.

Deliberate breaks B1–B8: all run on the green head, each reverted immediately. Results and the B3 green-run trace in `plan.md` → `## Implementation notes`. B1, B2, B4–B8 red as predicted; B3 ran green because the violation is unreachable in design-prep (traced; the per-member necessity is proven by B5 at the boundary where it can break).

Checks: `akrogon verify` on committed head `398e8c0df5` — setup 0, cheap 0, `verify leaf …398e8c0df5: green`. `implementation/check-setup-1796126390907-1759129.log`, `implementation/check-cheap-1796126414171-1759129.log`. Wall time of the verify run: ~3 minutes. No command in this leaf is sized minutes/hours/unknown besides the verify and `design-prep.test.ts` (59.5 s).

## Worker wave records

- W1/U1 — worker `rapw-u1` (`t4nq`), worktree `repair-allowance-per-walk-u1` at `bca0460c22`, commit `d62988917d` → cherry-picked `67c624a2b8`. u1-fnc/u1-hash/u1-ctx all 0.
- W1/U5 — worker `rapw-u5` (`t4nr`), worktree `repair-allowance-per-walk-u5` at `bca0460c22`, commit `521566f74b` → cherry-picked `48c91aaa0e`. u5-hlp 0.
- W2/U2 — worker `rapw-u2` (`t4ns`), worktree `repair-allowance-per-walk-u2` at `93e0c9ccd5`, commit `2df4d000c3` → cherry-picked `2c7637716e`. u2-prep/u2-instr/u2-ctx/u2-prep-full all 0.
- W2/U3 — worker `rapw-u3` (`t4nt`), worktree `repair-allowance-per-walk-u3` at `93e0c9ccd5`. First return `bdcc612888` passed all locked tests but its `spentInWalk` routing inverted the unpinned no-walk mixed-pair behavior (a count-spent member beside a count-fresh one stopped blocking). A judged the correction, sent it back as a worker turn, and the amended commit `0aded6640a` (in-map non-holder semantics, base behavior preserved for every no-cycle shape) → cherry-picked `398e8c0df5`. u3-vrr/u3-vrr-full 0 on the amended version.
- W2/U4 — worker `rapw-u4` (`t4nv`), worktree `repair-allowance-per-walk-u4` at `93e0c9ccd5`, commit `1fce1cb2e5` → cherry-picked `a23c62e2c2`. u4-csd/u4-csd-full 0.

All worker worktrees removed; no conflicts in any cherry-pick; no mismatch returns.

## Known limitations and unverified criteria

- C4's run-level wiring (`mergeSites` construction) is proven at the `mergeVarietyFindings` function boundary, not the full paid verify gate — the plan's accepted limitation R1/K4.3.
- No criterion is unverified; criteria 5 and 8 are review-verified halves per the brief's `(B)` marks.
- The orphaned `lib-homepage-lookalike.test.ts` runs by direct invocation only (no package.json suite) — pre-existing orphaning, outside leaf scope, noted in the plan.

No credentials required; `readiness.yaml` holds no grants or paid stages and none were used. No test written or edited during implement (all tests committed at planning); no reproduction test needed — no unplanned bug found. No lesson.

## check.fix pass, 2026-12-01 — review-B F1/F2/F3

Handed to A: slot B F1 (route the request to the open member when an unused closed peer is listed first), F2 (stop presenting the previously blocked site as blocked once prep emits its new-walk repair), F3 (restore cycle-free routing for a pooled peer beside a spent packaged member). Prior reviewed head `398e8c0df5`; refresh rebased onto `3221bf37af` (handed-off base `3221bf37af`, handed-off head starts at `8c032b5ef4`).

Red-first reproductions, written and committed first by A in `8c032b5ef4` (each red on the broken head, logs recorded):
- `cf-red-routing` — both routing cases red on the head: F1 picked the closed peer (`requests` on site-2), F3 wrote a row for the pooled member. `implementation/check-cf-red-routing-1796127186143-2585077.log`.
- `cf-red-f2` — the stale-row case red on the head: the served site's pre-existing row survived the write. `implementation/check-cf-red-f2-1796127186952-2585189.log`.

Repairs (delegated, one wave / two workers with disjoint owned paths):
- `668058d58f` — worker r2's F2 fix (cherry-picked from `18ccae86e2`): `writeBlockedRows` drops pre-existing rows for sites this run serves a repair unit for (rebind included, create/redesign excluded; the drop runs at write time after all units are computed, so redesign `gate_reasons` reads are unaffected). Worker evidence: r2-f2 1 pass, r2-full 91 pass / 0 fail.
- `27c224c9c5` — worker r13's F1+F3 fix (cherry-picked from `ea6dce22d6`): the poison branch iterates `nonHolders` exactly (a member absent from the map never gains a row — the base cycle-free routing contract), and the pick prefers a holder with an open cycle, falling back to the first holder. `rendered-review-verify.md` step 5's recipient sentence gained the preference clause; B's rewritten routing sentence stays consistent. Worker evidence: r13-cf 2 pass, r13-full 34 pass / 0 fail.

Post-repair proof on committed head `27c224c9c5`:
- `cf-proof-prep` — full design-prep suite, exit 0 (91 cases). `implementation/check-cf-proof-prep-1796127607656-2625804.log`.
- `cf-proof-vrr` — full all-kind-review suite, exit 0 (34 cases). `implementation/check-cf-proof-vrr-1796127607999-2633542.log`.
- `cf-proof-copies` — the criterion-5 grep rerun since both files changed: exit 0. `implementation/check-cf-proof-copies-1796127614925-2633859.log`.
- `akrogon verify` on `27c224c9c5` — setup 0, cheap 0, `verify leaf 27c224c9c5: green`. `implementation/check-cheap-1796127639925-2633978.log`.
- Unchanged-input proofs keep their implement-pass green runs (hash, spec agreement, instructions, context, truth table, lookalike — none of their inputs changed in this pass).

Wall time of minutes-sized commands: verify ~2 minutes; cf-proof-prep ~60 s.

## check.fix pass, round 2 — re-check F1 (folding) and F4

Re-check handed: F1 still open (the fold path bypasses the recipient preference) and new F4 (the round-1 F2 repair overreached into rebinds). Prior reviewed head `27c224c9c5`; no refresh needed (branch already up-to-date on `3221bf37af`).

Red-first reproductions committed first by A in `f5b860413d`, red on the broken head (`cf2-red` compound log `implementation/check-cf2-red-1796128638728-3144621.log`, exit 0 = both cases red). A test-correction followed: the fold case's first fixture failed at parse time (the parser rejects pairs naming sites outside `sites` — the harness never reached the defect), corrected by A in `d576dc30aa` under the test-expectation exception citing the parser contract; the corrected case re-proven red on the head against the real fold assertion (`implementation/check-cf2-red-fold-1796129035168-3184930.log`). Worker r13b's mismatch return on the vacuous red was correct and is recorded here.

Repairs (delegated, one wave / two workers with disjoint owned paths):
- `3c79949227` — worker r2b's F4 fix (cherry-picked from `7598c11ffb`): `servedRepairSites` excludes rebinds — a rebind serves the home hero only and leaves the allowance spent, so unrelated blocked rows survive. Worker evidence: r2b-f4 1 pass, r2b-full 92 pass / 0 fail.
- `ee3d22ec5b` — worker r13b's F1-round-2 fix (cherry-picked from `247ca68518`): the fold prefers an open member's existing request, never folds into a closed member's request while an open holder exists in the pair, and shares the `isOpenHolder` predicate with the pick; the step-5 folding clause aligned. Worker evidence: r13b-f1 1 pass, r13b-full 35 pass / 0 fail.

Post-repair proof on committed head `ee3d22ec5b`:
- `cf2-proof-prep` — full design-prep suite, exit 0 (92 cases). `implementation/check-cf2-proof-prep-1796129100873-3186613.log`.
- `cf2-proof-vrr` — full all-kind-review suite, exit 0 (35 cases). `implementation/check-cf2-proof-vrr-1796129217464-3206122.log`.
- `cf2-proof-copies` — criterion-5 grep rerun since both files changed: exit 0. `implementation/check-cf2-proof-copies-1796129221831-3206516.log`.
- `akrogon verify` on `ee3d22ec5b` — setup 0, cheap 0, `verify leaf ee3d22ec5b: green`. `implementation/check-cheap-1796129249548-3206642.log`. Wall time ~2 minutes.
- Unchanged-input proofs keep earlier green runs.

Harness note for the record: workers in `-r2`/`-r13`/`-r2b`/`-r13b` worktrees needed `run-check --leaf` because those names match no leaf-worktree pattern; commands ran as briefed and logs landed in the leaf implementation dir.

## check.fix pass, round 3 — re-check F1 (affected-site scope at creation and folding)

Re-check handed: F1 still open one level deeper — pair-created requests had no affected-site scope at all, so an outside-only pair wrote a request prep could never serve, holding the gate forever; B also instructed correcting the round-2 test's assertion that pinned that defect. Prior reviewed head `ee3d22ec5b`; no refresh needed.

Red-first: A corrected the round-2 case per B's explicit instruction in `1740fbc068` (the prior expectation that the outside-only pair lands a request pinned the defect itself; corrected case passes a scope set and asserts the open holder is served, no outside request exists, and the outside finding is recorded as blocked rows). Red on this head recorded — `mergeVarietyFindings` applies no scope: `implementation/check-cf3-red-1796130190171-3364670.log`.

Repair (delegated, one worker — the only owned file):
- `d0b8f76378` — worker r13c's F1-round-3 fix (cherry-picked from `4542706cf6`): `mergeVarietyFindings` gains optional `inScope` (null = legacy unscoped, so every existing test calling with fewer arguments is unchanged); an outside-only pair folds nowhere, creates no request and is recorded as blocked rows for operator disposition; the count-holder fallback never lands out-of-scope; the verify call site passes the `affected` set already computed at `:929` (in-cycle it is exactly the open sites; no-cycle it is every config site, preserving full-network routing). Step-5 merge wording aligned. Worker evidence: r13c-f1 1 pass, r13c-full 35 pass / 0 fail, hooks:typecheck clean.

Post-repair proof on committed head `d0b8f76378`:
- `cf3-proof-vrr` — full all-kind-review suite, exit 0 (35 cases). `implementation/check-cf3-proof-vrr-1796130542208-3418097.log`.
- `cf3-proof-copies` — criterion-5 grep rerun since the file changed: exit 0. `implementation/check-cf3-proof-copies-1796130548900-3418686.log`.
- `akrogon verify` on `d0b8f76378` — setup 0, cheap 0, `verify leaf d0b8f76378: green`. `implementation/check-cheap-1796130575864-3418807.log`. Wall time ~2 minutes.
- Unchanged-input proofs keep earlier green runs (design-prep untouched this round).

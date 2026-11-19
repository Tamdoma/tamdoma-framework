# Implementation report: attested-dilutor-sources (slot A)

The run used delegated mode in three waves of four units, each in its own worker worktree. Commits were cherry-picked serially onto the lane, and the worker worktrees were removed after each wave.

- Base: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`.
- Committed head: `326f97557c72888ebfa27ca1b669af84e54e8583`.

## Refresh record

- **Opening refresh** at the start of implement:
  - base `6e5e75854` → `0b944b0f8`;
  - head `1d6577ca6` (the planned-test commit) → `f45279a6a`.

  The rebase was clean.
- **End refresh**: `git fetch origin`, then `git rebase origin/main`. `origin/main` was still `0b944b0f8`, so the branch did not move.

## Commits

| Commit | Unit | Message |
|---|---|---|
| `f45279a6a` | plan | test(dilutor-liveness): attested dilutor sources criteria, red first |
| `0071f3139` | U1 | feat(satellite-ledger): dilutor_attestations record, read-side parse, withdrawal removes the row |
| `d16c8d51b` | U2 | feat(audit-dilutor-liveness): attested challenge and unverified rows count as covered for the evidence window |
| `939cf94f3` | U3 | feat(write-satellite-content): attest-dilutor.ts records an operator attestation under the ledger lock |
| `06ad3082e` | U4 | feat(dev-render-satellite): liveness pre-pass names only uncovered dilutor URLs and routes the remedy |
| `326f97557` | A | test(dilutor-liveness-prepass): attested-pass case restores the favicon record its render writes (`Test-Change` trailer) |

## Changed files and reasons

- **`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`** (U1, D1)
  - Adds the root `dilutor_attestations` array and `$defs.dilutor_attestation`: closed, required `url` (minLength 1), `attested_at` (`date-time`) and `note` (`\S`).
  - No version bump.
- **`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`** (U1, D2)
  - Adds `DilutorAttestation` and `NetworkLedger.dilutor_attestations?`.
  - Adds `parseDilutorAttestations`, which validates against the schema's `$defs` entry by `$id` ref on one shared, cached Ajv and refuses a duplicate url. It throws `HALT: DILUTOR_ATTESTATION_INVALID: <path>: <instancePath>: <message>`.
  - The whole-ledger validator now compiles from the same Ajv instance.
- **`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`** (U1, D4)
  - `appendWithdrawal` also filters out the URL's attestation row in the same returned ledger.
  - It adds no key when the key is absent, and the already-withdrawn early return is unchanged.
- **`.claude/workspaces/seo/satellite-network/README.md`** (U1, D13): adds one sentence on `dilutor_attestations`.
- **`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`** (U2, D6-D10, D12)
  - `AuditConfig.strategy`.
  - Each `runNamedCheck` call reads the ledger (`ledger_path`, `nowIso(handoff)`).
  - The `attested_at` marker is set only inside the window `now - attested_at <= ttl * 86_400_000`.
  - One `dilutorCovered` predicate: live, or attested and challenge/unverified.
  - Halt classification reads only not-covered rows.
  - `details.not_covered` and `details.remedy`.
  - Exported `DILUTOR_LIVENESS_REMEDY`.
  - The TTL is read only when a cited URL is attested. A value that is not a positive integer halts `MISSING_INPUTS`.
- **`.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`** (U2, D13): adds the `ledger_path` input, the TTL input, a coverage step, halt routing and the operator-claim statement. The file does not contain "browser".
- **`.claude/skills/write-satellite-content/scripts/attest-dilutor.ts`** (U3, D3, D5)
  - New CLI `<network_id> <url> <note>`.
  - Refuses a blank note before any read, and an uncited URL before any write.
  - The withdrawn refusal, and replace-or-append, run inside one `updateNetworkLedger` mutate.
  - Never probes the URL.
- **`.claude/workspaces/seo/satellite-network/runbook.md`** (U3, D13): adds the `attest_dilutor` paragraph after `predeploy_dilutor_swap`. It covers routing, the window and its cost, replacement, refusals, removal by the swap, and the operator-claim statement.
- **`.claude/skills/dev-render-satellite/scripts/render-sites.ts`** (U4, D11)
  - Each pre-pass failure keeps the audit's halt `code` and its `not_covered` set.
  - The network code is UNVERIFIED if any site halted UNVERIFIED, else FAILED.
  - The message lists only not-covered rows and appends `DILUTOR_LIVENESS_REMEDY`.
- **`.claude/skills/dev-render-satellite/SKILL.md:159`** (U4, D13): the pre-pass names only URLs the audit does not count as covered, with the remedy routing.
- **`.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`** (A, test exception: one wrong expectation in a planned test)
  - The attested-pass case renders site-1 through and wrote `07-build/favicon-assignment.json`, which its `finally` left behind.
  - The next describe then halted `FAVICON_RECORD_MISMATCH` at `render-sites.ts:663` before the pre-pass ran. Real output: `check-u4-prepass-1795064622048-4168685.log`, 4 pass and 4 fail. Every case passed alone.
  - The fix snapshots and restores that record. No expectation changed.
  - The commit carries a `Test-Change` trailer.

No check, gate, test or driver step was removed.

## Done-criteria and proof (all on head `326f97557`)

| Criterion | Proof | Result |
|---|---|---|
| 1. Audit and pre-pass coverage, unattested UNVERIFIED, attested 404 FAILED, mixed names only the 404 in both callers, past-window not covered | `akrogon run-check --name final-audit -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, and `--name final-prepass -- bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` | audit: `check final-audit: 0 .../check-final-audit-1795064812562-210250.log`, 21 pass, 0 fail. Pre-pass: `check final-prepass: 0 .../check-final-prepass-1795064819095-210720.log`, 8 pass, 0 fail |
| 2. Attest refusals, replace, non-blank note, malformed row fails loud on read, schema accepts the list | swap file below (attest cases), and the audit file's "a malformed attestation row fails loud on read" | covered by the `final-swap` and `final-audit` runs, both green |
| 3. A swap of an attested URL leaves no row for it | `akrogon run-check --name final-swap -- bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | `check final-swap: 0 .../check-final-swap-1795064813433-210402.log`, 50 pass, 0 fail |
| 4. Halt text and docs route UNVERIFIED to attestation and FAILED to the swap, and state the claim | Read by the reviewing seat: `DILUTOR_LIVENESS_REMEDY` in `audit-core.ts`, `check-dilutor-liveness.md` Halt Conditions, `runbook.md` `attest_dilutor` paragraph, `dev-render-satellite/SKILL.md:159`, `README.md:50` | written, not mechanically proven |

Red-first logs from planning stay in this folder (`check-red-*`).

## Condition reds by temporary violation edit

Each edit was applied on the lane at `939cf94f3` (or at `326f97557` for the pre-pass runs), run, then discarded with `git checkout -- .`. The tree was clean after each.

| Condition | Violation edit | Result |
|---|---|---|
| K1 (dead never covered), audit | `dilutorCovered` returns `live \|\| attested_at !== undefined` | `check kred-k1-audit: 1 .../check-kred-k1-audit-1795064640426-4187698.log`. Fails "an attested URL that now answers 404 halts FAILED" |
| K1, pre-pass | same | `check kred-k1-prepass: 1 .../check-kred-k1-prepass-1795064782492-187548.log`. Fails the mixed attested-challenge plus 404 case |
| K3 (frozen time used) | `new Date().toISOString()` in place of `nowIso(handoff)` at the `runNamedCheck` call | `check kred-k3-audit: 1 .../check-kred-k3-audit-1795064641476-4188425.log`. 5 fail, including "the window reads frozen_time_iso when given and the clock otherwise" and the TTL case |
| K4 (window dropped), audit | marker set for any attested row | `check kred-k4-nowindow-audit: 1 .../check-kred-k4-nowindow-audit-1795064642547-4190177.log`. Fails the TTL case and the frozen/clock case |
| K4 (window dropped), pre-pass | same | `check kred-k4-nowindow-prepass: 1 .../check-kred-k4-nowindow-prepass-1795064789995-190467.log`. Fails "an attestation past audit_evidence_ttl_days no longer covers" |
| K4 (limit inclusive) | `< windowMs` in place of `<= windowMs` | `check kred-k4-strict-audit: 1 .../check-kred-k4-strict-audit-1795064643191-4191949.log`. Fails "a row covers through exactly audit_evidence_ttl_days and not one second past it" |
| K8 (refusal before any write) | the row is written in one `updateNetworkLedger`, and the withdrawn check runs in a second call after it | `check kred-k8-attest: 1 .../check-kred-k8-attest-1795064653674-14090.log`. Fails "attest: refuses a withdrawn URL ... leaving the ledger byte-identical" |
| K10 (replace, not append) | `dilutor_attestations: [...rows, row]` always | `check kred-k10-attest: 1 .../check-kred-k10-attest-1795064654735-15496.log`. Fails "attest: writes one row for a cited URL and a second attestation replaces it" |

K2, K6 and K7 were shown red at planning (plan.md). K5, K9 and K11 are traced reasons in plan.md.

## Worker and wave checks

- **W1 (U1, worktree at `f45279a6a`)**
  - `check u1-swap: 1`: 46 pass, 4 fail. The 4 failures are the expected `attest:` cases, because the module was missing.
  - `check u1-typecheck: 0`.
  - The worker also ran the 7 ledger and update-cycle test files in `satellite-network/test`: 62 pass, 0 fail.
  - Lane after the pick: `check w1-swap: 1 .../check-w1-swap-1795064474960-4024092.log`, the same 46/4.
- **W2 (U2 and U3, worktrees at `0071f3139`)**
  - `check u2-audit: 0`, 21 pass. `check u2-typecheck: 0`.
  - `check u3-attest: 0`, 50 pass. `check u3-typecheck: 0`.
  - Lane after the picks: `check w2-audit: 0 .../check-w2-audit-1795064565773-4106829.log` (21/0) and `check w2-swap: 0 .../check-w2-swap-1795064567296-4108438.log` (50/0).
- **W3 (U4, worktree at `939cf94f3`)**
  - `check u4-prepass: 1 .../check-u4-prepass-1795064622048-4168685.log`, 4 pass and 4 fail. This is the test-order mismatch above, returned without a test edit.
  - `check u4-typecheck: 0`.
  - Lane after the pick and A's test fix: `check w3-prepass: 0 .../check-w3-prepass-1795064765223-160306.log`, 8 pass, 0 fail.

## Verify

`akrogon verify` in the leaf worktree on `326f97557`: `verify leaf 326f97557c72888ebfa27ca1b669af84e54e8583: green`, exit 0. It ran setup and `checks.cheap` (`check-setup-1795064825157-214695.log`, `check-cheap-1795064852260-214695.log`).

## Wall times

| Run | Wall time |
|---|---|
| U1 worker | 119 s |
| U2 worker | 70 s |
| U3 worker | 61 s |
| U4 worker | 139 s |
| Final audit proof | about 1 s |
| Final swap proof | about 1 s |
| Final pre-pass proof | 6 s |
| `akrogon verify` | 31 s |

All runs are sized seconds to minutes. There was no slow run and no paid session.

## Known limitations

- An attestation records the operator's claim. Nothing proves a person rather than an agent ran `attest-dilutor.ts` (design scope, stated in the docs).
- K9 (the withdrawn check under the lock) is shown by code placement inside `mutate`, not by a concurrency test. The reviewing seat reads `attest-dilutor.ts`.

## Unverified criteria

Criterion 4 is a doc and halt-text reading for the reviewing seat. Every other criterion is proven above.

## check.fix 2026-11-19 (A): review A F1, handed over by B's check.repair

Input: the `Handed to A` list in `review-B.md`'s newest entry, which holds one item, review A F1 (C1/D8): an omitted `strategy.audit_evidence_ttl_days` halted `MISSING_INPUTS`. B had already repaired review B F1 itself (commits `cc5411253` and `fa5047e50`).

**Refresh record**

| Point | Base | Head |
|---|---|---|
| Prior reviewed | `0b944b0f8` | `326f97557` |
| Handed to this pass by B's check.repair | `0b944b0f8` | `fa5047e50` |
| Opening refresh | `origin/main` still `0b944b0f8` | no move |
| End refresh | `0b944b0f8` → `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1` | `90a8ab36e` → `1962e61379a097060cc709c490b74dca0b8fca70` |

The end refresh was a clean rebase of 10 commits. Setup reported `no changes`. Handed-off base is `ba09596ea` and handed-off head is `1962e6137`.

**Plan correction**

- `plan.md` D8 is corrected. An omitted value now resolves the config schema's nested default through `satelliteConfigSchemaDefault`. A present value that is not a positive integer still halts `MISSING_INPUTS`.
- K7 is restated to match.
- The source is review A F1: the schema marks the field optional with default 30, and both shipped example configs omit it.

**Commits (post-rebase IDs)**

| Commit | Pre-rebase | Message |
|---|---|---|
| `12c92b3a1` | `a85c5db6b` | test(dilutor-liveness): an omitted evidence TTL uses the config schema default |
| `1962e6137` | `90a8ab36e`, worker R1 (brief-5.md) | fix(audit-dilutor-liveness): an omitted evidence TTL resolves the config schema default |

- `12c92b3a1` is A's test-expectation correction, with a `Test-Change` trailer citing the schema lines, the example configs and the red run. It replaces the planned "omitted TTL halts MISSING_INPUTS" case with two cases:
  - "an omitted audit_evidence_ttl_days uses the config schema default: covers at the default, not one second past it". The default is read from the schema file in the test.
  - "a present audit_evidence_ttl_days that is not a positive integer halts MISSING_INPUTS" (0 and 1.5).
- `1962e6137` changes three files:
  - `satelliteConfigSchemaDefault` accepts a dotted path, and top-level names are unchanged;
  - `attestationTtlDays` resolves `config value ?? schema default` and then checks for a positive integer;
  - `check-dilutor-liveness.md` gains one clause.

**Evidence**

| Run | Head | Result |
|---|---|---|
| Red before the fix | `fa5047e50` plus the test commit | `check fixA-ttl-red: 1 .../check-fixA-ttl-red-1795065334900-445422.log`. The default case fails with `strategy.audit_evidence_ttl_days` (MISSING_INPUTS) |
| Worker R1 | `90a8ab36e` | `check r1-audit: 0 .../check-r1-audit-1795065420317-459212.log` (23/0) and `check r1-typecheck: 0 .../check-r1-typecheck-1795065425368-459334.log` |
| K7 violation edit: positive-integer check removed, then discarded | | `check kred-k7-audit: 1 .../check-kred-k7-audit-1795065476154-512777.log`. The present-invalid case fails |
| Audit proof (C1, C2) | `1962e6137` | `check fix-audit: 0 .../check-fix-audit-1795065489205-532111.log`, 23 pass, 0 fail |
| Swap proof (C2, C3) | `1962e6137` | `check fix-swap: 0 .../check-fix-swap-1795065490663-532945.log`, 50 pass, 0 fail |
| Pre-pass proof (C1) | `1962e6137` | `check fix-prepass: 0 .../check-fix-prepass-1795065497841-534932.log`, 8 pass, 0 fail |
| `akrogon verify` | `1962e6137` | `verify leaf 1962e61379a097060cc709c490b74dca0b8fca70: green`, wall time 40 s |

Worker R1 took 77 s.

**Notes**

- The worker reported that brief-5's `akrogon run-check` commands need `--leaf <folder>` when run from a worker worktree. The worker added it, and the commands were otherwise as written.
- Review A N2 (`resolve-gate.ts:181`) and review B N1 remain Nits and got no work.

**Known limitations**: unchanged from above.

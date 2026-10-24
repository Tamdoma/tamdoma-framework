# Implementation report: network-assignment-prepass

Serial-solo run (plan waves each hold one unit). Base `51285a0b0ff2` (AKROGON_BASE after rebase; pre-rebase base was `152ea7a238`, head then `f97c96176`). Committed head `a3ca1c34b`.

## Branch commits

- `6ffc16d0e` test: criterion tests red on base (Test-Change trailers).
- `040b0f022` test: CURRENT derived from live modules.json (rebase follow-up; renderer 1.8.7 had replaced 1.8.4 upstream).
- `dee90dac1` feat: pre-pass + rewires (product code, two corrected fixtures, two corrected lanes).
- `a3ca1c34b` docs: phase docs.

## Changed files and reasons

- `scripts/variant-assignment.ts` — `ensureNetworkAssignments` rewritten as the shared plan-then-write pre-pass (D1–D5): strict parse for targets, tolerant read for non-targets, built = `07-build/build-record.json`, upgrade migration (file@to or file@record), dropped-module respread/halt, protected-pair halt, unprotected release, post-migration occupancy, M10 capacity. New `upgrade` + optional `currentVersion` inputs. `recordedPairSlots` replaced by `rawAssignmentSlots`/`pairKeys`/`buildRecordVersion`.
- `scripts/render-sites.ts` — passes `upgrade` (suppressed under `dev_source`) and `currentVersion`; `migrateVariantAssignment` and its loop call deleted (D3).
- `scripts/photo-gate.ts` — `renderer_upgrade` input + `--upgrade` flag parsed like run-sites; `resolveRendererVersion` receives the upgrade; pre-pass runs after the plans loop before folders/prepare with `VariantAssignmentHalt` wrapped to `PhotoGateHalt`; done-reply omission of a placed site halts `PHOTO_PLACEMENT_INVALID` before any doc write (D4, C6).
- `test/variant-assignment.test.ts` — two fixture corrections (see below).
- `test/photo-gate.test.ts` — criterion-2 leg restructured (see below).
- `test/render-fixture-run.ts` — new lanes; two lane corrections (see below).
- `subroutines/phases/photo-gate.md`, `SKILL.md`, `subroutines/phases/run.md` — `renderer_upgrade`/`--upgrade`, pre-pass behavior, `PHOTO_PLACEMENT_INVALID` omission halt, halt list.

## Corrections to planned tests (exception: cited-expectation corrections)

- `photo-gate.test.ts` criterion 2: the original keeper assertion contradicted design step 3 (with a protected holder every unprotected holder releases). Split into unprotected-tie (lowest keeps) then protected-wins legs; protected-pair halt leg unchanged.
- `variant-assignment.test.ts` "unparseable files": target files now parse strictly and unbuilt stale files migrate (design step 1), so the tolerant-read subjects moved to non-target sites.
- `variant-assignment.test.ts` "chrome pool exhausted": distinct main pairs per holder (protected duplicates now halt) and non-target m-sites holding main-only files, so only chrome can exhaust.
- `render-fixture-run.ts` `--two-version-upgrade`: lane restores the build record it mutated before the final upgrade call; an upgrade-listed built file must be @to_version or @record (design step 1), a state the old per-site migrate silently tolerated.
- `render-fixture-run.ts` `--stale-recover`: writes `exiftoolRecorded` rows (as the photo lane does); `writeToolEvidence`'s empty placeholder is not the array the audit consumes.

## Proof results (all green on committed head `a3ca1c34b`)

| Criterion | Command | Check log | Result |
|---|---|---|---|
| unit mechanics (C2/3/5 partial) | `akrogon run-check --name impl-va-5 -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` | `check impl-va-5: 0 check-impl-va-5-1792582722780-2181549.log` | 30 pass / 0 fail |
| C1, C2, C4, C5 (gate leg), C6 | `akrogon run-check --name impl-gate-2 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `check impl-gate-2: 0 check-impl-gate-2-1792582837396-2230089.log` | 13 pass / 0 fail |
| C3, C5 (renderSites leg) + existing lanes | `akrogon run-check --name impl-rs-2 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | `check impl-rs-2: 0 check-impl-rs-2-1792582990149-2363194.log` | 15 pass / 0 fail |
| cheap checks | `akrogon verify` | `verify cheap: 0 check-cheap-1792583078414-2371003.log` | `verify leaf a3ca1c34b: green` |

Wall time for minutes-sized runs: gate file ~2.5 min, e2e file ~13 s (seed cached), verify ~7 min.

## Red-on-base to green mapping

- #321 reproduced red (`chromePairs.size` 4 vs 5, `written` containing `variant-assignment.json`) → green C1/C2.
- #326 reproduced red (`gate-initial` `VARIANT_ASSIGNMENT_INVALID` on the stale file) → green C3.
- Failed-upgrade state red (file@to ignored) → green C4.
- Pre-migration occupancy red (new site drew the planted pair) → green C5.
- Silent photos.json erasure red (no halt) → green C6.

## Known limitations

- A duplicate pair lost by a non-target unbuilt seed is detected but not rewritten (non-targets never write); it heals on the next run that includes the site as a target, and the pair stays occupied meanwhile.
- `currentVersion` is accepted on the new signature but unused; kept per plan D1 for caller symmetry (the bundle check messages already name both versions).

## Unverified criteria

None — all six done-criteria have green proofs above.

## check.fix (2026-10-21)

- Input head: `a3ca1c34b`; repair head: `7bd080f56`. Base unchanged (`51285a0b`).
- Two handoffs from review-B's `## 2026-10-21 check.repair`: B-F1 (stale-recover lane never exercises the combined pre-recovery state) and A-F1's remaining test correction (chrome-exhaustion test has no drawing target after B's `a5c40fc38` fix).

### B-F1 repair: commit `724dd5d13`

`runStaleRecover` rewritten to the required order: gate records the placement on the current file, the old-renderer assignment is planted afterwards (as an old bundle's prepare left it), the placed page is edited, and the recovery call faces unbuilt + file@OLD + non-empty placements + stale hash. The lane asserts those preconditions, the preserved entry (recorded verbatim before the recovery call), the resolved CURRENT version, the refreshed hash, and renderSites. Deliberate break (photo-gate `done` reply dropping entries) shown red: `check fixa-stale-break: 1` (contentHash null, entries lost); green after revert: `check fixa-stale-green: 0`.

### A-F1 remaining test correction: commit `7bd080f56`

The old chrome-exhaustion fixture relied on non-target-only uncovered sites, which B's fix correctly exempts from capacity. The corrected fixture reaches the same chrome leg with a real drawing target: five protected review holders take five chrome pairs and five distinct mains, an unprotected seed non-target holds the sixth of each, and the target `a-1` holds a main pair contested with that non-target (wins by site-id order; non-targets are never marked released, so the main dimension stays uncovered-free) while its chrome pair duplicates protected c-0's and loses, giving `uncovered_chrome = {a-1}` against a full chrome pool. Holder roots are reused for `siteRootFor`; the earlier draft minted fresh empty roots, which orphaned the holders and skipped the group entirely (uncovered had no target). Intermediate run `check fixa-va: 1` / `check fixa-va2: 1` documented the dead-end fixtures; `check fixa-va5: 0` (31 pass / 0 fail) is the green whole-file run.

### Proof after repairs

| Command | Check log | Result |
|---|---|---|
| `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` | `check fixa-va5: 0` | 31 pass / 0 fail |
| `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `check fixa-gate: 0` | file exit 0 |
| `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | `check fixa-rs: 0` | 15 pass / 0 fail |
| `akrogon verify` | `verify cheap: 0 check-cheap-1792584136084-3082617.log` | `verify leaf 7bd080f569024eeb8ecbf31cbda1a8aad77428e8: green` |

## check.fix round 2 (2026-10-21): red merge recovery

- Rejected attempt: `b7af17fb-8ab9-48ae-8d35-a60268c3a4c5`; rejected verify run `b1a8bb25-3caa-48c8-8161-7e64fcf627ca`; retained log `check-verify-1792584432651-3115326.log`.
- Reproducing command (rerun in full): `akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`.
- Prior reviewed base/head: `51285a0b` / `7bd080f56`. Rebase target: `6e35a47d8`. Tested top: `eb0c77d07`. Repaired head: `80501b3e2` (base unchanged at `6e35a47d8`).

### Repairs

- M1 (`03426c6a9`): chrome-copy-e2e-run gives its five fixture-source sites five distinct in-table main and chrome pairs; protected duplicates halted the protected-pair rule. Targeted: `check fixa-m1: 0`.
- M2 (`03426c6a9`): ten protected fixture targets cannot fit one version's six-pair pools (each shared pair yields a loser; uncovered always exceeds slack). The fleet splits by renderer version: sites 4 and 6-10 carry planted build records on 1.8.4 and distinct pairs there; sites 1-3 and 5 keep distinct pairs on current. Every `header_nav` assignment is preserved verbatim. Old-version sites' ledger rows are archived so the favicon audit's held set excludes them — pinned renders ship no favicon record, matching the stale-recover lane's expected refusal; they still render and review. Targeted: `check fixa-m2b: 0` (first attempt red `check fixa-m2: 1` on the missing favicon record, then the archive step).
- M3 (`3c8e4b725`): photo-gate phase manifest input retyped `renderer_upgrade` object → `renderer_upgrade_path` path, mirroring phases/run; SKILL.md inputs table matches. The CLI `--upgrade <json-path>` and the typed `PhotoGateInput.renderer_upgrade` are unchanged. Targeted: `check fixa-m3: 0`.
- Lint follow-up (`80501b3e2`): `useIterableCallbackReturn` flagged the `forEach` record-writer callback; braced. Same-file `Test-Change` trailer.

### Proof on repaired head

| Command | Check log | Result |
|---|---|---|
| `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` | `check fixa-m1: 0` | 1 pass |
| `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` | `check fixa-m2b: 0` | 1 pass, 150 expects |
| `bun test -t "live manifests carry no unlisted" ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check fixa-m3: 0` | 1 pass |
| full reproducing command (wrapper + `bun run framework:verify`) | `check verify2: 0` (first attempt `check verify: 1` on the lint error above) | all stages green, 171.8s wall |
| `akrogon verify` | `verify cheap: 0 check-cheap-1792585735155-4181918.log` | `verify leaf 80501b3e2: green` |

Trailer-only commit `3244cb8f5` re-cites chrome-copy-e2e-run.ts; the same trailer in `03426c6a9` sat outside git's trailer block (blank line between trailer lines) and the phase guard did not see it. Head is now `3244cb8f5`.

## check.fix round 3 (2026-10-21): M4 renderer-1.9.0 fixture repair

- Rejected attempt: `a09c622a-f706-4b76-90be-1ec4e86ceee1`; rejected verify run `385d25d8-abd3-4345-acff-1121d18eba12`; retained log `check-verify-1792586132129-3753.log` (234 pass / 2 fail: the two C5 legs, `slot columns module two-col-left is not in renderer 1.7.0` and `slot header_nav module brand-right is not in renderer 1.7.0`).
- Reproducing command (rerun in full): same install-lock + own-modules + `bun run framework:verify` wrapper as round 2.
- Prior reviewed base/head: `6e35a47d8` / `3244cb8f5`. Rebase target: `43537173f`. Tested top: `f7e0c4fda`. Repaired head: `c2776de8f` (base `43537173f`).

### Repair (`c2776de8f`)

Upstream bumped the renderer to 1.9.0 (pools grew to 16 main/16 chrome). Both C5 fixtures planted `file@1.7.0` with slots drawn from the current table — valid while the tables matched, invalid once the strict parse checks the file's own version.

- Gate leg (`photo-gate.test.ts`): replaces the seededAssignment prediction with a steering fixture. Site-4's preferred draw is computed via `assignNetworkPairs` on the live table; unprotected `seed` files on non-target config peers (site-1, site-2, site-5 plus cloned config entries site-6..8, config restored in `finally`) occupy every current-only pair between the preferred index and the first pair both tables share. Site-3's `file@1.7.0` holds exactly that both-tables pair; post-migration occupancy then forces site-4's draws to differ — and the collision genuinely exists if occupancy is read pre-migration.
- Build leg (`render-fixture-run.ts` `runSpreadUpgrade`): same steering plus the side effects config membership creates: `reconcileIdentityBindings` re-keys the two rendered sites' `_identity_binding_hash` (config canonical hash feeds `siteSeed`), and the unrendered steering sites get archived ledger rows so the favicon audit's held set ignores them.

Deliberate break: keeping the upgrade-listed site's group at its file version turns both legs red (`check fixa-m4-break: 1`); restored code is green (`check fixa-m4-gate: 0`, `check fixa-m4-rs3: 0`, `check fixa-m4-all: 0` = all three planned files). Intermediate reds `check fixa-m4-rs: 1` (identity binding) and `check fixa-m4-rs2: 1` (missing payload) show the config-mutation fallout before its repairs. `check verify3: 2` caught implicit-any lint/typecheck on the new map callbacks; `check fixa-tsc: 0` after annotating.

### Proof on repaired head

| Command | Check log | Result |
|---|---|---|
| `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/{photo-gate,run-render-sites,variant-assignment}.test.ts` | `check fixa-m4-all: 0` | all green |
| `bun run hooks:typecheck` | `check fixa-tsc: 0` | clean |
| full reproducing wrapper | `check verify4: 0` (173.5s core) | all stages green |
| `akrogon verify` | `verify cheap: 0 check-cheap-1792587173558-638572.log` | `verify leaf c2776de8f: green` |

Trailer-only commit `0370b28d4` re-cites photo-gate.test.ts; same blank-line trailer-block issue as round 2. Head is now `0370b28d4`.

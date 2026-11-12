# Implement report — replan-walk (slot A)

Base `9844951c892c14fa96bb97c34b779f97b15747b6`; committed head `8249e15a2616e065f5bd1687e3a2913024f0d05e`.

## Execution shape

Delegated run, W1 = {U1, U2} parallel workers, W2 = {U3} consumed by plan.synthesis (its unit was the criterion proofs under `runPlan`, already written and red during synthesis — no worker dispatched). Worker worktrees `replan-walk-u1`, `replan-walk-u2` created at leaf HEAD, chunks cherry-picked, worktrees removed (`git worktree list` shows none).

Sub-briefs: `implementation/brief-1.md`, `implementation/brief-2.md`.

## Changed files and reasons

U1 (worker sa-3, commit `63a705df03`):
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `entry_phases` gains `network-plan` first; `## Entry` prose names it (D1, criteria 1+2).
- `.claude/workspaces/seo/satellite-network/runbook.md` — `## Rework` route paragraph: `--preview` → `--at network-plan` → `ledger.json.lock` recovery pointer (D11, criterion 8).

U2 (worker sa-4, commit `ffa87329be`):
- `.claude/skills/_shared/libraries/site-design.ts` — `DESIGN_PLAN_INPUTS_FILE`, `DesignPlanInputs`, `designPlanInputsDoc`, `designPlanInputs`, `readDesignPlanInputsRecord`, `planInputsDiffer`; loose reads, null counts as differ (D7, D8).
- `.claude/skills/_shared/scripts/check-site-design.ts` — writes `site-design/plan-inputs.json` `{_schema_version, site_name, page_paths}` on every accepted pass, per-site and `--network` flows (D7).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — admission arm: packaged + `not-repair` + `planInputsDiffer` → fresh unit (`repair = null`); header comment documents the record (D8, criterion 6).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planPreviewReport` computes `homepage design redo: <site> (<reasons>)` per affected site or `none`, from the same compare against the proposed tree (D9). `SKILL.md` needed no edit (no static line spelled there).

A's test-input corrections (Test-Change trailers on the commits):
- `6af04f2c06` — v2-entry-phases `NETWORK_ID` gains the schema-required `-2026-q3` time token (plan validates config before `networkLiveStatus`; without it the c2 check halted `SATELLITE_CONFIG_INVALID` before `PLAN_NETWORK_LIVE` — worker M1 mismatch, corrected under the plan.synthesis proof-command rule). network-plan walk c6 seeds `homepage-directions.json` post-replan (design-prep `emitPlanOnly`s without valid directions — worker U2 flag, same rule).
- `b28a346b4d` — F5 preview assertion updated to the D9 computed per-site lines (pre-existing assertion on the replaced static line).
- `fb1f5e9365` — `repair-regressions.test.ts` `writePackage` stamps `plan-inputs.json` via `designPlanInputs` (a record-less package is a redo under D8; the fixture must model a saved package).
- `8249e15a26` — `chain-evidence.ts` `chosen_ds` excludes `plan-inputs.json`; it is admission-side metadata the renderer never reads, and hashing it forced a chain re-capture. `treeHashOrEmpty` gained an `exclusions` parameter.

## Proof results (all on committed head `8249e15a` unless noted)

Criterion proofs:
- c1/c2/c8 `v2-entry-phases.test.ts` (6/6): `check walk-entry-file: 0` → `implementation/check-walk-entry-file-1794427248982-2482742.log`.
- c3/c4/c5/c7 + full planner suite `arch-plan-satellite-network/test/` (264/264): `check walk-suite: 0` → `check-walk-suite-1794427243404-2390954.log`.
- c6 prep `design-prep.test.ts` (59/59): `check walk-c6-prep: 0` → `check-walk-c6-prep-1794427032521-2238799.log`.
- c6 record `package-output-signatures.test.ts` (15/15): `check walk-c6-record: 0` → `check-walk-c6-record-1794427034753-2258792.log`.
- c6 chain `-t 'walk c6'` (1/1): `check walk-c6-chain: 0` → `check-walk-c6-chain-1794427003653-2227012.log` (on `6af04f2c`; reran green inside `walk-suite`).
- Supporting: `rework-content-review.test.ts` + `unit-outcomes-declared.test.ts` 6/6 `check walk-rework: 0`; `site-design.test.ts` 29/29 `check walk-site-design-lib: 0`; full `design-satellite-homepage/test/` 124/124 `check walk-prep-file: 0`; `chain-evidence.test.ts` + `run-fixture-network.test.ts` 9/9 `check walk-chain-fixture: 0`.

Worker check lines: `check u1-entry` (5/6, see mismatches), `check u2-prep: 0`, `check u2-record: 0`, `check u2-planner-regression: 0`, `check u2-network-check: 0`, `check u2-walk-c6-chain: 1` (fixed by A's fixture seed).

## Known reds and retries

- `satellite-review-records.test.ts`: 23/42 fail (`parseSiteReviewValue` rejects `kind: "assignment"`). Ad-hoc suite outside `checks`; retry red (`check walk-review-records: 1`, `check-walk-review-records-1794427477518-2758827.log`); base run at `9844951c89` (detached checkout) failed identically — judged base red, filed https://github.com/Tamdoma/tamdoma-framework/issues/611. Not covered by `verify` (not a configured command).
- `test:satellite-fixture-network` `chain-per-site-site-render` red in the first `akrogon verify` (`CHAIN_EVIDENCE_MISMATCH: chosen_ds`): real cause in the leaf's diff (new file inside the hashed dir), fixed by `8249e15a26`, not filed.

## Verify

`akrogon verify` on `8249e15a` after the chain-evidence fix: **green** under `--known-red` (`/tmp/verify-walk-kr.log` retained; last line `verify leaf 8249e15a…: green`).

## Known limitations

- `plan-inputs.json` writes only when inputs are computable; a package saved under a `--network` site without a sitemap gets no record and counts as differ at admission (deliberate: unproven inputs redo).
- The preview's design redo line reads `homepage-design-request.json` loosely; an unparseable request contributes no `operator request` reason (design-prep's own loose read governs admission).

## Unverified criteria

None. All eight done-criteria have green proofs on the committed head.

## check.fix 2026-11-11 — merge F2

Rejected merge verify run `bb276d39-f6d1-4ae4-b377-9cc77fcf140f` on base `9844951c892c14fa96bb97c34b779f97b15747b6`, head `48f17c4f34019aa9e4002beb99797e79dd29e8df`, configured command `bun run framework:verify` exit 1. Failing unit: `check-site-design pinned renderer prepare > a 1.12.0-pinned package valid under both rule sets passes and writes nothing to the site root` — `expect(after).toEqual(before)` with `+ /05-design-system/site-design/plan-inputs.json` (`implementation/check-verify-1794428503484-3505399.log`).

The D7 record write is a required output; the old blanket no-write expectation contradicted it. Correction: `after` deletes `/05-design-system/site-design/plan-inputs.json` (asserted present) before the byte-identity compare, keeping the no-mutation protection for every pre-existing file. Corrected head `cbdbc6ecbc`.

- Red on the rejected head: `akrogon run-check --name merge-f2-red -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts -t 'a 1.12.0-pinned package valid under both rule sets'` → `check merge-f2-red: 1` → `implementation/check-merge-f2-red-1794428606686-22776.log`
- Green on the corrected head: same command `--name merge-f2-green` → `check merge-f2-green: 0` → `implementation/check-merge-f2-green-1794428615636-33073.log`; whole file 49/49 green on this head.

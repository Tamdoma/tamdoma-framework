# Implementation report — network-variety-review

Base: `ebd5e74a781fbcd527742c82c00906c37f192e26` (`origin/main` at pass start; refresh after units: still tip, no rebase needed). Head: `36df83e950c8d9cc3d328fae4e9602ffac4e639e`.

## Mode

`implement: subagents`. Units/waves per plan `## Implementation notes` N1: W1 = U1 (records/types) + U2 (batch wiring + subroutine doc); W2 = U3 (prep) + U4 (verify + design-prep dedup + docs) + U5 (STATUS scope line). Two fixture-repair commits by A (see below).

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `e9ff31453` (S1 tests, planning pass) | `run-fixtures.ts`, `verify-rendered-review.test.ts` | Red-first cases for all five criteria |
| `f8c2bb2b9` | `run-fixtures.ts` | Fixture completion: designed-network pass case needs a findings file under the new gate (N2) |
| `b0c9983ce` | `run-fixtures.ts` | Restore variety helpers over-deleted by `f8c2bb2b9` |
| `6fba8c43d` (U1) | `satellite-review-records.ts`, `variety-findings.schema.json`, `homepage-design.ts` | `parseVarietyFindings`/`writeVarietyFindings`/`varietyFindingsPath`, `DESIGN_REPAIR_ALLOWANCE`, `HomepageDesignAcceptance`, `DesignReviewRequest` |
| `994f4887f` (U2) | `test-rendered-satellite-batch/SKILL.md`, `rendered-satellite-variety.md` (new), `test-audit-design-impeccable/SKILL.md`, `context-loading-coverage.md` | `homepage-variety` unit type, instruction file, coverage regeneration |
| `a67d0ec6a` (U3) | `prepare-rendered-review.ts` | Contract 5 all-sites fingerprint, peer `/` captures with stale-hash recapture, `variety-spec.json` + last `homepage-variety` unit on the full-capture path |
| `42fe8f70c` (U4) | `verify-rendered-review.ts`, `design-prep.ts`, `rendered-review-verify.md`, `test-audit-satellite-network/SKILL.md` | `mergeVarietyFindings`/`mergeBlockedVarietyRows`, variety block (missing/invalid/coverage/stale halts, request + blocked writes), acceptance records, shared allowance constant, docs |
| `a9b6b80bb` (U5) | `render-per-site-card.ts` | Scope sentence in the Review block |
| `36df83e95` (A docs) | `rendered-satellite-variety.md`, `rendered-review-prep.md` | Align doc with shipped `sites:[{site_id, capture_manifest_path}]` spec shape; document the designed-network prep path |

## Proofs (command, commit, result)

- `check u1-records: 1` `implementation/check-u1-records-1792776708538-2293011.log` — U1 worktree @ `16c7b4f23`: parse/write cases green, merge cases red for missing export (expected split).
- `check u1-libs: 0` `implementation/check-u1-libs-1792776677189-2286798.log` — touched-library suites green.
- `check u1-skills-tc: 0` `implementation/check-u1-skills-tc-1792776682975-2287193.log` — `skills:typecheck`.
- `check u2-docs: 1` `implementation/check-u2-docs-1792776402205-2262285.log` — subroutine token case green; U1/U4-owned cases red (expected).
- `check u3-prep: 0` `implementation/check-u3-prep-1792778017828-2745020.log` — all five variety-prep cases.
- `check u3-prep-regress: 0` `implementation/check-u3-prep-regress-1792777991064-2715232.log` — all 17 pre-existing prep cases incl. real-chrome capture.
- `check u4-unit: 0` `implementation/check-u4-unit-1792777633592-2557809.log` — 31/31 in `verify-rendered-review.test.ts`.
- `check u4-verify: 1` `implementation/check-u4-verify-1792777622171-2556514.log` — all verify cases green except `variety-accept` on missing STATUS text (U5 same-wave, documented exception).
- `check u4-noaccept: 0` `implementation/check-u4-noaccept-1792777626653-2557111.log`.
- `check u4-design-prep: 0` `implementation/check-u4-design-prep-1792777600944-2553526.log` — 30/30.
- `check u5-card-fixtures: 0` `implementation/check-u5-card-fixtures-1792776988480-2310051.log` — 51/51 card fixtures.
- `check w2-pick-u3: 0` `implementation/check-w2-pick-u3-1792778093402-2771637.log` — all prep cases on lane.
- `check w2-pick-u5: 0` `implementation/check-w2-pick-u5-1792778101542-2777901.log` — all verify cases on lane head.
- `check crit2-schema: 0` `implementation/check-crit2-schema-1792778189052-2792214.log` — 31/31 on head `36df83e95`.
- `check crit3-designprep: 0` `implementation/check-crit3-designprep-1792778192575-2792372.log` — 30/30 on head.
- `check crit1345-fixtures: 0` `implementation/check-crit1345-fixtures-1792778195736-2793383.log` — all variety-prep cases on head.
- `check crit34-verify: 0` `implementation/check-crit34-verify-1792778199292-2793995.log` — all verify cases on head.
- `akrogon verify` → `verify leaf 36df83e950c8d9cc3d328fae4e9602ffac4e639e: green`; `verify cheap: 0` `implementation/check-cheap-1792778230908-2794392.log`.

Done criteria: 1 (unit + peer capture) — `crit1345-fixtures` + `w2-pick-u3`; 2 (schema) — `crit2-schema` + token check; 3 (request/blocked) — `crit34-verify`; 4 (acceptance + merge-write) — `crit34-verify`; 5 (scope statement) — `crit34-verify` (`variety-accept` asserts `design stack` in STATUS.html).

## Deviations the workers logged (kept, tests are the contract)

- `writeVarietyFindings(networkRoot, findings)` takes a network root and writes `<root>/08-review/variety-findings.json` under schema validation.
- `mergeVarietyFindings` takes a `ReadonlyMap<site_id, {repairs_used?, revision?}>`; allowance spent means `repairs_used + 1 >= DESIGN_REPAIR_ALLOWANCE` (consistent with `design-prep.test.ts`); reasons are `"<aspect>: <text>"` strings; blocked rows carry `revision` and `at` is stamped by callers.
- Peer-capture failure propagates `captureSite`'s own `SITEMAP_*` halt naming the site (plan D18) rather than a new `PEER_CAPTURE_UNAVAILABLE` code.
- Coverage halt fires when any config site is absent from `findings.sites` (broader than "designed site" — safe superset).
- Acceptance writes only when `home.html`/`home.css` exist (manifest-only designs can't produce a `homepageDesignHash`).

## Mid-pass repairs by A

- `f8c2bb2b9` over-deleted the variety helper block; `run()` raised `ReferenceError` at case construction (caught by all three W2 workers' baseline checks). Restored verbatim in `b0c9983ce`, worker worktrees `git reset --hard` to it, no worker output lost.
- Doc-only commit `36df83e95` fixed the subroutine's spec-shape text (U3 shipped `sites:[{site_id, capture_manifest_path}]`, U2's doc had described a `capture_manifest_paths` map) and added the missing `rendered-review-prep.md` variety lines.

## Known limitations

- The `homepage-variety` unit is never launched in this leaf (no paid model run); all findings are hand-written fixtures. The real recording belongs to `homepage-chain-recording` (design D15/open limitation in `plan.md`).
- Merge-write dedup for a pre-existing blocked row isn't exercised by a lane fixture (same-shaped merge from verify and design-prep is logic + schema covered).

## Unverified criteria

None.

---

## check.fix round 1 (2026-10-23)

Reviewed head B handed off: `be479fdcd842850464cf73a2b349ed8058a5c4eb`. Post-repair head: `81ad4b059739c890fa7eaee7ef55c8abb022775e` (rebased onto `origin/main` `c4e57a6d6`, no conflicts; leaf diff unchanged).

### Proof-command correction (plan.synthesis rule) — review-B P1

- Old: plan's criterion-3-5 row names `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "variety"`; several of those cases lack the substring `variety` in their names, so the filter skips them.
- New (executed): `--only "verify"` for the verify cases plus `--only "same-design pair"` for the named-pair acceptance case; criterion-1/2 rows keep `--only "prep"`/`--only "variety-prep"` (the prep cases do carry the substring).
- Reason/equivalence: same runner, same committed cases — the two filters resolve to a superset of the cases the criterion names (verify filter is the case-name discriminator; nothing was skipped or re-scoped). Guard evidence: `check crit34-verify: 0` and `check crit1345-fixtures: 0` logs list every named case green.

### Repairs (B's `Handed to A` items)

- F1 — gate hold on same-design outcomes. A committed the corrected expectations first (`3519b41c2`, plus literal correction `f655dfb09`); worker commit `cc447c1e5` (picked `b231c746d`) emits `producer: 'operator'`, `kind: 'design'` entries in `envelope.repairs` for every request site (`design-repair`) and blocked site (`design-blocked`), widens `RenderedReviewEnvelope.repairs`, documents the hold. `advance-phase` refuses non-empty repairs; `batch-lane repair` prints `OPERATOR_DISPOSITION` and dispatches nothing.
- F7 — variety unit completion. Same test commit carried the repo-rooted `spec_path` expectation; worker commit `81ad4b059` (picked `228de207e`) adds `UnitKind 'rendered-variety'` to `unit-outcomes.ts` (findings parse + live peer capture-manifest-hash binding through `input_revision`/`revisionsMatch`/`domainCheck`) and repo-roots the request `spec_path` in prep (`varietyEmitUnit` deleted, emit === request).
- F2–F6 were repaired by B on the branch before handoff (`096b2a2ba`, `52a1377b4`, `f8f68f3e1`, `51920ea57`, `97b853593`).

### Post-repair proofs (on head `81ad4b059`)

- `check f17-red: 1` `implementation/check-f17-red-1792779570173-3109305.log` — corrected expectations red on `be479fdcd` before the product fix (the required red-first evidence).
- `check f7-red: 1` `implementation/check-f7-red-1792779572441-3109602.log` — spec_path + completion cases red pre-fix.
- `check f1-lane: 0` `implementation/check-f1-lane-1792779835407-3124088.log` — all verify cases with F1 landed.
- `check f7-lane: 0` `implementation/check-f7-lane-1792779990655-3135412.log` — all variety-prep cases with F7 landed (completion + invalidation end-to-end).
- `check fix-verify: 0` `implementation/check-fix-verify-1792779995331-3136045.log`; `check fix-prep: 0` `implementation/check-fix-prep-1792780011180-3136402.log`; `check fix-unit: 0` `implementation/check-fix-unit-1792780011455-3138729.log`; `check fix-designprep: 0` `implementation/check-fix-designprep-1792780014893-3138819.log`; `check fix-outcomes: 0` `implementation/check-fix-outcomes-1792780026971-3139500.log` (96 batch/outcome tests); `check fix-card: 0` `implementation/check-fix-card-1792780028429-3142861.log`.
- `akrogon verify` on the committed rebased head: `verify leaf 81ad4b059: green`; `verify cheap: 0` `implementation/check-cheap-1792780063965-3143227.log`.

### Worker notes kept

- F1 worker: `run-check` needed `--leaf` under a `-f1` worktree suffix (test-env note only).
- F7 worker: variety artifact sits one level above site reviews, so network_root is `dirname²` not `dirname³` (the invalidation case proves the choice); batch-suite command needed `./` path prefixes.

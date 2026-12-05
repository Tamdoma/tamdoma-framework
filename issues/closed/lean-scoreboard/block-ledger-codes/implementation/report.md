# block-ledger-codes — implementation report

Delegated run: wave 1 held 3 units (U1 ‖ U2 ‖ U3, disjoint owned paths), wave 2 the verification below. Sub-briefs at `implementation/brief-1.md` / `brief-2.md` / `brief-3.md` per unit. No mismatches beyond the two test corrections below.

## Decision trace

- **D1** — `index.ts` derives the ledger code by parsing `/^\[tamdoma\]\[BLOCK\]\[([a-z0-9-]+)\]/` at the message start, falling back to the failed validator's hook name (or `write-validation`); one shared `blockCodeAndMessage` helper serves both the stdin refusal site and `runManualInvocation`.
- **D2** — unprefixed refusal messages are normalized to `[tamdoma][BLOCK][<hook name>] <original>` inside the same helper; both fallback literals carry the `[write-validation]` bracket so no double-prefix can occur. `deploy-accounts` and the manual-invocation fallback are covered centrally — no edits to those validators.
- **D3** — source-level prefixes on `validate-state-transition.ts` (`[state-transition]`), `validate-batch.ts` (all six `BLOCKED:` messages, `[batch]`), `validate-partner-identity.ts` (all three, `[partner-identity]`); existing `BLOCKED:` text verbatim after the prefix.
- **D4** — `validate-spec-path.ts`: `workspaceNamespaceViolation`/`protectedCoreViolation` return `{ code, text }`; the six locked codes (`spec-path-traversal`, `spec-path-cross-workspace`, `spec-path-no-active-workspace`, `spec-path-framework-owned`, `spec-path-malformed`, `spec-path-unregistered-category`) render as `[tamdoma][BLOCK][<code>] BLOCKED: <verbatim violation>`. No result-shape additions.
- **D5/D6/D7** — `typed-entry.ts` (U2) and `pretool-personal-browser.ts` (U3) call `appendLedgerLine` directly in their refusal branches (`typed-entry`/`typed-entry` with `skill`; `personal-browser`/`personal-browser-forbidden` with `null` fields per the flagged review judgment); write failures print `[tamdoma][ERROR][block-ledger-write-failed]` and the hooks continue. The diff leaves JSON answer construction and exit codes unchanged. Their suites assert decision, reply fields and exit behavior, without a byte-for-byte serialization assertion.
- **D8** — state-transition entry proof omitted as planned (validator unreachable at Write/Edit entry); its refusal and prefix are proven at the validator surface via a spawned `bun -e` subprocess with cwd pinning in `write-ledger-codes.test.ts`. There is no state-transition entry or ledger-round-trip case.
- **D9** — `spec-path-unregistered-category` proven at `decideSpecPath` surface (entry-shadowed by orchestrator-work); the other five codes carry full entry proof.
- **D10** — the spec-path entry cases use the `.spec/` paths listed in the plan: traversal, workspace boundaries, framework-owned paths and malformed namespace/structured/typo/category-first shapes. No `.issues/` or `.pi/` negative controls are claimed.
- **D11** — `bun run hooks:typecheck` clean on the final head.
- **D12/D13** — no consumer adjustments; `run-satellite-live-replay.ts` never keys on codes.
- **AREA.md** — the one doc line the plan names updated (exit-0 writers + code rule).

## Corrections (two, both to this leaf's own committed tests, per worker evidence)

1. `b4d21c3c01` — `typed-entry.test.ts`: the refusal ledger assertions passed `readLedgerRows().length` as an argument in the same expression as `runHook(...)`; left-to-right evaluation captured the count *after* the ledger write landed, so `rows.length === rowsBefore` held under every correct implementation (worker U2 mismatch: verbatim scratch copy 4 pass/2 fail reproducing exactly `Expected: 2, Received: 1`; capture-fixed copy 6/6 green, 38 assertions). Correction: capture `rowsBefore` before the hook run. Test-Change trailer on the commit. The separate pass-helper correction is recorded below.
2. `fe97837f0f` — `write-ledger-codes.test.ts`: `writeRootState` wrote no `.spec/config.md`, so the first spawned hook run copied `.spec-template` over the fixture `.spec` (`ensureSpecExists`), replacing the pinned workspace with the template's empty one; the cross-workspace entry case then produced `spec-path-no-active-workspace` under every correct implementation (worker U1 mismatch: 26/27 pass with the sole failure `Expected: "spec-path-cross-workspace" / Received: "spec-path-no-active-workspace"`; fixture-patched copy 27/27). Correction: one `config.md` line in `writeRootState` (batch-scratch-admission fixture precedent). Test-Change trailer on the commit.

Neither correction touches an expectation of any other leaf's tests; both are in the red-first commit's own files and were impossible under correct code, not preference edits.

## Base shift during implementation

`origin/main` advanced from `8ca0e66d85` to `a6e1e6048e` mid-run (sibling leaves merged); the leaf was rebased onto the new base before the implement-end proof. All nine planned criterion-4 files still exist. The implement-end `c4-decisions` invocation mistakenly omitted `selection-fields`, `validation-profile`, `batch-assignment-staging` and `fork-scratch`, and added the separately proven `typed-entry` and `pretool-personal-browser` files. Its 83 passing tests covered that seven-file scope only. The deleted `pretool-skill-scope` and `issue-lifecycle-scope` files were never in the planned command. B restored the exact nine-file command in check.repair, with 107 passing tests as recorded below.

## Wave history

- Wave 1: U1 entry+validators (worker commit `210ec19290`, cherry-picked as `12ee3697c5`) ‖ U2 typed-entry (`fd5d6cc78b` → `ebfc17b565`) ‖ U3 personal-browser (`a01ff4b3a5` → `4ea4833a2e`). All three worker worktrees removed; `git worktree list` holds no `block-ledger-codes-u*` path.
- Wave 2: verification runs below by A on the committed head.

## Verification

Implement-end proof on committed head `a20d01143e` (rebased onto `AKROGON_BASE a6e1e6048e`):

- `check c1-entry: 0` — `implementation/check-c1-entry-1796342439111-2537497.log`: `bun test --isolate ./.claude/hooks/tests/write-ledger-codes.test.ts`, 27 pass / 0 fail / 122 expect() calls. Covers criterion 1's entry refusal codes, row counts and prefixes, criterion 2's six spec-path codes (entry-reachable families plus validator surfaces), and criterion 4's refusal exits. The state-transition refusal and prefix are tested only at the validator surface.
- `check c3-typed: 0` — `implementation/check-c3-typed-1796342442814-2538467.log`: 6 pass / 0 fail. Covers exit-0 refusal rows, code, resolved skill, session and reply behavior. The original pass-row assertions were ineffective and are superseded by the check.repair evidence below.
- `check c3-browser: 0` — `implementation/check-c3-browser-1796342443148-2538617.log`: 9 pass / 0 fail. Covers denial rows, reply fields and exit behavior, plus a no-agent pass writing no row.
- `check c4-decisions: 0` — `implementation/check-c4-decisions-1796342449232-2539154.log`: 83 pass / 0 fail on the mistaken seven-file invocation described above. This did not prove the planned nine-file scope.
- `bun run hooks:typecheck` — clean (part of `verify cheap`, below).
- `verify setup: 0`, `verify cheap: 0` — `akrogon verify` reported `verify leaf a20d01143e9cb151590a646ac115573bb8283cce: green` on the final committed head.

Per-criterion mapping: criteria 1 and 2 via `c1-entry`, with the entry limitations below; criterion 3 via `c3-typed` and `c3-browser`; criterion 4 via the entry decision assertions and the restored nine-file `c4-decisions` proof below. The brief has four done-criteria. No additional concurrency criterion or proof is claimed.

## Known limitations

- Entry cases assert one row, `source: 'hook'`, the expected `code`, the diagnostic prefix and the stderr prefix. The `orchestrator-write` case expects `code: 'orchestrator-write'`. These cases do not assert ledger `rule`, `skill`, `session` or `attempt` fields, or compare the full diagnostic/stderr bytes.
- `validateStateTransition` remains unreachable at the Write/Edit entry (D8); only its decision and message prefix are proven at the validator surface.
- `spec-path-unregistered-category` is proven at validator surface only (entry-shadowed, D9).
- U3 noted the write-failure stderr path (`[tamdoma][ERROR][block-ledger-write-failed]`) is not directly exercised by the suite; the shape matches `exitBlock` byte-for-byte in source.

No base reds found; no worker deviations beyond the two reported mismatches (both test corrections, both corrected by A with trailers as above).

## check.repair — 2026-12-04

Base: `a6e1e6048e30561a226eaabed1227ba4f1505b92`. Repaired head: `87591dd71310911267dfd847daef0a34e339ca2a`.

- **F1** — restored the exact nine-file `c4-decisions` command in `plan.md`. `check c4-decisions: 0`, `implementation/check-c4-decisions-1796343392158-2672568.log`: 107 pass / 0 fail / 707 assertions across nine files. The same nine-file scope produced 103 pass / 4 fail when the spec-path traversal refusal was temporarily disabled (`check b-f1-decisions-break: 1`, `implementation/check-b-f1-decisions-break-1796343381155-2670908.log`). The product file was restored. No case was skipped, filtered or changed.
- **F2** — commit `87591dd713` captures the ledger count before each of the three existing typed-entry pass invocations. With an unwanted append temporarily injected into the allowed-command branch, the old six-case test passed (`check b-f2-old-pass-row-break: 0`, `implementation/check-b-f2-old-pass-row-break-1796343327730-2665213.log`), and the corrected test failed all three affected pass cases (`check b-f2-corrected-pass-row-break: 1`, `implementation/check-b-f2-corrected-pass-row-break-1796343344876-2667715.log`). After restoring the hook, `check c3-typed: 0`, `implementation/check-c3-typed-1796343357221-2668215.log`: 6 pass / 0 fail / 38 assertions. No case or expected value changed.
- **F3** — corrected this report's criterion mapping, claimed assertions, state-transition entry coverage, path controls and row-field claims to match the actual tests. The original implementation evidence for unchanged `c1-entry` and `c3-browser` inputs remains valid.
- `akrogon verify` on repaired head `87591dd71310911267dfd847daef0a34e339ca2a`: `verify setup: 0`, `implementation/check-setup-1796343416454-2674707.log`; `verify cheap: 0`, `implementation/check-cheap-1796343437648-2674707.log`; leaf result green. Merge checks remain the land command's responsibility.

The saved repair evidence and routing are detailed in `review-B.md`. Permanent branch changes in this repair are confined to the typed-entry test correction. Temporary product edits were restored.

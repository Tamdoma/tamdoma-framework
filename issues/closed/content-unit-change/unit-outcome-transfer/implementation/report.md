# Report: unit-outcome-transfer

Base: `7720675756` → committed head `a6afdb27713bdb43f375e715fb3a605dd229977f` (single refresh, no moves — base stayed current throughout).

## Changed files

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — the product change:
  - `requestIdFor` hashes `inventory_generation` when the manifest carries the field (D1); a manifest without it hashes byte-identically to before.
  - New export `transferInventory(manifestPath, successorPath, rewriteUnits)` (D2): under the shared outcome-store lock, copies each retained unit's record that is complete, `revisionsMatch`-current, entry-equal minus `status`, and outside the rewrite set into the successor request (D3). Copy keeps `attempts[]`/`attempt_id`/`log_fingerprint` verbatim, rewrites `request_id`, stamps `carried_from` (D4). Fill-missing merge, successor request created only when a record carries, same-id/no-predecessor no-ops (D5). `requestManifestFor` applies to both sides uniformly.
  - `evaluateAttempt`'s `dlopen`/`flock`/`closeSync` block extracted to `withOutcomeLock` and reused by both writers (D6); persist via the existing `writeStoreAtomic` tmp+rename.
  - `StoredUnitOutcome` gains `carried_from?: string`; shared `unitMinusStatus` helper owns the status strip for `requestIdFor` and the carry comparison.
- `.claude/hooks/tests/unit-outcome-transfer.test.ts` — new file (committed first, red at `0065c0f7c`): 5 tests covering all three done-criteria, including a spawned real `bun batch-lane.ts sync` against the published successor.

## Proofs (all green on head a6afdb2771)

| Command | Result | Log |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/unit-outcome-transfer.test.ts` | 5 pass / 0 fail (59 expects) | `check transfer-tests: 0 check-transfer-tests-1793714122475-3670570.log` |
| `bun test --isolate ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts` | 28 pass / 0 fail | `check outcome-regressions: 0 check-outcome-regressions-1793714126775-3671901.log` |
| `bun run hooks:typecheck` | exit 0 | `check typecheck: 0 check-typecheck-1793714132280-3675801.log` |
| `bunx biome lint` (touched files) | exit 0 | `check lint-file: 0 check-lint-file-1793714134489-3678862.log` |
| `akrogon verify` (configured `checks.cheap` on fresh checkout) | **green** on a6afdb2771 | receipt |

Criterion → proof mapping:

- **C1** (retained carry through `unitStatus`/`unfinishedUnits`/`sync`): `kept complete units read complete…` — seven-unit transition; only `keep1` carries; sync prints `1 complete\n5 pending` post-publish.
- **C2** (predecessor never satisfies successor): `a retired unit re-added…stays pending` (gen1→gen2→gen3 re-add verbatim, `gen3Id ≠ gen1Id`); `requestIdFor hashes inventory_generation only when the field is present`; `a manifest without inventory_generation keeps its request id…` (same-id no-op).
- **C3** (interruption determinism, never deletes): `rerunning the transfer…reproduces identical successor records` — byte-identical store on rerun, predecessor records intact post-publish.

## Notes / limitations

- `test-workers-matrix` suite reported failing in an earlier `akrogon log` read belonged to a different leaf's context — the actual stored logs for this leaf are green (28/28). No unexplained reds exist on this head.
- AREA.md line 21 reviewed for doc drift: it describes consumers of the evaluator, stays accurate after the additive export.
- `transferInventory` is export-only; the reconcile caller is the sibling leaf (design exclusion).

Last operation: `akrogon verify` green on a6afdb2771; report written.

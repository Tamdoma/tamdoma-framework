# Plan: unit-outcome-transfer

Source: `brief.md`, `design.md`, `issues/chart/content-unit-change/forks/outcome-transfer.md` (Taken + Corrections), live `unit-outcomes.ts`.

## Decisions

- **D1 — generation in the request hash.** `requestIdFor` adds `inventory_generation` to the hashed tuple only when the manifest carries the field (`...(manifest.inventory_generation !== undefined ? { inventory_generation: manifest.inventory_generation } : {})`). A manifest without it hashes exactly as today, so every existing request id is unchanged; each transition bumps the field so a retire-then-re-add never revisits a live predecessor id.
- **D2 — one export, paths in.** `transferInventory(manifestPath: string, successorPath: string, rewriteUnits: ReadonlySet<string>): { request_id: string; carried: string[] }`. The predecessor is the manifest file at `manifestPath` (missing file throws — transfer before publish is the contract); the successor manifest is parsed from `successorPath`. `requestManifestFor` applies to both sides uniformly, so a `request_manifest_path` delegate hashes its sidecar on both ends. Answers "Open for the plan": paths in, `{ request_id, carried }` out, eligibility computed pure-in-memory inside one locked write.
- **D3 — carry predicate.** A predecessor unit record carries iff, evaluated inside the lock: the predecessor request id is live in `liveRequestIds(store)`, the record's `disposition === 'complete'` and `revisionsMatch(record, predIndex.get(unitId))` (artifact bytes + input revision against the predecessor manifest index built from `predRequest.manifest_path`, the same index `readOutcomes` uses), the successor manifest entry minus `status` canonical-JSON-equals the predecessor entry minus `status` (`sortKeys(asJson(...))` stringify; a shared `unitMinusStatus` helper owns the strip for both `requestIdFor` and this comparison), and `!rewriteUnits.has(unitId)`. One rule covers every entry-field change — output path, spec path, input lists.
- **D4 — carried record shape.** Deep copy of the stored record minus the computed `current`/`revisions_current` fields, `request_id` rewritten to the successor id, `carried_from` set to the predecessor request id on the record (`StoredUnitOutcome` gains `carried_from?: string`). `attempts[]`, `attempt_id`, `log_fingerprint`, `artifact_revision`, `input_revision`, `evidence` carry verbatim. The successor `RequestRecord` keeps the predecessor's `phase` and `manifest_path` verbatim (same-path contract). Fill-missing merge: a unit already present in the successor request keeps its record; records are never deleted. The successor request is created only when at least one record carries.
- **D5 — same-id and empty no-ops.** `predId === succId` (e.g. no `inventory_generation`, unchanged manifest) returns `{ request_id: succId, carried: [] }` without a store write; no predecessor request in the store likewise returns empty.
- **D6 — shared lock.** `evaluateAttempt`'s `dlopen`/`flock`/`closeSync` block is extracted to `withOutcomeLock<T>(manifestDir, fn)`; `evaluateAttempt` and `transferInventory` both run through it, and the transfer persists through the existing `writeStoreAtomic` tmp+rename. An interrupted transfer leaves either the old or the new store; the transfer addresses only `store.requests[succId]`, so the predecessor request can never be mutated by it.
- **D7 — tests live in one file.** `.claude/hooks/tests/unit-outcome-transfer.test.ts`, scratch-repo spawn pattern from `unit-outcome-consumers.test.ts` for the real `batch-lane.ts sync` invocation, in-process seeding through `evaluateAttempt`. Committed ahead of product code at `0065c0f7c`.

## Read first

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `requestIdFor` (:134), `liveRequestIds`, `revisionsMatch`, `manifestUnitIndex`, `requestManifestFor`, `evaluateAttempt` flock block (:581-end), `recordOutcomes` merge/idempotency, `readOutcomes`, `unfinishedUnits`, `unitStatus`, `writeStoreAtomic`.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `sync` (:626) reads status only from `unitStatus`.
- `.claude/hooks/tests/unit-outcome-consumers.test.ts` — `createScratchRepo`, spawned `run()`, `seedAttempt`, `writeFactsLog`, `statusByUnit`.
- `.claude/hooks/tests/unit-outcomes.test.ts` — fixture style; `MAIN_ID` output-dir pin proves request-id stability.
- `.claude/hooks/tests/harness/scratch-repo.ts` — spawned-CLI repo-root resolution.
- `learnings/history/2026-10-18-outcome-store-attempt-idempotent.md` — store idempotent per attempt_id, never deletes.

## Interface

```ts
export function transferInventory(
  manifestPath: string,
  successorPath: string,
  rewriteUnits: ReadonlySet<string>,
): { request_id: string; carried: string[] };
```

`StoredUnitOutcome` gains `carried_from?: string`.

## Waves

Serial-solo: one unit, no workers.

- **U1** — owns `.claude/skills/_shared/scripts/unit-outcomes.ts` (D1 hash term, D2 export, D3 predicate, D4 copy, D5 no-ops, D6 lock extraction) and `.claude/hooks/tests/unit-outcome-transfer.test.ts` (already committed red). Shared test resource: none beyond per-test scratch repos.

## Doc checklist

No agent or human doc affected. `.claude/skills/AREA.md` line 21 describes consumers of the evaluator, not its exports; it stays accurate after the additive export (verified against the wording 2026-11-03).

## Acceptance criteria and verification

### Criterion 1 — carry only unchanged retained units outside the rewrite set

Accepted result (brief 1): after a transition retiring two units and adding one, every retained unit outside the rewrite set with unchanged entry/spec/artifacts reads complete through `unitStatus`, `unfinishedUnits` and `batch-lane.ts sync` on the published successor; the added unit, every rewrite-set unit and any unit whose entry, spec path, inputs or artifact bytes changed reads pending.

- Boundary: `.claude/hooks/tests/unit-outcome-transfer.test.ts`, test `kept complete units read complete…` — seeds seven complete records via `evaluateAttempt`, runs `transferInventory`, publishes by file copy, asserts `unitStatus`/`unfinishedUnits`, then spawns the real `bun batch-lane.ts sync` and asserts `1 complete\n5 pending` plus per-unit status lines.
- Before → after: gen-1 manifest with seven `done` records → gen-2 published, successor request holds the `keep1` record (`carried_from` = predecessor id, `attempts` verbatim) and every other unit reads pending.
- Failure caught: carry predicate admitting rewrite-set/added/changed/retired units; record copy corrupting attempt history or revisions; successor request non-live after publish; sync sourcing status anywhere but the store.
- Checked conditions:
  - "outside the rewrite set" → D3: `keep2` has an equal entry and a live complete record yet stays pending (case).
  - "entry (including only output path) changed" → D3: `chgpath` differs only in `path` → pending (case).
  - "spec path/inputs changed" → D3 via `revisionsMatch` and entry equality: `specchg` spec bytes changed post-attempt → not current → pending (case).
  - "artifact bytes changed" → D3 via `revisionsMatch` artifact rehash: `artchg` → pending (case).
  - "reads complete through all three readers" → D2/D4: `unitStatus`, `unfinishedUnits`, spawned sync counts and rewritten status lines (case).
- Command: `akrogon run-check --name transfer-tests -- bun test --isolate ./.claude/hooks/tests/unit-outcome-transfer.test.ts` (runner exists; the file is new in the test commit).
- Red at planning: `TypeError: transferInventory is not a function` and `requestIdFor` ignoring `inventory_generation` — `check plan-tests-red2: 1 implementation/check-plan-tests-red2-1793713931487-3637205.log`.
- Size: seconds. Rerun trigger: any edit to `unit-outcomes.ts` or the test file.

### Criterion 2 — predecessor proof never satisfies the successor

Accepted result (brief 2): after publish the predecessor request is not live; retiring then re-adding a unit with an identical entry and unchanged bytes leaves it pending; a manifest without `inventory_generation` keeps its current request id and outcomes.

- Boundary: same file — `a retired unit re-added…stays pending` (gen1 complete → gen2 retires u1 → gen3 re-adds identically; asserts `gen3Id ≠ gen1Id`, `u1` pending, `u1` absent from the gen-3 request, `u2.carried_from` = gen-2 id), `requestIdFor hashes inventory_generation only when the field is present`, `a manifest without inventory_generation keeps its request id…` (same-id no-op transfer).
- Before → after: u1 complete at gen 1 → retired at gen 2 → re-added verbatim at gen 3 → still pending.
- Failure caught: missing generation term lets the gen-3 manifest hash back to the live gen-1 request id and resurrect the retired record; same-id transfer carving records onto itself.
- Checked conditions:
  - "predecessor not live after publish" → D4/`liveRequestIds`: post-publish `store.requests[predId].units.keep1.current === false` (case in criterion-1 test tail).
  - "re-added identical unit stays pending" → D1: three-generation re-add case (case).
  - "no-field manifest keeps id and outcomes" → D1 + D5: literal byte-equal manifest hashes to the same id, `transferInventory` returns `carried: []`, store untouched (case).
- Command: same `transfer-tests` run-check.
- Red at planning: same log — `expect(requestIdFor({...base, inventory_generation: 1})).not.toBe(id)` fails because the field is not hashed.
- Size: seconds. Rerun trigger: any edit to `requestIdFor` or the transfer.

### Criterion 3 — interruption and rerun determinism; records never deleted

Accepted result (brief 3): a transfer interrupted before publication leaves the predecessor's outcomes reading as before; rerunning gives the same successor records; records are never deleted.

- Boundary: same file — `rerunning the transfer before publication reproduces identical successor records…`: two consecutive `transferInventory` calls leave the store file byte-identical and return equal results; pre-publish predecessor records read `current === true`; post-publish both requests persist with retired records intact.
- Before → after: transfer run, no publish → predecessor request untouched and live → rerun → identical bytes → publish → predecessor records kept as history.
- Failure caught: the transfer writing into the predecessor request; a non-idempotent merge duplicating or mutating records; records dropped during carry.
- Checked conditions:
  - "predecessor reads as before" → D6: the transfer only addresses `store.requests[succId]`; there is no write path to the predecessor request — traced reason, plus the test asserts `current === true` and equal store bytes across the rerun (case).
  - "rerun same records" → D3/D4: the predicate is a pure function of store + disk bytes and fill-missing merge cannot alter an existing record; the test asserts byte-identical store file and equal return value (case).
  - "interrupted leaves predecessor as before" → D6: `writeStoreAtomic` tmp+rename under flock means any interruption leaves either old or new store file — traced mechanism; the pre-publish state assertions in this test and the criterion-1 test cover the observable (case).
  - "never deleted" → D4 fill-missing + store append-only: `retire1`'s record remains `complete` in the predecessor request after publish (case).
- Command: same `transfer-tests` run-check.
- Red at planning: same log — `transferInventory` missing.
- Size: seconds. Rerun trigger: any edit to the merge or lock path.

## Supporting verification (regression, same run file set)

- `bun test --isolate ./.claude/hooks/tests/unit-outcomes.test.ts` — `MAIN_ID` pin and consumer readers prove D1 did not change no-field hashing.
- `bun test --isolate ./.claude/hooks/tests/unit-outcome-consumers.test.ts` — `unitStatus`/`unfinishedUnits` consumers (`create`, `sync`, `completeDispatch`) unchanged.
- `bun run hooks:typecheck` — D6 extraction and the new export typecheck: `unit-outcomes.ts` enters `tsconfig.hooks.json` transitively through `advance-phase.ts`'s import (`tests/` files are excluded from that project by design).

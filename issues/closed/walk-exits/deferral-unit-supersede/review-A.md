# Review A — deferral-unit-supersede (check.review, initial, blind)

## Scope

- Base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`
- Reviewed head: `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b`
- Diff: 4 files, +343/-17 — `advance-phase.ts`, `hook-state-checkpoint.ts`, `phase-advance-replays.test.ts` (+253), `phase-advance-decisions.test.ts` (fixture correction)

## Verification evidence

- `akrogon verify` receipt green on the reviewed head: `implementation/check-setup-1796295624632-633768.log`, `implementation/check-cheap-1796295645059-633768.log` (both exit 0).
- The repo's configured `checks` are `setup` + `cheap` only, and cheap does not include the hook replay/decisions lanes. The leaf's behavior proof therefore rests on the focused runs, which the report records: criteria proof 8/8 green (`check-deferral-criteria-proof-1796295115363-446704.log`), replays full file 64/64, decisions file 140/140 after the fixture correction, close/outcome suites 99/99.
- Proof timing: the criterion tests in `phase-advance-replays.test.ts` were never edited after their green run; the only post-proof test edit was the `phase-advance-decisions.test.ts` fixture correction, and that file was rerun green after it (`check-decisions-rerun-1796295374671-591650.log`). The timing rule is met.
- Red-first evidence present and consistent: natural reds for C1/C2/C4, base greens plus per-shape violating reds for C3a–e, sweep discrimination red for C4. No planned test skipped or filtered.

## Judgment against plan, design and brief

- D1 predicate extraction is verbatim from the replacement arm; `unitsProvenComplete` delegates. The added `units.length > 0` guard cannot change existing behavior: both pre-existing call sites (`recordExcusedByProof`, `supersededWindows`) already return/continue on empty units before calling.
- D2 excusal matches the design exactly: same cutoff semantics as the record path (strict `opened_at` ordering, so a deferral — whose `opened_at` is copied from its own dispatch at completion, confirmed in `skill-completion.ts:489` — can never self-prove), same blueprint filtering, proof units from the deferral's own handoff, negative shapes all preserved (no `opened_at`, no units, no manifest path, missing handoff file).
- D3 threading matches: optional fourth parameter, `decide` pre-scans once, default rebuilds per deferral for the three-argument hook-infrastructure test callers. The scan happens after `reconcileDeniedDispatchesInState`, so it reads the state the close persists.
- D4 sweep matches the confirmed open question: opt-in, only `advance-phase.ts` passes it. Sweep attribution is strictly narrower than the refusal gate (refusal keys on phase name alone, sweep requires blueprint identity), and deferrals for in-scope skipped phases cannot exist (a deferral is written at its dispatch's completion, which only a close can follow), so nothing unproven can ever be swept. `signalOriginRetired`-invisible deferrals being swept is consistent with the existing rewind/entry prunes. Null/unparseable handoffs are never attributed, matching the entry sweep. Final-phase deferrals keep the pre-existing behavior (entry sweep on re-entry), which the criterion explicitly scopes out ("non-final phase").
- Criterion coverage: each of the four brief criteria has a real-boundary test driving the actual hook lifecycle (admission, fork transcript, stop, advance CLI). C4's next-walk discrimination is genuine: walk-1's proof records are swept, so an unswept deferral would refuse walk-2. The foreign/retained-phase keep assertions pin the sweep's scope.
- Fixture correction in `phase-advance-decisions.test.ts` judged sound: the old fixture seeded a deferral excusable under the brief's own criterion-1 semantics (a state unreachable in production, since deferral `opened_at` is copied from the deferring dispatch and strict ordering excludes self-proof); the correction uses the production shape and keeps both assertions. The `Test-Change` trailer cites brief criterion 3.
- Docs: no page in the repository names deferral close semantics (grep over skills, workflow, hooks docs; AREA.md files untouched by the diff). No documented behavior changed.

## Findings

### Fixes

None.

### Nits

- N1: `deferralKeysFor` in `phase-advance-replays.test.ts` carries a dead ternary — both branches are `path.join(TEMP_ROOT, entry.handoff_path)`. Test-only cosmetic dead code with zero behavioral effect; deferred because editing it now would churn the leaf for no correctness gain, and it would become a Fix only if a future edit makes one branch diverge or copies the pattern into product code.

## Verdict

`nits`

## Lessons

No reusable lesson recorded: the one defect pattern encountered (the malformed pre-existing fixture) is narrow test-authoring noise already covered by the fixture-correction citation, not a mechanism likely to recur.

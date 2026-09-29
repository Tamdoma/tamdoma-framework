# Review B: update-discard (check.review)

Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`. Reviewed head: `014638860`. Blind review; peer review not read. No AREA.md in the diff. `debate: no`, so no debate artifacts expected.

## Verdict: nits

No Fix. All plan decisions D1-D12 and notes N1-N6 are implemented as written, all design exclusions hold, and every brief criterion 8 bullet has at least one real-subprocess test with no mocks of the unit under test.

## Verification evidence

- Reran on the committed head: `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1895/0.
- Report evidence accepted for the rest: new suite 44/0, blueprint 27/27 (legacy paths pinned), `hooks:typecheck` and `skills:typecheck` clean, `skills:scan` 87 compliant including the new skill.
- Read all three scripts in full plus every test name and the six highest-risk bodies (refusal phases, peer identity, live/stale inputs, envelope approve-throws, crash reruns, deploy chain). `boundRun` pins review-prep at index 8, matching the brief's exact case.
- Read every changed doc against the code: discard/approve/reject SKILL.md claims, help list, runbook rows, header nav, reference-index count (88 verified by file count), pins test (88/72). All true.
- Branch hygiene: no `issues/` files on the branch; no other doc enumerates these commands; no `as unknown` casts (two `as never` noted below as N3).
- `framework:verify:core` stays red on three failures B reproduced on a clean base (biome errors, cf-workers-deploy astro build, vocabulary enums); our files add 0 lint errors. Per the red-baseline lesson this reads as no-new-failures, which holds.

## Findings

- N1 (Nit): duplicate site ids in one reject call error mid-run. The second `discardUpdate` throws `NO_OPEN_UPDATE` after the first discard lands; a same-args rerun completes cleanly. Deduping the named ids would turn an operator typo into clean completion. Safe and self-healing today, so advisory only.
- N2 (Nit): `UPDATE_BASELINE_MISMATCH` also fires when the revision matches but the dist hash drifted, which is stricter than brief criterion 1's letter (revision only). Same revision implies same dist via `publishSnapshot`, so this is unreachable on legitimate states and fails safe. Consider a code comment naming why the dist half exists.
- N3 (Nit): two test helpers (`cycleOf`, `intentOf`) type the untyped `update_cycles` ledger field via `as never` plus local shapes instead of importing `UpdateCycle`/`GateIntent`. Runtime assertions still fail loudly on drift, so this cannot hide a regression; imported types would just make it compile-time.

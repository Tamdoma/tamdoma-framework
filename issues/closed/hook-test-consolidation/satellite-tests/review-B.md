# Review B: satellite-tests

Base: 28912c0b5667bacf608c9508f457f84ac468c775 — Reviewed head: ba9cf21a7

## Scope checked

Diff: 4 renames + 1 new file + `checksums.json` under `.claude/hooks/tests/`; no `AREA.md` or doc files in the diff, so no area-path check applies. No debate artifacts (`debate: no`) — expected.

## Findings

### Nit 1 — criterion 5 letter vs `harness/temp-project-root` imports

Done-criterion 5 reads "imports anything from `harness/` other than `resetHookState` and the preload"; all 5 owner files import `createTempProjectRoot` from `harness/temp-project-root`. Plan D7 disclosed this reading: the prune leaf's locked design keeps `temp-project-root.ts` as a sanctioned helper (23 existing test files import it), so the criterion targets the deleted `test-harness`/`asserts` API. A literal reading would require inlining ~50 lines of env/mkdtemp/cleanup logic per file — a maintainability regression, not a fix. Recorded so the operator sees the letter/intent gap; not a defect.

### Notes (not findings)

- `resolve-gate.test.ts` covers two same-named modules (approve + reject `resolve-gate.ts`) — plan D3, recorded in leaf-log.md.
- `rules/checkpoint-gate.ts` has no dedicated `<module>.test.ts`; its 2 cases ride in `resolve-gate.test.ts` — plan D5. `checkpoint-gate.test.ts` exists (sibling input), so criterion 1's letter holds.
- `satellite-ledger.ts`/`paths.ts`/`hook-state.ts` are fixture plumbing with no owner file — plan D6's "module under test" reading; the strict reading would require owner files for every transitive import suite-wide, which is incoherent.
- The brief's "7 satellite test files" was stale (3 folded by the prune leaf); plan D1 corrected to 4 inputs, 22 cases.

## Verification evidence

- Case movement verified verbatim: old↔new diff of `orchestrator-wrapper` shows only the 2 ownership cases + fixture removed (85 deleted lines, all accounted for in `shared-promotion.test.ts`); the 3 pure renames differ only in temp-dir prefix.
- `bun run hooks:selftest` → 1469 pass, 0 fail, 113 files.
- `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, scans, image-prop-wiring).
- `AKROGON_BASE=28912c0b… bun run hooks:parity` → 35 pass; `bun run contracts:verify` → `contracts: ok`.
- Greps: zero `satellite-*` input names remain; zero `process.exit`/`process.chdir`/`test-harness`/`asserts` in edited files; `checksums.json` regenerated with the 5 new entries and 4 removed.
- Mapping recorded verbatim in `implementation/leaf-log.md` with per-file counts (criterion 2).

## Verdict

**nits** — one Nit (criterion-5 letter/intent gap, plan-disclosed). All done-criteria met; no Fix.

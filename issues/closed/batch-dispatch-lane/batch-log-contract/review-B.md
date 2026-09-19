# Review B: batch-log-contract

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811
Reviewed head: 4b6d954bcd1059043d73d1c7ad0a9afaebf1bdbb (`batch-log-contract` branch, single commit)

## Scope checked

Full diff vs base: 18 files, +873/-68. Plan decisions D1-D8, implementation notes N1-N6, design exclusions, and the five done-criteria. No AREA.md files in the diff; the two adjacent index lines (`.claude/skills/AREA.md:18`, `.claude/hooks/AREA.md`) remain accurate. `parallel.md` already documented the dated log shape, now consistent.

## Criteria verification

- C1 (generators): `batch-scripts.test.ts` covers normalization (both generators), invalid log dir exit-1-before-write, colliding normalized ids naming both, duplicate batch ids naming both, last-batch failure leaving no earlier file, and review_only/missing-path selection. All pass.
- C2 (lane): `expectLaneValid` asserts `specPathFamily === 'logs'` + `decideSpecPath.allowed` on emitted `outputs.log_path`. Passes.
- C3 (skills/fixtures): three SKILL.md files carry the template frontmatter fields and result/status semantics; three fixtures pass `readCoversLogFrontmatter` bounded reads; complete fixture blocked by the DONE collision check (exit 2, `log-collision`). Passes.
- C4 (ack mechanism): covering read records sha256; offset/short/unreadable record nothing; identical-bytes completion registers nothing; changed bytes register; completion-before-read registers and later covering read clears; single `mutateHookStateStrict` proven by `.tmp` write count; ack never blocks (exit 0 throughout). Passes.
- C5 (checks): selftest 1520/0, parity 17/0, contracts ok, typecheck clean — all rerun after the checksums regeneration, which was the last hook-tree write.

## Findings

### Nits

- N1: `setPendingLogReadUnlessAcknowledged` (hook-state-tracking.ts:404-425) duplicates the pending-entry object literal from `setPendingLogRead` (378-392). If `PendingLogReadState` gains a field, both sites must change; a shared builder would prevent drift. Same file, ~40 lines apart — minor.
- N2: `posttool-read.ts` header comment (lines 4-11) still describes only the pending-clear flow; the new acknowledgment responsibility is undocumented in the file doc.
- N3: the `catch` around `recordReadAcknowledgment` in `posttool-read.ts:87-91` is fully silent. A WARN emit would aid debugging a lost acknowledgment (e.g., state-lock failure) without blocking; currently invisible.

### Observations (not findings)

- The collision test uses `batch_id: 1` vs `batch_id: "1"` — same normalized id rather than differently-spelled prefixes per R4's wording, but the criterion text ("two ids that normalize to the same basename") is satisfied and the overwrite hazard is real.
- `read_acknowledgments` unbounded growth is the plan's recorded open limitation, by design.
- `preserveStrictOwnedState` does not list `read_acknowledgments`, matching the existing convention for `pending_log_reads`; `writeHookState` has no production callers.
- Checksums regen picked up a stale missing `browser-policy.ts` entry — correct repair of registry drift.

## Verdict

`nits` — no wrong behavior, broken contract, or blocking defect found; all five done-criteria verified green.

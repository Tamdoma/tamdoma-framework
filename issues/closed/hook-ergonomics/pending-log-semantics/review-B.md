# Review B — pending-log-semantics

Base: `98560a552554c4b1e9525dedce96a326aa27b787` (AKROGON_BASE)
Reviewed head: `8c30fb1a3` (code at `7404fae0`; later commits add/remove only `issues/` artifacts, net-zero on the branch)

## Verdict: nits

## Done-criteria check

1. **Killed fork clears window + pending entry; in-flight exempt** — `posttool-skill.ts` closes the declared-output window on every terminal return and clears pending entries for both candidate log paths when no log exists; `reconcilePendingLogReads` deletes dead entries (missing log, no live window) and exempts in-flight ones (missing log, live window). Covered by `posttool-skill.test.ts` (killed/async/normal) and `hook-state.test.ts` reconcile describe.
2. **Clear only on frontmatter-covering read; template carries `result` block** — `posttool-read.ts` gates `clearPendingLogRead` on offset/limit coverage of the frontmatter end line; template frontmatter parses and carries `result`/`written`/`failed`/`warnings`. Covered by `posttool-read.test.ts` coverage matrix + template assertion.
3. **`pretool-skill` rejects DONE-log collision** — inline check before dir creation, `result` ∈ {done,partial} or `status` ∈ {success,partial}, exit 2 with `log-collision`. Covered by 3 new tests in `pretool-skill.test.ts` including the no-dir-creation assertion.
4. **Tests under per-module owners; hooks:verify passes** — new owners `pending-log-read`, `posttool-read`, `posttool-skill`; extended `hook-state`, `pretool-skill`. `bun run hooks:verify`: 1481 pass / 0 fail (typecheck, selftest, parity 36/36, contracts, scans).

## Checks run

- `bun run hooks:verify` — 1481 pass, 0 fail (run by B after final worker; output confirmed).
- Diff inspection of all 16 changed files; no `AREA.md` in the diff, so no area-path check applies.
- Tests are real: spawned hooks against temp roots, in-process rule invocation, no mocks of the unit under test, no prose-wording assertions beyond fixed emit codes.

## Findings

### Nits

- **N1 — HALT-without-log is treated as killed.** A terminal return with `HALT:` output but no log file now skips `recordSkillHalt`, so `pending_halt` is not set. The orchestrator still sees the HALT text and can re-dispatch immediately — arguably better than wedging — but it is a behavior change beyond the brief's letter. `invoke-contract.md` covers it under "skipping gates and progression" loosely.
- **N2 — In-flight entries accrue `tool_calls_since`.** A long fork's log landing mid-flow can block at the next spawn with no warn grace (plan R2, accepted; the shared counter lives in sibling-owned `hook-state-core.ts`).
- **N3 — `readCoversLogFrontmatter` reads the file before the `offset > 1` early-out.** One wasted read on a path that can never clear; trivial.
- **N4 — `status`/`result` duplication in log frontmatter** is forced by sibling-owned `validate-phase-sequence.ts` (plan R3); flagged for the record.

### Non-findings checked

- Window close before verification gates/promotion is safe: hook-internal fs writes bypass the declared-output window (it gates Write/Edit tool calls only).
- `reconcilePendingLogReads` handles all stored path shapes (`/.spec/`, `.spec/`, absolute) via `resolveRepoPathField` + `normalizeRepoRelative`.
- `pretool-agent-baseline.json` fixture correctly seeds its log on disk; the `previous-task.log` rename was unnecessary (tripwire matches capital-T `Task`) but harmless.
- Async-receipt branch mirrors the `posttool-agent` predicate; harmless dead code if the Skill tool never emits async receipts.

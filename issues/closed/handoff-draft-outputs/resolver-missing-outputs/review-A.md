# Review A: resolver-missing-outputs

Base: `7025ba6787cbb129d131ebc6fe745ae3f29ca93a`
Head: `6a39d4174fd750c65bfc53edeadb29ccd088b113`
Verdict: `nits`

Blind review. No peer contact. Debate off so no positions to reread.

## What was checked

- Diff (8 files): shared function + validator refactor, resolver block, source literal, 16-row table + preserve + status tests, 20 fixture repairs, 2 doc edits, 5 surgical checksums.
- Plan D1-D13, acceptance C1-C10, design exclusions, report claims, live CLI and tests.
- Unchanged doc pages `handoff-schema.md:228-235` and `invoke-contract.md:89-93` already state this leaf's rule; anti-pattern line 88 stays consistent. No other documented behavior changed.
- No `AREA.md` in the diff, so no area-pointer listing applies.

## Verification evidence

- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` → 87 pass 0 fail (rerun by reviewer).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 293 pass 0 fail, file untouched by diff (C1).
- `bun run hooks:typecheck` → exit 0 (rerun).
- `grep getRequiredOutputKeys` in test file → absent; only resolver import + validator def/use exist (D8 independence).
- Checksum spot check via `generateChecksum` → MATCH on resolver and contracts; diff shows exactly 5 entries, no `_generated` bump.
- Live CLI no-overlay → `MISSING` with both keys `handoff_contract`, 2 `provide_output` steps, 0 verification actions (C8).
- Live CLI with full overlay → `RESOLVED`, 0 missing, 0 steps (C8).
- Report's pasted full suite (`hooks:verify` 1995 pass, 1m32s) and replay tests (48 pass) accepted without rerun; targeted reruns above confirm the touched surfaces.

Decisions hold: D1 ordered shared rule with unknown-skill-as-artifact; D2 falsy absent; D3 identical messages with batch call unchanged (artifact+batch still double-emits); D4 block after overlay throw, inputs-first; D5/D6 shapes with no extra keys and exact message; D7 no precedence code; D9 verbatim round-trip with no resolver-authored values (missing assertion proves absence); D10 MISSING then AMBIGUOUS-with-both; D11 fixtures only add outputs; D12 note + example exact; D13 surgical last write. All design exclusions respected: no acceptance, message, path-security, derivation, fs, blueprint-field, or extra-doc changes.

## Fixes

None.

## Nits

N1: parity test asserts validator output errors by presence only on non-empty rows, not absence of extras. Repro: a validator that wrongly added `deliverable_dir` error on the log both-empty row would still pass (test checks log present, ignores extras). Deferred because the 293 existing validator tests pin acceptance, the resolver side asserts exact equality, and no extra fires today. Promotes with a validator change that adds an extra output error while keeping expected ones.

N2: dead test branch for the impossible log-non-batch-dir case asserts `DIR_MESSAGE`, which the validator never emits for log skills (non-log message gated by `!logOnly`, batch gated by items). Repro: unreachable with current rows since log+dir-expected implies batch; a hypothetical row triggering it would fail on resolver exact-equality first. Deferred as dead test code with no failure today. Promotes if that branch ever executes.

## Lesson

None found here.

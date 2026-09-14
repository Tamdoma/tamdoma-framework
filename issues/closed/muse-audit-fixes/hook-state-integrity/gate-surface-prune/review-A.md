# Review A: gate-surface-prune

Base: `e29d584ffbb395ad83ed6921bfbd87a60024363c`
Reviewed head: `6850b298d` (`gate-surface-prune: delete seven test-only gate helpers, unify getTiming`)
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected or present.

## Findings

### Nits

- N1: `gates.test.ts` imports `type Gate` from `../infrastructure/gates`, but `Gate` is not re-exported there; it lives in `../types`. Harmless today: Bun erases type imports at runtime and `tsconfig.hooks.json` excludes `**/tests/**` from `tsc`, so `hooks:typecheck` stays clean. If tests ever enter the typecheck scope this becomes a compile error. Plan D3/brief section 4 specified this exact import, so the implementer followed the plan; a one-line fix is `import type { Gate } from '../types'`.

### Fixes

None.

## Verification evidence

- Criterion 1 (no callers of deleted helpers): `grep -rn 'createGate\|consumeGate\|clearGate\|updateGateStatus\|getRemainingTTL\|isGateExpired\|toLegacyFormat' .claude/ integrations/ shared/ package.json` → exit 1, no matches.
- Criterion 2 (hook-state-gates): `grep -n 'getTiming\|TIMING_DEFAULTS'` → only `gates.getTiming` calls at :15 and :71; no local `getTiming`, no `TIMING_DEFAULTS` import. `hook-state.ts` still re-exports both TTL constants (:46, :50).
- Criterion 3 (tests): `bun test ./.claude/hooks/tests/gates.test.ts` → 7 pass, 0 fail. Covers `isGateActive` active/expired/consumed/null/pending, `fromLegacyFormat` null, TTL values 1800000/300000.
- Criterion 4 (lock): no suite renamed; file still uses `bun:test`; `bun run hooks:selftest` → 1338 pass, 1 fail — the single failure is `write-lane-reachability.test.ts` spawned-Bash-hook test timing out at 5000ms under full-suite load; it passes in isolation (4597ms). Unrelated to this diff (touches no gate code); flaky timing, not a defect.
- Criterion 5 (blocking checks): `bun run hooks:parity` → 13 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio skills, unrelated).
- Criterion 6 (checksums): ran `bun .claude/hooks/scripts/generate-checksums.ts`; only `_generated` timestamp differs from committed bytes — all 202 file checksums match. Restored file; worktree clean.
- Diff scope: only `gates.ts`, `hook-state-gates.ts`, `gates.test.ts`, `checksums.json` touched; matches plan checklist exactly. No AREA.md files in diff.
- `bun run hooks:typecheck` → clean.

## Verdict

`nits` — implementation matches plan D1–D4 and all done-criteria verified. N1 is a latent type-import wart the plan itself specified; not blocking.

## Merge pass (slot A)

- Lesson recorded for N1: `learnings/LESSONS.md` line + `learnings/history/2026-09-14-test-type-import-unverified-export.md`, committed on the leaf branch.
- Rebase onto `origin/main` (`0d213d631`, sibling `state-core-trims` merged): conflict only in generated `checksums.json`; resolved by taking the base file, then regenerating per D4 and folding into the gate commit via fixup+autosquash. New heads: `9d430c5dc` (gate prune), `5b3e0df22` (lesson).
- Post-rebase checks (`AKROGON_BASE=0d213d6311610e380aa54142e96f39080f03858a`): `hooks:parity` 13 pass / 0 fail; `contracts:verify` ok (pre-existing warnings only); `test`/`test_changed` pass; `hooks:selftest` 1339 pass / 0 fail — the earlier write-lane-reachability timeout did not recur.

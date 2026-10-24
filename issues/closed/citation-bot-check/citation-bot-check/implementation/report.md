# Implementation report: citation-bot-check

## Changed files and reasons

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — appended `'checking your browser'` to `BOT_CHECK_TOKENS` (D1/D3); matching, order and contracts unchanged. Commit `ca36030a` (worker U1), cherry-picked.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — step 7 rewritten (D2): keeps probe instruction + `PROBE_TRANSPORT_FAILED` drop, drops copied token lists and worker title classification, names `POOLS_SOURCE_REJECTED` with drop-or-replace-in-observations + rerun recovery. Commit `830e7cf8` (worker U2), cherry-picked.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — planning-phase commit `90ea9583d` (rebased `25b4e95de`): two probe-gated cases + one step-7 doc case, committed red before product code.

## Base and head

- Base at plan: `97750ad1`; refresh rebased the leaf to `da7b10fd` (AKROGON_BASE, no drift after second fetch). Test commit replayed as `25b4e95de`.
- Committed head: `33474bf38` = test commit + `ca36030a` + `830e7cf8` cherry-picks.

## check.fix repair (2026-10-20, review-B F1 handed to A)

F1: the planned step-7 prose test copied every rejection token (a third copy of the deleted list) and judged wording; removed it and corrected C4's proof.

- Before commit: `33474bf38`; after: `39e25723b` — `test(build-pools): replace step-7 token-list prose check with fixed-reference print` with `Test-Change` trailer.
- `plan.md` corrected: D5 and C4 now record semantic inspection of the printed step, asserting only fixed references.
- Proof-command correction record (plan-issue plan.synthesis rule):
  - Old command: `akrogon run-check --name 'step7-doc' -- bun test -t 'step 7' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`.
  - New command: `akrogon run-check --name 'step7-text' -- bun test -t 'step 7' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — same runner, same file; the case now prints step 7 verbatim and asserts only `POOLS_SOURCE_REJECTED`, `probe-source.ts`, non-empty extraction; the criterion-4 judgment consumes the printed text.
  - Reason: review-B F1 — the old case token-matched prose and kept a third handwritten copy of the list.
  - Equivalence-guard evidence: deliberate break — `git checkout da7b10fd -- search-pools-citations.md` restored the pre-leaf step, `check step7-break: 0` (`implementation/check-step7-break-1792449612092-3017440.log`) printed the old text, and the semantic inspection fails it (token list + worker-side classification present, drop-or-replace recovery absent). Pass evidence: `check step7-text: 0` (`implementation/check-step7-text-1792449605678-3011684.log`) printed the current step; judged against criterion 4: probe instruction kept, `PROBE_TRANSPORT_FAILED` kept, no token lists, no worker title classification, `POOLS_SOURCE_REJECTED` named with drop-or-replace + rebuild — criterion satisfied.
- Post-repair proofs on `39e25723b`: `check probe-rejection: 0` (`-3023044`), `check build-pools-file: 0` 32/32 (`-3023233`), `akrogon verify` green (`check-cheap-1792449655782-3023454.log`, `verify leaf 39e25723bc9f6771e385e96fb48368afda75a6e8: green`).

## Commands run and results

- `akrogon run-check --name 'probe-rejection' -- bun test -t 'reCAPTCHA' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` → `check probe-rejection: 0`, `implementation/check-probe-rejection-1792449455743-2895895.log` on `33474bf38` — C1: 2xx `Checking Your Browser - reCAPTCHA` exits 1, `POOLS_SOURCE_REJECTED` names url with `-> bot-check:checking your browser`, zero writes. C2: `Browser compatibility guide | reCAPTCHA` builds, fetched title lands in `citations.json`.
- `akrogon run-check --name 'step7-doc' -- bun test -t 'step 7' ...` → `check step7-doc: 0`, `implementation/check-step7-doc-1792449455725-2895897.log` on `33474bf38` — C4: step 7 names `POOLS_SOURCE_REJECTED`, keeps probe + `PROBE_TRANSPORT_FAILED`, carries zero token strings.
- `akrogon run-check --name 'build-pools-file' -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` → `check build-pools-file: 0`, `implementation/check-build-pools-file-1792449449532-2893490.log`, 32/32 green on `33474bf38` — C3: all existing rejections unchanged.
- `akrogon verify` → `verify leaf 33474bf3853ded0f92f90e4dbaadba7e4dcbf0d4: green`; cheap receipt `implementation/check-cheap-1792449485839-2897045.log`.
- Worker-run intermediates: `check probe-rejection: 0` (`-2874576`), `check build-pools-file: 1` (`-2875091`, only the expected step-7 red before U2), `check step7-doc: 0` (`-2888670`).

## Proof results per criterion

- C1 green on `33474bf38` (probe-rejection log above; was red at plan with exit 0).
- C2 green on `33474bf38` (same log; green at base as boundary guard).
- C3 green on `33474bf38` (build-pools-file log, 32/32).
- C4 green on `33474bf38` (step7-doc log; was red at plan on token presence).

## Known limitations

- Accepted limitation (plan D7): a legitimate article whose fetched title contains the literal substring `checking your browser` is rejected.
- None other; no unverified criteria.

## Unverified criteria

None.

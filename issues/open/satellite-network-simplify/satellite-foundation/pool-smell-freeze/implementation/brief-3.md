# Brief-3: re-record fixture observations clean (unit U3)

## 1. Goal

Implement plan D6 plus N1/N2: replace `fixture-network/00-network/pool-observations.json` by one real subscription research session that passes the new freeze gate, then reseed 04/07 recorded bytes via the repo tool. Serves AC4 and unblocks AC5/AC6. Plan decisions D1-D4 (gate) and D5 (ban-obedience docs) have landed as lane commits fdc8741c2 (U2) and 173d6946e (U1).

## 2. Numbered acceptance criteria

1. `ANTHROPIC_API_KEY` is verified absent (presence script prints `absent`) before any session call. One subscription-only `claude -p` session on `fixture-network/control/satellite-network-config.json` follows `search-pools-citations.md` (including the ban-obedience section: read live ban file, self-check before writing). Iterates on `POOL_COUNT_INSUFFICIENT` per subroutine step 4 and on `POOL_SMELL_FAILED` per the gate until `build-pools.ts` exits 0. Follow-ups use `--resume <session-id>` so evidence stays one session.
2. Only `fixture-network/00-network/pool-observations.json` is replaced in `00-network/`; `citations.json`, `provider-observations.json`, `operator-ranking.json` are byte-identical. The new observations build clean through the gated `build-pools.ts` (exit 0) and `pool-smell.ts` CLI over the built pools plus `00-network/providers.json` exits 0.
3. After the clean build, a run root is reseeded through `network-plan` (phase-lib `freshCtx` + `runSteps` + `stepsThrough('network-plan')`, extending only if the record tool reports a missing input) and `bun fixture-network/tools/record-model-artifacts.ts --artifact-root <dir> --control-root <dir>` regenerates `sites/*/04-content`, `*/07-build`, `*/07-project`. The tool is the only writer of those trees; zero hand edits.
4. Report evidence: session id, transcript path (machine-persistent under `~/.claude`), observations sha256, plus the `absent` print and the final build/smell outputs.

## 3. Read-first list

- `issues/open/satellite-network-simplify/satellite-foundation/pool-smell-freeze/plan.md` (D6, N1, N2, AC4)
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` (session instructions, ban-obedience)
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` (build + `--check` CLI)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phase-lib.ts` (pattern to copy: `freshCtx` + `runSteps` + `stepsThrough`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts` (only writer of 04/07)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json` and the regenerated trees `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/04-content`, `*/07-build`, `*/07-project`. Chunks that must land first: U1 (gate) and U2 (ban docs) are on the lane head. Shared resources: none (U4 owns `pools-test.ts` separately).

Needed interfaces: `bun scripts/build-pools.ts --network-config <control>/satellite-network-config.json --observations <new-obs> --output-dir <tmp-00-network>` (exit 0 clean, exit 1 `HALT: POOL_COUNT_INSUFFICIENT` or `HALT: POOL_SMELL_FAILED` with detail `<pools-relative path>: <field>: <rule>`); `bun .claude/skills/_shared/scripts/pool-smell.ts <pool-paths-json> <providers-path>` (exit 0 clean); `claude -p` with subscription (no env key); `bun --env-file=<file>` is never used here because no secret exists.

## 5. Do-not, reasons and exceptions

- Do not set, print, or request `ANTHROPIC_API_KEY` or any pasted secret. Reason: operator constraint subscription-only, design carries no secret, criterion 4 requires absent. Exception: none; if a call demands a key, stop and record the blocker per section 8.
- Do not hand-edit any frozen pool, `04-content`, `07-build`, or `07-project` byte. Reason: N1 names the record tool as the only writer; hand edits desync plan output. Exception: none.
- Do not touch `00-network/citations.json`, `provider-observations.json`, `operator-ranking.json`, the ban file, code, or subroutine docs. Reason: D6 scope is one file plus regenerated trees; other units own code/docs. Exception: none.
- Do not invent pool values, slugs, questions, or URLs. Reason: subroutine step 5 requires sourced entries with https `source_url` + `observed_at`. Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from B authorizing that change.
- Restated: no secrets because subscription-only; no hand edits because tool-owned; no sibling files because D6 scope; no invented values because sourced-only; mismatch back because scope changes need B.

## 6. Ordered steps

1. Presence check (criterion 1): run a small `bun --env-file=/dev/null -e` presence print or `printenv` guard that outputs only `absent`/`present` per name (never values); confirm `ANTHROPIC_API_KEY` prints `absent`. Advisory size: about 3 path groups, under 20 turns (session + iterate + reseed dominate).
2. Research session (criteria 1-2): run `claude -p` (subscription, non-interactive) with the control config path and the subroutine path as task input, instructing ban-file self-check. On `POOL_COUNT_INSUFFICIENT` add sourced entries for the named `page_kind`/`route_key` (subroutine step 4); on `POOL_SMELL_FAILED` drop or replace violating values with sourced clean ones. Use `--resume <session-id>` for every follow-up. Write only `pool-observations.json`.
3. Gate proof (criterion 2): build the new observations to a temp `00-network` dir (exit 0), run `pool-smell.ts` CLI over the built pools plus the lane's `00-network/providers.json` (or the temp run's providers if the CLI needs a built providers file; record which), expect exit 0. Verify the three untouched `00-network` files are byte-identical via `git diff --stat` (only the owned file plus 04/07 trees differ).
4. Reseed + record (criterion 3): `freshCtx('pool-smell-rerecord')` + `runSteps` through `network-plan`, then `bun tools/record-model-artifacts.ts --artifact-root <runRoot>/seo/satellite-network/fixture-network-2026-q1 --control-root <runRoot>/.spec/workspaces/seo/satellite-network/fixture-network-2026-q1`. Confirm `sites/*/04-content`, `07-build`, `07-project` refresh with no hand edits.
5. Run section-7 commands; commit only the owned paths.

## 7. Commands

Run `bun install` once in the worktree first. Then the changed-test command with the supplied base, plus targeted gate proofs for evidence (not the full suite):

```bash
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config .claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json --observations .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json --output-dir /tmp/pool-smell-u3-check/00-network
bun .claude/skills/_shared/scripts/pool-smell.ts /tmp/pool-paths.json /tmp/pool-smell-u3-check/00-network/../providers.json
```

(Replace the last two paths with the real temp paths used; paste actual commands run. The pool-paths JSON is written via `networkPoolPaths` per D7 dedup; record the exact snippet.) Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted `absent` print, session id, transcript path, observations sha256, build exit 0 output, smell CLI exit 0 output, record-tool output, and section-7 green. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

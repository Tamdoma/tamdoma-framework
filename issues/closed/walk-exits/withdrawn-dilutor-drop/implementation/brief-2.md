# Sub-brief 2 (U4): null-swap semantics in applyDilutorSwaps, collectSwaps, and the dilutors schema

## 1. Goal

Implement plan U4: a recorded drop (`dilutor_refresh` outcome `{status:'applied', dilutor_url: null}`) flows through the replan as an idempotent removal of `replace_url`, never a replacement refill, never `DILUTOR_SWAP_SOURCE_MISSING`, never `PLAN_DRIFT`. Plan decisions: brief criterion 6, design B Y1/Y2, implementation notes N6/N7.

## 2. Numbered acceptance criteria

1. `DilutorSwap.dilutor_url` in `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` widens to `string | null`.
2. `applyDilutorSwaps` gains the null arm exactly as the design's verbatim block states: a null `dilutor_url` strips `replace_url` wherever it appears in the page's entries (the page row survives, possibly with zero entries); when `replace_url` is absent on the page, the swap is a no-op whether `dilutor_url` is null or simply absent — `DILUTOR_SWAP_SOURCE_MISSING` keeps firing only when a non-null replacement is named and neither URL is present.
3. `collectSwaps` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (~:243) stops skipping `dilutor_url === null` records so null drops reach `applyDilutorSwaps` and the `checkDrift` normalization (`:1440-1473`) treats the removal as recorded.
4. `.claude/skills/write-network-link-plan/dilutors.schema.json` per-page `dilutors` `minItems` drops from 1 to 0 (the outer `pages` minItems 1 and `maxItems` 10 are unchanged); the schema description line gains one clause that a listed page may carry zero entries after a withdrawal drop. `.claude/skills/write-network-link-plan/SKILL.md` line ~37 restates the same rule in its own words — minimal edit, no restructure.
5. Proof: the red-first test `withdrawn-drop replan` in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` turns green, and the rest of the network-plan suite stays green.

A worker writes and edits no test: a planned test that is wrong or red returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`DilutorSwap` ~:339, `applyDilutorSwaps` ~:360-418, `validateDilutors` ~:124)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`collectSwaps` :243-260, the allocation/swaps application region :1538-1660, `checkDrift` normalization ~:1440-1473)
- `.claude/skills/write-network-link-plan/dilutors.schema.json`
- `.claude/skills/write-network-link-plan/SKILL.md` (line 37 area only)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (the new test ~:4643; do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/write-network-link-plan/dilutors.schema.json`
- `.claude/skills/write-network-link-plan/SKILL.md`

Changes:
- `link-allocator.ts`: widen the type; rework the per-page swap loop so the guard order is: null `dilutor_url` → strip `replace_url` if present (all occurrences), else no-op; non-null `dilutor_url` → today's behavior, except the "neither URL present" halt must not fire when the replacement is null (which is already handled by the first arm). Keep today's behavior for non-null swaps byte-identical including the title/anchor preservation logic.
- `network-plan.ts`: `collectSwaps` drops the `!== null` filter (the type already allows null through `IdeaOutcome`).
- Schema: `minItems: 1` → `minItems: 0` in the per-page `dilutors` array only; extend the `description` string minimally.
- SKILL.md line ~37: it currently says a listed page carries 1-10 fresh dilutors; restate to note that a withdrawal drop can leave a listed page with zero entries.

Watch: `applyDilutorSwaps` output passes through `parseDilutors` in the write path, which validates against the schema — criterion 4 is what makes the empty row writable. Also check `validateDilutors` callers in `network-plan.ts` assume nothing else about non-empty rows (a quick grep for `minItems` or length assumptions in the two scripts).

Chunks that must land first: none (wave 1). Shared test resources: none. Creation commit: cf643c890cb866e2a119d34cb85175759d91a4ab

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked proofs; a red or wrong planned test is a mismatch back to A with evidence.
- Do not touch `verify-network.ts`, `finalize-network.ts` or any write-satellite-content script: those lanes land in wave 2.
- Do not change allocation itself (`allocateEligibleDilutors`, `allocateDilutors`): the design's answer to refill is that update replans preserve the file verbatim and never reallocate drawn pages — the empty slot stays empty because allocation never re-runs for it. Any allocator edit is out of scope and returns as a mismatch.
- Do not relax any other schema bound (`pages` minItems, `maxItems`, `dilutor_count_range`).
- Never run any `git stash` subcommand (every worktree shares one stash); use a second worktree of the base for base behavior. Instead of setting work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because tests are the leaf's contract, scope boundaries keep the wave cherry-pickable, and no human answers a seat's command; the only exceptions are the mismatch-return path and the reset-before-return rule above.

## 6. Ordered steps

1. Read the files in section 3.
2. Widen `DilutorSwap.dilutor_url` and implement the null arm (criteria 1-2).
3. Update `collectSwaps` (criterion 3).
4. Schema + SKILL.md edit (criterion 4).
5. Run the proof test: `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "withdrawn-drop replan"` must pass.
6. Typecheck: `bun run hooks:typecheck` must pass.
7. Commit once with `feat(withdrawn-dilutor-drop): null-swap removal semantics in replan` and return.

Advisory size: 4 files, under 20 turns.

## 7. Commands

Run inside your worktree after installing dependencies:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once)
`bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "withdrawn-drop replan"`
`bun run hooks:typecheck`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Do not run the full network-plan suite (it costs ~an hour); A runs it after the wave lands.

## 8. Done-when, evidence and report

Done when: criteria 1-5 hold; the named proof test passes; typecheck passes. Report: paste the `check <label>:` lines and a one-line result per criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 5 — U5: planted look-alike spec alignment (leaf repair-allowance-per-walk, W1)

## 1. Goal

`instantiatePlantedLookalike` in `.claude/workflow/scripts/lib/homepage-lookalike.ts` must align the copied manifest's `cycle` and `repair_cycle_id` to the destination site's design spec when that spec exists and carries the keys — plan decision D7. Background: the function byte-copies site-1's design package onto site-2 in the homepage-chain recording and already rewrites `revision`/`repairs_used`/`acceptance` to the values the worker would write from site-2's spec. The new leaf rule (`check-site-design.ts` spec agreement) refuses a saved package whose bookkeeping disagrees with its spec wherever the save check runs, so the copy must align these two keys for the same simulate-the-worker-contract reason.

## 2. Numbered acceptance criteria

1. When `<dirname(destRoot)>/00-network/homepage-design-specs/<basename(destRoot)>.yaml` exists and carries `cycle`, the copied manifest's `cycle` is replaced by the spec's value.
2. When that spec carries `repair_cycle_id` (including an explicit `null`), the copied manifest's stamp is replaced by it — a spec `null` nulls the copied stamp. An absent key keeps the copied value.
3. When no spec file exists, `cycle` and `repair_cycle_id` keep the copied values unchanged.
4. A spec file that exists but fails to parse is a hard `fail(...)` — this is a recording helper, never silent.
5. The existing `revision`/`repairs_used`/`acceptance` rewrite and the sitemap-kind precondition are unchanged.
6. The planned tests (already committed on the leaf branch) pass. You write and edit no test.

## 3. Read-first list

- `.claude/workflow/scripts/lib/homepage-lookalike.ts` — the whole file is short; note the header comment block and the raw-JSON rewrite (the parse normalizes font files, which is why the rewrite patches raw keys — your alignment joins that same rewrite)
- `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` — the three spec-alignment cases and the `destSpec` helper (your target; read before editing)
- `.claude/skills/_shared/scripts/check-site-design.ts` lines ~170-190 for how specs are read there (`loadYaml` from `js-yaml`); reuse the same parser — `js-yaml` is a project dependency already
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path (yours alone): `.claude/workflow/scripts/lib/homepage-lookalike.ts`. Also update its header comment: the rewrite sentence gains the spec alignment.

Interface unchanged: `instantiatePlantedLookalike(srcRoot: string, destRoot: string, revision = 1): { written: string[] }` — the alignment is internal. The only consumer is `record-homepage-chain.ts` (read-only for you).

Nothing must land first (you are wave 1, parallel with brief 1; you share no path and need no symbol from it). Shared test resource: none.

The worker worktree creation commit: `bca0460c222796b7fb4f8c5cce66ac6bce6f92e1` (your `git reset --soft` target if you set work aside).

The test file is orphaned — no package.json suite runs it — and runs by direct invocation only; that is expected, not a gap.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A. Reason: tests are locked after planning; the exception is A's own cited correction.
- Do NOT touch `record-homepage-chain.ts` — the design excludes it (signpost 7a; its `repairs_used === 1` assertion stays true). No exception.
- Do NOT add caching, abstraction or configurability beyond the minimal read-and-align. Reason: lazy-senior rules. No exception.
- Do NOT silently tolerate a malformed spec. Reason: D7 binds a hard fail. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the test cases. Run the targeted test once to confirm the red state (the two spec-alignment cases fail).
2. Edit `homepage-lookalike.ts`: read the destination spec yaml (js-yaml `load`), compute the aligned `cycle`/`repair_cycle_id` by key presence in the parsed spec object (`'cycle' in spec`, `'repair_cycle_id' in spec` — presence, not undefined-checks, so explicit `null` counts as carried), apply them in the existing raw rewrite, hard-fail on parse error, update the header comment.
3. Run the targeted test to green.
4. Commit once, e.g. `feat(repair-allowance-per-walk): planted look-alike aligns cycle and repair_cycle_id to the destination spec (U5)`.

Advisory size: 1 file and under 10 turns.

## 7. Commands

Run this exact command from the worktree root through run-check and cite the printed `check` line:

```
akrogon run-check --name u5-hlp -- bun test ./.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

The targeted command exits 0 with all 6 cases passing (including the two previously-red alignment cases), one commit holds the unit, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

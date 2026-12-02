# Brief 3 — U3: verify-rendered-review merge routing per walk (leaf repair-allowance-per-walk, W2)

## 1. Goal

Implement plan decision D5 in `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: `mergeVarietyFindings` decides the design repair allowance through the shared per-walk function with per-member stamps and open cycles, and `mergeSites` supplies them. Plus the `rendered-review-verify.md` step-5 sentence (D9). Leaf criteria 4 and 5.

## 2. Numbered acceptance criteria

1. `mergeSites` entries become `{ repairs_used, revision, repair_cycle_id, open_cycle_id }`: the stamp comes from the parsed manifest (`manifest.repair_cycle_id` — the parse exposes it after brief 1 lands), and `open_cycle_id` is `ledger !== null ? openCycleSite(ledger, siteId)?.cycle_id ?? null : null`, using the ledger the script already reads. Import `openCycleSite` from the satellite-network `update-cycle` module alongside the existing `readNetworkLedger` import.
2. `mergeVarietyFindings`'s `sites` param type extends to `{ repairs_used?: number; revision?: number; repair_cycle_id?: string | null; open_cycle_id?: string | null }` — backward compatible: absent keys read as `?? 0` / `?? null` inside, so existing callers and fixtures passing only `repairs_used`/`revision` behave exactly as before (count-only, never-stamped).
3. `holdsAllowance` becomes `sites.has(siteId) && holdsDesignRepairAllowance(sites.get(siteId)?.repairs_used ?? 0, sites.get(siteId)?.repair_cycle_id ?? null, sites.get(siteId)?.open_cycle_id ?? null)` — one expression delegating to the shared function; the local `DESIGN_REPAIR_ALLOWANCE` import and any local comparison are removed from the file entirely.
4. Each member's open cycle is its own `openCycleSite` result, never one network-wide id for every member.
5. `subroutines/phases/rendered-review-verify.md` step 5's allowance sentence becomes: "Only a site with a design package can hold the allowance: `repairs_used` below `DESIGN_REPAIR_ALLOWANCE` in its package manifest, or an open update cycle whose id differs from the manifest's `repair_cycle_id` (absent reads as null); a site with no open cycle holds only below the count." (preserve the sentence's position and surrounding structure).
6. The planned tests (already committed) pass: the `design repair routing across walks` describe in `all-kind-review.test.ts` (all 5 cases) AND every pre-existing case in that file. You write and edit no test.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeVarietyFindings` (`:710-793`), the `mergeSites` build (`:1132-1149`), the ledger read near `:891`
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the `design repair routing across walks` describe: your exact target; note the fixtures pass `open_cycle_id`/`repair_cycle_id` only in the new cases, while pre-existing cases pass neither
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `openCycleSite` signature
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 5
- `.claude/skills/_shared/libraries/homepage-design.ts` — the shared function brief 1 lands before you start
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone): `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`.

Must land first: brief 1 (U1) — `holdsDesignRepairAllowance(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean` in `../../_shared/libraries/homepage-design` (check the exact relative import path the file already uses for `DESIGN_REPAIR_ALLOWANCE` — reuse it), and `SitePackage.repair_cycle_id` in the parse output. Your worktree is created after it lands.

Shared test resource: none.

The worker worktree creation commit: `93e0c9ccd512bfe7c530d2d74d089e4b3eea9d97` (your `git reset --soft` target if you set work aside).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked after planning; the exception is A's own cited correction.
- Do NOT touch `design-prep.ts`, `mergeBlockedVarietyRows`'s row shape, the envelope writes or anything else in the file beyond D5's scope. The exception is a revised brief from A.
- Do NOT use the network's last cycle id for every member. Reason: a peer outside the walk must never hold by stamp; the per-member lookup is the design's correction. No exception.
- Do NOT keep any local comparison of `repairs_used` against `DESIGN_REPAIR_ALLOWANCE`. Reason: criterion 5 — the diff must show no copy survives. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the 5 target cases. Run them once to confirm the red state.
2. Edit `verify-rendered-review.ts`: extend the param type, delegate `holdsAllowance`, extend `mergeSites`, drop the constant import.
3. Run `u3-vrr` to green.
4. Run `u3-vrr-full` (the whole file, no filter) — every pre-existing case must stay green; a red pre-existing case means your backward-compatibility defaulting is wrong.
5. Edit the markdown sentence.
6. Commit once, e.g. `feat(repair-allowance-per-walk): mergeVarietyFindings routes repairs through the shared per-walk rule (U3)`.

Advisory size: 2 files and under 15 turns.

## 7. Commands

Run from the worktree root through run-check, citing the printed `check` lines:

```
akrogon run-check --name u3-vrr -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "across walks"
akrogon run-check --name u3-vrr-full -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both commands exit 0, one commit holds the unit, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

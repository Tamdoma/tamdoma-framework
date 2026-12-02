# Brief 2 — U2: design-prep per-walk gate, spec emission, worker instructions (leaf repair-allowance-per-walk, W2)

## 1. Goal

Implement plan decision D4 in `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (the per-walk repair allowance in the D6 block and the `repair_cycle_id` spec emission), plus `SITE_KEYS` in `check-design-instructions.ts` and the two worker-instruction copy sentences (D8). Leaf criteria 1, 2, 3 and the instructions half of 8.

## 2. Numbered acceptance criteria

1. `readPackage` reads `repair_cycle_id` loosely into the package manifest type: a string passes through, anything else (absent, null, other types) reads `null`. It is read alongside the existing loose reads of `cycle`, `revision`, `repairs_used`.
2. In the site loop, the site's open cycle id is `ledger === null ? null : openCycleSite(ledger, siteId)?.cycle_id ?? null` — `openCycleSite` is already imported; compute it once per iteration.
3. D6 blocks exactly when `repair !== 'not-repair' && repair !== null && repair.kind !== 'rebind' && pkg !== null && !holdsDesignRepairAllowance(pkg.repairs_used, pkg.repairCycleId, openCycleId)`. The blocked-row shape, the `writeBlockedRows` write and the `continue` are unchanged. `holdsDesignRepairAllowance` is imported from `../../_shared/libraries/homepage-design`; the `DESIGN_REPAIR_ALLOWANCE` import is removed (no reference to it may remain in the file).
4. Every emitted spec carries top-level `repair_cycle_id`:
   - ordinary repair (binding or review): the site's open cycle id or `null` when none;
   - rebind: the manifest's own stamp verbatim (`pkg.repairCycleId`, null when absent) — never the open cycle id;
   - create/redesign (`repair === null`): the site's open cycle id or `null`.
   The key is always present (value may be `null`). The `repair` object never carries the key; `REPAIR_KEYS` is unchanged. `repairs_used` emission unchanged.
5. `check-design-instructions.ts`: `repair_cycle_id` joins `SITE_KEYS` at the spec top level beside `cycle`, `revision`, `repairs_used`.
6. `subroutines/units/site-design.md`: the copy sentence becomes "`cycle`, `revision`, `repairs_used` and `repair_cycle_id` are copied verbatim from the spec" (preserving its surrounding words), and the example manifest JSON gains `"repair_cycle_id": null` right after `repairs_used`. `subroutines/repairs/site-design-repair.md`: the write sentence becomes "Write `manifest.json` with `cycle`, `revision`, `repairs_used` and `repair_cycle_id` copied from the spec and `acceptance: null`." (preserve surrounding words). Neither subroutine carries any copy of the new rule text — the `site-package-rules-context.test.ts` sweep must stay green.
7. The planned tests (already committed) pass: the `design-prep per-walk repair allowance` describe in `design-prep.test.ts` (all 7 cases) and the whole `design-instructions.test.ts` file. You write and edit no test.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `readPackage` (`:574-586`), the repair branches (`:726-770`), the D6 block (`:783-790`), the spec writer (`:876-897`), `loadNetwork` (`:135-152`: ledger is null under `--root`)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the `design-prep per-walk repair allowance` describe: your exact target, read all 7 cases before editing (fixtures build the ledger the way `update-cycle.ts` writes it)
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS`
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` — the copy sentences and example manifest
- `.claude/skills/_shared/libraries/homepage-design.ts` — the shared function brief 1 lands before you start
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone): `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`.

Must land first: brief 1 (U1) — `holdsDesignRepairAllowance` exported from `../../_shared/libraries/homepage-design` with signature `(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean`. Your worktree is created after it lands, so it is present.

Consumed interface: `openCycleSite(ledger, siteId)` already imported in design-prep returns `{ cycle_id: string } | null`.

Shared test resource: none.

The worker worktree creation commit: `93e0c9ccd512bfe7c530d2d74d089e4b3eea9d97` (your `git reset --soft` target if you set work aside).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. A planned test red once your code is correct is a mismatch returned to A. Reason: tests are locked after planning; the exception is A's own cited correction.
- Do NOT touch `verify-rendered-review.ts`, `check-site-design.ts`, `site-design.ts` or the subroutines of other skills — other briefs own them. The exception is a revised brief from A.
- Do NOT put `repair_cycle_id` inside the emitted `repair` object. Reason: the design binds `REPAIR_KEYS` unchanged; the stamp is spec-top-level only. No exception.
- Do NOT stamp rebinds with the open cycle id. Reason: a rebind is a re-serve of the same repair; re-stamping would read as a fresh spend. No exception.
- Do NOT change the blocked-row shape, the directions writes, `affectedSites` usage or any gating outside D6. Reason: minimal diff. No exception.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base. Exception: none. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant, never around a secret or `.env`; no permitted formulation means a mismatch to A with the denial text verbatim. Name no env file path on a command line. There is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the 7 target cases. Run them once to confirm the red state.
2. Edit `design-prep.ts`: loose stamp read, open-cycle computation, D6 call through the shared function, spec emission per kind, drop the constant import.
3. Run `u2-prep` to green (all 7 cases; the whole `-t "per-walk"` filter).
4. Edit `check-design-instructions.ts` SITE_KEYS. Run `u2-instr` to green.
5. Edit the two subroutines. Run `u2-ctx` (context sweep) green.
6. Run the full `design-prep.test.ts` file once (no filter) — the pre-existing cases must stay green.
7. Commit once, e.g. `feat(repair-allowance-per-walk): design-prep gates repairs per walk and stamps specs with the open cycle (U2)`.

Advisory size: 4 files and under 25 turns.

## 7. Commands

Run from the worktree root through run-check, citing the printed `check` lines:

```
akrogon run-check --name u2-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "per-walk"
akrogon run-check --name u2-instr -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts
akrogon run-check --name u2-ctx -- bun test ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts
akrogon run-check --name u2-prep-full -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
```

Before the first run install dependencies once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

All four commands exit 0, one commit holds the unit, and the four fill-in lines are completed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

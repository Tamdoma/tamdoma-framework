# Forks final check, slot B

Paths: `fw/` = /home/ivan/Work/infra/tamdoma/framework, `TT` = fw/issues/open/lean-tests/test-trim. Items not named below: agree.

## lane-cache.md

- **L1 Item 1 leaves the runner path open, and item 4 already decides it.**
  - Per-member CPU "from the child's resource use" needs a parent that starts each member. With `TAMDOMA_VERIFY_JOBS` unset the parent is `bun run --parallel`, not the runner (run-verify-stages.ts:240, :108).
  - The other way is a wrapper inside each member's script body. That edits bodies `verify-aliases.test.ts:1294-1311` pins.
  - It also puts the decision code inside the rerun leg, because rerun runs `bun run <member> -t ...` (fw/.claude/hooks/scripts/rerun-named-failures.ts:107).
  - Fix: pick "the runner starts the members" now. Rerun then never passes through the decision code.
- **L2 Item 2 turns my age limit into "never cached", which removes the main target.**
  - "A non-frozen install is never cached unless its list covers it": no list can cover registry state.
  - `test:emdash-conversion` runs `bun install` with no lockfile (fw/.claude/skills/dev-build-emdash/scripts/write-profile.ts:689). `test:thin-build` does too (thin-build.test.ts:538, grep only).
  - Emdash is 30% of measured test time and sets the suite's wall time.
  - My point was a record age limit that bounds the drift. "Pruned on write" in item 3 is not that.
  - Fix: the ledger logs would-skip for never-cached members too, with the reason, so the turn-on decision sees what the rule costs. Keep the age limit as the alternative for that decision.
- **L3 Item 4's reader cannot join from the verify log.**
  - Only 15 of 78 merge verify logs since 12-01 are still on disk (14 of 60 green ones).
  - `verify-runs.jsonl` holds failure names with no member.
  - Fix: the runner writes each member's first-leg exit and failing names to its own ledger when the member ends. The reader joins `verify-runs.jsonl` by `AKROGON_RUN` for the final names only.
  - The Taken names no ledger location. The ledger is the evidence for the operator's turn-on, so it does not belong in the cache dir, whose loss is "always safe". Put it under `${XDG_STATE_HOME:-$HOME/.local/state}`.
- **L4 The split names no blocked-by for `verify-lane-ledger`.** Item 1 keys on the stage "as it stands after verify-collapse", and all four slots asked for `verify-lane-split` and `verify-collapse`. State both, if the chart does not already.

## shared-setup.md

- **S1 Owner check: `emdash-kit` belongs to `emdash-trim-area`, not `site-build-trim-area`.**
  - `TT/emdash-trim-area/design.md:232-249` lists the `dev-build-astro/test/emdash-kit/` files (18 paths in that design).
  - `TT/site-build-trim-area/design.md` lists other `dev-build-astro/test/` folders (`lead-trigger`, `mpa-navigation`, `version-migration` and more) and no `emdash-kit`.
  - No brief or design in another trim leaf names `emdash-kit`.
  - Fix: drop `site-build-trim-area` from blocked-by. The leaf's scope is the emdash lanes and `emdash-kit`, all inside `emdash-trim-area`.
  - Add `hook-lane-trim-area` only if the leaf changes `_shared/libraries/fixture-install`. Its test sits there (`TT/hook-lane-trim-area/design.md:224`).
- **S2 The `$TMPDIR` snapshot breaks the 3a proof as written.** Akrogon gives each run a private `TMPDIR` and removes it. A paired lane run under `systemd-run` gets neither. Later runs would reuse the first run's snapshot, which inflates the saving and mixes before with after. Fix: the proof wrapper sets a fresh `TMPDIR` per measured run and removes it.
- **S3 "The door sets no number" collides with "fixed before any run".** Signpost 3a and plan item 6 want the minimum saving fixed before the first measured run. If the implementer decides after seeing the numbers, it is not fixed. Fix: the implementer writes the minimum in the plan before the first measured run, and the check confirms the order.
- **S4 Blocked-by `verify-lane-ledger` gives no data on the day it lands.** Fix: name how many lands of ledger data the measure step needs, or allow the 398-land estimate in its place (emdash would-skip 51 to 68%).

## Most important

L2 and S1. As written, the rule in L2 keeps the emdash lane out of V3, and S1 is a wrong dependency.

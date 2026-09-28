# Review B: file-ownership (check.review)

Base: `30eb2e894ceb92ebe98e0fbb92b437875205610b`.
Reviewed head: `ce2902cb8` (worktree clean, no peer review read).
Scope: 38 files, all inside `.claude/skills/admin-factory-update/` plus the
one-line `package.json` typecheck addition. No producer, env, or root-file
changes; design exclusions hold.

## Evidence

- Read U (`run-factory-update.ts`, 772 lines) end to end against plan D1-D13
  and N2/N6: owned-set construction, per-path table order (consumer-path before
  equality), markerless rules, first-parent walk with single deepen, clash
  prefix walk over tracked/untracked/ignored, dirty scoping to op paths,
  literal-pathspec file transport, fixed recovery pipeline, marker
  write-or-restore, D11 output order, exit precedence refusals-1 then edits-2.
- Read `run-with-genesis.ts`, the harness and replay diffs, the package.json
  diff. All four runner exports and all seven types are `export`ed (lines
  23-29, 257, 416, 482, 605). No `process.env` read in runner or entry.
- Spot-read fixtures: consumer-path (C4b two-release exact), first-parent
  (chain craft verified in-file), check-output (byte-exact D11), atomicity
  helpers and C10b lock setup, scale bound accounting, retired R3, install R4,
  transition-five tail comment, genesis env-name concatenation, shallow deepen
  assert, clashes index/marker asserts.
- Targeted probes, not full reruns (report evidence complete, 35/35 plus four
  gates): C15 rg clean re-verified by implementer; empty untracked dir at an
  incoming file path measured benign (status-invisible, checkout exit 0
  replaces it, no content to lose), so no finding there.

## Findings

### F1 (Fix): SKILL.md `--check` bullet claims a removed output

`.claude/skills/admin-factory-update/SKILL.md:27` says `--check` "Prints the
diff stat and the local-edit list". The diff stat is gone: `--check` prints
`write:`/`remove:` operation lines plus `local-edit:` lines (D11, proven by
the byte-exact assert in `check-output.fixtures.ts`). Cites done-criterion 13.
Fix: rewrite the bullet to name the operation lines, e.g. "Prints planned
`write:`/`remove:` operations and the `local-edit:` list, writes nothing
beyond the fetch, never aborts a merge."

### N1 (Nit): replay-consumer leftovers after the ownership change

Manual-only tool, outside every criterion, so not a Fix. Three stale items:
(a) comment "owned is the release top-level set" above the `ownedFiles` call
(~line 834); (b) `warm-state-ok owned=N tops` print uses the old unit;
(c) Brief-3b adoption stage still expects an exit-2 stop plus `--overwrite`,
but Q37/N3 markerless adoption on reachable history exits 0 (same rewrite
brief 8 gave `lifecycle-first-adoption`). Update or drop the stage.

### N2 (Nit): vacuous tree assert in check-output clash pair

Both `assertTreeUnchanged(dir, snapshotInventory(dir), pre)` calls snapshot
after the run, so the tree half always passes (only the HEAD half is
meaningful). Same scenario is strongly asserted in `clashes.fixtures.ts`,
so no coverage gap. Fix: snapshot before each run.

## Non-findings

- Brief-1's "all types exported" claim verified true against the diff.
- Transition-five delta-scan tail removal is correct under D4 (markerless
  produces no remove); survival coverage exists in first-adoption and C9b5.
- C10's "index unchanged" read as marker-entry-only matches D10's staged
  remainder; fixtures assert exactly that.

## Verdict

`fix` (F1 only).

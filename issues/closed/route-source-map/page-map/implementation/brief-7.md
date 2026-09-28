# Brief-7: fixture runner + migrate existing fixtures (X1, X2)

## 1. Goal

Rewrite `verify-fixtures.ts` to run the real kit writer on a copied project, and migrate the three
existing fixtures to map-based pairing (plan D10). Prerequisites landed: F1-F3, C1-C5, G1-G3.
This unit owns `render-paragraph-coverage/scripts/verify-fixtures.ts` and the three migrated fixture
dirs. The X3-X7 fixtures unit builds on the rewritten runner.

## 2. Numbered acceptance criteria

- A1: `runFixture` copies `project/` to `.tmp/project`, runs the real kit writer
  (`dev-build-astro/kit/pattern-page-map-writer.cjs`) on the copy via
  `Bun.spawnSync([process.execPath, writerPath, tmpProject])` when `.page-bindings.json` exists
  (nonzero exit fails the fixture run), points handoffs at the copy, then runs coverage. No
  `composition_maps_path` is written into handoffs. `.tmp` is removed after each fixture.
- A2: `pass-restored`, `pass-data-comments-emphasis`, `fail-dropped-paragraph-nonfirst-route` gain
  `.page-bindings.json` files that make the writer emit correct maps; their `composition-maps/` dirs
  are deleted; `expected.json` assertions are unchanged.
- A3: `halt-missing-src-data` is untouched and still halts `MISSING_INPUT` (no bindings, no writer run).
- A4: Full `bun <verify-fixtures.ts>` passes in this worktree (migrated fixtures green; new X3-X7
  fixtures do not exist yet).
- A5: Grep proof: no `composition_maps_path` under `render-paragraph-coverage/scripts/`, no
  `composition-maps` dir under render fixtures.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u7/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (rewrite target)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u7/.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/` (existing fixtures to migrate; read each `expected.json`, dist layout, and data layout)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u7/.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` (landed writer CLI; do not edit)
- Plan D10 plus Implementation notes: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: `verify-fixtures.ts` plus the three fixture dirs (add bindings, delete `composition-maps/`).
No other edits.

Bindings per fixture mirror the old pairing intent: `pass-restored` maps `/` to
`src/data/pages/home.json` and `/services/plumbing` to `src/data/services/plumbing.json`;
`template` values are fixture-plausible layout paths (e.g. `src/layouts/BaseLayout.astro`);
`sources` is route file plus data plus template. Writer path resolution from the runner file:
`../../../../../../dev-build-astro/kit/pattern-page-map-writer.cjs` relative to the runner (verify
by counting in the worktree; the runner lives in
`_shared/libraries/render-paragraph-coverage/scripts/`). Use `node:fs.cpSync(src, dest, {recursive: true})`
for the copy. Keep the handoff shapes otherwise identical (producer `project_path`/`dist_path`,
test-verify `phase_handoff_path`/`log_path`).

## 5. Do-not, reasons and exceptions

- Do not create the X3-X7 fixtures: owned by the next unit. Exception: none.
- Do not weaken `expected.json` assertions or fixture semantics to force green: migration must
  preserve proof. Return a mismatch with evidence if a migrated fixture cannot pass. Exception: a
  revised brief from B.
- Do not edit pairing, extraction, writer, or gate code: landed contracts. Exception: a revised
  brief from B.
- Restated: no new fixtures (unit ownership), no weakened assertions without a revised brief
  (proof preservation), no landed-code edits (contract freeze).

## 6. Ordered steps

1. Read the runner plus all four existing fixtures. Rewrite `runFixture` (A1).
2. Write bindings for the three fixtures; delete their `composition-maps/` dirs (A2); leave the halt
   fixture alone (A3).
3. Run the full fixture script; all pass (A4). Run the A5 greps.
4. Run install plus section 7 commands.

Advisory size: ~8 files, under 16 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u7`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts
bun run hooks:parity && bun run contracts:verify
```

The fixture script is this unit's targeted proof, not the full suite.

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted command results. Commit only the runner plus fixture changes on the
detached worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

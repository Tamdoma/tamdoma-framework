# Worker brief U3 — page-map writer refuses duplicate-route bindings

Worktree: /home/ivan/.akrogon/worktrees/framework/block-changes-u3
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/website-url-blocks/block-changes/plan.md (D5, D2-inline, D6)

## 1. Goal

Deliver plan decision D5 plus the writer's inline half of D2 and half of
D6: `writePageMap` throws `PAGE_MAP_BINDINGS_INVALID` when two bindings
share a route after trailing slashes are stripped and belong to different
owners, the writer carries the same trailing-slash rule inline, and the
finalize doc notes the refusal.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` carries
   an inline `routeKey(route)` identical in rule to
   `.claude/skills/_shared/scripts/route-key.ts` (strip trailing `/`,
   empty → `'/'`), attached as `writePageMap.routeKey` beside
   `writePageMap.writePageMap`/`readBindings`.
2. `writePageMap` groups bindings by `routeKey(entry.route)`. Two bindings
   sharing a key are one owner when (a) the `src/pages/` entries in their
   `sources` form the same non-empty set AND (b) at most one of them has a
   non-null `unit_id`; otherwise it throws `PAGE_MAP_BINDINGS_INVALID`
   naming both raw routes, both `sources` arrays and both `data_file`
   values (null rendered readably, e.g. `null`). The check runs before
   `.page-map.json` is written.
3. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
   gets one line (in the paragraph after `### Step 12` that reads "the
   writer reads `.page-bindings.json` and writes `.page-map.json` sorted
   by `route`") stating the writer throws `PAGE_MAP_BINDINGS_INVALID`
   when two bindings share a route for different owners, so `astro build`
   exits non-zero instead of shipping a missing page.

Planned tests (committed already, do not edit):
`bun test --isolate ./.claude/hooks/tests/page-map-bindings.test.ts` must
be all green (parity, the throw cases naming routes/sources/data files,
the one-owner pass, and a real `astro build` exiting non-zero on a
colliding pair). `bun test --isolate ./.claude/hooks/tests/build-routes.test.ts`
must stay green (it loads this writer). `bun run test:mpa-navigation`
exercises a frozen fixture copy that stays untouched — run it to confirm.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` — the
  whole file (~110 lines); `readBindings`, `writePageMap`, the export
  block.
- `.claude/skills/_shared/scripts/route-key.ts` — the landed U1 rule to
  mirror inline.
- `.claude/hooks/tests/page-map-bindings.test.ts` — the planned proof;
  read it for the exact message contents asserted.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
  — the Step 12 prose (around :336).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `pattern-page-map-writer.cjs`: inline `function routeKey(route)`; a
  `sameOwner(left, right)` implementing the owner rule above (src/pages
  entries via `entry.sources.filter((s) => s.startsWith('src/pages/'))`,
  sorted-set equality, non-empty; `unit_id` non-null count ≤ 1); inside
  `writePageMap`, after `readBindings`, group by key and throw
  `bindingsInvalid('routes ' + left.route + ' and ' + right.route + ' are
  bound by different owners (sources ' + JSON.stringify(left.sources) + '
  vs ' + JSON.stringify(right.sources) + ', data files ' + left.data_file
  + ' vs ' + right.data_file + ')')` or equivalent naming the same four
  things; attach `writePageMap.routeKey = routeKey`.
- `page-assembly-finalize.md`: the one-line doc note in acceptance 3.

Owned paths: the two files above only. Prerequisite: U1 landed
(`route-key.ts` exists on your HEAD for the parity import).
The writer's `.cjs` is copied byte-identical into client sites — it must
stay `require`-only, no `_shared` imports.

## 5. Do-not, reasons and exceptions

- Do not edit test files or fixtures — planned tests are A's; a red or
  wrong one returns a mismatch.
- Do not touch `reserve-offer.ts`, `family-membership.ts`, `route-key.ts`
  or `offer-reservation.md` — other units own them.
- Do not import `_shared/scripts/route-key` from the `.cjs` — it is copied
  into client sites where that path does not exist; the rule is carried
  inline and pinned by the parity test.
- Do not change the binding shape or the sorted-by-`route` output —
  readers (verify-page-map, post-build gates) depend on it.
- Do not edit the fixture writer copies under
  `dev-build-astro/test/mpa-navigation/` or `dev-build-emdash/test/` —
  frozen fixtures; if a test that loads one breaks, return a mismatch.
- A requirement that conflicts with these returns a mismatch with
  evidence; the exception is a revised brief from A.

Restated: no test edits, no paths outside the owned two, no `_shared`
import from the `.cjs`, no shape change, no fixture-copy edits; conflicts
are mismatches, not scope changes.

## 6. Ordered steps

1. Edit `pattern-page-map-writer.cjs` (acceptances 1-2). Run `bun test
   --isolate ./.claude/hooks/tests/page-map-bindings.test.ts` — expect
   all green including the real astro build (~seconds on this host);
   paste the tail. Run `bun test --isolate
   ./.claude/hooks/tests/build-routes.test.ts` — expect all green; paste
   the tail.
2. Edit `page-assembly-finalize.md` (acceptance 3).
3. Run `bun run test:mpa-navigation` to confirm the frozen copy is
   untouched and green; paste the tail.
4. Commit both files in one commit on the worktree's detached HEAD.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first (fresh worktree).
- `bun test --isolate ./.claude/hooks/tests/page-map-bindings.test.ts`
- `bun test --isolate ./.claude/hooks/tests/build-routes.test.ts`
- `bun run test:mpa-navigation`

Keep each run via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All acceptance criteria met, all three commands green through run-check,
one commit returned with its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

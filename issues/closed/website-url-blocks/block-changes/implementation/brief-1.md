# Worker brief U1 — shared routeKey, resolver grouping, URL Depth rule text

Worktree: /home/ivan/.akrogon/worktrees/framework/block-changes-u1
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/website-url-blocks/block-changes/plan.md (D1, D2, D3)

## 1. Goal

Deliver plan decisions D1, D2, D3: one shared trailing-slash route key, the
family-membership duplicate-route check grouped on it, and the
test-audit-deliverable URL Depth rule rewritten to the URL Rule.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/scripts/route-key.ts` exists and exports
   `routeKey(route: string): string` that strips trailing `/` characters and
   returns `'/'` when nothing remains (`//` → `'/'`). No case folding, no
   `.html` or `/index` handling.
2. `resolveFamilies` in `.claude/skills/_shared/scripts/family-membership.ts`
   groups `byRoute` on `routeKey(u.route)`. `DUPLICATE_ROUTE` detail names
   both raw routes as `'routes ' + sortedUniqueRawRoutes.join(' ') + ' are
   written by ' + sortedIds.join(' ')`; one error object per unit, unchanged
   shape.
3. `### URL Depth` in
   `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md`
   reads: Rule — "URL depth follows the URL Rule in arch-create-ia
   `kit/contracts.md`: count the non-empty path segments of each route, at
   most 2. Routes the IA's decisions keep as existing live URLs are exempt."
   Check — "Count non-empty path segments per route, skip routes kept as
   existing live URLs." Severity stays `High if exceeded`. No combo
   exception, slash count, prefix or shape check remains in the block.

Planned tests (committed already, do not edit):
`bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` must be all
green, including `negative duplicate-route-trailing` (errors on page-a/page-b
and root-a/root-b), `duplicate-route-trailing detail names both raw routes`
and `route forms that differ only in case, .html or /index are not folded`.
`bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts`
must be all green.

## 3. Read-first list

- This worktree's `.claude/skills/_shared/scripts/family-membership.ts`
  (byRoute block near :94-105; module imports `offer-routes` already).
- `.claude/skills/_shared/scripts/offer-routes.ts` — existing one-export
  shared module to copy for style (const arrow function, typed).
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md` —
  `### URL Depth` at :39 and the neighbouring rule blocks.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- New file `.claude/skills/_shared/scripts/route-key.ts`:
  `export const routeKey = (route: string): string => { ... }` stripping
  trailing slashes, empty → `'/'`.
- `family-membership.ts`: import `routeKey` from `./route-key`; in
  `resolveFamilies` group units whose `u.route !== null` by
  `routeKey(u.route)`; in the `DUPLICATE_ROUTE` block compute the sorted
  unique raw routes of the group and name them in the detail per criterion 2.
- `architecture.md`: replace the three lines of the `### URL Depth` block
  (Rule/Check unchanged Severity line), keeping the same `- **Rule:**` /
  `- **Check:**` / `- **Severity:**` shape as neighbouring rules.

Owned paths: the three files above only. Prerequisite: none (wave 1).
No shared test resource with other units.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture — planned tests are A's; a red or
  wrong one returns a mismatch, never a worker fix.
- Do not touch `reserve-offer.ts`, `pattern-page-map-writer.cjs` or any doc
  outside the three owned paths — other units own them; editing them
  conflicts their commits.
- Do not use `_shared/libraries/page-map/index.ts` `normalizeRoute` — design
  exclusion: it lowercases and strips `.html`/`index`, which criterion 2
  forbids.
- Do not fold case, `.html` or `/index` in `routeKey` — the parity test and
  the `route-forms-distinct` fixture pin them distinct.
- A requirement that conflicts with these returns a mismatch with evidence;
  the exception is a revised brief from A.

Restated: no test edits, no paths outside the owned three, no normalizeRoute,
no extra folding; conflicts are mismatches, not scope changes.

## 6. Ordered steps

1. Write `route-key.ts` (criterion 5 helper, acceptance 1).
2. Edit `family-membership.ts` import and `byRoute` grouping + detail
   (acceptance 2). Run `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`
   — expect all 17 tests green; paste the tail.
3. Edit `architecture.md` `### URL Depth` (acceptance 3). Run
   `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts`
   — expect all 4 green; paste the tail.
4. Commit the three files in one commit on the worktree's detached HEAD.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first (fresh worktree).
- `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`
- `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts`

Keep each run via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All three acceptance criteria met, both test commands green through
run-check, one commit returned with its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

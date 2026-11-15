# Worker brief U2 — reserve-offer refuses routes already in .page-map.json

Worktree: /home/ivan/.akrogon/worktrees/framework/block-changes-u2
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/website-url-blocks/block-changes/plan.md (D4, D6)

## 1. Goal

Deliver plan decisions D4 and half of D6: offer reservation refuses a route
that matches a `.page-map.json` route after trailing slashes are stripped
from both, and its subroutine doc names the new collision source.

## 2. Numbered acceptance criteria

1. `routeInBuiltSite(projectRoot, route)` in
   `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` returns true
   when `<projectRoot>/.page-map.json` exists and any entry's route equals
   `route` under `routeKey` (the shared trailing-slash key), in addition to
   today's src/pages file checks. Absent map → today's result only.
   Malformed map propagates the parse error (no try/catch, no fallback).
   Same `OFFER_ROUTE_COLLISION ... built site` refusal path — `kind:
   'route'`, `owner: 'built-site'`, message unchanged.
2. `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`
   step 3 and the `OFFER_ROUTE_COLLISION` row also name `.page-map.json`
   routes (one short clause each; keep the existing wording style).

Planned tests (committed already, do not edit): `bun run
test:sb-offer-reservation` must be all green, including the new fixtures
`page-map-collision` (map route `/offer-b/` refuses the offer's `/offer-b`)
and `page-map-no-collision` (map present, no matching route, reserves).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` —
  `routeInBuiltSite` (:90-96) and its import of
  `../../_shared/scripts/offer-routes` (import `routeKey` the same way).
- `.claude/skills/_shared/scripts/route-key.ts` — the landed U1 helper.
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` —
  step 3 and the `## Collision Halts` table.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `reserve-offer.ts`: add `import { routeKey } from '../../_shared/scripts/route-key';`
  In `routeInBuiltSite`, read `join(projectRoot, '.page-map.json')` when it
  exists (`existsSync` + `JSON.parse(readFileSync(...))`), and return true
  when any array entry's `route` field satisfies
  `routeKey(entry.route) === routeKey(route)`. Keep the src/pages loop.
- `offer-reservation.md`: extend step 3's collision sentence and the
  `OFFER_ROUTE_COLLISION` row to name `.page-map.json` routes beside
  `src/pages/`.

Owned paths: the two files above only. Prerequisite: U1 landed
(`route-key.ts` exists on your HEAD). No shared test resource with U3.

## 5. Do-not, reasons and exceptions

- Do not edit test files or fixtures — planned tests are A's; a red or
  wrong one returns a mismatch.
- Do not touch `pattern-page-map-writer.cjs`, `family-membership.ts` or
  `page-assembly-finalize.md` — other units own them.
- Do not add a try/catch around the map read — malformed JSON must
  propagate (plan D4; a missing map is the only skipped case).
- Do not change the refusal shape (`kind`, `owner`, message format) —
  criterion 3 pins it.
- A requirement that conflicts with these returns a mismatch with evidence;
  the exception is a revised brief from A.

Restated: no test edits, no paths outside the owned two, no catch, no
refusal-shape change; conflicts are mismatches, not scope changes.

## 6. Ordered steps

1. Edit `reserve-offer.ts` (acceptance 1). Run `bun run
   test:sb-offer-reservation` — expect all fixtures PASS; paste the tail.
2. Edit `offer-reservation.md` (acceptance 2).
3. Commit both files in one commit on the worktree's detached HEAD.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first (fresh worktree).
- `bun run test:sb-offer-reservation`

Keep each run via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Both acceptance criteria met, the fixture runner green through run-check,
one commit returned with its ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief: single-close-contract

## What

A blueprint phase cannot declare both `parallelizable: true` and `repairs_with`: effective-phase resolution refuses it, naming the phase and both flags. `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md` declares `repairs_with` only, as `local-business-website.md` already does. It closes on `advance-phase.ts --gate-handoff` alone, and the close branches that served only the combination are deleted.

## Why

#493: render verify r3 passed with empty repairs, but close demanded `--manifest`, matched only generation records, and then called all 18 pages unfinished, because a shared-component repair changed every page's recorded revision. `test-verify` produces no manifest unit outcomes, so the only path to close was a full page-assembly round with no intended changes. The phase's `parallelizable` flag predates its `repairs_with` and has no unit lane behind it.

## Done-criteria

1. (C) A blueprint whose composed phase list holds a phase declaring both flags resolves to `invalid-selection` with a message naming the phase and both flags, and `advance-phase.ts` refuses with that message.
2. Every shipped blueprint, read from the blueprints tree, resolves, and both `development-render-verify` phases declare `repairs_with: dev-assemble-batch` without `parallelizable`.
3. In a national-brand walk at `development-render-verify` with completed repair-batch records and a passing `test-verify` whose `repairs.json` is bound to its handoff and empty, `advance-phase.ts --from development-render-verify --gate-handoff <that handoff>` advances without `--manifest` (red-first: the base refuses with "is also parallelizable: pass --manifest").
4. A parallelizable generation phase with incomplete manifest coverage still refuses to close. A gate phase whose latest `repairs.json` is non-empty, or bound to a different handoff, still refuses.

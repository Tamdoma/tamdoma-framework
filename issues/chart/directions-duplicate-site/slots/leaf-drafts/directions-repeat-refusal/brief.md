# Brief: directions-repeat-refusal

## What

`validateHomepageDirections` in `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` refuses a directions array that holds more than one row for a configured `site_id`. In the existing coverage block, each row after the first for the same configured site adds one violation. The line names the site, says it is listed more than once, and tells the writer to delete the extra row so one complete row remains. It is collected with the other violations, never an early return. The existing callers carry it unchanged: the `homepage-directions-valid` gate CLI exits 1 and prints it, and `design-prep.ts` emits its plan-only handoff with it in `directions_violations` and in the plan spec's `violations`.

The gate's `description` in `.claude/skills/design-satellite-homepage/verification-gates.json` keeps its existing client/brand/domain and duplicate-direction clauses, and its coverage clause states the outcome the repeat refusal prevents (a site's plan picked by row order, a mixed returned row, an unused row bending the spread counts) and the variation it accepts (any row order with one complete row per site). (A,C,D)

Unchanged: the array shape, the CLI arguments, the gate wiring, rule 1 and Repair mode in `network-plan.md`, and the reader in `design-prep.ts`.

## Why

The network design plan (`00-network/homepage-directions.json`) is written by a model, one row per site, and rule 1 of `network-plan.md` says exactly one row per configured site. Today a site listed twice passes (Tamdoma/tamdoma-framework#596, confirmed at `7f6b9be9a4`). Three harms follow: the check's returned list holds two rows for one site, and its first row mixes both rows' fields; an unused row still counts in the spread checks, so a plan that passes without it can be refused; and `design-prep.ts` picks the site's plan by row order (the last row wins) without a word. The operator chose to refuse the repeat (2026-11-13, `directions 1a`).

## Done-criteria

1. A directions file with two otherwise valid rows for one configured site is refused by the directions check command with exit 1, and its printed line names that site and says to delete the extra row so one complete row remains.
2. Design prep on a network whose stored directions file lists a site twice emits only the plan handoff, and the same violation text the check command prints after the file path appears in that handoff's `directions_violations` and in the plan spec's `violations` (A,D). After the repeat is cut to one row, the next prep run goes on to the site handoffs.
3. A file with exactly one row per configured site passes in any row order, including the committed chain fixture plan `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json`.
4. A file holding a repeat and other problems lists all of them in one refusal, including a repeat together with a missing site.

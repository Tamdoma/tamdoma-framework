# Brief 3: audit routes (default + rendered-variants)

## 1. Goal

Split `test-audit-design-impeccable` into `default` and `rendered-variants` routes per plan D9, D10.

## 2. Numbered acceptance criteria

1. `SKILL.md` frontmatter declares `routes: {default: [phases/whole-skill-default], rendered-variants: [phases/rendered-variant-review]}`; model/effort lines (7-8) untouched.
2. New `subroutines/phases/whole-skill-default.md` runs the existing Process unchanged.
3. New `subroutines/phases/rendered-variant-review.md` runs the brief-2 script, judges P1 (360+1440 functional) and P2 (distinctness across 3), reports the five taste rules as advisory, blocks only on P1 failures and P2 convergence, writes `repairs.json` + revised briefs + `summary.json` under `[output_path]/_variant-review/`, and maps `BROWSER_UNAVAILABLE` to `VALIDATION_BLOCKED`.
4. Execution section (59-61) and Process step 11 (112) log the resolved route instead of `Route: whole-skill`; Process step 6 (107) routes evidence capture appropriately.
5. New `.claude/hooks/tests/audit-routes.test.ts` renders the skill through the real `inject-context.ts`: handoff with no route resolves `default`, `route: rendered-variants` resolves it, undeclared route fails.
6. `bun run test:audit-design-impeccable` still exits 0 (existing behavior preserved).

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/SKILL.md` (full; the Process text moves to the default phase doc)
- `.claude/skills/_shared/scripts/inject-context.ts` (~112-161, route resolution + failure messages)
- One existing routed skill's `subroutines/phases/` doc for the file shape (find via `routes:` grep)
- Brief-2's landed `review-variants.mjs --help`/usage and `plan.md` D9 + Interfaces (summary/repairs shapes)
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- `SKILL.md`: frontmatter `+routes`, Execution section, Process steps 6 and 11 only. Keep everything else byte-identical.
- New `subroutines/phases/whole-skill-default.md`: frontmatter (`name: phases/whole-skill-default`, `parent_skill: test-audit-design-impeccable`) + existing Process body.
- New `subroutines/phases/rendered-variant-review.md`: frontmatter + procedure: run `review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out [output_path]/_variant-review/`; P1 judge per variant from measured JSON at both viewports; P2 compare 3 rendered pages + briefs on structure/type/color/imagery/motion, naming concrete overlaps; shared `hard_requirements`/`industry_frame`/client colors/fonts/re-skin structure never repair targets; taste rules advisory; `BROWSER_UNAVAILABLE` -> `VALIDATION_BLOCKED`; on P1 fail write `repairs.json` kind `functional`; on P2 overlap write revised brief `variant-NN-brief-r1.md` + repairs entry kind `distinctness` with `spec_path` = revised brief; write `summary.json` (`{schema: variant-review-summary-v1, accepted, variants: [{id, file, files, p1, p2, repair, evidence}], recheck: {repaired, p1, p2}}`); `accepted` true only when every variant p1 pass + p2 distinct; recheck after repair runs P1 on repaired variant only + P2 across all 3; second convergence -> `HALT: VARIANTS_CONVERGED`, `repair: halted`, no second repair.
- New `.claude/hooks/tests/audit-routes.test.ts`: bun test spawning real `inject-context.ts` with three minimal handoffs; assert resolved content / failure. Check how sibling hooks tests invoke scripts first and copy the cheapest working pattern.

## 5. Do-not, reasons and exceptions

- Do not alter rule loading, waivers, or sanctions behavior (owned by design-facts-only leaf; SKILL.md lines 72-82 and steps 3, 5, 9, 10 stay byte-identical). Exception: none.
- Do not build `check-review-summary.ts` (brief 4 owns it); the phase doc only names its invocation. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: rule/waver text frozen, checker belongs to brief 4, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Create `whole-skill-default.md` from the current Process body; edit `SKILL.md` frontmatter + Execution + steps 6/11 (criteria 1, 2, 4).
2. Write `rendered-variant-review.md` (criterion 3).
3. Write `audit-routes.test.ts`, run red (e.g. against a bogus route expectation), then green (criterion 5).
4. Run `bun run test:audit-design-impeccable` green (criterion 6), then section 7 commands.

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify` (this is the changed-tests command; there is no `test_changed` script)
- Targeted: `bun test ./.claude/hooks/tests/audit-routes.test.ts` and `bun run test:audit-design-impeccable`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted output of all three commands. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

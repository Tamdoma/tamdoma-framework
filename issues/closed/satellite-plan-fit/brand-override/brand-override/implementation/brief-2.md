# Worker brief 2 — forward `business_name_override` into the persona handoff (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/brand-override-u2` (detached HEAD at the leaf tip `96a29fa14`).

## 1. Goal

`network-plan` forwards a site's optional `business_name_override` into the `generatePersona` handoff so the generated persona uses the configured brand; a site without the field emits no key and keeps its generated name. Plan decisions: D2, D3.

## 2. Numbered acceptance criteria

1. `PlanConfigFull.sites` entries type `business_name_override` as optional `string`.
2. `EffectiveSite` carries `business_name_override` (`string | undefined`), populated from the config site entry (the field lives on the site entry, never `per_site_overrides`).
3. The `generatePersona` `inputs` object includes `business_name_override` only when defined — conditional spread `...(site.business_name_override === undefined ? {} : { business_name_override: site.business_name_override })`, matching the codebase's conditional-spread style (`generate-persona.ts:318-320`, `schemaClient`).
4. `network-plan.ts` typechecks clean under `tsc --noEmit --strict` as configured in section 7.

The leaf's end-to-end forwarding test (`network-plan.test.ts`) is intentionally NOT your command: it also requires the sibling schema change that lands in a parallel unit, so it stays red in this worktree. Do not run it, do not repair it, do not edit tests. If your change alone would not satisfy these criteria, return a mismatch.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `PlanConfigFull` (~line 112-116), `EffectiveSite` + `effectiveSite` (~line 204-227), the `generatePersona` call site (~line 856-870).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:55-95` (`HandoffInputs.business_name_override`), `:301-310`, `:549` — the consumer contract you feed.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.

- `PlanConfigFull.sites`: extend the array element intersection `{ entity_intake?: EntityIntake }` → `{ entity_intake?: EntityIntake; business_name_override?: string }`.
- `EffectiveSite`: add field `business_name_override: string | undefined`; in `effectiveSite` populate `business_name_override: site.business_name_override` (from the config site entry `site`, not the `override`/`per_site_overrides` path).
- In the draw loop's `generatePersona` `inputs` object, add the conditional spread of section 2.3 using the `site` value already in scope (`site` is the `EffectiveSite` for `siteId`).
- Nothing else changes. `generatePersona`'s `PartialHandoffInputs` already types `business_name_override?: string`.

Paths owned: `network-plan.ts` only. Shared test resource: none. Prerequisite units: none (the schema unit lands in parallel; your diff compiles and lands without it).

## 5. Do-not, reasons and exceptions

- Do not forward `working_title` — locked decision: it stays unread; reading it would rename every network that never chose a brand.
- Do not validate the override value in `network-plan.ts` — the schema boundary rejects empty/non-string and `generate-persona.ts:303` enforces the display-name pattern; duplicating either is redundant branching.
- Do not emit the key when undefined — an always-present `undefined` changes the handoff surface for override-free sites; D3's byte-identity guarantee is key-absence.
- Do not touch any other file, including tests or `satellite-ledger.ts`.

Restated: exclusions exist because this unit is only the typed forward; the single exception is a revised brief from A authorizing a different interface.

## 6. Ordered steps

1. Read the three surfaces in section 3 (criteria 1-3).
2. Apply the three edits from section 4 (criteria 1-3).
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed once).
4. Run the section 7 typecheck; expect clean.

Advisory size: 1 file, ~8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, first)
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — must exit 0.

Do not run `bun test ./.claude/skills/arch-plan-satellite-network/test/` — the leaf's planned e2e test needs the sibling schema unit and is A's proof, not yours.

## 8. Done-when, evidence and report

All four acceptance criteria hold, the typecheck exits 0, and your change is committed on the detached HEAD with a conventional message (e.g. `feat(brand-override): forward site business_name_override to persona`). Keep output via `akrogon run-check --name 'u2 typecheck' -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` and cite the printed `check …: <exit> <path>` line in your report. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

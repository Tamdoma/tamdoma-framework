# Plan: segment-pages-are-services

Base `a8cf0aa87` (AKROGON_BASE). Blocker status-pages-get-a-writer (#718) is on main: `992da587b`, `cb9f73bb8` map SECONDARY rows to `custom-page` in every scope. page-plan-carries-identity is still open, so `classify` runs on the tree row (design: whichever lands second converts the call).

Credentials: none named by the design. `akrogon status segment-pages-are-services` prints no `Missing:` line. No paid or live call. Grants: none, no count lines.

## Read first

- `docs/reference-index.md` → IA spine: `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md`
- `issues/chart/local-page-plan/forks/seed-decision-703.md` (locked decision, copied in design.md)
- `issues/chart/local-page-plan/forks/recordings-and-split.md` (Taken point 1: this leaf changes no recorded model output; stage 4 re-record is seo-targets-ia-keyword's)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:384-526` (`entryProblems`, `frontmatterProblems`, `checkPagePlan`)
- `.claude/skills/write-content/scripts/map-unit-types.ts:92-152` (`scopeApplies`, `classify`, `TYPE_RULES`)
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts:146-168,246` (`parseMarketFacts`, `readMarketFacts`)
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts:48-49` (`businessRoute`, the other `ecommerce_model` reader)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:739-751` (Step 4)
- `.claude/skills/arch-create-ia/kit/contracts.md:10-21` (Local Scope registry)
- `.claude/skills/arch-create-ia/SKILL.md:314-334` (Page Plan Check)
- `learnings/LESSONS.md`: no lesson matches this mechanism.

## Decisions

- **D1. Refusal.** `ia-plan.ts` adds `unmappedProblems(context)`. For each tree row in `context.rows` (from `parseIaRows`), `classify(row, scope, hasEcommerce) === null` gives `problem('UNMAPPED_IA_PAGE', '<name> | <TYPE> | <route> | <scope>')`, the same detail the writer prints (`map-unit-types.ts:210`). It joins the list in `checkPagePlan:525`. `classify` is imported from `map-unit-types.ts` beside `parseIaRows` (line 39). `ROLE_TYPES` stays unchanged (scope-split copy rejected by the lock).
- **D2. Scope source** (design "Open for the plan"). `scope = inputs.kind === 'city' ? 'LOCAL' : market.ecommerce_model !== undefined ? 'ECOMMERCE' : 'NATIONAL'`. `inputs.kind` is the reads report kind (`city` on the local route, `area` on national and e-commerce). `context.market` is already `readMarketFacts(files.business)`. This is the same branch order `frontmatterProblems:501-502` uses, so the plan's frontmatter check and the TYPE check judge one scope. The type is `Parameters<typeof classify>[1]`, so `map-unit-types.ts` is not touched.
- **D3. E-commerce addon.** `hasEcommerce = context.market.ecommerce_model !== undefined`, from the same `facts/market.yaml` key `wireframe-scripts.ts:49` reads.
- **D4. Writer Step 4.** `extract-unit-specs.md` Step 4 says to pass `--has-ecommerce` when `<business_data_path>/facts/market.yaml` holds `ecommerce_model`, replacing "when the handoff's `has_ecommerce` is true". Scope argument text is unchanged.
- **D5. Contracts.** `contracts.md:19` becomes `| SERVICE | 🔧 | Service page, including a service sold to one customer segment, with \`page_role: service\` |`.
- **D6. Docs.** `check-page-plan.ts` header code list and `SKILL.md:332` Codes list gain `UNMAPPED_IA_PAGE`. No other text.
- **D7. Tests.** Four new stage 4 cases in `ia-spine.test.ts` (committed `39b2ac757`), on hand copies of the recorded runs (`withRow` appends one tree row and one plan entry). Recorded-plan pass is already proven by `[ia-c1]`, `[ia-c9]` and `[ipd-c1]`.

## Notes for review

- N1. Design/brief agree. No conflict.
- N2. Open limitation, preserved: the writer's scope argument still comes from the handoff `business_scope`. The IA and writer share the TYPE table and the e-commerce key. They agree on scope only when that handoff scope matches the reads kind. A local business with `ecommerce_model` is LOCAL + addon in the IA (D2) but `ecommerce` in `businessRoute` (wireframes). Out of scope, not changed.
- N3. After D4, `write-content/SKILL.md:44` `has_ecommerce` input has no reader in write-content. Left in place (not an owned surface).
- N4. Seen while writing tests: `parseIaRows` strips the emoji but not U+FE0F, so a `🏷️`/`⚖️`/`⚙️` row name keeps a leading variation selector (`page_title` on `custom-page` units). Outside scope. Tests use `📦`.
- N5. Stage 4 recordings become formally stale under the README trigger "any arch-create-ia change" (contracts.md is model-facing). Replays stay green. The re-record belongs to seo-targets-ia-keyword (recordings-and-split Taken 2).

## Interfaces

- `classify(row: IaRow, scope: 'LOCAL'|'NATIONAL'|'ECOMMERCE', hasEcommerce: boolean): UnitType | null` (`map-unit-types.ts:144`), unchanged.
- `MarketFacts.ecommerce_model?: 'B2C'|'DTC'|'MARKETPLACE'|'B2B'` (`business-facts.ts:22`), unchanged.
- CLI output: `check-page-plan.ts` exit 1, one stderr line `UNMAPPED_IA_PAGE <name> | <TYPE> | <route> | <scope>` per unmapped row.

## Waves

One wave, three units with disjoint paths. No unit uses a live fixture, account or site. U1's tests read committed fixtures only.

### Wave 1

- **U1 check-page-plan refusal** (D1, D2, D3, D6). Owns `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` (header comment), `.claude/skills/arch-create-ia/SKILL.md` (Codes line). Test resource: committed ia-spine fixtures. Prerequisite: none (tests already committed).
- **U2 writer Step 4** (D4). Owns `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. Prerequisite: none.
- **U3 contracts SERVICE row** (D5). Owns `.claude/skills/arch-create-ia/kit/contracts.md`. Prerequisite: none.

### Docs checklist

- `arch-create-ia/SKILL.md` Page Plan Check Codes list: add `UNMAPPED_IA_PAGE` (U1).
- `arch-create-ia/scripts/check-page-plan.ts` header code list: add `UNMAPPED_IA_PAGE` (U1).
- `arch-create-ia/kit/contracts.md` SERVICE row (U3, criterion 3).
- `write-content/subroutines/prep/extract-unit-specs.md` Step 4 (U2, criterion 2).
- `test-audit-deliverable/libraries/rules/architecture.md` Page Plan: not affected (no code list, every line is already a finding).
- `fixtures/ia-spine/README.md`: not affected (no recording changes, N5).

## Criteria, observations and proof

Proof command for all mechanical behavior: `akrogon run-check --name spas -- bun test ./.claude/hooks/tests/ia-spine.test.ts` (whole file, about 25 s, 135 tests with the temp implementation). Focused: `akrogon run-check --name spas-focus -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'spas-c'` (seconds). Rerun trigger: any change to `ia-plan.ts`, `map-unit-types.ts`, `business-facts.ts` market parsing, or the ia-spine IA recordings. No model or outside stage.

### Criterion 1: local INDUSTRY refused, national INDUSTRY passes, local segment SERVICE maps to service-page; hand plans with one deliberate break

- Boundary: `check-page-plan.ts` CLI, spawned, on a hand copy of `ia/buffalo/run` and `ia/national/run` with one added row and plan entry; `map-unit-types.ts` CLI on the same Buffalo tree.
- Before: a local INDUSTRY row passes the check and fails four phases later at write-content prep (#703). After: the check exits 1 with one `UNMAPPED_IA_PAGE ... | INDUSTRY | /commercial/restaurants | LOCAL` line.
- Tests: `[spas-c1] a local segment row typed INDUSTRY ...` (deliberate break: the INDUSTRY row; control: the same row typed SERVICE passes and maps to `service-page`), `[spas-c1] a national plan with an INDUSTRY row passes ...`.
- Base red (`check spas-base-red-final: 1 implementation/check-spas-base-red-final-1795056374515-3902062.log`): local case `Expected: 1 Received: 0` at the INDUSTRY status. The national case is green on base (no refusal exists), shown red under break B1 below.

### Criterion 2: e-commerce from `facts/market.yaml` `ecommerce_model`; Step 4 passes `--has-ecommerce` from the same key; recorded plans still pass

- Mechanical part. Boundary: `check-page-plan.ts` CLI on hand copies of `ia/ecommerce/run` and `ia/buffalo/run`, the latter with a scratch business folder whose `market.yaml` gains `ecommerce_model: DTC`.
- Tests: `[spas-c2] check-page-plan takes e-commerce scope from facts/market.yaml ecommerce_model ...` (INDUSTRY refused with `| ECOMMERCE`, COLLECTION passes), `[spas-c2] a local plan reads ecommerce_model presence as the e-commerce addon ...` (PRODUCT row passes with the key, refused with `| LOCAL` without it).
- Base red (same log): e-commerce INDUSTRY `Expected: 1 Received: 0` (`ia-spine.test.ts:3030`), local PRODUCT without key `Expected: 1 Received: 0` (`:3047`).
- Recorded plans still pass: existing `[ia-c1]` (Buffalo), `[ia-c9]` (national, e-commerce), `[ipd-c1]` (all three) in the same whole-file run. Observed at planning with the temp implementation: `check spas-temp-impl: 0 implementation/check-spas-temp-impl-1795056344237-3869245.log`, 135 pass, 0 fail. All three recorded trees map with exit 0 in their own scope under `map-unit-types.ts` (Buffalo LOCAL, national NATIONAL, e-commerce ECOMMERCE).
- Step 4 text: read by the reviewing seat at `extract-unit-specs.md` Step 4. It must name `facts/market.yaml` `ecommerce_model` as the `--has-ecommerce` source. No test: it is a model-read instruction.

### Criterion 3: contracts.md SERVICE row

- Read by the reviewing seat at `.claude/skills/arch-create-ia/kit/contracts.md` Local Scope table, SERVICE row: "Service page, including a service sold to one customer segment", with `page_role: service`. No test (locked operator text in a model-facing table). No consumer greps this row (`grep -rn "Service hub page"` matches only contracts.md:19).

### Conditions checked against the decisions

Each break was a temporary edit to a temp implementation of D1-D3 in `ia-plan.ts`, run with the focused command, then discarded (`git checkout`). No product code was committed.

| Condition | Decision | Case | Red under break |
|---|---|---|---|
| Local plan judged in LOCAL scope (INDUSTRY refused, SERVICE allowed) | D2 | `[spas-c1]` local | B2 scope always NATIONAL: `check spas-break-scope-national: 1 implementation/check-spas-break-scope-national-1795056354491-3892648.log`, `:3005 Expected: 0 Received: 1` (SERVICE control refused) |
| National plan not judged as local | D2 | `[spas-c1]` national | B1 scope always LOCAL: `check spas-break-scope-local: 1 implementation/check-spas-break-scope-local-1795056353936-3892327.log`, `Expected: 0 Received: 1` on the national case |
| E-commerce scope comes from `ecommerce_model`, not from the reads kind alone (kind `area` + addon would let INDUSTRY through) | D2 | `[spas-c2]` e-commerce | B3 scope from kind only: `check spas-break-kind-only: 1 implementation/check-spas-break-kind-only-1795056355108-3893263.log`, `:3030 Expected: 1 Received: 0` |
| E-commerce plan not judged as LOCAL (COLLECTION allowed) | D2 | `[spas-c2]` e-commerce | B1 log above: `Received: "... | INDUSTRY | /for/restaurants | LOCAL"` and COLLECTION `Expected: 0 Received: 1` |
| Addon read from `market.yaml` presence, not a constant | D3 | `[spas-c2]` local PRODUCT | B4 addon always false: `check spas-break-has-ecom-false: 1 implementation/check-spas-break-has-ecom-false-1795056355688-3893663.log`, `:3045 Expected: 0 Received: 1` |
| Refusal runs on tree rows, not only plan entries | D1 | traced | Every tree route must already have a plan entry (`ROUTE_UNPLANNED`), and the cases add both. A row-only check covers every plan entry. No case needed. |
| Same scope as the frontmatter check | D2 | traced | Same branch order as `frontmatterProblems:501-502`, read from the same `context`. |

State lives in one `checkPagePlan` call (one process per CLI run); every case runs the real CLI, so the case runs where the decision's state lives.

## Implement-end checks

- Configured `checks.cheap` (`akrogon run-check --name cheap -- ...framework:verify:cheap`), run by implement-issue.
- Criterion proof: the whole-file ia-spine command above, all green, including the four `[spas-c*]` cases.
- No `merge_checks` or whole-suite requirement added.

## Planning runs kept

- `implementation/check-spas-base-red-1795056291264-3839887.log`: first run, no `node_modules` in the worktree (`Cannot find package 'js-yaml'`). Fixed by the configured setup `bun install --frozen-lockfile --backend=copyfile`. Not a test result.
- `implementation/check-spas-base-red-1795056304979-3851277.log`: base red before the emoji swap (N4).
- `implementation/check-spas-base-red-final-1795056374515-3902062.log`: base red on the committed tests, 1 pass, 3 fail.
- `implementation/check-spas-hooks-typecheck-1795056390146-3906566.log`: `tsc -p tsconfig.hooks.json` exit 0 with the new tests.
- `implementation/check-spas-break-ecom-as-national-addon-1795056356442-3893944.log`: duplicate of B3 (same edit), same red.

## Implementation notes

- 2026-11-19, check.repair F1. Preserve the national primary scope declared by the IA when area reads and an e-commerce add-on coexist. Use that scope in both TYPE and frontmatter checks and take the add-on flag from the market key. This applies the primary-scope requirement in design.md:43 and brief.md:15,18 to the documented national-brand add-on route.

# Review A: h1-family-rule

check.review, 2026-11-24. Base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a`, reviewed head `d9952bed8d5165fe6ca71e5b5068d622be59cde9` (commits `8b90eea67b` test + `d9952bed8d` product).

## Scope checked

Whole diff against plan D1–D7, brief criteria 1–2, design leaf architecture and exclusions, `implementation/report.md`, and live docs.

## Verified

- **C1 mechanical**: `check()` groups plan routes by trimmed exact `record.h1` over non-blank values; `routeFaults` emits `SEO_PLAN_H1_DUPLICATE <route> h1 "<h1>" is shared with <peers>` per member, so a two-route duplicate names both routes. `[seo-c7]` red on base (`check-red-seo-c7-missing-…1932015.log`), green on head inside the 182-pass full-file run (`check-impl-ia-spine-full-…2694361.log`); `[seo-c1]` green keeps the committed sets passing. Breaks shown at planning for scope, naming and same-form grouping (logs under `implementation/`). `akrogon verify` green on head (`check-cheap-…3100322.log`). Trace confirms non-plan rows never group (the loop iterates `routes` only) and blank H1s stay `SEO_PLAN_H1_MISSING`.
- **C2 model-choice record**: the four files read. `on-page-elements-guide.md` "Mapping Guidelines" holds the rule once (`:140-141`), beside the title and description blocks under "Meta Mapping Deliverable" as the corrected design line requires; the two planning-only sentences moved there rather than being deleted. Each of the three "H1 (P4)" sections holds a pointer and only its route-specific line (local keeps the outcome-page sentence); a repo-wide grep for `exact on-page H1`, `no H1 directive`, `main subject in plain words` and `family by family` outside `issues/` hits only the guide. The guide's imperative "Write H1s family by family …" matches the locked rule in substance under the bullets' imperative form.
- **Design exclusions honored**: no `meta-plan-summary.js`/`meta-content-coverage.md`/`verify-spec-contracts.ts`/template change, no record-field or `h1_by_family` addition (C's dissent stays dissent), no `merge_checks` or whole-suite addition.
- **Doc currency**: `SKILL.md` fault list updated in place; no other live doc names the fault codes (remaining hits are recordings and fixture README/meta). No AREA.md in the diff.
- **Proof integrity**: report's commands match plan.md's named proofs, all run on the committed head; test file diff is exactly the planned `[seo-c7]` addition carried by the `Test-Change:` trailer commit; no case skipped or filtered.

## Edges traced, no defect

- Two plan routes normalizing to one key group correctly via `normalizeRouteKey` on both sides.
- A plan route missing its meta row never reaches the dup push (`record !== undefined` guard).
- `peers` excludes the route itself via `members.filter`, so each line's peer list names the other members; a 3+ member group still names every route.
- Case-differing H1s are not "the same H1" under the criterion's exact reading and case-folding would false-positive on intentional brand casing — exact match stands.
- A malformed plan listing the same route twice would emit "shared with <itself>"; the plan is already invalid and no realistic source reaches it — no defect.

## Verdict

`ready`. No Fixes, no Nits recorded.

Last operation below.

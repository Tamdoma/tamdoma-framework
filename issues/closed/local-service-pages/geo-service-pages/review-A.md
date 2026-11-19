---
slug: geo-service-pages
phase: check.review
slot: A
base: d170d9b09680120f5ea474fa2b6ee75f60fc041a
head: 7dc8ac79134504f45cba3404bd3470c681b50652
verdict: nits
---

# Review A: geo-service-pages

## Scope read

- `git diff d170d9b09..7dc8ac791`: 33 files.
- Inputs: brief, design, plan (D1–D12, I1–I4) and `implementation/report.md`.
- Live surfaces:
  - `competition-reads.ts` `planReads`
  - `keyword-research.ts` city page queries
  - every `stamp-page-plan`/`stampPlan`/`writeStampedPlan` caller
  - every `readStampedPlan` caller (`plan-units.ts`, `map-unit-types.ts`)
  - every committed file holding `page_role: geo_area`

## Checks against criteria

- **C1** (brief criterion 1): the gsp-c1 cases are green at head in `check-ia-spine-final-1795061445261-2457307.log`. The deliberate break (geo_service lender key forced to the landing) turned 6/6 red (`check-gsp-c1-break-1795061336012-2438128.log`).
  - `ROUTE_TWICE` sits in `routeProblems`, the existing route check that design point 6 names.
- **C2**: plan-units borrows through `borrows`, and the geo_area `parent` branches are gone from `plan-units.ts` and `resolveStem`. The four byte-equal cases are green at head.
- **C3**:
  - The stamp requires `--phrases`.
  - The three plans were re-stamped and the five copies re-cut by script. The only diff is added `borrows` lines (25 in the Buffalo plan, 16 in each Buffalo scope).
  - The full ia-spine suite is green at head (157 tests in the 196-test run).
  - The five-copies reading is plan N2.
- **C4**: read.
  - `local-pages.md` Geo Service Pages says a row exists only when a business record asks for it. Each page is named under Handoff Notes **Decisions** with its route and record path.
  - `contracts.md` has the SERVICE-AREA-COMBO registry row, the `geo_service` role row, the `borrows` key row and the borrow rule.
  - `ROLE_TYPES.geo_service` is in `ia-plan.ts`.
- `akrogon verify` on 7dc8ac791 is green, as is the receipt line in the report.

## Traced concerns that hold

- **Behavior change for geo_area reads.** geo_area reads moved from `homeReads` to the reads of the lender's pages. For a one-office plan, `/` holds `[home, city/<c>]`, so this could have added a home read.
  - It cannot. `keyword-research.ts:829` gives `city/<c>` the query `homepage.term`. `planReads` (`competition-reads.ts:212`) reads `home` with `homepage.term` at the main office place. Both get the same `readId`, so one read holds both pages. The lender's reads equal `homeReads` on every reachable plan.
- **Stamp callers.** Every caller passes phrases or `[]`: SKILL.md, the harness, the trace and keyword-intent. No other CLI call exists, and no doc gives the old command.
- **Old stamped plans.** Committed `geo_area` plans without `borrows` are only recorded session outputs (`wireframes/buffalo/{run,first}/deliverables/.../scope.yaml`, transcripts, route-facts). No test or replay feeds them to `readStampedPlan`, and the full ia-spine, page-identity and touched-reader runs are green. A consumer plan stamped before this leaf fails loud with `PAGE_PLAN_UNSTAMPED` naming the stamp. That refusal is the page-identity design's point 5.
- **Test changes after planning.** Commit 3dc35a5da adds `--phrases` to three stamp calls and changes no expectation. The cited real output is `missing --phrases`. The keyword-intent and harness call updates are plan D4 interface changes on U1 paths, and both carry trailers.

## Docs

- Changed behavior is documented in: IA `contracts.md`, `local-pages.md`, `SKILL.md`, `site-tree-diagram.md`, wireframe `contracts.md`, `plan-units.md`, the plan-units header, the check and stamp headers, and the fixtures README.
- No `AREA.md` is in the diff.

## Findings

### Nit N1: geo_service parent office not checked

- **Concern:** `contracts.md` says a `geo_service` has `parent` set to its own office's landing page. The check only refuses a parent that is not a `gbp_landing_page` (`PARENT_INVALID`). A geo_service whose `parent` is another office's landing passes.
- **Why deferred:** criterion 1 names no such case. Only a handcrafted plan reaches it. `borrows`, `reads` and the stem all key on `office`, so the wrong parent changes no borrowed read or stem.
- **What would promote it:** a recorded IA run that plans a geo_service under another office's landing, with a downstream consumer reading `parent`.

## Verdict

`nits`

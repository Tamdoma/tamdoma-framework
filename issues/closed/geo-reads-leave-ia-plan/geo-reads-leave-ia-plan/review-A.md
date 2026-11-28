# review-A: geo-reads-leave-ia-plan

check.review, slot A, 2026-11-25. Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`; reviewed head `14a3d6bb48` (branch tip; the verified tree `d3f3057594` plus one empty trailer-only commit).

**State note**: this leaf was `failed` at the first check.review prompt — `seat B was lost 3 times before ending a turn`, a harness/infrastructure loss. The operator recovered it and re-prompted; the diff and head are unchanged (`14a3d6bb48`), so the completed review below stands per the resume rule.

## Verification evidence

- `akrogon verify` on `d3f3057594` (identical tree to reviewed head): `verify leaf d3f3057594a13fbd419018121bdf1de97a3e2da8: green` — receipt in `implementation/`.
- Whole `ia-spine.test.ts`: 195 pass / 0 fail (`check grl-ia-spine: 0`), whole `page-identity.test.ts`: 39 pass / 0 fail (`check grl-page-identity: 0`), both run on `d3f3057594` after every code change.
- `checks.cheap` green (`check grl-cheap: 0`).
- Red-at-planning logs for every new/inverted case exist in `implementation/` (`grl-check-red`, `grl-stamp-red`, `grl-planpages-red`, `grl-docs-red`, `grl-we-c6a-red`, `grl-pci-c1-red` etc.), plus the two deliberate breaks (`grl-stamp-break-red`, `grl-cutscope-break-red`). Worker U3's baseline-red evidence (`baseline-red.txt`) shows we-c6a/pci-c1 red before the fixture change.
- No grants, no paid sessions anywhere in the leaf — consistent with `readiness.yaml grants: []`; the plan's no-fresh-run record is followed: plans restamped by running `stamp-page-plan.ts`, scopes re-cut by running `cut-scope.ts`, verified deletion-only diffs (buffalo) and byte-identity (national/ecommerce) in U3's evidence.

## Diff review against plan decisions and done-criteria

- D1 `stamp-page-plan.ts`: drop keyed on `page_role` inside `stampPlan`'s map; non-geo reads verbatim; header updated. Matches the interface note; `[pci-c1]` drops-reads cases green.
- D2 `ia-plan.ts`: `GeoPage` is `{office, area, facts}`; `homeReads` deleted (verified no other caller — `readHolding`/`OfficePhrases` still used elsewhere); `GEO_READ_MISSING` out of `IaPlanCode` and the `plan-pages.ts` header. `GEO_AREA_SHARED`, join, refusal reasons untouched. The `check-page-plan.ts` header never named `GEO_READ_MISSING` — plan line half-inapplicable, correctly resulted in zero diff there; not a defect.
- D3 `entryProblems`: geo entries refused iff `entry.reads !== undefined` with `READS_MISMATCH <route>` naming the route; non-geo computation byte-identical (verified by reading the diff; the wrong-read non-geo case in the criterion-1 test is green). Mechanism differs slightly from the plan's prose ("expectation is the empty set") but matches the plan's own interface line exactly (`iff entry.reads !== undefined`) — the interface note is the binding shape. No defect.
- D4 `cut-scope.ts`: office-keep parameter added; buffalo passes `BUFFALO_OFFICE`, others `null`. Verified no non-geo entry in the buffalo plan carries a singular `office` key that would newly enter scope — the re-cut scope is exactly the reads-carrying set plus the 16 geo entries, pinned by `[we-c6a]` (42 entries, geo equality with the plan).
- D5: restamp and re-cut done by running the scripts per U3's evidence, never hand-patched; national/ecommerce byte-identical; wireframe inputs re-derived with the lock and cockroach edits, pinned by `[pci-c1]`'s inputs cases.
- D6: prose edits state the rule verbatim where the test pins it; derivation sentences gone.

## Consumers and live surface

- `wireframe-evidence.ts buildParseList` unions `reads` only — geo reads duplicated non-geo reads on all three plans (census recorded in the design), so the parse list is unchanged; `plan-units.ts` returns `facts_only` for geo roles before reading `reads`; `carry-wireframe-briefs.ts`, `keyword-research.ts`, `merge-office.ts` read `office`/`area`/`parent`/`page_role`, never geo `reads`. Verified by grep.
- No other skill doc or script consumes `geo_pages[].read` — verified by grep over `.claude/skills/arch-create-ia/` and wireframe scripts.
- No AREA.md in the reviewed diff.

## Findings

### Fix

None.

### Nit

N1 — `.claude/skills/arch-create-ia/libraries/geo-hierarchy-guide.md` line 7 still reads "Keep the selection's order, office ownership and **borrowed office home read**" and "wireframing infers them from **the borrowed read**". The selection row carries no `read` after D2, so the guide instructs the mapping step to keep a key that no longer exists, and the plan's own verification line claimed "geo-hierarchy-guide holds no such line" — that grep missed it because the guide phrases it as "home read" rather than a `reads` ask. Deferred as a Nit, not a Fix: the guide never tells the model to *write* `reads` on any entry (it speaks of keeping the selection's ownership/order), the phrase "borrowed" already stale-references the `borrows` key removed by geo-pages-own-stem (the staleness is partly pre-existing on main — verified identical at base `bc8ea67550`), and no plan output can be corrupted because the stamp drops any geo `reads` unconditionally and `checkPagePlan` refuses them, so there is no concrete wrong-behavior consequence today. Evidence that would promote it to a Fix: a recorded IA session or handoff note where the model, following this line, writes `reads` on geo entries or emits confusion in Handoff Notes — at which point the stale instruction demonstrably shapes model output.

## Verdict

**ready** — every done-criterion is proven green on the reviewed head, the diff matches the plan's decisions and interfaces, no Fix found; one Nit (N1) recorded above for the recovery pass or a later leaf.



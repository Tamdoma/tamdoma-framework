# Plan: dilutor-page-groups

Slot A synthesis from `brief.md` and `design.md`. An over-cap dilutor URL cited by several pages of one site opens one `dilutor_refresh` idea per page group instead of one per (site, URL); every downstream step (choice file, prepare brief, finalize swap, verify repairs, assembly) acts on the declared `slugs` group.

## Decisions

- **D1 — group formation** (`dilutor-opener.ts`, new exports): `CitingPage = { slug, eligible: string[], linked: ReadonlySet<string> }`; `groupCitingPages(siteId, replaceUrl, pages, tally): CitingGroup[]` in `dilutors.json` row order. Per-page filtered set = `eligible` minus `replaceUrl`, minus `linked`, minus URLs `maySiteTakeUrl(tally, siteId, url)` rejects (a URL the site already carries stays takeable). First-fit: each page joins the first earlier group whose filtered intersection with it stays non-empty, else starts a group. `CitingGroup = { slugs, eligible, linked }` where `eligible` is the **raw** per-page eligibility intersection (replace_url included, so the selector's existing `!== replace_url` and counts keep working) and `linked` is the union over members.
- **D2 — idea shape and selector keys**: `SwapCandidateIdea` gains `slugs: string[]`. `SwapCandidateResult.lists` keys become `${site_id}/${replace_url}/${slugs[0]}`. `idea_id = 'site-dilutor-' + sha256(replace_url + '/' + slugs[0]).slice(0,8)` then `uniqueIdeaId` suffixing. The emitted `UpdateIdea` carries `slugs`; `UpdateIdea` in `update-cycle.ts` gains `slugs?: string[]` on the `dilutor_refresh` branch, and `ledger.schema.json` `dilutor_refresh` allows an optional `slugs` array of unique non-empty strings, `minItems: 1`.
- **D3 — openers** (`rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts`): collect citing slugs from `dilutors.json` rows for the URL as today, read each slug's page body for `linked` targets (missing file links nothing) and its `eligibleByKey` set (`REBALANCE_FIT_PAGE_MISSING`/predeploy equivalent unchanged), call `groupCitingPages`, push one `SwapCandidateIdea` per group. **Pending coverage** replaces the URL-level skip: a citing slug is covered when a pending `dilutor_refresh` on the site's open entry for the same `replace_url` declares it in `slugs`, or when a pending idea has no `slugs` (legacy covers every citing page). Only uncovered slugs group; zero uncovered slugs plans nothing. The same coverage check repeats inside `ideasFor` on the locked ledger (a group is dropped if a pending idea appeared covering any of its slugs — conservative overlap drop). `REBALANCE_SAME_CANDIDATES` keys on the group: a rejected idea for the same `replace_url` whose group (its `slugs`, or every citing page for legacy ideas) equals the new group's slugs **and** whose `candidate_urls` are identical halts before any write.
- **D4 — halt detail**: `REBALANCE_NO_CANDIDATES` and `PREDEPLOY_NO_CANDIDATES` name site, URL, the group's slugs, and the existing four counts verbatim: `eligible_on_citing_pages=`, `after_linked=`, `after_cap=`, `after_reserved=` (counts stay the selector's per-filter sizes over the group's raw intersection and union-linked).
- **D5 — choice contract** (`update-units.ts`): `isValidChoiceFile` gains `slugs?: string[]` on its idea param; when present, `judged_sources` slugs must equal the group order-free, in addition to today's per-source state checks (`null` choice needs `unchanged` on each; non-null needs non-`unknown`). `resolveDilutorEntry`'s `applied` rule becomes: every judged source's current body no longer links `replace_url` in a consistent state — `swapped`, or `unchanged` without `replace_url` (a member that never linked it counts toward applied once the rest swapped; **answers "Open for the plan"**: a never-linked member reads `unchanged`, a valid-but-inert state that must not block applied or the entry could never resolve). `swap.page_slugs` stays `choice.judged_sources` slugs (= the group for grouped ideas).
- **D6 — prepare-briefs** (`prepare-briefs.ts` dilutor loop): for a grouped idea, unit `update.sources` = the idea's `slugs` members that survive keep-set/page-exists (already-swapped members included — their bodies are what the choice judged). The `SOURCE_MISSING` rejection keeps its trigger (no source page still links `replace_url`) but for grouped ideas the **existing choice is validated first**: a valid stored choice suppresses re-emission even when no member links the URL (leaving it for finalize to apply); an invalid choice is deleted and the rejection stands. Legacy ideas keep today's order (sources filtered by link presence, then choice check).
- **D7 — verify repairs** (`verify-network.ts`): `repairBrief`'s `dilutor_choice` sources and unresolved page-repair membership scope to the declared group: grouped idea → `idea.slugs`; legacy idea → today's `swapSources(replace_url)` site-wide scan. The pending-idea membership check at L2319 (`swapSources(...).includes(bucket.slug)`) becomes group-membership for grouped ideas; the applied branch (`outcome.slugs`) is already correct. `swapSources`, `updateFindings`, `applyDilutorResolutions`, and the overlap row/halt logic are unchanged — they consume `resolveDilutorEntry` and `outcome.slugs`, which D5 drives.
- **D8 — assembly** (`assemble-page.ts` `swapContexts`): an applied idea contributes a context only when `outcome.slugs` is absent (legacy) or names the slug; the pre-repair source body lookup is unchanged.
- **D9 — consumers proven unchanged**: `finalize-network.ts` (`resolveCycleSite`, `applyDilutorSwaps` on `swap.page_slugs`), overlap carriers read from `dilutors.json`, `link-allocator.ts`, `network-plan.ts`, `proposal-inputs.ts`, `check-review-edit.ts`. Proven through the real finalize→verify path by T-V1/T-V3 rather than by inspection.
- **D10 — docs**: `dilutor-choice.md` states the group rule (judged_sources equal `slugs`, one unit per group), `repair-links.md` scopes swap repairs to the group naming the page, runbook `rebalance_dilutors`/`predeploy_dilutor_swap` entries name page groups and limit the fit-refresh remedy to `eligible_on_citing_pages=0` page-level shortage. Only these surfaces; `topic-fact-docs.test.ts` scans the same files, so wording must not drop the literal pins the docs test asserts (`slugs`, `judged_sources`, group, the four counts, `dilutor_swap_pending`).

## Read-first

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (selectSwapCandidates ~L200–310, `lists` key ~L299)
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (pending skip ~L81–89, citing/linked/eligible block ~L94–117, halt ~L129–138, ideasFor ~L155–182)
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (same shape)
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (`choiceSourceState`, `isValidChoiceFile`, `resolveDilutorEntry` ~L20–112)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (dilutor loop ~L505–560)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`swapSources` ~L988, `updateFindings` ~L997, `applyDilutorResolutions` ~L1061, `repairBrief` ~L2194–2345, overlap block ~L2424–2590)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`swapContexts` ~L253)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`UpdateIdea`), `schemas/ledger.schema.json` (`$defs.update_idea`)
- `.claude/workspaces/seo/satellite-network/runbook.md` (the two entries)

## Units and waves

| Unit | Owned paths | Shared test resource | Needs |
|------|-------------|---------------------|-------|
| U1 contract + grouping | `dilutor-opener.ts` (`CitingPage`, `groupCitingPages`, `SwapCandidateIdea.slugs`, selector keys), `update-cycle.ts`, `ledger.schema.json` | `dilutor-opener-select.test.ts`, `ledger-schema.test.ts` | — |
| U2 openers | `rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts` | `rebalance-dilutors.test.ts`, `predeploy-dilutor-swap.test.ts` | U1 |
| U3 choice/apply | `update-units.ts` | `update-units.test.ts` | U1 (UpdateIdea type) |
| U4 briefs/verify/assembly | `prepare-briefs.ts`, `verify-network.ts`, `assemble-page.ts` | `prepare-briefs.test.ts`, `verify-network.test.ts`, `assemble-page.test.ts` | U1, U3 (resolveDilutorEntry rule) |
| U5 docs | `dilutor-choice.md`, `repair-links.md`, `runbook.md` | `dilutor-page-groups-docs.test.ts` | U2–U4 (final rule wording) |

- Wave 1: U1
- Wave 2: U2, U3 (disjoint paths)
- Wave 3: U4, U5 (disjoint paths)

## Criterion → observation

**C1** — two pages with disjoint eligible sets on one over-cap carrier get two ideas with their own `slugs`/candidates where the base halts `REBALANCE_NO_CANDIDATES`; same in predeploy.
Boundary: `main` of both openers over seeded `dilutors.json`/eligibility fixtures. Before: all-page intersection is empty → halt. After: `[page-a]` group (NEW_A, NEW_B) and `[page-b]`/`[page-d]` group (NEW_C).
Proof: `akrogon run-check --name tests -- bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — cases `disjoint eligible sets on one site open one grouped idea per group where the base halts` (rebalance, two distinct `site-dilutor-` ids) and `disjoint eligible sets on one citing site open one idea per group` (predeploy, receipt lists 2 ideas, `slugs` [[page-a],[page-d]]). Size: seconds. Rerun: openers, `dilutor-opener.ts`.

**C2** — {A},{B},{A} → two groups assigned disjointly; {A,B}/{A,C} with A linked on first → groups on what remains; shared candidate → one idea; carrier URL at cap stays takeable.
Boundary: `groupCitingPages` directly plus `main` end-to-end. Cases: `eligible {A},{B},{A} pages form two groups the selector assigns disjointly`, `a candidate already linked on the first page is removed before grouping`, `citing pages sharing a candidate keep one idea, and a carrier URL stays takeable` (rebalance file); `groupCitingPages` describe (first-fit, union `linked`, cap rejection, carrier reuse, exhausted page starts own group) in `dilutor-opener-select.test.ts`. Proof: same command plus `./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts`. Rerun: `dilutor-opener.ts`.
Kept-condition cases (shown red by temp-editing the new code during implementation):
- linked exclusion before grouping: drop `!p.linked.has(u)` from the filtered set → `{A,B}/{A,C}` case keeps one group, fails expecting two.
- cap rejection: drop `maySiteTakeUrl` from the filtered set → `pages sharing only A split` fails (one group).
- carrier bypass: drop the `carriers.has(siteId)` bypass → `A already carried by s4 stays takeable` fails (split).

**C3** — group with no takeable candidate halts naming site, URL, slugs, four counts; ledger byte-identical.
Case: `a group with no takeable candidate halts naming site, URL, group slugs and the four counts` (page-a eligible `[U]` only, page-b `[U,NEW_B]` → exhausts `[page-a]` group). Proof: rebalance test command. Rerun: openers, selector.
Kept-condition: temp-edit the halt detail to drop `slugs` → the `page-a`-naming assertion fails.

**C4** — each group's choice/brief/repair scope; null rejects only its group; site stays an over-cap carrier until every group applies.
Boundary: real `finalize-network` then `verify-network` over a multi-site repo (`verify-network.test.ts` `dilutor page groups` describe).
- `the site stays a carrier while a group is unresolved and drains after every group applies`: site-4 with applied g1 + pending g2/g4 (valid choices) + g3 (judged on membership outside its group); finalize applies g2/g4 only; verify logs `dilutor_overlap: U_OVER` with the stale-choice repair brief scoped to `['page-03']`; re-judge g3 → finalize → overlap line gone.
- `page repair membership and stale-choice sources scope to the declared group`: stale-choice briefs for g1/g2 carry only their own member; page-02's repair brief carries exactly `['idea-g2','idea-g3']` (its pending group + the applied one naming it), never `idea-g1`.
- `a null choice rejects only its group while a sibling group swap lands` (through `runVerify`'s `applyDilutorResolutions`): g1 null → `rejected/NO_REPLACEMENT_CHOSEN`, g2 → `applied`, g3 (out-of-group judged) stays `pending` and its row is never swapped.
- `swapContexts` unit-level: applied ideas whose `outcome.slugs` omit the page contribute no context (`assemble-page.test.ts`).
- `update-units` unit-level: judged_sources membership equality (order-free, missing, extra); never-linked member counts toward applied.
- `prepare-briefs` unit-level: sources cover the whole group (swapped member included); valid choice suppresses re-emission before SOURCE_MISSING; invalid choice → `SOURCE_MISSING` rejection.
Proof: `bun test` on `verify-network.test.ts`, `assemble-page.test.ts`, `update-units.test.ts`, `prepare-briefs.test.ts`. Rerun: those scripts.
Kept-condition cases (temp edits during implementation):
- group-scoped membership: revert the L2319 check to `swapSources` → page-02 repair brief wrongly lists `idea-g1`, test fails.
- group-scoped stale sources: revert repairBrief sources to `swapSources` → g1's brief gains `page-02`, test fails.
- never-linked applied: revert D5's `applied` rule to `every === 'swapped'` → T-U2 fails.
- choice-before-SOURCE_MISSING order: revert D6 ordering → T-B2 valid-choice arm fails (SOURCE_MISSING instead of suppression).

**C5** — rerun semantics and idea_id.
Cases: `a rerun with a pending group adds an idea only for uncovered pages` (pending `[page-a]` + new page-b → exactly one new idea `slugs:['page-b']`); `full pending coverage adds nothing, and a legacy pending idea covers every citing page` (arm 2: pending `slugs`-less idea → no new idea); `REBALANCE_SAME_CANDIDATES halts only for a rejected idea of the same group` (same-group identical list halts; different-group identical list passes with two ideas); `idea_id is stable for the same URL and first slug and differs across first slugs` (`sha256(U + '/' + firstSlug)`). Proof: rebalance test command. Rerun: `rebalance-dilutors.ts`, `dilutor-opener.ts`.
Kept-condition cases:
- E1 pending coverage: temp-edit the covered-slug computation to always-empty → the rerun test's `ideas.length === 2` fails on a re-opened duplicate (demonstrated on base at plan time by deleting the URL-level skip: existing `criterion 4` test failed — see Red record).
- SAME_CANDIDATES group keying: temp-edit the rejected-check to ignore group equality → the different-group arm halts wrongly.
- legacy coverage: temp-edit coverage to skip `slugs`-less ideas → legacy arm opens a duplicate.

**C6** — schema and docs.
`ledger-schema.test.ts`: valid grouped idea accepts; `slugs`-less accepts (legacy); `[]`, `['']`, `['a','a']` reject. `dilutor-page-groups-docs.test.ts` (new file): literal pins on `dilutor-choice.md`, `repair-links.md`, both runbook entries.
Proof: `bun test ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts ./.claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts`. Rerun: schema file, the three doc files.
Note: the rejects-`slugs` cases pass on base for the wrong reason (unknown property); the discriminating guard is the accepts-`slugs` case, which is red today.

## Affected docs

- `subroutines/units/dilutor-choice.md` — judged_sources equal the idea's `slugs` group; the unit resolves one group's candidates.
- `subroutines/targeted/repair-links.md` — swap repairs scope to the group naming the page.
- `.claude/workspaces/seo/satellite-network/runbook.md` — `rebalance_dilutors` entry names page groups, the four counts, and limits the fit-refresh remedy to `eligible_on_citing_pages=0`; `predeploy_dilutor_swap` names the group rule.
- No human docs affected.

## Implementation notes

- 2026-11-04 check.repair: brief criteria 4–5 require a resolvable whole-group choice. If a declared member cannot be supplied after pruning, reject `SOURCE_MISSING` rather than emit a partial group that cannot pass membership validation (review-A F2).

- Pending coverage and the SAME_CANDIDATES group check run twice: once at plan time (`ctx.ledger`) and once inside `ideasFor` against the locked ledger. Keep one small predicate (`coveredSlugs(current, siteId, replaceUrl)`) next to `pendingIdeas` in `dilutor-opener.ts` so the two call sites cannot drift.
- `ideasFor` dropping: re-evaluate each planned group's coverage on `current`; drop a group whose any slug is newly covered (or all-slugs legacy pending exists). Full-coverage sites produce `[]`.
- Legacy rejected ideas count as group = all currently citing slugs for SAME_CANDIDATES (design 3a's "every source page the idea names today" reading, restricted to rejected comparisons).
- `SwapCandidateIdea.slugs` also feeds the `lists` key everywhere `lists.get`/`has` is called — both openers must be updated together or lookups silently miss.
- `selectSwapCandidates` itself needs no algorithm change: only its key expression and the `SwapCandidateIdea` shape.
- Grouped-idea choice units emit `slugs` members that exist in keep-set/page files; if pruning removed a group member, sources shrink below the group and a valid stored choice (judged equal to full `slugs`) still validates — that is intended: the choice stays judged on the group it was given.
- `update.sources` for grouped dilutor ideas in verify `repairBrief` likewise uses `idea.slugs` directly (design B F3), not a re-scan of which pages still link the URL.
- No migration: legacy ideas already in flight keep every site-wide behavior (`slugs` absent paths all preserved).

## Red record

All runs through `akrogon run-check` under the worktree base; logs under `implementation/`.

Planned runs (intended reds):

- `check plan-groups-rebalance: 1` — all 9 new `dilutor page groups` cases fail (grouping absent; grouped fixture ledgers rejected `LEDGER_SCHEMA_INVALID`; `idea_id` keyed on URL only); 12 existing pass.
- `check plan-groups-predeploy: 1` — `disjoint eligible sets` case fails via `PREDEPLOY_NO_CANDIDATES` (all-page intersection empty); 10 existing pass.
- `check plan-groups-select: 1` — module load error `Export named 'groupCitingPages' not found`; whole file unrun.
- `check plan-groups-update-units: 1` — `judged_sources must equal the declared group` (subset accepted) and `never-linked member counts toward applied` (every-swapped rule); 11 existing pass.
- `check plan-groups-prepare: 1` — group-sources case `PREP_LEDGER_SCHEMA_INVALID`; choice-ordering case `PREP_LEDGER_SCHEMA_INVALID`; 44 existing pass.
- `check plan-groups-assemble: 1` — `applied ideas whose outcome slugs omit the page contribute no context` (context leaks across pages); 87 existing pass.
- `check plan-groups-verify: 1` — all 3 `dilutor page groups` cases fail (`LEDGER_SCHEMA_INVALID` on grouped ledgers; page-repair membership scoping shows `idea-g1` wrongly included); 122 existing pass.
- `check plan-groups-schema: 1` — accepts-grouped case fails `additionalProperties: slugs`; legacy accepts; slugs-reject cases pass on base (traced, not discriminating).
- `check plan-groups-docs: 1` — all 4 doc-pin cases fail (runbook/subroutine entries lack group wording).

Kept-condition temporary-edit reds (edits discarded, not committed):

- `check demo-pending-skip: 1` — URL-level pending skip deleted in `rebalance-dilutors.ts`: existing `criterion 4: a second run while the ideas are pending opens no new idea` fails (duplicate idea written). Demonstrates the E1 coverage condition on base; post-change the same demo reruns against the covered-slug computation.

Traced, not demonstrated: E2 (choice-before-SOURCE_MISSING order) and E3/E4 (group-scoped verify sources/membership, never-linked applied rule) target new-code orderings — their reds are the planned test failures on base plus the temp-edit demos listed per criterion during implementation.

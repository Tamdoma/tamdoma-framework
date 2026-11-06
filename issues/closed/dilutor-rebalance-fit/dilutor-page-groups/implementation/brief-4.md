# Brief U4: group-scoped briefs, verify repairs and assembly

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-page-groups-u4 (detached HEAD at the leaf branch; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Implement plan decisions D6–D8: prepare-briefs covers a grouped idea's whole `slugs` group and validates an existing choice before refusing `SOURCE_MISSING`; verify-network repair briefs scope stale-choice sources and page-repair membership to the declared group; `swapContexts` ignores applied ideas whose `outcome.slugs` omit the page.

## 2. Acceptance criteria

The planned tests on the branch are the contract:

- `prepare-briefs.test.ts` `dilutor-page-groups` cases: the choice unit's `update.sources` covers the whole `slugs` group including an already-swapped member; a valid stored choice suppresses re-emission even when no member still links `replace_url`; an invalid stored choice on the same no-links group deletes the choice file and rejects the idea `SOURCE_MISSING`.
- `verify-network.test.ts` `dilutor page groups` describe: carrier drains only after every group applies; stale-choice repair briefs carry only their own group's member; page-02's page-repair brief lists exactly the pending and applied ideas naming it; a null choice rejects only its group.
- `assemble-page.test.ts` `swapContexts page scoping`: applied ideas whose `outcome.slugs` omit the slug contribute no context.
- All pre-existing cases in the three files keep passing.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — dilutor loop ~L505–560 (sources filter, `SOURCE_MISSING`, choice check, unit emission)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `swapSources` ~L988, `repairBrief` page-unit branch ~L2311–2330 and choice-unit sources ~L2333–2343
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `swapContexts` ~L255
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `isValidChoiceFile`/`resolveDilutorEntry` now take `slugs` (U3, on the branch)
- The three test files' `dilutor-page-groups`/`dilutor page groups`/`swapContexts page scoping` cases
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Paths this unit owns:

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`

Must land first: U1 (idea `slugs`), U3 (`isValidChoiceFile` group membership, `resolveDilutorEntry` applied rule, `slugs: idea.slugs` already threaded into prepare-briefs' literal).

Changes:

1. **prepare-briefs.ts** (dilutor loop only). Keep the legacy path byte-for-byte when `idea.slugs` is absent. When present:
   - Compute the stored choice first (`choiceRel`/`choiceAbs`, same paths). If it exists, parse and validate via the already-threaded `isValidChoiceFile`; valid → `continue` (no unit, no rejection); invalid → `out.choiceDeletes.push(choiceAbs)`.
   - Then membership check: the group's member slugs that survive `manifest`/keepSet/`pageExists` (same gates as today's slug filter, applied to `idea.slugs` instead of the link scan). If **no member body links `replace_url`** → `SOURCE_MISSING` rejection (same reason/detail shape: `'no current body links ' + idea.replace_url`) and `continue`.
   - Otherwise emit the unit exactly as today, but `update.sources` maps the member slugs (not the link-filtered slugs) to `{ slug, body_sha256, body }`.
   Note: today's `sources` computation becomes the membership/link probe for grouped ideas; legacy ideas keep the current sources = linking pages behavior.
2. **verify-network.ts** `repairBrief`:
   - Page-unit pending branch (~L2320): replace `swapSources(site, entry.idea.replace_url).includes(bucket.slug)` with the declared group for grouped ideas — `(entry.idea.slugs ?? swapSources(site, entry.idea.replace_url)).includes(bucket.slug)`. Applied branch (`outcome.slugs`) unchanged.
   - Choice-unit sources (~L2333): for grouped ideas map `entry.idea.slugs` to bodies instead of `swapSources`, keeping the same `{slug, body_sha256, body}` objects and the missing-page filter. Legacy ideas keep `swapSources`.
   - Nothing else in verify changes: `swapSources`, `updateFindings`, `applyDilutorResolutions`, the overlap block are unchanged consumers.
3. **assemble-page.ts** `swapContexts`: after the applied-status checks, skip the entry when `entry.outcome.slugs !== undefined && !entry.outcome.slugs.includes(slug)`.

## 5. Do-not, reasons and exceptions

- Do not change `swapSources`, `updateFindings`, `applyDilutorResolutions`, `resolveCycleSite`/finalize, the overlap/halt logic, or `resolveDilutorEntry`: proven-unchanged consumers per design carrier accounting (B F6).
- Do not change the legacy (no-`slugs`) path's ordering or emitted shapes.
- Do not reorder `SOURCE_MISSING` before the choice check for legacy ideas; only grouped ideas get choice-first ordering.
- Do not write or edit tests; a red planned test once code is correct returns a mismatch.
- Do not touch `dilutor-choice.md`, `repair-links.md`, `runbook.md` — U5 owns docs.

Reasons restated: the choice-before-refusal order is a locked design correction (B F2) that only applies to groups; legacy behavior must stay byte-compatible for in-flight ideas.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `assemble-page.ts` one-line scoping.
3. `verify-network.ts` two scoping changes in `repairBrief`.
4. `prepare-briefs.ts` grouped branch (choice-first, member sources, no-links rejection).
5. Run §7 until green.

Advisory size: about 3 files and under 15 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`

## 8. Done-when, evidence and report

Every test in the three files passes. Commit your chunk (`feat(dilutor-page-groups): group-scoped briefs, repairs and assembly` or similar; no test files change, no `Test-Change:` trailer). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>

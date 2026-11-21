# Plan: proposal-binding-scope

Source: Tamdoma/tamdoma-framework#725. Route: serial-solo (one unit, one wave). No model stage, no recording, no grant, no credential (`akrogon status` prints no `Missing:` line; the design names no variable).

## Read first

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:179-211` (`readRecordedDilutorFits`, `ProposalSite`)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1187-1192` (caller), `:1202-1211` (its `previewSiteDraws` call), `:1423-1429` (`recordedSiteFits` reader)
- `.claude/skills/_shared/scripts/site-draws.ts:655-666` (`simLedger`, cycles dropped when not live), `:826-831` (caller)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:1-20` (`UpdateIdea`, `CycleIdea`), `:156-161` (`openCycleSite`)
- `.claude/skills/admin-satellite-republish/scripts/republish.ts:74-130` (republish entry: own hash, `ideas: []`)
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:847-1050` (`recordSwapIdeas`, the swap's ledger writer)
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` (fixture network, criterion 4 cap test as the proposal shape)
- Grounding gap: the registered config names no `grounding.index`; `docs/reference-index.md` exists and holds nothing on this reader. `learnings/LESSONS.md` has no lesson on this binding (searched drip, republish, dilutor, network-plan).

## Decisions

- D1. The reader takes the open entry, not a hash. New signature: `readRecordedDilutorFits(networkId: string, openEntry: (siteId: string) => CycleSite | undefined)`. It binds a proposal site only when `openEntry(siteId)` exists and one of its `ideas` has `idea.kind === 'new_article'`; then it compares `sha256(stableJsonForHash(site))` with `entry.suggestions_sha256` and refuses `PROPOSAL_BINDING_MISMATCH` as today. Every other proposal site is skipped (no fits entry). The rule lives in the reader only (design: "the callers pass the open entry and the reader decides").
- D2. Callers: network-plan.ts passes `(siteId) => openCycleSite(ledger, siteId)?.site`; site-draws.ts passes `(siteId) => (simLedger === null ? undefined : openCycleSite(simLedger, siteId)?.site)`. `CycleSite` is imported from `update-cycle.ts` into link-allocator.ts (type-only import).
- D3. Unbound sites get no entry in the returned map. Both consumers already read `fits?.get(siteId)?.get(ideaId)` as undefined for an absent site (network-plan.ts:1423-1429, site-draws.ts:1304-1305), so the digest draw stays for them. No consumer change.
- D4. The three comments that state the old rule (link-allocator.ts:188-191, network-plan.ts:1187-1188, site-draws.ts:826-827) are rewritten to the new rule in the same diff. They sit inside the owned lines.
- D5. Unchanged (design): every `suggestions_sha256` writer, the ledger schema, `CycleSite`, drip-proposal.json's lifecycle, run-drip-cadence.ts's own `input_binding` check. The engine's `PROPOSAL_BINDING_MISMATCH` (run-drip-cadence.ts:445-446, 617) is a different check and stays.
- D6. Fixture producers. Republish entries come from the real `republishSite`. The swap entry comes from the real swap ledger writer `recordSwapIdeas` with a real `loadSwapContext` and `deployedEntryPlacement`, fed one grouped `dilutor_refresh` idea and the hash `sha256('predeploy-dilutor-swap:' + failedUrl)` that predeploy-dilutor-swap.ts:307 passes. The swap's `main` is not run: it scans written page bodies under `04-content/pages/`, which a planned-only fixture network has none of, and the row it writes is the same `recordSwapIdeas` row. The drip entry is built as drip apply writes it (proposal entry hash, deployed baseline), as the existing cap test does.
- D7. Proof boundary (design): `runPlan` (real run and `preview: true`, the in-process form of `network-plan.ts --preview`) and `previewSiteDraws` called directly with `live: true`. The network is made live (09-deploy row, deployed snapshot with a 64-hex revision, `current_state: 'live'`) because `previewSiteDraws` drops cycles on a not-live network and `republishSite` refuses a not-live site.
- D8. Tests extend `dilutor-fit.test.ts` (existing staged fixture and helpers); the commit carries a `Test-Change` trailer.

Brief/design conflict: none found.

## Interfaces

```ts
// link-allocator.ts
export function readRecordedDilutorFits(
  networkId: string,
  openEntry: (siteId: string) => CycleSite | undefined
): Map<string, Map<string, RecordedDilutorFit[]>> | null;
```

## Waves

Wave 1 (serial-solo, A implements):

- U1. Owns `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/_shared/scripts/site-draws.ts`. Shared test resource: none (temp project roots). Depends on: the test commit on this branch. Done when D1-D4 hold and the commands below pass.

Docs: no agent or human doc states the planner's binding rule (grep over `.claude/**/*.md` and `docs/` for `suggestions_sha256` and the planner binding finds none; the `PROPOSAL_BINDING_MISMATCH` lines in admin-satellite-publish-cadence and write-satellite-publish-cadence docs describe the engine's `input_binding` check, D5). Only the code comments in D4 change.

## Criteria, observations and proof

All three run with one command, size seconds (about 2 s for the three cases, full file under a minute):

`akrogon run-check --name pbs-criteria -- bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts -t "proposal-binding-scope"`

Rerun trigger: any change to link-allocator.ts, network-plan.ts, site-draws.ts, update-cycle.ts, republish.ts, dilutor-opener.ts or the test file. Implement end also runs the whole file once (`bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`) because the criterion-4 cap test there carries a proposal plus unbound `'a'*64` entries and must stay green; plus the configured `cheap` check.

### C1. Republish and swap entries in an open drip cycle plan; the bound site keeps its fit

- Test: `proposal-binding-scope criterion 1: ...` in dilutor-fit.test.ts.
- Boundary and state: planned live network; drip-proposal.json lists site-1..4 (site-3 has one `new_article` with a recorded `dilutor_fit`). Open cycle `drip-cycle`: site-3 drip entry bound with the `new_article` idea, site-4 drip entry with no idea, site-1 added by `republishSite` (kind `add`), site-2 added by `recordSwapIdeas` (kind `add`, `dilutor_refresh`). After: `previewSiteDraws` returns no run failure, `runPlan` preview and real run complete, site-3's `bound-fit-article` dilutors equal the recorded fit URLs.
- Product failure caught: #725, a republish or swap entry refused as unbound proposal mismatch; and a scope rule so narrow the bound fit stops landing.
- Red on main (planning run): `check pbs-main-red: 1 .../implementation/check-pbs-main-red-1795108808753-2389452.log`, failing at `previewSiteDraws` with `PROPOSAL_BINDING_MISMATCH` `site_id: "site-1"` (the republish entry).
- Conditions checked:
  - Unbound entries (republish, swap, drip with no `new_article`) must not refuse. Decision D1 skips them. Case: C1 test, red on main above.
  - The bound entry must still give its fit (the binding stays, not removed). D1 keeps the fits entry for bound sites. Violation edit (skip every entry, `if (entry === undefined || entry.ideas.length >= 0) continue;`): `check pbs-break-skip-all: 1 .../implementation/check-pbs-break-skip-all-1795108835527-2414809.log`, C1 red at "the bound site appended page keeps its recorded fit".
  - Kept state: the reader runs once per `runPlan` in network-plan.ts and once inside `previewSiteDraws`; both see the same ledger read before pass 1 (`applyIdeaDecisions` runs later and changes `planned_slug` only, never `idea.kind`), so the decision cannot change between the two reads. The C1 test runs all three paths in one process.
- Sketch check: with D1-D2 applied temporarily, all three cases pass: `check pbs-sketch-green: 0 .../implementation/check-pbs-sketch-green-1795108824333-2403158.log`. The sketch was discarded before the test commit.

### C2. A republish cycle after a closed drip cycle plans while drip-proposal.json remains

- Test: `proposal-binding-scope criterion 2: ...`.
- Boundary and state: drip cycle with site-3's bound entry, closed (`discarded`); proposal file kept; `republishSite(site-1)` opens `republish-<uuid>`. After: `previewSiteDraws` no run failure and `runPlan` preview completes.
- Product failure caught: every later republish cycle on a network that once ran drip refusing.
- Red on main: same log as C1, `PROPOSAL_BINDING_MISMATCH` `site_id: "site-1"`.
- Condition: closed entries must not bind. `openCycleSite` returns only `state: 'open'` entries of the last cycle and the reader binds only what it returns (D2). The republish entry has `ideas: []`, so D1 skips it.

### C3. A bound `new_article` entry whose proposal entry changed still refuses, naming the site

- Test: `proposal-binding-scope criterion 3: ...`.
- Boundary and state: open drip entry for site-3 bound to its original proposal entry; the proposal file is then rewritten with that article's title changed. After: `previewSiteDraws` throws with `PROPOSAL_BINDING_MISMATCH` and `details.site_id === 'site-3'`; `runPlan({ preview: true })` rejects the same way.
- Passes on main (behavior exists). Deliberate break (drop the `refuse` block, scope rule applied): `check pbs-break-drop-check: 1 .../implementation/check-pbs-break-drop-check-1795108837556-2417666.log`, C3 red with "Received: previewSiteDraws completed". Skip-all break also turns it red (log above).
- Condition: a bound entry must refuse on every path. The rule sits in the one reader both callers use (D1-D2), so no caller can bypass it.

## Open limitation

The swap's `main` CLI is not exercised (D6); its row writer is. A live consumer network that holds a `new_article` drip entry whose proposal entry was edited still refuses, by design.

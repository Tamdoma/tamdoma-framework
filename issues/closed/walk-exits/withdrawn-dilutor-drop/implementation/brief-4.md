# Sub-brief U3+U5+U8 — finalize drop resolution, prepare-briefs skip, doc moves

## 1. Unit name

`finalize-drop` (U3+U5+U8 of leaf withdrawn-dilutor-drop, wave 2)

## 2. Owned paths

You may modify ONLY:

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`
- `.claude/workspaces/seo/satellite-network/RUNBOOK.md`
Any other needed change belongs to another unit or is a mismatch. You may
NOT edit any test file. Do not `git add` anything outside your owned paths.

## 3. Preconditions and dependencies

- Creation commit: the leaf lane HEAD at spawn time, which contains the
  wave-1 base `cf643c890c`, the wave-2 red-first tests `1c7af322cb`, and
  the integrated wave-1 implementations: U1 (dilutor-opener empty-candidate
  selection) and U4 (`DilutorSwap.dilutor_url` widened to `string | null`
  in `arch-plan-satellite-network/scripts/link-allocator.ts`, null arm in
  `applyDilutorSwaps` stripping `replace_url` rows; schema `minItems: 0`).
- U2 (parallel worker, same wave) implements the same drop inside
  verify-network.ts. Your finalize implementation is independent of it.

## 4. Goal and done-criteria

Brief criterion 9: finalize applies the drop before building the manifest.
Plus prepare-briefs candidate-less skip and the doc moves.

### U3 — finalize-network.ts

1. `resolveCycleSite` (currently ~283): for a pending `dilutor_refresh`
   idea whose `replace_url` is in the ledger's `withdrawn_dilutors` and
   which has no valid choice for a non-withdrawn candidate — including a
   valid null choice on the withdrawn URL — resolve it as a DROP, not as
   `NO_REPLACEMENT_CHOSEN`: the outcome is
   `{status: 'applied', slugs: <union scope>, dilutor_url: null}` and the
   drop is expressed as a `DilutorSwap` with `dilutor_url: null` in
   `out.swaps` so the existing `applyDilutorSwaps` pass strips rows.
   A stored `rejected` outcome never reprocesses (finalize only reads
   pending). A mixed list with a live non-withdrawn candidate NEVER drops.
2. Union scope for the drop: `slugs` is the deduplicated, sorted union of
   `idea.slugs ?? []`, the `dilutors.json` rows carrying `replace_url`,
   and the slugs of current body pages linking `replace_url` — use
   `bodyOf`/`swapSources`-style helpers already in the file. The point:
   every row carrying the URL loses it, never just the judged_sources.
3. Ordering: the resolution must move AHEAD of manifest construction in
   the outputs flatMap (currently ~470-520: `dilutorsDoc` loads, then
   `pages`/`placed`/`manifest` build, then `resolveCycleSite` runs).
   Restructure so cycle resolution runs first and `manifestEntry` reads
   the post-drop dilutors document — neither the manifest `links` nor
   `placed_dilutor_urls` may carry the dropped URL. Non-drop behavior
   must stay byte-identical (a run with no drops produces exactly the
   manifest it produced before your change).
4. The dilutors-file write condition (`cycle.outcomes.swaps.length === 0`)
   already covers drops because drops ride `out.swaps`; keep it.

### U5 — prepare-briefs.ts

5. In `resolveSiteIdeas` (dilutor unit loop, ~516-597): a pending
   `dilutor_refresh` idea whose `candidate_urls` holds no URL outside the
   ledger's `withdrawn_dilutors` emits NO `dilutor_choice` unit and no
   refusal record — the withdrawn drop lane owns it. The withdrawn set is
   available in `planRun` from the loaded ledger; thread it into the
   ideas resolution once, in the smallest way the existing signatures
   allow. Ideas with at least one live candidate are byte-identical.

### U8 — doc moves (docs only, no behavior)

6. `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`:
   where it describes the choice unit, state that a candidate-less
   withdrawn idea never emits the unit; the repair then carries
   `outbound_link_unplanned: <url>`.
7. `.claude/workspaces/seo/satellite-network/RUNBOOK.md`: the dilutor
   passages must reflect: a withdrawn dilutor with no fitting replacement
   drops at verify/finalize, pages that still link it arrive in the
   links repair lane with `outbound_link_unplanned`, and the operator
   remedy for a withdrawal that SHOULD have a replacement is
   `predeploy-dilutor-swap.ts` at `/satellite-republish` or
   `/content-review`. PINNED PHRASES — the test
   `predeploy-dilutor-swap.test.ts` near line 2189 asserts the runbook
   contains the strings 'live', '/satellite-republish', 'content-review'
   and 'predeploy-dilutor-swap.ts' in the dilutor-remedy vicinity, and
   does NOT contain 'publish cadence' in the verify paragraph nor a
   `check-dilutor-liveness.md` reference. Keep those exact pins true.

## 5. Implementation constraints

- Lazy senior dev: shortest working diff, reuse `applyDilutorSwaps` and
  the existing outcome-write path; never parallel-implement a strip.
- `ponytail:` comments only where you deliberately choose the smaller
  correct option.
- TypeScript strict. `bun run hooks:typecheck` must pass.
- Missing handoff inputs are the ONLY `MISSING_INPUT` cause.
- Do NOT weaken or edit any test. If a red test contradicts a brief
  clause, return a mismatch.
- No new abstractions (YAGNI).

## 6. Test requirements

Red-first proofs are already committed on the lane. Your job is green
without editing tests.

```
akrogon run-check --name u3-finalize-c9 -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "criterion 9"
akrogon run-check --name u3-finalize-full -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts
akrogon run-check --name u3-predeploy -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
```

The full finalize suite must be green — every pre-existing expectation
stays byte-identical, in particular AC6.3's read-only plan file, AC6.4's
non-withdrawn null rejection, AC6.5's applied swap. The predeploy suite
still shows the eight red wave-2 opener tests (U6+U7+U10's lane); the
runbook-pins test near line 2189 is YOURS and must pass; everything else
must stay green. Cite the `check <name>: <exit> <path>` lines.

## 7. Required report

Fill section 8 with:

- the commit id (exactly one commit on top of the creation head);
- for each done-criterion: done/not-done and the proof;
- changed files with reasons;
- tests run with the `check` lines;
- known limitations and unverified criteria.

## 8. Return report

Worker wdd-u4, unit finalize-drop (U3+U5+U8). One commit on top of the creation head: `f1a047e8ea`.

### MISMATCH (test-file defect, cannot edit tests per brief)

`finalize-network.test.ts` line 1202-1203 calls `networkLedgerPath(NETWORK_ID)` but the file never imports it — every other suite imports it from `'../../../workspaces/seo/satellite-network/lib/network-paths'`. The criterion-9 test therefore dies with `ReferenceError: networkLedgerPath is not defined` before any production code runs, both before and after my implementation (identical red in the wave-2 red-proof log). This makes `u3-finalize-c9` unpassable by any implementation, and the brief forbids editing the test. Secondary same-file defect for whoever repairs it: the injected withdrawn entry uses `iso_timestamp` where the `WithdrawnDilutor` shape is `{url, withdrawn_at, cycle_id}` (harmless for finalize, which reads only `.url`). The repair is a one-line test import; my implementation is already complete and proven by the harness evidence below.

### Done-criteria

1. U3.1 drop resolution in resolveCycleSite — DONE (implementation), test proof BLOCKED by the mismatch above. Harness evidence (temp harness replicating the criterion-9 fixture byte-for-byte with the correct withdrawn entry shape, since deleted): drop outcome `{status:'applied', slugs:['page-01','page-02'], dilutor_url:null}`; a valid null choice on the withdrawn URL drops instead of rejecting; the union-scope controls below all PASS. Note: stored-rejected ideas never reprocess because finalize reads pending only — pre-existing filter, unchanged.
2. U3.2 union scope — DONE. Harness: page-01 row (only the withdrawn URL) survives empty; page-02 row keeps only the surviving URL. Scope is the sorted dedup union of idea.slugs, dilutors.json rows carrying the URL, and keep-set body pages linking it.
3. U3.3 ordering — DONE. Harness: no manifest `links` entry and no `placed_dilutor_urls` row carries the dropped URL; rerun is byte-identical no-op with a terminal applied-null outcome. Non-drop byte-identity proof: the full finalize suite passes 20/21 with the only failure being the import-broken criterion-9 test — AC6.3 read-only plan file, AC6.4 non-withdrawn null rejection, AC6.5 applied swap all green.
4. U3.4 dilutors write condition — DONE: untouched; drops ride `out.swaps` (`dilutor_url: null` arms in `applyDilutorSwaps` strip rows, harness-proven).
5. U5 prepare-briefs skip — DONE. Harness: empty-candidates withdrawn idea emits zero dilutor_choice units and leaves the idea outcome pending (no refusal); control with live candidates emits the unit; tainted mixed list (one live + one withdrawn) still emits. Plus the full prepare-briefs suite 65/65 green (byte-identity for live-candidate ideas).
6. U8 dilutor-choice.md — DONE: one sentence appended stating a candidate-less withdrawn idea never emits the unit, the drop lane resolves it, and the still-linking pages arrive in the links repair lane with `outbound_link_unplanned: <url>`.
7. U8 RUNBOOK — DONE (file is lowercase `runbook.md`, the brief's `RUNBOOK.md` casing is the same file). The `verify-network` paragraph now describes the drop lane (applied-null outcome, rows emptied, links repair with `outbound_link_unplanned`, operator remedy `predeploy-dilutor-swap.ts` then `/satellite-republish` or `--at content-review`) and keeps the pin `predeploy-dilutor-swap.ts`; it never contained `publish cadence`. The pinned `predeploy_dilutor_swap` line still contains `live`, `/satellite-republish`, `content-review`. The docs-pin test passes (1 pass within u3-predeploy).

### Changed files

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — drop arm in `resolveCycleSite` (withdrawn replace_url + no non-withdrawn candidate: null-URL DilutorSwap + applied-null outcome, union scope); cycle resolution moved ahead of manifest construction; manifest/placed built from the post-drop document while non-drop runs read the original doc byte-identically; ledger `withdrawn_dilutors` threaded in once.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `resolveSiteIdeas` gains a trailing `withdrawn` param (threaded from the loaded ledger in `planRun`; `plannedDirectionPages` passes an empty set, unreachable since it filters dilutor ideas); ideas with no non-withdrawn candidate skip unit emission and refusal.
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md` — the candidate-less withdrawn sentence (U8).
- `.claude/workspaces/seo/satellite-network/runbook.md` — the verify paragraph drop-lane rewrite (U8).

### Tests run (check lines)

- `check u3-finalize-c9: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u3-finalize-c9-1796299190590-1782138.log` — fails ONLY on the test-file ReferenceError described above.
- `check u3-finalize-full: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u3-finalize-full-1796299197009-1786391.log` — 20 pass, 1 fail (same criterion-9 import defect); every pre-existing expectation green.
- `check u3-predeploy: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u3-predeploy-1796299201022-1788083.log` — 42 pass, 8 fail; the 8 are exactly the wave-2 opener tests owned by U6+U7+U10's lane; the runbook-pins docs test passes.
- `check u3-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u3-typecheck-1796299214846-1791721.log`
- extra: `check u3-prepare-briefs-extra: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u3-prepare-briefs-extra-1796299215804-1792061.log` — 65/65 green.

### Known limitations / unverified criteria

- Criterion 9's scripted test proof is unverified until the test file's missing import is repaired (mismatch above); behavioral proof is harness-only. Once the import lands, rerun `u3-finalize-c9` — no production change should be needed.
- The finalize drop fires in the same run as verify's (U2, parallel worker); cross-lane interplay is untested here by design.
- If two ideas in one site share a replace_url and exactly one drops, a surviving non-null swap for the same URL can halt `DILUTOR_SWAP_SOURCE_MISSING` depending on swap order — a ledger state that should not occur (one idea per URL per site) and was left as-is per YAGNI.
- RUNBOOK line 47 still describes the pre-leaf `PREDEPLOY_NO_CANDIDATES` halt text; that passage belongs to wave 3 (U6+U7+U10), which owns the same file in the plan — my pins stay true either way.

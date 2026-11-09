# Plan: withdrawn-link-halt

Slot A plan.synthesis. Leaf folder: `issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt`. Worktree: `/home/ivan/.akrogon/worktrees/framework/withdrawn-link-halt` (branch `withdrawn-link-halt`, base 654ed8b6a2, `bun install` done).

## Decisions

- D1 — Withdrawn set = `inputs.ledger.withdrawn_dilutors[].url` (schema `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`; type `WithdrawnDilutor` in `lib/update-cycle.ts`). Read once after `loadInputs`; `applyDilutorResolutions` never appends to it, so the set is stable for the run.
- D2 — Hits are `bodyLinks(doc.body).map(l => l.target_url)` exact-matches on pages enumerated from `weave-manifest.json` pages: `site.manifest.pages`/`siteBody` for affected sites, `readBodyFile(contentDir, slug)` for peers (manifest read via `JSON.parse`, guarded `Array.isArray(manifest?.pages)`). Unwritten planned pages, unparseable/missing bodies, and missing manifests contribute nothing — peers shrink silently like `collectPeerCopy`; affected pages already carry `page_unreadable` from `checkPage`. Manifest `links` rows are never evidence: the scan is body-only, outside the generation-hash gate.
- D3 — Coverage set `covered: Set<string>` keyed `site_id + '\n' + slug + '\n' + url`, passed into `updateFindings` and populated only when an actionable item is actually emitted:
  - `dilutor_choice_stale` emitted (only when `entry.idea.candidate_urls.length > 0` and no candidate URL is in `withdrawn`) → `covered.add(siteId + '\n' + slug + '\n' + replace_url)` for every slug in `entry.idea.slugs ?? swapSources(site, replace_url)`.
  - `dilutor_swap_pending` emitted (pending branch only when `resolved.choice.dilutor_url` is not withdrawn; applied branch only when `outcome.dilutor_url` is not withdrawn) → covered key per emitted `(slug, replace_url)` row.
  Suppression is inside `updateFindings` (new `withdrawn: ReadonlySet<string>` and `covered: Set<string>` params): empty list, any-withdrawn-candidate list, and withdrawn selected replacement emit nothing.
- D4 — Scan and halt placement mirrors `DILUTOR_SITE_OVERLAP`: uncovered rows are computed where `deployed` and the overlap rows are built (after the per-site loop, copy block still pending), grouped per `(url)` with `sites` in config order and `pages` sorted, each site carrying `deployed` membership. Rows print to stderr as `dilutor_withdrawn: <url> <site> pages <slugs>: remedy <remedy>` in every run that has them, and ride `verifyLog` as the same lines. After the overlap halt: `if (buckets.size === 0 && uncovered.length > 0) throw haltErr('WITHDRAWN_DILUTOR_LINK: ' + rows + ': remedy: ' + remedies)`. No `sites.length > 0` gate — an all-peer hit still halts.
- D5 — Remedy per site: `deployed.has(siteId)` → `publish cadence`; else → `run predeploy-dilutor-swap.ts <network_id> <url>` (network-level opener, same remedy string the overlap halt uses for its command). No deployed-keeper exemption.
- D6 — Peer enumeration: the existing `peerIds` derivation (`inputs.ledger.sites` minus affected set, ledger sites only). Answer to the design's open question: peers' written pages come from their `weave-manifest.json` (not `loadSite`, which halts on missing persona/link-plan/direction and pulls persona+dossier inputs peers may not have); a missing peer body file is reported exactly like `collectPeerCopy` reports one — through `readBodyFile` returning null, i.e. the page contributes no evidence and no finding.
- D7 — Runbook: one bullet next to the `predeploy_dilutor_swap`/`rebalance_dilutors` paragraphs in `.claude/workspaces/seo/satellite-network/runbook.md` documenting `VERIFY_WITHDRAWN_DILUTOR_LINK` (lists URL, sites, pages; remedy = `predeploy-dilutor-swap.ts <network_id> <url>` on never-deployed sites, publish cadence on deployed sites; fires only when no repair findings remain).
- D8 — `applyDilutorResolutions` is unchanged: it already resolves null choices to `NO_REPLACEMENT_CHOSEN` and never applies a swap whose judged sources still link `replace_url`. Suppression of non-actionable items happens only in `updateFindings`; a `rejected` outcome on the open entry already skips both loops (c3 needs no new mechanism).

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — main ordering 2654–2905 (per-site loop `applyDilutorResolutions` → `checkPage` → `updateFindings`; peer derivation ~2705; overlap rows + halt ~2715–2890; `verifyLog` writer ~2950); `updateFindings` 1121–1162; `siteBody`/`readBodyFile` 470/1473; `choiceBucket`/`swapSources` 1089–1119; `Bucket`/`pageBucket`/`add` 598–620.
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `resolveDilutorEntry`, `isValidChoiceFile`, `choiceSourceState` (swapped-wins), `ideaSlug`, `swapSources`-adjacent group logic.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `CycleIdea`/`IdeaOutcome`/`WithdrawnDilutor`, `affectedSites`, `openCycleSite`, `drainPendingIdeaUrls` (existing withdrawn-subtraction precedent).
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — `deployedSiteIds` (09-deploy entry or current snapshot).
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext`'s `withdrawn` set construction (same one-liner this leaf reuses).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `dilutor overlap` describe (~5677): `contentSite`, `openEntry`, `deployedEntry`, `verifyLog`, `writeChoice`, `writeDilutors` — the fixture spine the new tests reuse.
- `.claude/workspaces/seo/satellite-network/runbook.md` — line ~47 (`predeploy_dilutor_swap` paragraph), insertion point for the halt line.

## Needed interfaces

```ts
// verify-network.ts — existing, signature change:
function updateFindings(
  buckets: Map<string, Bucket>,
  site: SiteCtx,
  cycleId: string,
  ideas: CycleIdea[],
  withdrawn: ReadonlySet<string>,   // new
  covered: Set<string>,             // new, populated with 'site\nslug\nurl' keys of emitted coverage
): void

// verify-network.ts — new module-level helper:
interface WithdrawnRow { url: string; sites: { site: string; pages: string[]; deployed: boolean }[] }
function withdrawnRows(
  sites: SiteCtx[],                 // affected contexts (manifest+siteBody)
  peerIds: string[],
  artifactRoot: string,
  config: SatelliteNetworkConfig,
  withdrawn: ReadonlySet<string>,
  covered: Set<string>,
  deployed: ReadonlySet<string>,
): { url: string; site: string; pages: string[]; deployed: boolean }[]
```

## File/criterion checklist

Single unit — serial-solo run (one unit total, so A implements it):

- U1: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (withdrawn scan + `updateFindings` suppression + `dilutor_withdrawn` output lines + `WITHDRAWN_DILUTOR_LINK` halt) and `.claude/workspaces/seo/satellite-network/runbook.md` (D7 line). Tests land in the leaf test commit on `.claude/skills/write-satellite-content/test/verify-network.test.ts` (a new `describe` after `dilutor overlap`).
- Doc affected (human): `.claude/workspaces/seo/satellite-network/runbook.md`. No agent doc (SKILL.md unchanged — behavior change is inside verify-network, its contract text does not enumerate halt codes; `write-satellite-content/SKILL.md` and `repair-links.md` need no edit — the emitted repair shapes are unchanged, only some are no longer emitted).

### Criterion observations

Every new test runs `NO_COLOR=1 bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` via `akrogon run-check`. All are bun fixture tests, seconds, in-process `runMain` (no model, no spend, no live resource); rerun trigger: any edit to `verify-network.ts`, `update-units.ts`, or the test file.

- C1 (T1): a fixture network whose affected site-1 and read-only ledger peer peer-9 both link `W` in bodies exits 1 with stderr `VERIFY_WITHDRAWN_DILUTOR_LINK: ... <site> pages <slug>: remedy: run predeploy-dilutor-swap.ts <id> <url>` for both sites; no `briefs/repairs/` under peer-9; no `findings.json`/`repairs.json` under the out dir. T1b variant: a manifest `links` row naming `W` on a clean-bodied page adds no row (body-only scan). T2-deployed: a deployed peer (09-deploy phase-log entry) whose own last-cycle entry is `deployed` and holds a pending `dilutor_refresh` for `W` still halts, named with remedy `publish cadence`.
- C2 (T3): affected site-1 with two pages linking `W`; pending `idea-stale` (clean `[NEW_CAND]`, no choice file, `slugs: ['page-01']`) emits `dilutor_choice_stale` covering page-01; pending `idea-apply` (valid choice `NEW_CAND`, `judged_sources: [page-02]`) emits `dilutor_swap_pending` covering page-02. Run exits 0, both repairs in `repairs.json`, no `WITHDRAWN` on stderr.
- C3 (T4): pending idea rejected `NO_REPLACEMENT_CHOSEN` on the open entry, page still links `W` → halt names site/page.
- C4 (T5): run 1 — four pending ideas (`idea-empty` `[]`, `idea-tainted` `[NEW_CAND, W2]` where W2 also withdrawn, `idea-selw` valid choice selecting withdrawn `SWAP_W`, `idea-applied` applied with `dilutor_url` = withdrawn `APPLIED_W`) each over its own page, plus an unrelated `unknown_proper_noun` finding on another page → `repairs.json` emits only the noun repair and the tainted/empty/selected-withdrawn ideas emit nothing; `dilutor_withdrawn:` rows in stderr/log. Run 2 — noun fixed → exit 1 `WITHDRAWN_DILUTOR_LINK` covering the residual hit pages.
- C5 (T6): pending `dilutor_refresh` `slugs: ['page-01']` with a valid choice; page-01 and out-of-group page-02 both link `W`. Run 1: `dilutor_swap_pending` emitted for page-01 only, `dilutor_withdrawn: W site-1 pages page-02` logged. Run 2: swap applied to page-01 (body + choice judged_sources satisfied) → halt names only page-02.
- C6: the rows-listed-while-buckets-exist side is asserted inside T5-run1 and T6-run1 (repairs emitted + `dilutor_withdrawn:` lines, no halt); the no-withdrawn-links clean run is the existing AC7.1 test (untouched).

### Red outputs at planning (all via `akrogon run-check`)

- T1 (c1): `check t1-body-link-red: 1` — `expect(log1).toContain('dilutor_withdrawn: ' + W)` failed; log received had no `dilutor_withdrawn` lines (no scan exists). The planted metadata-only row also shows c6 ordering: run 1 exit 0 with the `link_target_missing` repair emitted.
- T2-deployed (c1): `check t2-deployed-peer-red: 1` — `expect(v.code).toBe(1)` failed, got 0 (no scan exists; the deployed peer's pending idea was never consulted).
- T3 (c2): green at base (only-emitting test: today's `updateFindings` emits both items; `not.toContain('WITHDRAWN')` trivially holds). Its covering power comes post-implementation through T5/T6's shared fixture shape.
- T4 (c3): `check t4-rejected-red: 1` — `expect(v.code).toBe(1)` failed, got 0 (no scan exists).
- T5 (c4): `check t5-suppression-red: 1` — `expect(items.some(i => i.startsWith('dilutor_choice_stale:'))).toBe(false)` failed, got true (today emits stale for the empty/tainted ideas and swap for the withdrawn selection). Natural red on the suppression conditions.
- T6 (c5): `check t6-sibling-red: 1` — `expect(verifyLog(repo)).toContain('dilutor_withdrawn: ' + W + ' site-1 pages page-02')` failed (no scan exists). Deliberate-break run: temp edit in `verify-network.ts` gave a pending `dilutor_refresh` a URL-level (site-wide) exemption — `check t6-sibling-violating-red2: 1` failed at the same assertion, because under the exemption page-02 is covered and the run never reports it (and run 2's halt would never fire). Edit discarded; `git diff` confirms only the test file remains.

### Condition checks (each decision vs. what its criterion demands)

- C1/D2 "body targets, not metadata": case folded into T1 (manifest row carries `W`, body does not → no `dilutor_withdrawn` row for page-02, asserted inside the run-1 log checks). A manifest-scanning implementation is caught there; no separate violating run was needed since the coverage assertion is the row content itself.
- C1/D6 "peers read-only, no artifacts": asserted in T1 (`fs.existsSync(peer contentDir + '/briefs') === false`, manifest bytes unchanged). Violating edit would be writing briefs for peer buckets — no plausible edit under D6 (peer buckets never exist: `sites.find` has no peer ctx); skipped per traced reason.
- C2/D3 "only emitted actionable repairs cover": today's code already emits `dilutor_choice_stale`/`dilutor_swap_pending` unconditionally, so T5-run1 is naturally red (recorded). The deliberate break ran the opposite violating form — a URL-level pending exemption covering every site page — and T6 red at its coverage assertion (`check t6-sibling-violating-red2`), proving the test fails under a site/URL-level exemption rather than the group-level one D3 locks.
- C3/D3+D8 "rejected idea → no repair, no coverage": traced — the pending loop `continue`s on `entry.outcome.status !== 'pending'`; rejected entries never reach stale or swap paths. T4 exercises the halt.
- C4/D3 "non-actionable repairs suppressed": no violating edit needed — today's code emits all four suppressed shapes, so T5-run1 is naturally red on `expect(items.some(i => i.startsWith('dilutor_choice_stale:'))).toBe(false)` (recorded). The applied-loop suppression has no pre-existing coverage: today's code emits `dilutor_swap_pending` for a withdrawn applied `dilutor_url`.
- C6/D4 "rows shown while buckets exist, halt only when empty": asserted inside T1-run1, T5-run1 and T6-run1 (exit 0 + `dilutor_withdrawn:` in log). Traced: a halt before the repair-emit loop would also break the existing overlap pattern; placement D4 keeps both behind `buckets.size === 0`.

## Verification commands

- Per-criterion: `akrogon run-check --name withdrawn-tests -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -f '<pattern>'` (the five new tests, shown red at planning for missing behavior).
- Whole touched suite: `akrogon run-check --name verify-network-suite -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (the leaf's own tests; the brief names no wider run).
- Merge gate (unchanged, `checks.cheap`): `akrogon run-check --name 'cheap' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''`

## Implementation notes

- 2026-11-08 check.repair F1: exclude withdrawn replacement swaps from page repair briefs as required by brief criterion 4 (unrelated actionable repairs remain available) and the design's non-actionable repair suppression, including pending-choice projection and applied entries.

## Notes for review

- The design says the halt's remedy distinguishes "never-deployed site" vs "deployed" per site; rows grouped per URL keep per-site remedies inside each site segment.
- `dilutor_choice_stale` covers `entry.idea.slugs ?? swapSources(...)`: group membership is the idea's own `slugs` when recorded (the design's "the page in the idea's group"), else the live citing pages — same fallback `repairBrief` uses.
- A pending idea emitted as stale for a `replace_url` still links `replace_url` on its group pages; coverage for that URL applies only to those group slugs — a sibling outside `slugs` linking it is uncovered (T6).
- `applyDilutorResolutions` runs before `updateFindings` in the same iteration, so a valid null choice becomes `rejected` before stale/swap emission — the c3 path flows through the existing reject write, then the withdrawn scan halts on the still-linked pages.
- Serial-solo: exactly one unit, so A implements the plan directly (implement-issue serial-solo rule).

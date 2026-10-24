# Plan: body-binding-floor

## Read first

1. `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — the injection block inside `assemble()` (client-link resolution, swap branch, `finalBody`) is the code being extracted; `UpdateBlock`, `swapContexts`, `main` are already defined here.
2. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `injectClientLink`, `BODY_LINK_SENTINEL`, `effectiveClientAnchor`, `sha256`, `LinkPlanPage`/`ClientLink`/`Refusal` types the transform uses.
3. `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkPage`/`body_hash_mismatch` (lines ~421–484): the assembled-page check this leaf leaves unchanged; its manifest/evidence reading is the model for the new check.
4. `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites` `targets` resolution; call lands before `versionBySiteId` so every write (ledger intents, assignment scan, renders, build records) stays behind it.
5. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertReviewedBuilds` `checkedSites`; new call lands after `checkedSites` is computed and before the per-site loop. Reject reach: `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` `checked` path wraps non-`HALT:` errors via `haltReject(message.split(':')[0], ...)`, so the thrown message must start `<CODE>: `.
6. `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `siteArtifactRoot`; sibling for the new `lib/body-binding.ts`.
7. `.claude/skills/admin-satellite-discard/test/fixture.ts` — the gate-fixture that gains real manifest/body rows (`siteFiles`); `createFixture` already gives `runApprove`, `runApproveIntent`, `runReject`, `writeGate`, `treeDigest`.
8. `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites`/`reconcileSiteContent`: where seed bodies get synthesized and manifest hashes restamped.
9. `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` + `run-render-sites.test.ts` — `treeSnapshot`/`treeBeforeHalt`/`treeAfterHalt` already recorded on render halt; add one flag between renders.
10. `.claude/hooks/infrastructure/hook-state.ts` (`finalizeDispatch`), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`enterBlueprintChecked` unfinished-record rule), `.claude/workflow/scripts/enter-blueprint.ts` (real CLI for criterion 5), `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` (spec-root + dispatch-record seeding pattern).
11. `learnings/LESSONS.md` — nothing on-topic; fixture lessons noted: `bun test <path>` needs `./` prefix; test helpers that write executable shims need 0755 (not used here).

## Decisions

- D1 (code): `SATELLITE_BODY_BINDING_STALE`. One code for build and gate. The `network-build` route surfaces it through `RenderNetworkHalt('SATELLITE_BODY_BINDING_STALE', null, detail)` printed as `HALT SATELLITE_BODY_BINDING_STALE ...`; the gate throws `Error('SATELLITE_BODY_BINDING_STALE: <detail>')` which reject's `haltReject` splits to the same code in `HALT: SATELLITE_BODY_BINDING_STALE: ...`. Message detail is `site=<id> page=<slug> detail=<why>` per stale page plus `rebind=content-review`, naming the entry that fixes it.
- D2 (transform): export `finalBodyFor(page: LinkPlanPage, sessionBody: string, swapRepair: boolean): { final_body: string; refusal: Refusal | null }` from `assemble-page.ts`. It is the moved block: `swapRepair → final_body = '\n' + sessionBody.trimStart()`; else `injectClientLink(sessionBody, page)` then `'\n' + injected.trimStart()`, propagating `MULTIPLE_BODY_LINK_HOSTS_EMITTED`. `assemble` calls it with the same inputs it computes today (`planPage`-shaped page carrying `effectiveLink`, `swapContexts(update, slug).length > 0`) and keeps its `body_link_sentinel_leftover` finding by testing `final_body` — a sentinel survives `'\n' + trimStart`, so this is byte-equivalent to the old `injected.includes(...)` check. Also `export` the existing `UpdateBlock` interface and `swapContexts` for the check's update-cycle detection; `ClientLink` already comes from the contract.
- D3 (shared check): new `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` (domain lib shared by the two call sites, matching `network-paths`/`update-cycle` placement).
  - `staleBodyBindings(networkId, siteIds)` per site reads `04-content/weave-manifest.json` `pages[]`; per page: binding = `evidence/<slug>.json` `generation.body_sha256` when present and parseable, else the manifest entry's `generation.body_sha256`; session body = `bodies/<slug>.body.md`; `swap_repair` = a `briefs/<slug>.json` with `update` whose `swapContexts(update, slug)` is non-empty; `effective_link` = manifest client link (manifest links only exist for body position — assemble emits the entry only for `position === 'body'`, so the recorded `anchor_text` is the emitted anchor, no evidence `client_anchor_text` read needed).
  - Stale rows, never skips: body file missing → `body_missing`; recomputed hash ≠ binding → `hash_mismatch`; transform throws or binding source absent/unparseable → `binding_unreadable`/`unverifiable`.
  - `assertBodyBindings(networkId, siteIds)` throws `BodyBindingHalt` (`code`, `pairs`) when any row is stale.
- D4 (call sites): `renderSites` calls `assertBodyBindings(networkId, targets)` immediately after `targets` is computed — before `versionBySiteId`, the renderer-upgrade ledger write and `ensureNetworkAssignments`, covering frozen and `--dev-source` renders. `assertReviewedBuilds` calls it over `checkedSites` (honoring `onlySiteIds`) after `checkedSites` is computed, before the per-site loop — so plain approve, `--from-recorded-intent` and reject's kept-set check all refuse identically before gate writes. Reject reaches it via the existing `assertReviewedBuilds` call; no reject-file change.
- D5 (unverifiable pages): a manifest page whose binding cannot be recomputed or compared is reported stale, never skipped. An absent `04-content` or a manifest without `pages[]` checks nothing (pre-check fixtures — `resolve-gate.test.ts` `weave-manifest.json {}`, `finalize-network.test.ts` `{slug}` entries — stay green only for sites whose manifest has no bindable `generation`; a `{slug}`-only entry has no binding source and is `unverifiable`). Note for review: `{slug}`-only manifest entries appear in `finalize-network.test.ts` fixtures but that test never calls the check; fixture sites exercised through `assertReviewedBuilds` (discard fixture, resolve-gate tests) get real manifest pages or no `pages` key.
- D6 (fixture bodies): `fixture-ctx.ts` `buildFixtureSites` gains a body-synthesis step after `reconcileSiteContent`: per manifest page write `04-content/bodies/<slug>.body.md` (doc body, with the manifest client link's emitted `[anchor](url)` replaced once by `[[BODY_LINK_HOST]]` when present) and `evidence/<slug>.json` `{slug, generation:{body_sha256}}`; restamp each manifest entry's `generation.body_sha256` and `anchor_judgments_body_sha256` to `pageBodySha256` of the reconciled page. The site-1 `home` manifest link gives criterion 3's sentinel coverage. Fixture change only affects test-seed trees; `04-content/pages` bytes (the `content` input hash) are untouched.
- D7 (cycle pages, resolves "Open for the plan"): a cycle network whose open-cycle pages were reassembled passes. `prepare-briefs` writes `update` blocks and workers rewrite `bodies/<slug>.body.md`, so the bound hash is the post-repair body's; swap-mode bodies are final bodies, which `finalBodyFor` reproduces verbatim, and a sentinel-free body is a no-op through `injectClientLink` even if the brief is absent. No special casing beyond `swap_repair` detection.
- D8 (criterion 5 proof): no hook change. Seed a blueprint-mode `skill_dispatches` record for `network-build` (handoff file + record, the `v2-close-order` shape), call `finalizeDispatch` with outcome `'blocked'`, assert `completion_outcome === 'blocked'`, then run the real `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at review-prep` and assert exit 0; a parallel unfinalized record is refused `Unfinished blueprint-mode records`.
- D9 (docs): `dev-render-satellite/SKILL.md` halt list + `kit/quickref.md` halt line gain the code; `admin-satellite-approve/SKILL.md` and `admin-satellite-reject/SKILL.md` name the refusal. `enterBlueprintChecked`, `skill-completion.ts`, `verify-network.ts` `checkPage` unchanged (design exclusions).

## Interface

```ts
// assemble-page.ts
export function finalBodyFor(
  page: LinkPlanPage,
  sessionBody: string,
  swapRepair: boolean,
): { final_body: string; refusal: Refusal | null };

// workspaces/seo/satellite-network/lib/body-binding.ts
export interface StaleBodyBinding { site_id: string; slug: string; detail: string; }
export function staleBodyBindings(networkId: string, siteIds: readonly string[]): Promise<StaleBodyBinding[]>;
export class BodyBindingHalt extends Error { readonly code = 'SATELLITE_BODY_BINDING_STALE'; readonly pairs: StaleBodyBinding[] }
export function assertBodyBindings(networkId: string, siteIds: readonly string[]): Promise<void>;
```

## Waves

Every unit uses its own tmp dirs / spawn env (`createTempProjectRoot`, `TAMDOMA_TEST_SPEC_ROOT`, `mkdtemp` run roots); no shared test resource.

### Wave 1 — U1: transform extraction

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — export `finalBodyFor`, `UpdateBlock`, `swapContexts`; `assemble` consumes `finalBodyFor`.
- Lands first: the check and its tests import `finalBodyFor`.

### Wave 2 — U2: shared check + unit test

- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `staleBodyBindings`, `BodyBindingHalt`, `assertBodyBindings` (D3, D5).
- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — unit coverage (T4 in Verification).
- Depends on U1.

### Wave 3 — U3 build path, U4 gate path, U5 entry test (parallel; disjoint owned paths)

- U3 `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (one call), `test/fixture-ctx.ts` (D6 synthesis), `test/render-fixture-run.ts` (`--stale-body` flag), `test/run-render-sites.test.ts` (new case), `dev-render-satellite/SKILL.md` + `kit/quickref.md`.
- U4 `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (one call), `.claude/skills/admin-satellite-discard/test/fixture.ts` (`siteFiles` manifest/body rows), `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`, `admin-satellite-approve/SKILL.md` + `admin-satellite-reject/SKILL.md`.
- U5 `.claude/workspaces/seo/satellite-network/test/v2-blocked-entry.test.ts` only — no product code; the machinery it proves already exists.

## Verification

Each criterion maps to the observation that proves it. Runner: `bun test` for test files (repo-configured runner); `akrogon run-check` wraps each proof command.

| Criterion | Proof | Command | Size | Rerun trigger |
| --- | --- | --- | --- | --- |
| 1 (build halts, bytes identical) | `run-render-sites.test.ts` case: `--rerender --stale-body site-1:home` → first render ok, second exits `SATELLITE_BODY_BINDING_STALE` naming site-1/home/`content-review`, `treeBeforeHalt === treeAfterHalt` (covers `07-build/dist`, build records and ledger) | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t 'stale body'` | minutes (seed build once for the file) | render-sites.ts, fixture-ctx.ts, render-fixture-run.ts or lib/body-binding.ts change |
| 2 (gate refuses, ledger identical) | `body-binding-gate.test.ts`: edited kept-site body → `runApprove`/`runApproveIntent`/`runReject` each exit non-zero with `SATELLITE_BODY_BINDING_STALE` + `content-review`, `readGate().status === 'awaiting_user'`, `treeDigest(root)`/`ledger.json` byte-identical, `gate_intent === null` | `bun test ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` | seconds | resolve-gate.ts (both skills), fixture.ts or lib/body-binding.ts change |
| 3 (unedited network proceeds) | Existing `run-render-sites.test.ts`, `reject-branch.test.ts`, `intent-approve.test.ts` stay green against synthesized bodies incl. the site-1 `home` sentinel page; plus `body-binding.test.ts` "clean rows return []" | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` and `bun test ./.claude/skills/admin-satellite-discard/test/` | minutes | same inputs as criteria 1–2 |
| 4 (assembly byte-identical) | `body-binding.test.ts` "byte-identical to the pre-extraction assembler" case: the same two pages (sentinel + swap-mode) assembled by the script at `c13538d8c` (pre-extraction) and at the current head in detached worktrees produce byte-identical `pages/` and `evidence/`; plus the assemble-parity case and existing `test:satellite-content` suite | `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` | minutes | assemble-page.ts or lib/body-binding.ts change |
| 5 (blocked dispatch re-enterable) | `v2-blocked-entry.test.ts`: real `run-sites.ts` on a stale-body fixture halts `HALT SATELLITE_BODY_BINDING_STALE`, that stderr reaches `completeDispatchResult` which persists `completion_outcome === 'blocked'` on the seeded blueprint record; `enter-blueprint.ts ... --at review-prep` exits 0; unfinalized record refuses `Unfinished blueprint-mode records` | `bun test ./.claude/workspaces/seo/satellite-network/test/v2-blocked-entry.test.ts` | seconds | render-sites.ts, run-sites.ts, skill-completion.ts, hook-state-checkpoint.ts or enter-blueprint.ts change |

Deliberate-break evidence: `body-binding.test.ts` binds one page only via its evidence draft (no manifest `generation`), edits the body, and requires the stale row — an implementation reading only the manifest misses it. Skipping the render call site (criterion 1) or the `assertReviewedBuilds` call site (criterion 2) turns that criterion's test red.

Whole-file suites (`test:render-satellite`, `test:satellite-update-discard`, `test:satellite-network`, `test:satellite-content`) run at merge under the configured `checks`/`merge_checks`; the leaf adds no criterion requiring the whole suite beyond them.

## Notes for review

- Design/brief disagreement: none found; correction 2026-10-21 drives D2/D3 (recompute via exported transform vs `generation.body_sha256`).
- `network-build` log line is `HALT SATELLITE_BODY_BINDING_STALE site=...:` (existing `RenderNetworkHalt` print shape), which does not match `skill-completion.ts`'s `/HALT:/` evidence regex — same posture as today's `NETWORK_BUILD_FAILED`; criterion 5's blocked-outcome path is unchanged by this leaf.
- `env: []`: no credentials required; `akrogon status` shows no `Missing:` names.

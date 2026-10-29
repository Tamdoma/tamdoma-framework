# Plan: chain-recording-upkeep

Slot A synthesis, plan.synthesis, 2026-10-28. Sources: leaf `brief.md` + `design.md`, `issues/chart/verify-time-tradeoffs/forks/tradeoffs.md` (Taken D1/D2), `slots/leaf-review-B.md` F1–F4, `slots/leaf-review-C.md` F1–F7. Live surfaces inspected: `capture-chain-evidence.ts`, `run-fixture-network.ts`, `chain-evidence.ts`, `audit-core.ts`, `render-sites.ts`, `package.json`, committed `audit-evidence/` set.

## Read-first paths

- `.claude/workflow/scripts/capture-chain-evidence.ts` — capture script (rewrite target)
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — shared inputs + evidence key (writer/checker rule home)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `chainRunBuild`, `assertChainEvidence`, `toolChecksSummary`, `withChainRunRoot`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse`, `LighthouseRecordedOutput`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites`, `evidencePaths`
- `.claude/workspaces/seo/satellite-network/test/{chain-evidence,chain-recorded-audit,chain-evidence-replay}.test.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — audit-evidence doc line
- `issues/closed/merge-verify-time/verify-lane-balance/implementation/report.md` — delivered stage times
- `node_modules/playwright-core/browsers.json` — `chromium` entry: revision `1243`, `browserVersion` `153.0.8010.12`

## Decisions

D1 **Manifest is per-state.** `states` keys are `site-1`, `site-2`, `site-2-repair`. Each entry: `{site_id, inputs, evidence_key, captured_at, passes: ['v1'|'v2',...], reused_from?: Record<pass, pass>}`. `site-1` has `passes: [v1, v2]` and `reused_from: {v2: 'v1'}`; `site-2` has `passes: [v1]`; `site-2-repair` has `passes: [v2]`. The file layout stays `audit-evidence/<pass>/<site_id>/<file>` unchanged (replay keeps one `audit_evidence_dir` per render pass; `renderSites` is not touched). Replayed evidence is materialized copies, not directory aliases. `versions` gains `chromium` (the `browsers.json` revision string). `captured_at` top-level updates on any manifest write; per-state `captured_at` only on live capture of that state. If every state still matches and versions are unchanged, capture writes nothing and exits.

D2 **The Chromium revision is a bound input of every state.** `chainEvidenceInputs` adds `versions.chromium_revision` (from `node_modules/playwright-core/browsers.json` `chromium` entry) to every site's input map, alongside the existing `versions.*` entries. A playwright-core bump moves every state's key, so capture re-records all states (B F3, C F1). Replay separately refuses on `versions.chromium` mismatch so the error names both revisions, and the capture command clears it by real capture.

D3 **Capture's unit is per-state live evidence inside a full-network render, not a `siteIds` render.** Answers the design's open question: `renderSites` runs `runNetworkComparison` over every configured site's payload path (`render-sites.ts:843`), so a `siteIds=['site-2']` audited render fails on site-1's missing/stale payload. The open question resolves to: the audited render runs for the whole network each live pass, but only live states get live tool output — recorded states' sites replay their committed files through the same `audit_evidence_dir` pass dir. Lighthouse and blepsis start only for live states' pages; unchanged states' files and manifest entries stay byte-identical. The render itself is not the expensive part; the tools are.

D4 **State selection uses the committed tree, not the run tree.** `planChainCapture(manifest | null, keyByState) → {live: string[], replay: string[]}` in `chain-evidence.ts`: `live` = states whose computed key differs from the manifest entry's `evidence_key` (or manifest absent); `replay` = the rest. Capture computes each state's inputs on a synthesized tree in the same way `chain-evidence.test.ts`'s `synthCtx` already does — seed tree + the state's package tree + materialized tokens — so `site-2` (original package) and `site-2-repair` (repair package) are computed independently of which tree is live, and selection happens before any render. The synthCtx builder moves into `chain-evidence.ts` as the shared, render-independent input constructor (B F4, C F5: one rule — the same `chainEvidenceInputs`/`evidenceKeyForSite` the replay reuses, fed by trees built from the committed sources rather than recomputed inside a render).

D5 **Pass order and reuse.** Pass A is the v1 tree (original site-2 package), pass B the v2 tree (repair package). A state with `passes` containing a pass renders live in the earliest pass whose package tree it binds. `site-1` live ⇒ render pass A, collect evidence, copy files into `v2/site-1`, mark `reused_from.v2='v1'`; never re-collected in pass B. Pass B runs only when `site-2-repair` is live or pass-A live states need v2 dirs materialized. Capture calls `chainRunBuild(ctx, 'live', liveSites)` with a new optional `liveSites` argument; recorded sites inside a live render get `evidencePaths` pointed at `audit-evidence/<pass>/<siteId>` while live sites get none.

D6 **Chromium selection and the report check.** Capture sets `process.env.CHROME_PATH = chromium.executablePath()` from the installed playwright-core before `collectLighthouseEvidence` (`commandResultAsync` passes `process.env` through — `audit-io.ts:100`). Missing executable: `chromium.executablePath()` throws naming the missing revision; wrap as `CHAIN_CHROMIUM_MISSING` naming `bunx playwright install chromium`, never fall back. `runLighthouse` keeps `userAgent` per page in `LighthouseRecordedOutput.pages[]` as `user_agent` (optional field; replay ignores it, so synthetic writers in `run-fixture-network.ts` and `run-fixtures.ts` stay valid). `collectSiteEvidence` runs a new `assertLighthouseChromium(recorded, browserVersion)` comparing each page's `HeadlessChrome/<major>` against the `browsers.json` `browserVersion` major — refuse `CHAIN_CHROMIUM_MISMATCH` naming both versions (C F3). `blepsis` keeps its own browser (provenance only).

D7 **Replay reads per-state entries.** `assertChainEvidence(ctx, siteIds, pass)` gains a `pass` argument (the render pass, not a state): for each site it finds the state whose `evidence_key` matches the recomputed key AND whose `passes` contain `pass`; returns `pass` so `audit_evidence_dir` stays `audit-evidence/<pass>`. Mismatch details name `<siteId> vs <state>: <diffing inputs>`. New top check: `manifest.versions.chromium !== installedChromium()` revision → `CHAIN_EVIDENCE_STALE: versions.chromium manifest <m> != installed <i>; re-capture with: bun run chain-evidence:capture`. `toolChecksSummary` gains a `states` map (`{<state>: captured_at}`) beside the existing fields (C F7).

D8 **Interface moves into `chain-evidence.ts`.** `ChainEvidenceManifest` type, `installedChromium()` (`{revision, browserVersion}` from `browsers.json` via `createRequire`, same pattern as `installedLighthouseVersion`), `synthesizeChainInputs(spec)` (the synthCtx tree builder), and `planChainCapture` live there — writer (capture) and checker (replay, tests) share one rule and one constructor.

D9 **Lane move.** `test:satellite-fixture-network` moves verbatim from `framework:verify:rest-c` into `framework:verify:cheap`'s parallel list (alphabetical position after `test:browser-owner`), keeping its own `timeout --signal=KILL 75s`. No script added, renamed, or run twice. `framework:verify:rest-c` drops the one token.

D10 **`checkLighthouse` unchanged.** The recorded replay ignores `user_agent`; only the capture asserts it. `renderSites`/`evidencePaths` unchanged — `liveSites` handling lives in `chainRunBuild`'s seating, which computes per-site handoff inputs by building the render call with the pass dir (recorded sites) — implemented inside `withChainRunRoot` by splitting the single render call per pass: recorded sites via `audit_evidence_dir`, live sites with the option omitted for their handoff only. `renderSites` receives `audit_evidence_dir` plus the new `audit_evidence_except?: string[]` option (live sites skip `evidencePaths`), one small addition to `RenderSitesOptions` + `evidencePaths`.

## Interfaces

- `installedChromium(): { revision: string; browserVersion: string }` — `chain-evidence.ts`
- `planChainCapture(manifest: ChainEvidenceManifest | null, keyByState: Record<string, string>): { live: string[]; replay: string[] }` — `chain-evidence.ts`
- `synthesizeChainInputs(pkgBySiteId: Record<string, string>, siteIds: string[]): Promise<Record<string, Record<string, string>>>` — `chain-evidence.ts`, builds a temp seed+package+tokens tree, returns `chainEvidenceInputs` output keyed by siteId
- `ChainEvidenceManifest` — moved to `chain-evidence.ts`; `run-fixture-network.ts` imports it
- `chainRunBuild(ctx, audit: 'live' | 'recorded', liveSites?: string[])` — `run-fixture-network.ts`
- `assertChainEvidence(ctx, siteIds, pass: 'v1' | 'v2'): Promise<'v1' | 'v2'>` — `run-fixture-network.ts`
- `RenderSitesOptions.audit_evidence_except?: string[]` — `render-sites.ts`
- `LighthouseRecordedOutput.pages[].user_agent?: string` — `audit-core.ts`
- `assertLighthouseChromium(recorded: LighthouseRecordedOutput, browserVersion: string): void` — `capture-chain-evidence.ts`
- `toolChecksSummary(): {..., states: Record<string, string>}` per tool — `run-fixture-network.ts`

## Waves — serial-solo (every wave one unit)

- **W1 U1 — writer + checker code.** Owns: `chain-evidence.ts`, `capture-chain-evidence.ts`, `audit-core.ts` (`runLighthouse` user_agent only), `render-sites.ts` (`audit_evidence_except` only), `run-fixture-network.ts`. Depends on the committed test files (below). Prerequisite: none.
- **W2 U2 — re-capture.** Runs `bun run chain-evidence:capture` once for real (lighthouse + blepsis live, ~7 min); writes the new manifest + `user_agent` recordings. Owns: `audit-evidence/**`. Depends on U1.
- **W3 U3 — lane move + docs + timings.** Owns: `package.json`, `fixture-network/README.md`, `implementation/report.md` timing table. Depends on U2 (cheap must run green against the new manifest).

A serial-solo run implements the plan itself (implement-issue rule): each wave holds one unit.

## File/criterion checklist

| file | criterion |
|---|---|
| `chain-evidence.ts` — inputs + key + chromium + planChainCapture + synth | 1, 4, 5 |
| `capture-chain-evidence.ts` — per-state capture loop, CHROME_PATH, assertLighthouseChromium, manifest write | 1, 4, 6 |
| `audit-core.ts` — `user_agent` field | 4 |
| `render-sites.ts` — `audit_evidence_except` | 1 |
| `run-fixture-network.ts` — pass-aware assertChainEvidence, chromium refusal, liveSites, tool_checks states | 2, 5, 6 |
| `audit-evidence/` re-capture | 6 |
| `package.json` — script move | 2, 3 |
| `fixture-network/README.md` — audit-evidence line | — |

Docs affected: `fixture-network/README.md` audit-evidence bullet (one line: per-state entries + per-state `captured_at` + Chromium binding). No agent docs, no SKILL.md changes.

## Criterion → observation mapping

**C1 (selective capture).** Boundary: `planChainCapture` + the capture's per-state collect loop. Before: any input change re-records the whole set (~7 min). After: changed-state keys select only that state; replay states' files and manifest entries stay byte-identical. Failure caught: a full-set re-record pretending to be selective, and the C F1 trap — a shared input must move every state. Proof: `bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — `capture plan` cases: state-exclusive change → `live == ['site-1']` only; shared config change → all three live; `versions.chromium_revision` drift → all three live; absent manifest → all live. Conditions traced: (a) *only live states spawn tools* — `collectSiteEvidence` is the sole lighthouse/blepsis starter and is called only for `plan.live` states; covered by the selection cases plus the criterion-6 capture run's `reused`/`captured` log lines; (b) *byte-identical replay* — no write path touches replay states (collect skipped, manifest entries copied verbatim into the serialized manifest); covered by manifest-test reuse assertions. Size: seconds. Rerun trigger: any change to `chainEvidenceInputs`, `planChainCapture`, or the capture's collect loop.

**C2 (cheap-stage refusal).** Boundary: `bun run framework:verify:cheap` → `test:satellite-fixture-network` → `assertChainEvidence` before the audited render. Before: stale recordings surfaced in the merge lane. After: the leaf's own cheap run refuses naming the input, state and capture command. Failure caught: a stale recording reaching merge. Proof: `bun run framework:verify:cheap` green post-move; broken-input red recorded at plan time — `implementation/check-cheap-broken-1793202412676-3793243.log`, exit 1, `STEP_FAIL chain-per-site-site-render: CHAIN_EVIDENCE_MISMATCH: site-1 vs v1: content.chrome_json; re-capture with: bun run chain-evidence:capture` (recorded under the old `v1`-named state; post-change naming is `<siteId> vs <state>`). Conditions traced: (a) *starts no lighthouse or blepsis* — `assertChainEvidence` throws inside `chainRunBuild` before `renderSites` is invoked; existing tests ('one-byte chrome.json', 'missing recording set') assert no `08-audit` outputs exist after the throw, and the marker-stub test proves the replay path spawns none; (b) *with matching recordings it passes* — the whole `test:satellite-fixture-network` run is in the moved lane and exits 0. Size: ~30 s. Rerun trigger: any `framework:verify:cheap` membership change or assertChainEvidence change.

**C3 (verify-time bound).** Boundary: stage wall times (`Done in` per stage; lane `Done in` for rest lanes). Measured at this leaf's base on this host: `framework:verify:cheap` **14.50 s** (`check-base-cheap` log); `framework:verify:core` rest-lane walls 197.96 / 201.16 / 208.48 / 211.27 s (`check-base-core2` log; `hooks:selftest` flaked once under load in run 1, `cf-workers-deploy` capture test failed both runs — the capture-load-wait chart's known leaf-external issue; wall times unaffected). `test:satellite-fixture-network` own duration **10.06 s** (`check-base-fixture-time2` epoch lines). After: `cheap ≤ max(14.50, 10.06) = 14.50`-class target and `cheap + core < 240.6 s` and `< base total`. Proof: after the move, `bun run framework:verify:cheap` then `bun run framework:verify:core` (stage and lane `Done in` lines compared against the recorded base table). Conditions traced: *the move cannot silently add minutes* — cheap is a parallel stage bounded by its slowest member (14.5 s browser-owner); the moved script's own 10 s base fits under it; if measured otherwise, the report names the measured cost and the leaf stops (brief's own stop). Size: core run is minutes (~4 min). Rerun trigger: lane membership or member-duration change.

**C4 (pinned Chromium capture).** Boundary: `collectSiteEvidence` → `runLighthouse` spawns the CLI with `CHROME_PATH` in env. Before: lighthouse used the machine's Chrome (156.0.8078.47). After: pinned Chromium 153.0.8010.12 launches; `user_agent` recorded per page; major mismatch refuses. Failure caught: a host Chrome upgrade silently changing recorded outputs, and a lighthouse install ignoring `CHROME_PATH` (C F3 — asserting the launched version, not the intended path). Proof: `bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — committed recordings carry `user_agent` matching `HeadlessChrome/<major>` with major equal to `browsers.json` `browserVersion` major; `assertLighthouseChromium` unit case refuses on a wrong major. Conditions traced: (a) *the launched browser is the pinned one* — `commandResultAsync` passes `process.env` to the spawn (audit-io.ts:100), readiness.yaml's proof shows the CLI honours `CHROME_PATH`, and the recorded `user_agent` is the artifact that verifies it (not the env var); (b) *a missing executable never falls back* — `chromium.executablePath()` throws before any spawn, wrapped as `CHAIN_CHROMIUM_MISSING`. Size: seconds for tests; the real capture is minutes (criterion 6). Rerun trigger: playwright-core or lighthouse version bump.

**C5 (revision refusal).** Boundary: `assertChainEvidence` versions gate, before any audited render. Before: no Chromium check existed. After: `versions.chromium` mismatch refuses naming both revisions and the capture command. Failure caught: a playwright-core bump landing without re-capture — the exact B F3 hole (enforcement cannot turn a host update red because the pin is lockfile-selected). Proof: `bun test ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` — linked-repo test rewrites the manifest copy's `versions.chromium` to `0`, runs `chainRunBuild`, expects the refusal naming `0` and `1243` and the capture command with no `08-audit` outputs. Conditions traced: *a real capture clears it* — the revision is `versions.chromium_revision` in every state key, so a playwright bump makes every key differ and capture records all states live, rewriting `versions.chromium` (no stale-relabel path exists: entries are written only from live captures or byte-copies of the same state's dirs). Size: seconds (linked-repo case ~10 s). Rerun trigger: manifest shape or versions-gate change.

**C6 (re-captured set + per-state dates).** Boundary: `audit-evidence/` committed set + `toolChecksSummary`. Before: one `captured_at` for the whole set. After: per-state `captured_at` in the manifest and in `tool_checks.states`. Failure caught: a partial re-capture leaving a stale state's date indistinguishable from fresh ones. Proof: the `toolChecksSummary reports` tests (unit + script-level summary parse) asserting `states` maps the three state names to ISO dates; the manifest test asserts per-state `captured_at`; the live `bun run chain-evidence:capture` run itself is the product invocation proving capture end-to-end. Conditions traced: *dates track live capture only* — `captured_at` is written when a state's files are collected, and replay states keep their stored dates. Size: capture minutes; summary tests seconds. Rerun trigger: manifest shape change or capture-command change.

## Proof commands

- `akrogon run-check --name chain-evidence -- bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` (C1, C4)
- `akrogon run-check --name chain-recorded-audit -- bun test ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` (C2 refusals, C5, C6)
- `akrogon run-check --name chain-evidence-replay -- bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts` (replay shape unchanged)
- `akrogon run-check --name capture -- bun run chain-evidence:capture` (C1 selective behavior on a real run, C6) — minutes
- `akrogon run-check --name cheap -- bun run framework:verify:cheap` (C2, C3)
- `akrogon run-check --name core -- bun run framework:verify:core` (C3) — minutes; `cf-workers-deploy`'s capture-load-wait defect may flake red; rerun or cite base evidence, never count it against this leaf

## Red evidence recorded at plan time

- `check-cheap-broken-1793202412676-3793243.log` — temporary move + one seed-byte edit, exit 1 at `chain-per-site-site-render` naming `content.chrome_json` and the capture command. Temporary edits reverted (`git status` clean).
- `check-tests-red-1793202740755-3807788.log` — new tests red at plan time on commit `9e7e9beb`: `installedChromium`/`planChainCapture` exports absent (SyntaxError), the chromium-refusal case threw `""` (old `assertChainEvidence` ignores `versions.chromium`, build succeeded), `toolChecksSummary` has no `states` map. `manifest.json` reverted after the first run wrote through a realDir symlink; `realFiles` now carries it so the copy is edited.

## Implementation notes (2026-10-28, A)

- `synthesizeChainInputs` lives in `run-fixture-network.ts` beside `CHAIN_SEED`/`CHAIN_SITE_PACKAGES`, not `chain-evidence.ts` — importing the fixture constants from `chain-evidence.ts` would create a module cycle with `run-fixture-network.ts`. The plan's interface list is corrected to that location; the exported name and contract are unchanged.
- Mixed-mode `assertChainEvidence` checks evidence-file presence only, not manifest keys/versions: a partial capture runs while the old manifest is still committed, and asserting its keys there would refuse the very capture that repairs them (observed: `CHAIN_EVIDENCE_STALE versions.chromium` aborting pass B). The capture's own `planChainCapture` selection owns which states are live.
- Pass A is skipped when no v1 state is live; pass B runs only when `site-2-repair` is live. The first live pass collects and copies `site-1`'s files into `v2/site-1` after both passes, matching the old manifest's `reused_from` shape.
- `user_agent` is `HeadlessChrome/<major>` mid-string in lighthouse output (`Mozilla/5.0 ... HeadlessChrome/153.0.0.0 Safari/537.36`), so the assertion and test match unanchored — anchored `^HeadlessChrome` refused the pinned browser in the first capture run.
- `liveSites` reaches `renderSites` as `audit_evidence_except: string[]` (sites skipped by `evidencePaths`); `withChainRunRoot`'s 'live' seating stays unchanged, with the lighthouse pin re-seated inside the run for recorded sites.

## Open limitation

The `site-2` v1 state and `site-2-repair` v2 state need separate audited render passes whenever both are live (one shared-input change) — full re-capture stays ~7 min, the partial case ~2.5 min. That asymmetry is the design's own cost model, not a defect.

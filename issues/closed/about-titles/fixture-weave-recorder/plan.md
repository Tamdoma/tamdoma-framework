# Plan: fixture-weave-recorder

## Context

Deliver `.claude/workflow/scripts/record-fixture-weave.ts`: a `--grant`-gated
recorder that re-records named `04-content` units (page slugs, plus the site's
`chrome` unit) of the checked-in `fixture-network` through real
`write-satellite-batch` sessions inside a scratch consumer, ending in real
finalize, the real copy-verdict cycle, and a real accepting verify. Outputs land
back under `sites/<site>/04-content/`; unnamed units keep recorded bytes
byte-for-byte; meta names grant, model, sessions, cost, revision, date.

Grant posture (readiness.yaml, 2026-11-03): at most **1 known-good
write-satellite-batch session + 1 rerun** for this leaf; at most **3
copy-cycle sessions per run** (1 verdict judgment + 1 repair round = 1 repair
session + 1 recheck judgment). The 2026-11-03 proof run of
`record-satellite-write-stage.ts` died on `VERIFY_COPY_VERDICT_MISSING` — this
leaf owns exactly that missing step.

## Read-first paths

- `.claude/workflow/scripts/record-satellite-write-stage.ts` — recorder shape
  (consumer, seed, prepare, batch session, finalize, gate, recording, cleanup).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — exported helpers:
  `consumerPaths`, `enterBlueprint`, `advanceOrdinary`, `advanceChecked`,
  `runBatchChunk`, `runRepairSession` (currently private — export it),
  `runGatePhase` (shape only — it throws on exit 1, so the recorder runs the
  verify script directly), `runBun`, `spawnBun`, `skillPrompt`,
  `watchDispatchCapture`, `releaseLease`, `repoRel`, `bootstrapWorkspaceState`,
  `applyConsumerEnv`, `launchChecked`, `BIND_SEAMS`-style dispatch seams.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` —
  `createReplayConsumer` (refuses dirty worktree), `acceptConsumerTrust`,
  `readPinnedTier`, `slotGroupMembers`, `scriptEnv`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` —
  exported upstream producers to reuse verbatim inside the consumer:
  `seedRun`-equivalent (`Ctx` shape `{runRoot, artifactRoot, controlRoot,
  report}`), `execNetworkInit`, `execProviderBuild`, `execPoolBuild`,
  `execNetworkPlan`, `execPersonas`, `execSitemaps`, `execWeaveCopy`,
  `NETWORK_ID`, `Ctx`.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` —
  `firstBuild` rule (open cycle + `ideas:[]` + absent `weave-manifest.json` →
  all sitemap units, `update:null`, `title` = `sitemap.display_title`),
  `pruneSiteContent`, `keepSetSlugs`, `batch-lane` create emission.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` —
  `loadSite` (evidence+page gate), `EVIDENCE_UNCOMMITTED`, `slugOrder`,
  `manifestEntry`, `resolveCycleSite` (empty ideas → no writes),
  `batch-lane sync`, `atomicWriteIfChanged` for `dilutors.json`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` —
  `PLANNED_PAGES_MISSING` (linkPlan pages ⊆ manifest), `checkPage`,
  `copyCycleEntry` (needs `state.md` seated on `content-verify`), verdict gate
  (`COPY_VERDICT_MISSING/STALE` → exit 1, opens judgment), repair-brief writer
  (`briefs/repairs/<slug>.json`, `site/chrome` bucket → `chrome` kind),
  `gate-repairs emit`, `COPY_CYCLE_ROUNDS_BOUND`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — the
  collect → judge → verdict → rerun contract the judgment session performs.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `reconcile --retire`
  (removes units before handoff emission; satellite units carry no `route`, so
  `RETAINED_LINKS_TO_RETIRED` is inert), `create`, `repair`, `sync`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` + `advance-phase.ts
  checkManifestRule` — manifest coverage counts only reconciled units.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` —
  `openUpdateCycle`, `addOpenCycleSite` (`baseline:'none'`,
  `suggestions_sha256` = recorder seed hash, `ideas:[]`).
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` +
  `check-editorial-direction.ts` — `prepare-briefs` requires
  `04-content/editorial-direction.json` per named site (`DIRECTION_MISSING`
  otherwise); fixture has none.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  — `assertClaimBindings`, `assertTopicBindings`, `bodyLinks`,
  `parseMarkdownDocument`, `sha256`.
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` —
  synthesized-evidence required fields.
- `.claude/hooks/tests/record-satellite-write-stage.test.ts` — test pattern
  (mock `os.homedir`, symlink skills/lib, seam injection).
- `learnings/LESSONS.md` — recordings never hand-patched; defect-plants must
  be verifiable from declared inputs.

## Decisions

- **D1 Unit scoping = open cycle + absent weave-manifest + reconcile retire.**
  For each named site the recorder seeds a real update cycle
  (`openUpdateCycle` + `addOpenCycleSite` with `ideas:[]`,
  `baseline:'none'`), deletes that site's `weave-manifest.json` inside the
  consumer, and runs the real `prepare-briefs.ts`. `firstBuild` emits every
  sitemap unit in create mode (`update:null`, `brief.title =
  sitemap.display_title` — the only path that delivers retitled about pages to
  the writer; the refresh path reads the stale frontmatter title and cannot
  retitle). `batch-lane reconcile --retire` then removes every unit not named,
  and `batch-lane create` emits one handoff per named site holding only named
  units — satisfying both "one batch per site" and
  `advanceChecked --manifest` coverage.
- **D2 Named page units are create-mode.** The worker rewrites body+evidence
  from the fresh brief; assembly rewrites `pages/<slug>.md` (new
  `fm.title` when the sitemap title changed). Named units' bytes come only
  from the session, never synthesized.
- **D3 Unnamed units keep bytes via manifest-derived evidence synthesis.**
  `finalize`/`verify` need every keep-set page to have generation-stamped
  evidence. The recorder synthesizes `evidence/<slug>.json` for every unnamed
  sitemap page of each named site from the *recorded* `weave-manifest` entry +
  recorded page: `slug`, `meta_description` from page frontmatter,
  `anchor_judgments*`, `applied_ideas`, `generation{source:'session',
  session_id:'fixture-recorded', tool_use_id:'fixture-recorded',
  body_sha256:sha256(recorded body)}`, `claim_bindings` rebuilt by scanning the
  body for dossier numbers (ratings, review counts, fact numbers, ranking
  evidence) and validated in-process by the real `assertClaimBindings`;
  `topic_bindings` from real `assertTopicBindings` (empty accepted since it
  only validates declared bindings). Synthesis failure on any unnamed page
  halts the run before any session launches (limitation L1).
- **D4 Manifest/refusals post-merge restore.** `finalize` rewrites
  `placed_dilutor_urls[].iso_timestamp`, `refusals.json.iso_timestamp`, and
  unnamed `pages[]` entries. The recorder post-merges: named units take
  finalize's entries verbatim; unnamed `pages[]` entries and existing
  `(site,slug,url)` rows of `placed_dilutor_urls` restore recorded bytes;
  `refusals.json`/`refusals-explained.md` restore recorded files when the
  refusal sets are equal (empty today, so byte-identical). A final byte-diff
  guard walks the committed site tree and fails the run if any byte outside
  {named `pages/<slug>.md`, `briefs/<named>.json`, `weave-manifest.json`
  named-unit entries + new placed rows, `chrome.json` when named, `meta.json`,
  `recordings/`} changed.
- **D5 Chrome unit = planted defect + real repair lane.** The brief's "chrome
  unit" is the `site/chrome` repair unit (`write-satellite-batch` repair, the
  only session-lawful chrome path — a prep session would need a
  `write-satellite-content` session outside grant-1). When `chrome` is named,
  the recorder plants a deterministic label defect in the consumer's
  `chrome.json` (meta names it), the real verify emits a `chrome` bucket, the
  real `batch-lane repair` + `runRepairSession` (exported for reuse) rewrite
  `chrome.json` through the repair-chrome subroutine.
- **D6 Copy cycle = collect → judgment session → rerun, ≤1 repair round.**
  The recorder does not reuse `runGatePhase` (it throws on exit 1). It writes
  the same gate-handoff shape, spawns `verify-network.ts` directly, and
  classifies: exit 0 → read repairs; exit 1 with `COPY_VERDICT_*` → launch the
  judgment session (`write-satellite-content` verify-route session,
  `skillPrompt` on a `content-verify-copy-judgment-N` handoff) that writes
  `00-network/copy-verdict.json` binding the emitted `copy-evidence.json`,
  then rerun. Findings route at most one `batch-lane repair` +
  `runRepairSession` + one recheck judgment session. A second wave, residual,
  `COPY_BOUND`, or any halt aborts the run (grant bounds).
- **D7 Session accounting is a hard guard.** Batch dispatches ≤
  `named-sites (create) + named-chrome repairs + 1 copy-repair`; judgment
  sessions ≤ 2. Any session attempt beyond the cap aborts before launch. Per
  dispatch `checkChildTier` against the pin read at launch time; every session
  id + `total_cost_usd` goes into `meta.json`.
- **D8 `--grant` exact-match gate.** `GRANT` const in the script holds the
  approved literal (same text quoted in the README line). `--grant` absent or
  mismatched → usage fail, exit 2, before consumer build and before any
  fixture write. `--units` required, comma-separated `site-N/<slug>` or
  `site-N/chrome`; invalid tokens fail the same way.
- **D9 Deterministic `editorial-direction.json` synthesized in-consumer.**
  `prepare` needs it per named site; the fixture has none (recordings predate
  it). The recorder derives it mechanically from the site's persona
  `editorial_identity` + sitemap page kinds (recorder-owned input, same bytes
  every run — `buildChrome` precedent: machinery-written file behind a script
  gate). It is never committed to the fixture; the `check-editorial-direction`
  gate is run over it in-consumer.
- **D10 Upstream build = real fixture producers in-consumer.** Reuse
  `run-fixture-network.ts` exports with a `Ctx` built from `consumerPaths`:
  config copy, `00-network` copy, `execNetworkInit`, `execProviderBuild`,
  `execPoolBuild`, `execNetworkPlan`, `execPersonas`, `execSitemaps`,
  `execWeaveCopy` (all sites' recorded `04-content`), plus per-site
  `07-build/build-record.json` (needed by `resolveRendererVersion`). No
  research session: recorded observations drive the real provider/pool builds.
- **D11 Recording write-back.** Outputs copied into the framework tree:
  `sites/<site>/04-content/pages/<slug>.md`, `briefs/<slug>.json`,
  `evidence/<slug>.json`, `chrome.json` (when named), merged
  `weave-manifest.json`, `refusals*` (post-merge), and one
  `sites/<site>/04-content/recording-meta.json` per touched site holding
  `{capture_command, grant, model, effort, session_ids,
  dispatches(tool_use_id, unit_ids, tier_check), total_cost_usd,
  source_revision, recorded_at_utc, cycle_id, planted_chrome_defect,
  verify_rounds, synthesis_version}`. Written last, after the accepting
  verify. Cleanup (scratch consumer + `~/.claude.json` trust keys) runs in
  `finally`, exactly like the Summit recorder, and must pass its own
  post-checks or exit 1.
- **D12 Shared helpers factored, not edited.** Recorder imports
  `record-satellite-write-stage` exports (`placeSeed`-style copies,
  `rewriteConsumerPaths`, tier-check plumbing) where identical; where the
  Summit module holds them private (`runRepairSession` in live-replay), export
  them there — no behavior change to either existing driver. `runGatePhase`
  stays untouched; the recorder's own `runVerifyRound` wraps `spawnBun` +
  handoff write + exit classification.
- **D13 Criterion-1 proof run is about-unit only.** One batch session +
  judgment session(s) is the known-good budget; the chrome repair lane's live
  proof is deferred to consumer leaves' grants (R2). The recorder still
  refuses `chrome` only when it cannot repair-verify — its tests cover the
  chrome mechanics on seams.

- **D14 Verify baseline (amendment 2026-11-03, design "Baseline diff").**
  Before any session, run the real `verify-network.ts` once per named site
  on the untouched fixture in the consumer and keep the repairs outside the
  named units as the baseline, keyed by unit id and finding kind. In the
  copy cycle, repair waves cover only named units; a round whose remaining
  repairs are all baseline entries counts as accepted; a repair outside the
  named units that is not in the baseline fails the run with that finding.
  Baseline findings are never repaired. `recording-meta.json` lists the
  baseline findings carried. Existing commits 5d2d3c23c..9bd8d3842 stay;
  this changes `runRepairWave`/the cycle loop in
  `record-fixture-weave.ts` and adds tests.
  Copy-review findings (amendment 2026-11-03, design "Only what we
  touched"): map each `cross_site_copy_review` repair item back to its
  finding in `copy-verdict.json` through the finding's `pages`. A finding
  citing a named unit is repaired on named units only; a finding citing no
  named unit is carried and listed in `recording-meta.json`, and the round
  counts as accepted when only carried copy findings and mechanical
  baseline entries remain. No pre-write baseline judgment. Reuse the
  renewal-attempt-2 evidence under implementation/ as the red case:
  eight unnamed pages cited, none named → must accept; add one finding
  citing `site-3/our-story` plus an unnamed page → must repair our-story
  only.

## Interfaces

New file `.claude/workflow/scripts/record-fixture-weave.ts`, exports:

```ts
export const NETWORK_ID = 'fixture-network-2026-q1';
export const GRANT: string;                       // approved literal
export interface UnitSpec { siteId: string; slug: 'chrome' | string }
export function parseArgs(argv: string[]): { grant: string; units: UnitSpec[] } // throws UsageError
export async function run(argv: string[]): Promise<number>
// Test seams are module mocks injected by a bun --preload (same pattern as
// record-satellite-write-stage.test.ts): createReplayConsumer, the exported
// run-fixture-network exec steps, the replay helpers, and checkChildTier are
// mocked in the spawned subprocess; RECORDER_TEST_FAILURE=setup|session picks
// the injected failure point. The script itself needs no seam parameter.
export function synthesizeEvidence(siteRootAbs: string, slug: string, entry: ManifestPage, dossier: Dossier): EvidenceDoc // exported for tests
export function buildDirection(persona: Persona, sitemap: Sitemap): DirectionDoc
export function mergeManifest(recorded: WeaveManifest, finalized: WeaveManifest, namedSlugs: Set<string>): WeaveManifest
```

Edits to existing files (minimal, export-only):
- `run-satellite-live-replay.ts`: `export` `runRepairSession`,
  `spawnBun`/`runBun`, `repoRel`, `GateRun` if needed.
- `record-satellite-write-stage.ts`: none unless a helper moves to
  `lib/satellite-recorder.ts` (trust cleanup, `rewriteConsumerPaths`,
  `claudeVersion`); keep Summit behavior unchanged.
- Fixture README: one Command-inventory line (D8 literal + usage) + a short
  "weave re-record" paragraph.
- `package.json` scripts: reuse existing test wiring (`bun test` covers
  `.claude/hooks/tests`).

## Waves and file/criterion checklist

**Wave 1**
- `W1.U1` Recorder script `.claude/workflow/scripts/record-fixture-weave.ts`
  (owns the file), plus export-only edits in `run-satellite-live-replay.ts`
  and any `lib/satellite-recorder.ts` extraction. Prerequisite for everything.
- `W1.U2` Fixture README command-inventory line + recorded-inputs row.
  Disjoint paths from U1's script; same wave is wrong — README line must name
  the settled CLI, so it lands in wave 2.

**Wave 2** (needs U1's interface)
- `W2.U1` `.claude/hooks/tests/fixture-weave-recorder.test.ts` — deliberate
  break + cleanup + synthesis unit tests on seams.
- `W2.U2` README edit. Disjoint owned path from the test file; shares wave 2
  with the test unit only if it does not need the test — it does not, so
  `W2.U1` and `W2.U2` share wave 2.

Serial note: U1 (script) → wave 2. The paid proof run happens inside
implementation after W2 lands.

## Criterion → observation

### C1 (done-criterion 1, known-good)

- **Observation:** `bun .claude/workflow/scripts/record-fixture-weave.ts
  --grant "<literal>" --units site-3/our-story` exits 0; prints `verify
  accepted`, `recording written`, `cleanup ok`; `git status` shows changed
  only `sites/site-3/04-content/{pages/our-story.md,
  briefs/our-story.json, evidence/our-story.json, weave-manifest.json
  (our-story entries only), recording-meta.json}` (+ README/test/script
  from the leaf); `recording-meta.json` carries grant, model
  (`claude-sonnet-5-5` today), effort, session ids, `total_cost_usd`,
  `source_revision` = HEAD, `recorded_at_utc`; diff of
  `weave-manifest.json` touches only `our-story` rows.
- **Command:** the recorder invocation itself (it self-verifies: internal
  byte-diff guard + accepting verify are run conditions).
- **Size:** minutes (~2 sessions, ~$1 precedent).
- **Rerun trigger:** any model-facing input change — regenerated brief,
  sitemap `display_title`, direction bytes, persona identity — found by
  diffing regenerated briefs against recorded (the consumer leaf's diff).
- **Conditions checked:**
  - *"Unnamed keep recorded bytes"* — D3/D4 + in-run byte-diff guard; guard
    failure is itself a run failure (case: seam `verifySpawn` fakes a
    finalize that dirties an unnamed page → run exits non-zero, fixture
    unchanged → red: today no guard exists).
  - *"Meta names grant/session/cost/revision/date"* — assertion in
    `writeRecording`; missing field throws (case: unit test reads written
    meta on seam run → red: file absent).
  - *"Real finalize accepts, verify adds nothing outside named units beyond
    the baseline"* — D14 (amendment 2026-11-03, design "Baseline diff"):
    real finalize exit 0; real verify's remaining repairs are all baseline
    entries on unnamed units (same unit id and finding kind); any other
    finding outside the named units fails the run (case: seam `verifySpawn`
    returns a baseline finding plus one new finding on an unnamed unit →
    run exits non-zero, fixture unchanged; baseline finding alone → run
    accepts with the unnamed unit's bytes unchanged). Copy-review findings
    citing no named page are carried; those citing a named page are
    repaired on it (design "Only what we touched").
  - *"One batch per site"* — create emission + reconcile retires; unit test
    asserts emitted handoff `work.items` = named units only (seam run → red).

### C2 (done-criterion 2, deliberate break)

- **Observation:** exit 2 on `--grant` wrong/absent and on `--units`
  `site-3/no-such-slug` / `site-3/bogus-token`; no `.tar` consumer, no
  session, `git status` clean on `fixture-network/`.
- **Command:** `akrogon run-check --name cheap -- bun test
  ./.claude/hooks/tests/fixture-weave-recorder.test.ts` (bun test covers
  hooks/tests).
- **Red at planning (check-cheap-1793722201228-3069941.log):** 8 tests, 8
  fail — `ENOENT: copyfile .../record-fixture-weave.ts` in `fixture()`; the
  recorder does not exist yet.
- **Size:** seconds.
- **Rerun trigger:** every `checks` run.
- **Conditions checked:**
  - *"Refuses before any session launches"* — test counts `seams.launch`
    calls (0) after bad-arg runs; red shown by asserting on the absent
    script (module-not-found is the intended-red today).

### C3 (done-criterion 3, failed-run cleanup)

- **Observation:** a seam-injected session failure removes the scratch
  consumer dir and its `~/.claude.json` `projects[]` keys; fixture tree
  byte-unchanged; exit 1.
- **Command:** same test file, same check label.
- **Red at planning (same log):** the `setup`/`session` cases fail with the
  same ENOENT; cleanup code does not exist yet.
- **Size:** seconds.
- **Conditions checked:**
  - *"Trust keys removed"* — mocked homedir `.claude.json`, assert no
    `projects` key under scratch root after failure (red: no cleanup code
    exists yet).
  - *"Fixture unchanged"* — hash walk of `fixtureRoot` before/after in test.

## Risks / limitations

- **L1 (preserved limitation):** synthesized `claim_bindings` may fail
  `assertClaimBindings` on a recorded page whose printed dossier numbers were
  bound in ways the scanner cannot reconstruct (e.g. a provider number cited
  without its Source anchor). The run halts loudly at synthesis, before any
  session — the fixture then needs its evidence committed by a consumer leaf,
  not a hand patch.
- **L2 (fired 2026-11-03, resolved by D14):** recorded `04-content` trips
  verify checks added after it was recorded (`body_h1`,
  `cross_site_heading_repeat`, `link_target_missing`,
  `hub_child_link_missing`, `dilutor_link_missing` on all 15 unnamed site-3
  pages). D14's pre-session baseline carries those findings; only new ones
  outside the named units abort the run.
- **R2:** chrome's live proof is deferred (grant bounds — a chrome repair is
  a second batch session). Seams tests cover the machinery; the first
  consumer leaf records chrome live.
- **R3:** `reconcile --retire`'s `RETAINED_LINKS_TO_RETIRED` assumes satellite
  units carry no `route` field; if a future manifest unit gains one, the
  recorder surfaces the reconcile refusal verbatim (no code path added).

## Restart boundaries

The run is a single paid sequence; restart = rerun the whole command (the
grant buys one rerun). No mid-run checkpoint: every step is either idempotent
script work or one session. A failed run is clean (consumer + trust keys
removed, fixture untouched) and safe to rerun verbatim.

## Docs affected

- `fixture-network/README.md`: Command-inventory line (D8), one row under
  Recorded inputs explaining `recording-meta.json`, one paragraph on the
  re-record contract. No other agent/human doc touched.

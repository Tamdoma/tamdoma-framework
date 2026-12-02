# Plan: photo-gate-holds-reply

Seed: brief 5 done-criteria; design 2b locked (gate + two consumer floors, one `PHOTO_MIN_VERSION` export, CLI target record, photo-gate.md gate-run step, lesson retirement). Every mechanical check has one right answer (file exists, parses, mtime ordering), so scripts decide those proofs. One model choice exists: criterion 5's step-3 prose communicating the hold-until-reply — the choice is read, not tested, and its reading is recorded under Implementation notes. No live, paid or outside call: all tests use temporary network roots and workspace state.

## Decisions

- **D1 — target record.** `runPhotoGate` writes `<networkArtifactRoot>/00-network/photo-gate-targets.json` on every run after target validation and before the variant-assignment pre-pass: `{ _schema_version: "1.0.0", network_id, site_ids: <resolved targets in config order>, written_at: <ISO> }` via `writeJsonAtomic`. Confirmed against the build-input hash list (`build-record.ts` `currentBuildInputHashes`: persona, sitemap, page_schema, link_plan, dilutors, content, weave_manifest, tokens, `06-images` tree, variant_assignment, chrome, chrome_plan, design, home_display): every input is per-site; `00-network/` is hashed by nothing, so a gate run never marks a build stale at approval (design's open point closed).
- **D2 — gate script.** New `.claude/skills/dev-render-satellite/scripts/check-photo-gate.ts` (pattern of `check-chrome-set.ts`), argv `<network_id>`, exit 0 silent-pass / exit 1 with one `PHOTO_GATE_INCOMPLETE: site=<id> file=<rel> code=<code>` line per failure. It (a) reads the record; absent, unparseable, wrong `network_id`, empty/non-array `site_ids`, or mtime older than `phase_entered_at − 100ms` fails every affected site with `code=PHOTO_TARGETS_STALE` (never narrows or widens the check to the record), (b) for each recorded target reads `<site>/06-images/photos.json`: missing → `PHOTOS_FILE_MISSING`, unparseable or schema-invalid → `PHOTOS_SCHEMA_INVALID`, mtime older than `phase_entered_at − 100ms` → `PHOTOS_FILE_STALE`. The 100 ms mirrors `isStaleLog`'s `STALE_LOG_TOLERANCE_MS` (skill-completion.ts:1072) as the design locks.
- **D3 — entry clock.** The gate script reads `phase_entered_at` through `readEffectivePhaseSnapshot()` (hooks/infrastructure/phase-actor.ts:570), the same read `problemRecordContext` uses (verification-gates.ts:154), resolving `.spec/orchestrator/state.md` under the spec root. Missing state or a null entry time fails closed `PHOTO_ENTRY_CLOCK_MISSING` — production never dispatches this route off-walk (the design-satellite detour calls the CLI bare, which is not a routed dispatch and binds no gate); the failure is loud, not silent.
- **D4 — gate registration.** New `.claude/skills/dev-render-satellite/verification-gates.json`: one gate `photos-placed-this-visit`, `routes: ["photo-gate"]`, `blocking: true`, `type: script`, `script: scripts/check-photo-gate.ts`, `args: ["${network_id}"]`, `timeout_ms: 30000`, `artifacts: []`. `${network_id}` binds because dev-render-satellite declares it a required string input (verification-gates.ts:262-279 `bindDeclaredKey`).
- **D5 — `PHOTO_MIN_VERSION` home.** Exported from `photos-file.ts` (the photos domain module; the design's "one module" is satisfied and `render-sites.ts` imports it, never the reverse). `photo-gate.ts` drops its local const and imports it; `render-sites.ts` and `design-prep.ts` import it for the floors. Value stays `"1.2.0"`.
- **D6 — render-sites floor.** In the before-write pre-pass, immediately after `versionBySiteId` resolution and before the favicon plan (so before any frozen bundle, ledger write or assignment): for each target, if `!versionLt(version, PHOTO_MIN_VERSION)` and `<site>/06-images/photos.json` is absent, throw `RenderNetworkHalt("PHOTOS_FILE_MISSING", siteId, "site <id> resolved renderer <v> but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) first")`. Runs in both audited and `dev_source` mode — same posture as the site-package pre-pass (render-sites.ts:714) — and records through `recordPrepassFailure` in audited mode like its siblings. Missing file only; a schema-invalid file is `loadPhotosFile`'s existing `PHOTOS_SCHEMA_DRIFT` job inside the render. Targets below 1.2.0 are exempt.
- **D7 — design-prep floor.** After `loadNetwork()` and before any write (`mkdir`/`writeSpec`/handoff emit — concretely before the `emitPlanOnly` branch as well as unit emission): for each affected site (the same set prep emits for — config sites under `--root`, `affectedSites(ledger, config)` in production), resolve the renderer through `resolveRendererVersion` (siteRoot = artifact root + site id, upgrade pin from `00-network/renderer-upgrade.json` when the file already exists) and when `!versionLt(version, PHOTO_MIN_VERSION)` and `06-images/photos.json` is absent, exit 1 on stderr `PHOTOS_FILE_MISSING: site <id> resolved renderer <v> but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) before running design-prep` — matching the script's existing stderr+exit refusal shape. Resolution-order note: prep's own upgrade list is computed after emission, so the pre-write floor cannot see this run's list; that affects only a site pinned below 1.2.0 that first becomes upgrade-eligible this run — every other shape (unbuilt, pinned ≥ floor, pinned below with no package) resolves correctly from record state, and the two test cases pin the contract. Read-only peers (sites outside the affected set) are never checked. This does not kill the binding-repair photo detour: the detour's needs_photo_gate row only arises when the walk answered the gate (photos.json exists); the floor fires exactly when it did not, which is the state the detour could never repair anyway.
- **D8 — photo-gate.md text.** Step 3 rewritten: the phase holds at network-photo-gate until the reply is written — a dispatch ending without the reply completes blocked and the walk does not advance, so the operator may answer inside the same dispatch **or** a later dispatch may carry `--reply done|skip|keep` and is accepted. The route's final step is `Last step, run gates: bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS; repeat until it reports the complete set or nothing verified` (verbatim pattern of design-satellite-homepage/SKILL.md:79). Steps 4-6 renumber unchanged in content.
- **D9 — gateExcused reading (design open question).** Yes, the operator `gateExcused` path can pass this gate: it is generic over produced findings (skill-completion.ts consume) and the design excludes hook changes. Accepting the finding lets one dispatch pass without photos.json; the two floors are the hard stop for exactly that case. No special-casing; recorded here for review.
- **D10 — completion-path test home.** New `.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` driving the real chain in-process plus spawned runner: seeded fixture network (`buildFixtureSites` + probe-package staging per `writeProbePackage`'s pattern, package lane so no frozen prepare spawns), `.spec/orchestrator/state.md` at `network-photo-gate` (index 8 of satellite-network-v2) with controlled `phase_entered_at`, seeded `skill_dispatches` records, in-process `runPhotoGate` for the CLI half, spawned `run-verification-gates.ts --handoff` (the step photo-gate.md teaches), then in-process `completeDispatch` — the skill-completion hook path, never a direct call to the gate script or `runPhotoGate` as the proof of completion behavior. Assertion reads state.md (`phase`, `current_phase_index`) and the completion outcome. The real blueprint and skill resolve through the run root's symlinked `.claude` (`linkOrSandboxClaude`); `phase_entered_at` seeds are computed in-run from `Date.now()` (no calendar-fragile literals).
- **D11 — floor test homes.** design-prep cases extend `design-prep.test.ts` (fixture gains a `photos` opt-out; default seeds a schema-valid empty `photos.json` per standing-design — never a `"{}"` stub). render-sites cases extend `run-render-sites.test.ts` through the child runner.
- **D12 — fixture collateral sweep.** Fixture builders seed a schema-valid empty `photos.json` so pre-change suites represent the normal post-gate state: centrally in `render-fixture-run.ts --prepare-seed` (all built sites), in `buildFixtureSites` (same), and in the chain seed of `run-fixture-network.ts` (both chain sites). Suites that assert peer absence of photos.json keep peers unseeded (operator-photos-e2e's site-4 assertion stays meaningful: peers are never seeded since only sites the gate targets get files). Each consuming suite is run by the worker; a suite red only for the new floor with no leaf cause gets its seed under the same rule. Known consumers to verify: run-render-sites, photo-gate, operator-photos-e2e, favicon-e2e, dilutor-liveness-prepass, jsonld-slot-fill, new-pooled-refusal, site-address-binding, site-package-render, homepage-chain spine users (`satellite-trial` hook tests), design-prep.
- **D13 — doc test.** Small test reading `subroutines/phases/photo-gate.md` asserting (a) step 3 carries the hold-until-reply and later-dispatch claims, (b) the final route step is the `run-verification-gates.ts --handoff` step. Mechanical text-exists proof of criterion 5's doc half; the lesson-line removal is proven by diff observation (no test — the deletion is the artifact).
- **D14 — no HALT line changes.** The CLI's `HALT <code>` lines without colon stay as-is (design exclusion, recorded only).

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — CLI; local `PHOTO_MIN_VERSION` at :87, `runPhotoGate` at :411, reply/write loop, `:659-663` CLI half.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `versionLt` :108, `resolveRendererVersion` :178, pre-pass block :660-760 (favicon plan, design pre-pass :676, site-package pre-pass :714, liveness :749), `recordPrepassFailure` :529.
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts` — `loadPhotosFile` lenient-missing contract.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `emitPlanOnly` and unit emit ordering; `--root` fixture mode.
- `.claude/hooks/posttool/skill-completion.ts` — `consumeVerificationGates` (:1118), `gateExcused`, verdict chain, `isStaleLog` + `STALE_LOG_TOLERANCE_MS` (:1072-1075).
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` :392-530 (`openedAt <= enteredAt` refusal :417, auto-advance for non-checkpoint phases).
- `.claude/hooks/infrastructure/verification-gates.ts` — `bindDeclaredKey` :262, `executeVerificationGates`, `problemRecordContext` enteredAt :154.
- `.claude/hooks/scripts/run-verification-gates.ts` — `--handoff` resolution, attempt stamping.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot` :570.
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — gate-script pattern (argv, failure lines, exit codes).
- `.claude/skills/design-satellite-homepage/SKILL.md` :79 — gate-run step wording; :79 also shows step 3(b) detour.
- `.claude/skills/write-satellite-content/verification-gates.json` — registration shape.
- `.claude/hooks/tests/gate-route-binding.test.ts` — in-process completion harness (seedDispatch, runCompletion, state.md shape).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `photo-fixtures.ts`, `photo-gate.test.ts` (`writeProbePackage`, `pinSite`), `run-render-sites.test.ts`, `render-fixture-run.ts` — fixture builders and seeds.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — fixtureNetwork shape.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — phase list (network-photo-gate index 8, `checkpoint: false`).
- `learnings/LESSONS.md`, `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` — the retired line and history.
- `.claude/skills/_shared/libraries/build-record.ts` `currentBuildInputHashes` — input-hash surface confirmed for D1.

## Interfaces

```ts
// photos-file.ts (new export)
export const PHOTO_MIN_VERSION = "1.2.0";

// 00-network/photo-gate-targets.json (written by runPhotoGate every run)
{ _schema_version: "1.0.0", network_id: string, site_ids: string[], written_at: string }

// check-photo-gate.ts — argv: <network_id>; exit 0 pass; exit 1 with lines:
//   PHOTO_GATE_INCOMPLETE: site=<id> file=<rel> code=PHOTOS_FILE_MISSING|PHOTOS_SCHEMA_INVALID|PHOTOS_FILE_STALE|PHOTO_TARGETS_STALE|PHOTO_ENTRY_CLOCK_MISSING
// exit 2 usage.
```

## Waves

Serial two-unit leaf (U2 imports D5's export owned by U1; U3 shares wave 1, disjoint paths, no shared resource).

### Wave 1 — U1 (gate mechanism + route doc) and U3 (lesson retirement) in parallel

**U1 owns:**
- `.claude/skills/dev-render-satellite/verification-gates.json` (new)
- `.claude/skills/dev-render-satellite/scripts/check-photo-gate.ts` (new)
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (record write, `PHOTO_MIN_VERSION` import migration)
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts` (constant export)
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (step 3 text + final gate-run step)
- `.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` (new test, criteria 1-3)
- `.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts` (new test, criterion 5 doc half)

**U3 owns:**
- `learnings/LESSONS.md` (line removal)
- `learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md` (`Applied` line)

### Wave 2 — U2 (consumer floors + fixture sweep), prerequisite U1

**U2 owns:**
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (floor)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (floor)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (cases + fixture seeding)
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (cases)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` (seed)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (`buildFixtureSites` seed)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (chain seed)
- any further suite the sweep proves needs the seed (recorded in report)

Doc checklist: `photo-gate.md` (U1, step 3 + final step) is the one agent doc affected; `design-satellite-homepage/SKILL.md` step 3(b) stays accurate (the detour remains reachable for gate-answered networks, D7); `runbook.md` line 131 "reply done while the phase waits" stays true — the phase now literally waits; no other human or agent doc is affected.

## Criterion proofs

All commands run through `akrogon run-check --name <label> --`. Toolkit runner `bun:test`; invocation form `bun test --isolate ./<path>` (leading `./` per learnings 2026-09-13).

### Criterion 1 — awaiting_reply completes blocked through the hook; walk stays; reply dispatch accepted, writes photos.json, advances

- Test: `photo-gate-completion.test.ts` case `awaiting-reply dispatch blocks at the gate; the reply dispatch advances`. Boundary: the real skill-completion hook path (`run-verification-gates.ts --handoff` spawned + `completeDispatch` in-process) over a real fixture network and real blueprint. State before: state.md `phase: network-photo-gate`, idx 8, no photos.json. After first completion: outcome `blocked` `GATE_FAILED` (or `GATE_UNRUN` if the runner is skipped — both prove non-advancement; the test runs the runner so expects `GATE_FAILED`), state.md unchanged. After second dispatch (fresh handoff, `--reply skip` CLI run first, then runner, then completion): outcome `passed`, photos.json exists per target, state.md advanced to `network-homepage-design`. Product failure it catches: #975's auto-advance (walk leaves the phase, later reply refused stale, build reads missing photos.json as empty).
- Proof command: `akrogon run-check --name c1-completion -- bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` — size: minutes (fixture network build ~2 min + cases). Rerun trigger: any change under `.claude/skills/dev-render-satellite/`, `.claude/hooks/posttool/`, `.claude/hooks/infrastructure/verification-gates.ts`, or the blueprint.
- Condition cases (traced): freshness — file written before `phase_entered_at` must not pass → case T2 (criterion 2) backdates photos.json mtime below entry. Freshness positive — the reply-dispatch flow's photos.json is written after entry in the same visit → covered by the pass half of this case. Record staleness — T4/T5. Same-dispatch compliant flow must not be blocked → case T6.
- Red at planning: natural red — at HEAD the first completion passes and the walk advances (the bug itself). Red output recorded below.

### Criterion 2 — re-entry with pre-entry photos.json still blocks

- Test: same file, case `re-entry with a pre-entry photos.json still blocks`. Before: photos.json written and `utimesSync`-backdated before the entry time seeded into state.md; dispatch ends awaiting_reply. After: blocked, walk stays. Catches: the gate passing on last visit's file (design correction — clock is `phase_entered_at`, not dispatch `openedAt`).
- Same proof command (one file runs all cases). Red at planning: natural red (walk advances at HEAD).

### Criterion 3 — subset site_ids pass once subset files written; record absent/stale refuses; detour records never narrow

- Tests: same file — `subset dispatch passes once its sites are written` (CLI `--sites` subset; other affected sites keep older/absent files; gate passes on record targets only), `absent or stale target record refuses` (no CLI run in the dispatch: completion blocked `GATE_FAILED`/`GATE_UNRUN`; and a backdated record likewise refuses) plus script-level cases in the same file driving `check-photo-gate.ts` directly for record-shape refusals (unparseable record, wrong network_id) — the CLI-level proofs stay at the hook boundary, record minutiae at the script boundary. Catches: a detour or earlier-visit record narrowing the check; a subset run unchecked for unwritten subset sites.
- Same proof command. Red at planning: natural red (no gate at HEAD). The pass-subset positive case is green at HEAD trivially; the violation it guards (gate requiring *other* sites' files, or passing without the subset's files) is shown red by the criterion-1 blocking cases on the same head — recorded reason, no temp edit needed because the blocking half already demonstrates the gate's discriminating power; deliberate break at implementation: seed the subset pass case with one subset site's photos.json missing → must turn red (implementation-time evidence).

### Criterion 4 — design-prep and render-sites floors halt before any write/bundle; leniency preserved

- design-prep tests (extend `design-prep.test.ts`): (a) affected site at pinned ≥1.2.0 without photos.json → exit 1 naming the site and network-photo-gate route, and no file under `00-network/homepage-design-*` written; (b) site pinned below PHOTO_MIN_VERSION (1.1.x) without photos.json → prep proceeds (units emitted); (c) read-only-parallel: with `--root` every config site is affected, so peer leniency is proven instead by the render-sites suite's peer case and by the production path where a non-affected config site without photos.json does not halt — a case with a two-site fixture where only one is affected. Boundary: `spawnSync` of the real script — the same boundary existing tests use.
- render-sites tests (extend `run-render-sites.test.ts` via child runner): (a) target without photos.json resolving ≥1.2.0 → `RenderNetworkHalt` `PHOTOS_FILE_MISSING` naming site and the photo-gate route, zero dist/build-record writes; (b) below-1.2.0 pinned target renders without photos.json; (c) seeded empty photos.json renders unaffected (the whole existing suite is the regression proof). Lenient readers: `site-dist-photos.test.ts`, `composer-photo-reads.test.ts`, network-text and verify-rendered-review suites are unchanged and stay green — they are the standing proof the lenient read is untouched (no loadPhotosFile change in the diff).
- Proof commands: `akrogon run-check --name c4-design-prep -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (size: minutes), `akrogon run-check --name c4-render-sites -- bun test --isolate --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (size: hours-scale suite; the two new cases are runner-spawned renders).
- Red at planning: positive halt cases are naturally red at HEAD (no halt exists). Selectivity cases (below-version passes) are green at HEAD trivially — violation shape (halting a below-version site) cannot exist at HEAD; deliberate break at implementation: temporarily apply the floor unconditionally, selectivity case turns red. Traced and recorded.

### Criterion 5 — doc text, gate-run step, lesson retirement

- Test: `photo-gate-doc.test.ts` — step 3 holds-until-reply + later-dispatch claims present; final step is the `run-verification-gates.ts --handoff` command. Proof command: `akrogon run-check --name c5-doc -- bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts` (size: seconds).
- Lesson retirement: proven by diff — `learnings/LESSONS.md` line removed, history gains `Applied <date> by <file:line or commit>: <what stops it>` in the same diff; observation is `git diff` inspection recorded in report.md (no test; the artifact is the deletion).
- Red at planning: natural red (current step 3 says auto-advance, no gate step exists).

## Red-evidence log

All red runs at HEAD `538f99ce31` (no product code on this leaf yet). First-completion pass at HEAD *is* the #975 reproduction: the walk leaves `network-photo-gate` on an unanswered dispatch.

- **c1 criterion 1 hold case** — `check-c1-completion-red3-…-3865396.log` (fixed harness; the red2 round ran before it). Harness bugs fixed during test writing: (1) `resetHookState()` deletes the state file from disk, erasing seeded dispatches — post-spawn refresh is `invalidateCache()`; (2) handoff dispatches are lease-scoped, so the seeded dispatch needs a live `session-lease.json`; (3) seo blueprint state lives in `.spec/workspaces/seo/orchestrator/state.md` with the root state carrying `workspace: seo` — without all three the completion never reaches progression). Direct-run output, full file:
  - T1 `first completion must be blocked … got {"outcome":"passed"}` — the dispatch ending at awaiting_reply passes and the walk advances at HEAD (the bug itself).
  - T2 `stale photos.json must not pass the gate … got {"outcome":"passed"}` — red as designed.
  - T3 subset pass — green at HEAD trivially (positive control; violation shape red-covered by T1/T4 plus the implementation-time deliberate break recorded in criterion 3).
  - T4 `absent record must refuse … got {"outcome":"passed"}` — red.
  - T5 `the CLI must write its target record Expected: true Received: false` — red, and the assertion proves the CLI currently writes no record.
  - T6 compliant flow — green at HEAD (positive control; a compliant dispatch must never block). Needed for post-fix regression: the gate must not break the same-dispatch flow.
  - T7 `script must pass … Module not found check-photo-gate.ts` — red, the script does not exist.
- **c4 design-prep** — `check-c4-design-prep-red-…-3236474.log`: halt case `(fail) floor must refuse:` — prep exits 0 and writes units at HEAD; selectivity case `(pass) a site pinned below PHOTO_MIN_VERSION … is exempt` — trivially green at HEAD, deliberate break recorded in criterion 4. Below-floor pin corrected 1.1.2→1.1.0 during test writing: `renderers/1.1.2/` does not exist (no bundle); 1.1.0 is the newest below-floor lane.
- **c4 render-sites** — `check-c4-render-sites-red-…-3236475.log` (1.1.2 round) + direct rerun after the 1.1.0 correction: halt case red at `first.ok=true` (the render proceeds; no floor exists) with the tree-identity assertions unproven; selectivity case passes after correction — the 1.1.0 render reaches the render stage but fails today's audit (`NETWORK_BUILD_FAILED: contact/thank-you`), so the case asserts `code ≠ PHOTOS_FILE_MISSING` plus dist output exists instead of `ok` (recorded in the test). An unconditional floor would fail both assertions.
- **c5 doc** — `check-c5-doc-…-2391235.log`: both assertions red — step 3 currently says `the phase auto-advances when the dispatch ends, so a later dispatch cannot carry the reply` (the false claim the lesson encodes) and no `run-verification-gates.ts --handoff` step exists in the route.

## Implementation notes

(dated lines for any replaced means during implementation)

- 2026-12-02 (check.fix A, criterion-5 model-choice reading, correcting the seed's "no model choice" claim): the step-3 prose was read on the shipped route text — "the phase holds at network-photo-gate until a reply is written: a dispatch that ends without the reply completes blocked and the walk does not advance" plus "the operator may answer inside the same dispatch or a later dispatch" carrying `--reply done|skip|keep`. The choice: this prose communicates the hold-until-reply and the later-dispatch acceptance the brief requires. Evidence weighed: the operator reading the route knows (a) their photos are not wanted yet in a throwaway sense — the dispatch ending is not consent, (b) the walk is stopped, not merely waiting, so nothing is lost by ending the dispatch, and (c) a later dispatch carrying the reply is accepted, which is exactly the recovery path the seed incident lost. The remaining reading — that "blocked" is jargon — is offset by the same sentence spelling out the consequence (the walk does not advance) in plain terms. Criterion 5 satisfied on this reading. The implementing seat picked the wording; this reading is the record of that choice. B F1 removed the prose-matching proxy assertions from photo-gate-doc.test.ts under the implement-issue removal exception: the refused output is the step-3 route prose; the standing-design model-choice line forbids output-text matches standing in for the reading.
- 2026-12-02 (implement A, plan correction): D6's `recordPrepassFailure` sentence dropped. The locked test `photo floor: a missing photos.json at a floor-or-newer target halts before any write` deliberately asserts the whole run-root tree byte-identical after the halt — no ledger entry included — and ledger.json sits inside that tree, so the sibling try/catch recording shape cannot coexist with the contract. The photo floor is not a build failure: it is a precondition refusal resolved by answering network-photo-gate and re-running, so a failed network-build ledger row would misrecord an outcome the build never reached. The floor throws `RenderNetworkHalt` without recording, in both audited and dev_source mode, satisfying D6's binding parts (before-write position, both modes, missing-file-only, below-floor exemption). Verified: the halt case passes only without the recording.

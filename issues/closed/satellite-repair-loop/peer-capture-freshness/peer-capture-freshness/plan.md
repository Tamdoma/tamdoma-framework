# Plan: peer-capture-freshness

Slot A plan.synthesis, from the brief and locked design. Brief and design agree everywhere; no conflict note needed.

## Decisions

- **D1** `peerCaptureCurrent` drops its `measurement_hash` leg (design 1a). A peer capture is current while its manifest parses, binds the live build record and dist tree, binds the live package hash when the site is packaged, and carries complete variety evidence (D2). Nothing else reads peer measurement drift: `requirementsFingerprint` keeps its measurement leg for the *request* (planned sites recapture through the fresh request), and `reviewFreshness` compares capture manifest hashes, untouched.
- **D2** The missing-state check lives in `satellite-site-capture.ts` as exported `captureVarietyEvidenceComplete(pages)`, called by `peerCaptureCurrent`. The library owns the capture layout, so the state names and widths are read from its existing exports (design's open question, resolved): `CaptureState` literals `"default"`, `"menu-open"`, `"header"`; `CAPTURE_WIDTHS` (360/1440) for defaults; a new exported `MENU_OPEN_CAPTURE = { width: 390, height: 844 }` single-sourced into `stateCaptureJobs` so the check and the job never drift. Rule: any page with at least one `default` capture must hold default captures at both `CAPTURE_WIDTHS` widths; some page must hold `menu-open` at width 390 and `header` at widths 1024 and 1440. `scrolled`, `anchor` and `nav-groups` are never required — the variety subroutine (`rendered-satellite-variety.md` Step 2) names them not-variety-evidence, and anchor captures are absent by design on longest pages without an h2 id. Entries with malformed shape (non-number width, non-string state) count as absent, so a malformed manifest recaptures, matching the existing fail-closed parse posture. Only `pages[]` entries are inspected; capture files on disk are not re-stat'ed (the manifest is the capture record `reviewFreshness` already trusts).
- **D3** `MEASUREMENT_SOURCE_FILES` drops `"../../test-audit-satellite-network/scripts/prepare-rendered-review.ts"`; identity hashes `page-measure.mjs` + `satellite-site-capture.ts` only, concatenation order unchanged. `captureSite` keeps writing `measurement_hash` into the manifest (schema-required, unchanged); it becomes vestigial for peers.
- **D4** Verify stays byte-unchanged. The recaptured-peer route into the cycle is the existing `PEER_REVIEW_STALE` halt: prep recaptures the peer (new manifest bytes), the standing review no longer matches the capture manifest hash, verify halts naming the peer (design leaf architecture, B/C).
- **D5** The measurement-drift fixture case is flipped in place (design binding): same temp-copy seam with `SATELLITE_MEASUREMENT_SOURCE_DIR`, all three source files still copied (the pre-leaf reader needs all three or the fixture reds for the wrong reason, ENOENT instead of the peer recapture). Staging moves from `writeReviewNetwork` to `stageReviewNetwork` because the extended verify leg needs per-site comparison payloads; `writeNetworkVarietyFindings` covers the same lattice. Order inside the case: stage, mutate, prep, restage affected reviews + variety findings, verify, then byte assertions — so verify runs in both red and green worlds. In the red world verify halts `PEER_REVIEW_STALE` (the #924 reproduction itself).
- **D6** The missing-state case strips `menu-open` and `header` capture *entries* from the peer's manifest JSON only (the manifest is the only surface `peerCaptureCurrent` reads); sibling PNG/JSON files are left on disk, matching a pre-state-era capture directory. The control peer's manifest gets the same rewrite treatment with `nav-groups` entries stripped instead: byte-identity of the control after prep pins the negative space — states the variety unit does not read never force recapture.
- **D7** Serial-solo: one unit (below), implement-issue's A implements it directly, no workers.
- **D8** The rerun leg is kept in the flipped case (third prep with the mutation still in place resumes byte-identical), because it is the same mutation seam and costs three assertions; it is not a separate done-criterion.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `peerCaptureCurrent`, `requirementsFingerprint`, peer capture loop.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `MEASUREMENT_SOURCE_FILES`, `measurementIdentity`, `captureSite`, `stateCaptureJobs`, `CAPTURE_WIDTHS`, `CaptureState`.
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — the identity test to update.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — fixture spine; helpers `writeReviewNetwork`/`stageReviewNetwork`/`writeFreshSiteReview`/`writeNetworkVarietyFindings`/`reviewGateHandoff`/`captureManifest`/`reviewNet`, the drift case at :6453 and the peer-drift verify case at :6164.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — the doc owning the three-source sentence and peer recapture text.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — Step 2 is the authoritative list of states the variety unit reads.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `reviewFreshness` (unchanged; the halt route).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `PEER_REVIEW_STALE` (unchanged).
- `learnings/LESSONS.md` — applied: no async-expect wrappers on browser-heavy promises; `bun test` paths need `./` prefix; leaf artifacts go to the registered checkout's issues tree (this file); Test-Change trailers are single lines citing every touched test path including added cases in an existing file.

## Interfaces

- New export from `satellite-site-capture.ts`:
  - `MENU_OPEN_CAPTURE: { width: 390, height: 844 }` — consumed by `stateCaptureJobs` and the completeness rule.
  - `captureVarietyEvidenceComplete(pages: unknown): boolean` — lenient pure check over the manifest `pages` array.
- `prepare-rendered-review.ts` `peerCaptureCurrent` gains `captureVarietyEvidenceComplete(manifest.pages) === true` as a conjunct; no signature change.
- No other interface changes. `measurementIdentity()` signature unchanged.

## File/criterion checklist (waves)

One wave, one unit — serial-solo. Every path is one interlocked change (the fixture flip asserts the library and prep behavior in one run), so no split is honest.

### Wave 1 — unit u1 (implements everything)

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — flip the measurement-drift case (criterion 1), add the missing-state case (criterion 2). Test-first commit before product code.
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — identity test updated to two sources (criterion 4). Same test-first commit.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — drop the prep entry from `MEASUREMENT_SOURCE_FILES` + comment; add `MENU_OPEN_CAPTURE` and `captureVarietyEvidenceComplete`.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — drop the measurement leg in `peerCaptureCurrent`, add the variety-evidence conjunct, update the staleness comment.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — step 3 peer sentence (add missing-variety-state recapture), step 4 fingerprint sentence ("three measurement sources" → two).
- Shared test resource: none beyond the runner's own temp roots (no live fixture, account or test site; all captures stubbed).

### Docs checklist

- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — edited (above).
- `rendered-satellite-variety.md`, `verify-rendered-review.ts` docs, `.claude/README.md` — no edit: grep shows no measurement-source or peer-recapture claims there.
- Recording READMEs under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/README.md` — no edit: they narrate what historically happened during those recordings; historical truth does not change.
- No other agent or human doc is affected.

## Verification

Proof runner semantics: `run-fixtures.ts` supports `--only <substring>` (existing runner flag). Scoped runs are the red/green proof for criteria 1/2; criterion 3 is the full file, exit 0. `akrogon run-check` keeps every log.

### Criterion 1 — measurement drift recaptures affected sites only; verify accepts

- **Test**: run-fixtures.ts, flipped case (name updated to the new expectation, e.g. `measurement drift recaptures affected sites only, peers byte-identical, verify accepts`). Assertions: after mutating the copied `page-measure.mjs`, prep recaptures site-1/site-2 manifests (changed) while site-3/site-4 manifest bytes and capture trees are byte-identical; verify returns an envelope with no halt and no `PEER_REVIEW_STALE`; third prep resumes byte-identical.
- **Proof command**: `akrogon run-check --name c1-measurement-drift -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only measurement`
- **Observation**: the real boundary is `peerCaptureCurrent` inside prep's peer loop, in-process in the fixture network. State before: mutation of a measurement source with unchanged peer build/dist/package recaptures every peer (today's behavior). State after: peer bytes unchanged, verify accepts. Product failure caught: #924 — scoped rounds dead-ending on `PEER_REVIEW_STALE` after any measurement-source edit. Size: seconds. Rerun trigger: any edit to `peerCaptureCurrent`, `captureVarietyEvidenceComplete`, `MEASUREMENT_SOURCE_FILES`, prep's capture loop, or verify's freshness path.
- **Condition checks traced**:
  - K1a "peers byte-identical after measurement drift" — decision D1/D2. The only pre-leaf path that recaptured peers on drift was the dropped leg. The new state leg cannot reach this condition because it reads only manifest `pages` content, which a complete capture always satisfies; verify-accepts inside the same case is the end-to-end proof no remaining path treats peer captures as stale. Case: the flipped case itself. Red evidence: natural red — unmodified code recaptures the peers, which is the violation itself; no temporary edit can express the violation more directly (recorded below).
  - K1b "verify accepts the round with no `PEER_REVIEW_STALE`" — decision D4. Verify is unchanged; the condition can break only if prep still recaptures a peer (K1a) or reviews/variety findings are mis-staged. Same case, verify leg ordered before byte assertions so it runs in both worlds. Red evidence: natural red — on unmodified code verify halts `PEER_REVIEW_STALE`, which is the #924 reproduction (recorded below).
- **Red shown**: natural red on unmodified code; output recorded below. No temporary edit needed — the violation is the current implementation.

### Criterion 2 — a peer missing a variety-read state is recaptured; verify halts naming it

- **Test**: run-fixtures.ts, new case `a peer missing a variety-read state is recaptured and verify halts PEER_REVIEW_STALE naming it`. Fixture: 4 sites, cycle over site-1/site-2, stageReviewNetwork; strip `menu-open`/`header` entries from site-3's manifest, strip `nav-groups` entries from site-4's manifest (control), rewrite both manifests, rewrite both peers' reviews against the mutated manifests, rewrite variety findings. Run prep, restage affected reviews + findings, then verify first (halt expectation), then byte assertions: site-3's manifest changed and again carries menu-open@390 + header@1024/1440; site-4 byte-identical (negative space: a non-variety state never forces recapture).
- **Proof command**: `akrogon run-check --name c2-peer-state-recapture -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-read state`
- **Observation**: boundary is `captureVarietyEvidenceComplete` inside `peerCaptureCurrent`. Before: a peer whose capture predates the state captures is never recaptured and verify passes on incomplete variety evidence (silently). After: recapture, then verify's standing freshness rule halts `PEER_REVIEW_STALE` naming the peer — the route a rebuilt peer takes today. Product failure caught: mixed-capture variety judging passing silently after a capture-library state addition. Size: seconds. Rerun trigger: any edit to the completeness rule, the variety-read state set, or capture state job set.
- **Condition checks traced**:
  - K2a "missing variety-read state ⇒ recapture" — decision D2. Red evidence: natural red — unmodified code has no state leg at all; the case fails at verify passing silently (verify runs before the recapture assertions, so the red is the criterion's own "before" state, recorded below).
  - K2b "verify then halts `PEER_REVIEW_STALE` naming the peer" — decision D4, composition proof. Verified unchanged; could break only if the recapture did not change manifest bytes (impossible: a full capture re-adds the stripped entries) or the review binding were mis-staged (fixture correctness, staged against the mutated manifest). Natural red covers it: today verify passes silently.
  - K2c "non-variety states never force recapture" — decision D2's exclusions. Can break if the check over-requires (e.g. `scrolled`/`anchor`/`nav-groups`). Case: the control peer site-4 in the same fixture. Red evidence: `scrolled`/`anchor` over-requirement is already pinned red without any edit — every existing fixture manifest lacks scrolled/anchor captures (fixture pages carry no h2 ids), so 'variety-prep recaptures a rebuilt peer while a fresh peer keeps its capture bytes' and the byte-identity assertions in the flipped case fail under that violation; `nav-groups` over-requirement is pinned by the site-4 control: a temporary edit adding nav-groups to the required set makes the control assertion red (temporary-edit red output recorded below).
  - K2d loop-stability: the recaptured peer's manifest must itself satisfy the check (capture-complete), or every later prep recaptures forever. Same case covers it: `captureSite` emits menu-open@390 + header at all four widths + defaults at both widths unconditionally, so the recaptured manifest is complete by construction; asserted by reading menu-open/header presence in the recaptured manifest.
- **Red shown**: natural red on unmodified code; output recorded below.

### Criterion 3 — build/dist/package drift and manifest byte-change behavior preserved

- **Proof**: the existing run-fixtures cases stay green — full file run. Specifically named: `variety-prep recaptures a rebuilt peer while a fresh peer keeps its capture bytes` (build record + dist drift), `peer capture drift under an open cycle halts PEER_REVIEW_STALE` (manifest byte change), `variety-prep resumes without recapture when the requirements fingerprint matches`. Package drift on a peer has no dedicated case; the package-hash leg of `peerCaptureCurrent` is untouched by this leaf and `all-kind-review.test.ts` `package drift staleness` pins the same hash comparison at the records layer, so the full green run is the criterion's own declared proof.
- **Proof command**: `akrogon run-check --name c3-run-fixtures-full -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (expect ~50 s)
- **Size**: minutes. Rerun trigger: any leaf diff hunk touching prep or the capture library — always rerun before implement ends.

### Criterion 4 — measurement identity over two sources; recordings replay green

- **Test**: `satellite-site-capture.test.ts` `manifest records the measurement_hash over the three measurement sources` updated: name and independent expectation hash over `page-measure.mjs` + `satellite-site-capture.ts` only.
- **Proof command**: `akrogon run-check --name c4-identity -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- **Red shown**: natural red — updated expectation disagrees with the three-source implementation; output recorded below. Sensitivity: the test computes the expected hash independently from the two files, so dropping either file or re-adding prep breaks the equality — no count-over-cases.
- **Replay leg** (no new proof needed; existing committed checks): `akrogon run-check --name c4-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — replays the committed rendered-review recordings without rerunning claude. Green confirms the signposts exclusion (no recorded model input changes). Charting's throwaway evidence (readiness.yaml proofs: 41 pass with the entry removed at a1eaa34974) covers the isolated deletion; the leaf-head run covers the full diff. Recordings themselves stay byte-untouched — asserted by the diff containing no path under `.claude/hooks/tests/fixtures/unit-outcome/`.
- **Size**: seconds. Rerun trigger: any edit to `MEASUREMENT_SOURCE_FILES` or the recording bindings — a once-per-leaf run here.

## Recording of red outputs at planning

Filled in below after the red runs, one block per proof command: the command, the failing output excerpt, and the reason it is the violation (or the temporary edit made and discarded). Green-side runs at implement time cite these same labels.

### c1 red

`akrogon run-check --name c1-measurement-drift -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only measurement` on unmodified product code, exit 1, log `implementation/check-c1-measurement-drift-1795892429989-870007.log`:

```
FAIL measurement drift recaptures affected sites only, peers byte-identical, verify accepts
  error: HALT: PEER_REVIEW_STALE: site=site-3: peer review stale
      at runVerifyRenderedReview (verify-rendered-review.ts:937:19)
```

Natural red, no temporary edit: on today's code prep recaptures both peers for the measurement-only mutation, their standing reviews go stale against the new manifests, and verify halts `PEER_REVIEW_STALE` — the #924 reproduction, reaching the criterion's verify leg because verify is ordered before the byte assertions.

### c2 red

`akrogon run-check --name c2-peer-state-recapture -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-read` on unmodified product code, exit 1, log `implementation/check-c2-peer-state-recapture-1795892444926-875152.log`:

```
FAIL a peer missing a variety-read state is recaptured and verify halts PEER_REVIEW_STALE naming it
  condition failed: verify passed silently on incomplete variety evidence
```

Natural red, no temporary edit: today's prep holds no state leg, so the stripped peer is never recaptured and verify passes the round — the criterion's exact "before" state ("red before: no recapture, verify passes silently").

### c4 red

`akrogon run-check --name c4-identity -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts -t "two measurement sources"` on unmodified product code, exit 1, log `implementation/check-c4-identity-1795892452992-876487.log`:

```
(fail) manifest records the measurement_hash over the two measurement sources
Expected: "6a4c67a4986b5b5f57f93b35298152dbeb681d2f43c53e8a97da0efaf43672bf"
Received: "ce44086e6039a56c4433cc59700a3c8074860cfa707a9f8d238afca3b3e796ee"
```

Natural red: the independent two-source expectation disagrees with the three-source implementation. (-t filtered the red run for speed; the proof command for implement is the whole file.)

### K2c temporary-edit red

Temporary edit, since reverted: `captureVarietyEvidenceComplete` was written with `nav-groups@1024` added to the required state set. Run: `akrogon run-check --name c2-navgroups-violation -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-read`, exit 1, log `implementation/check-c2-navgroups-violation-1795892620635-905246.log`:

```
FAIL a peer missing a variety-read state is recaptured and verify halts PEER_REVIEW_STALE naming it
  condition failed: control peer recaptured over a non-variety state
```

The violation (over-requiring a non-variety state) fails the control-peer assertion, proving the case breaks on that violation. The edit was discarded (reverted) before the test commit; the implementation carries no nav-groups requirement. For scrolled/anchor the red evidence needs no edit: every existing fixture manifest lacks scrolled/anchor captures (fixture pages carry no h2 ids), so an over-requirement there fails 'variety-prep recaptures a rebuilt peer while a fresh peer keeps its capture bytes' — covered by the full-file green run.

### Feasibility evidence at planning

The implementation was written during planning (single interlocked edit) and all proof commands passed on it: c1 exit 0 (`check-c1-measurement-drift-1795892640990-910833.log`), c2 exit 0 (`check-c2-peer-state-recapture-1795892639579-910303.log`), c4 whole-file exit 0, 8 pass (`check-c4-identity-1795892660062-912971.log`), c4 replay 41 pass (`check-c4-outcome-proof-1795892661146-916195.log`), full run-fixtures exit 0 (`check-c3-run-fixtures-full-1795892716089-917402.log`). The implement pass must rerun every proof fresh and may not cite these runs as its own evidence. The edits were then reverted because `akrogon phase implement` requires a clean tree at the plan-to-implement transition; the exact diff the implement pass re-applies is parked at `/tmp/peer-capture-freshness-product-diff.patch` (the patch is a convenience, not authority — the plan's decisions are).

### Note for the implement pass

The tests are already committed on the leaf branch (`6ede1c6c88`). Implement: re-apply the parked diff (or re-derive it from D1–D3), edit `rendered-review-prep.md` per the docs checklist, rerun every proof command fresh, then commit product code and docs.

## Implementation notes

- 2026-11-28 (Slot B, check.repair). Add independent build-record and package-binding recapture coverage to the existing full fixture run, as required by brief criterion 3. Review B F2 showed that the combined rebuild case could pass with both comparisons removed.

## Cost statement (carried from design, for review visibility)

A capture-library change that adds a state the variety unit reads leaves every live peer without it, so each network's next scoped round halts naming its peers until they enter a cycle (signposts 4a, B E5). Accepted in the design; no mitigation in scope.

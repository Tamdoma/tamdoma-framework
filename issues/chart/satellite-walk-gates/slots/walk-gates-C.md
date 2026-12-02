# walk-gates: blind notes, slot C

All repo citations read 2026-12-02 on `main`. Paths are relative to `.claude/` unless they start with `issues/` or `learnings/`. "Not verified" marks what I did not read.

## Q1 (#1000) · leftover `same_design` pairs

### Loops

- L1 reinforcing (the bug): a blocked row can only be cleared by an operator-named redesign. A redesign is made for one site without the other nine in view, so it creates new pairs (intake: site-7 moved to a left rail and matched 5 and 10). The redesign also resets the site's allowance (`skills/design-satellite-homepage/scripts/design-prep.ts:832`, `repairsUsed: repair === null ? 0 : ...`), so the next verify routes new requests to it. Each pass adds reasons to rows.
- L2 the missing balancing loop: about 260 model-judged pair rows per round (intake). Any non-zero false-positive rate yields a new pair almost every round. Nothing bounds rounds at network level, and nothing lets a human accept a pair.
- L3 the hold: every blocked row becomes an envelope `repairs` entry (`skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:1238-1248`). Any non-empty `repairs` list refuses the advance (`workflow/scripts/advance-phase.ts:880-881`) and the approval (`skills/admin-satellite-approve/scripts/resolve-gate.ts:87-88`). So a model verdict that no lane can act on blocks the one gate where a human could decide.

### 1. Pick

P1. A `same_design` pair that no in-scope member can repair writes nothing and holds nothing. It stays where it already is, in `08-review/variety-findings.json`. Outside-scope pairs get the same treatment. The pre-gate STATUS report lists every current `same_design: true` pair from that file (sites, page kind or state, the four reasons). The operator at network-human-gate approves, which accepts the pairs with the reviewed bytes, or rejects and names sites for redesign through the existing `00-network/homepage-design-request.json` route.

Reason: it cuts L3 and gives L2 its bound. The automatic loop is already bounded per site by `DESIGN_REPAIR_ALLOWANCE = 1` (`skills/_shared/libraries/homepage-design.ts:16`). After that, every further round needs a human decision at the gate. This is signpost 2a applied directly: the only blocking left is the deterministic part (a request a lane can serve), and the model-judged remainder ends at the human gate.

Code that goes away:
- D1 `verify-rendered-review.ts`: `BlockedVarietyRow` (:666-671), `BLOCKED_VARIETY_ROWS_SCHEMA` (:683-695), `blockSite` and the `blocked` map (:731-757), the three pair-level `blockSite` branches (:782-787, :802-808, :849-851), `mergeBlockedVarietyRows` (:859-876), the `design-blocked` envelope entries (:1238-1248), the blocked file write (:1249-1274), the blocked halt line (:1288-1292).
- D2 `design-prep.ts`: `writeBlockedRows` (:218-228), `prep.blocked` and `blockedRows` (:459-461), the calls at :501 and :1072, `savedBlockedRows` (:657) and its use in `gate_reasons` (:845-847), the blocked half of the D6 bound (:798-802).
- D3 state: the file `00-network/homepage-design-blocked.json` and the judgment value `design-blocked`.
- D4 text: `rendered-review-verify.md` step 5 blocked sentences and step 6 blocked entry (:55-56), runbook row (`workspaces/seo/satellite-network/runbook.md:75`).
- D5 tests naming the path (9 files match `design-blocked|homepage-design-blocked|mergeBlockedVarietyRows`, listed by grep today, not read).

Code added: one STATUS section. `skills/cast-satellite-status-report/scripts/gather-network-state.ts:150,244-250` reads only the envelope today, so the report shows nothing about pairs. The new section reads `variety-findings.json`, which verify has already checked for coverage and freshness in the same run (`verify-rendered-review.ts:1107-1146`) before it calls `runPerNetwork` (:1422).

Cost: the operator reads a pair list at the gate and may approve look-alike sites. Automatic rounds without a human can still reach 2 or 3 while unspent sites remain (see Q-a). Net code is a large deletion plus one small renderer section.

### 2. Rejected

- R1 Keep blocked rows and add an operator waive field. It keeps D1-D3 and adds a second accept record beside the gate approval. Two places would then say "accepted".
- R2 Raise the allowance or add a round counter. It lengthens L1 and adds state. The verdict stays model-judged, so a longer loop only costs more hours (1.5 to 2 per round per the intake).
- R3 Move the leftover pairs into a new envelope field such as `findings`. That copies data that already lives in `variety-findings.json`. The copy can go stale against its source.
- R4 Fix variety at the source only (plan distinct contact, thank-you and phone-menu patterns). It reduces how often pairs appear but leaves L3 in place. One leftover pair still blocks. It is a separate, additive leaf.
- R5 Drop the variety review. It removes the only check that sites of one network look different. The operator did not ask for that.

### 3. Evidence

- E1 (code, read) Blocked rows hold the gate: `verify-rendered-review.ts:1238-1248` plus `advance-phase.ts:880-881` plus `resolve-gate.ts:87-88`.
- E2 (code, read) Three paths create rows for pairs: outside scope (:782-787), spent non-holder with no walk-holder (:802-808), no holder at all (:849-851). A fourth creates rows for a spent site's own `design` finding (:767-768).
- E3 (code, read) The file has one reader besides its writers: redesign `gate_reasons` (`design-prep.ts:845-847`). No gate script reads it.
- E4 (code, read) The approval binds to reviewed bytes and checks `repairs` empty, passing review results and pair coverage (`resolve-gate.ts:84-140`). Leftover pairs keep `p2_coverage` complete because coverage is built from all judged rows (`verify-rendered-review.ts:1299-1333`). So approval works with leftover pairs once they leave `repairs`.
- E5 (code, read) Manifest `acceptance` stays null for every site named in a pair (`verify-rendered-review.ts:1369`). Its only reader outside parsers is the fixture recorder (`workflow/scripts/record-homepage-chain.ts:901`, grep today). No deploy or approval step reads it.
- E6 (report, unverified intake, 2026-12) #1000: 4 rounds, 8 operator entries, 20/48/52 reasons on three rows. Not reproduced here.
- E7 (not verified) That `/satellite-reject` leads the operator to `homepage-design-request.json`. My grep of `admin-satellite-reject` for that file name returned nothing.

### 4. Pitfalls

- F1 A spent site with a real `design` finding (:767-768) loses its row too. Its site review result stays `fail`, so approval still refuses with `SATELLITE_APPROVAL_REVIEW_FAILING` (`resolve-gate.ts:120-122`). The walk reaches the gate and the refusal names the site. Removed by: the leaf states this path in the contract and tests it, and STATUS shows the finding text.
- F2 A stale request for a site that is now spent. Verify is the only writer of pair requests and checks the same `holdsDesignRepairAllowance` (:735-741) that design-prep checks (:798). With rows gone, design-prep must still not emit a unit for it. Removed by: design-prep skips the site and prints one line. No row, no new state.
- F3 Redesign reasons lose the blocked-row source (E3). Removed by: the redesign spec takes the site's current `same_design` reasons from `variety-findings.json`, or only the operator reason plus live review reasons.
- F4 Fixture and recorded tests pin blocked rows (D5). Removed by: deleting those cases with the path, and keeping one new case: spent pair gives an empty `repairs` list, and the pair shows in STATUS.
- F5 STATUS could show pairs from a stale findings file when STATUS is rendered outside verify. Removed by: the section prints the findings file's capture hashes status, or is rendered only in the verify run. Not verified which other callers render per-network STATUS besides `dev-cf-pages-deploy/scripts/run-network.ts`.

### 5. Questions the fork does not ask

- Q-a Should pair-driven requests run for one round per walk only? Today unspent sites can take requests in round 2 and 3. Rule without new state: route pair requests only while no in-scope site has spent its allowance. It would also remove most of the pair casework in `mergeVarietyFindings` (:788-848). My lean: yes, as part of this leaf.
- Q-b Operator redesign resets `repairs_used` to 0 (`design-prep.ts:832`). After P1 that reopens one automatic round per redesign. Intended?
- Q-c Should a repair or redesign unit receive the other sites' current nav and chrome treatments? This is the source of L1. It is additive, so it is a separate leaf if wanted.
- Q-d Is manifest `acceptance` (write block :1363-1398) dead state in production (E5)? Candidate for deletion in satellite-truth, not here.

## Q2 (#975) · unanswered photo gate

### Loops

- L4 the defect class: `loadPhotosFile` returns the empty set when `06-images/photos.json` is absent (`skills/dev-render-satellite/scripts/photos-file.ts:53-54`). Two different states read as one value: "the operator chose no photos" and "the gate was never answered". Every reply writes the file on every affected site, `skip` and `keep` included (`photo-gate.ts:659-663`, `photo-gate.md` steps 4 and 6). So file presence on an affected site is already the deterministic record of an answered gate. Nothing reads it that way.
- L5 the guard in place today is instruction text ("wait inside this same dispatch", `photo-gate.md:41`). It depends on a model following it. The lesson (`learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md`) added that text. It did not remove the state collapse.

### 1. Pick

P2. Stop the walk at the first consumer of an affected site's `photos.json`, through one strict reader. A missing file on an affected site halts `PHOTO_GATE_UNANSWERED` naming the site and the route (`photo-gate.ts --reply done|skip|keep`, re-entering at `network-photo-gate`). Two callers:
- design-prep, before it emits any paid unit. The design spec already hands `photos_path: '06-images/photos.json'` to the worker (`design-prep.ts:901`), and prep already knows a "needs photo gate" state (:761-762).
- the build's `loadPhotos` (`site-dist.ts:830-835`, called from `site-package-render.ts:707`).

`loadPhotosFile` keeps its lenient read for callers where absence is legal. No blueprint change, no hook change, no CLI exit change.

Reason: the invariant "no design and no build on an unanswered gate" is checked where the data is used, from the one file that records the answer. It holds for every way into those phases. `network-homepage-design` and `network-build` are both `entry_phases` (`workspaces/seo/blueprints/satellite-network-v2.md` Entry section), so a hold at the gate phase alone would not cover a walk that enters past it. This also covers the paid design generation that my map position (halt only in network-build) missed. B was right on that point.

Cost: about 10 lines and one new halt code. After a dispatch that ends at `awaiting_reply`, the walk still advances one phase and then halts in design-prep with no paid work done. The operator re-enters at `network-photo-gate` (a declared entry phase) to answer. That is one extra step for the operator.

Retirement criterion for the lesson line (`learnings/LESSONS.md:95`): both callers halt on a missing file, and one test drives the lifecycle (dispatch ends at `awaiting_reply`, hook advances, design-prep halts) instead of calling the gate function directly.

### 2. Rejected

- R6 Halt in network-build only (my map position). It leaves paid design generation on unanswered photos, which the fork forbids.
- R7 `checkpoint: true` on the phase. A checkpoint writes `awaiting_user` on every completion (`hooks/posttool/posttool-core.ts:436-457`), so every walk gets a second operator stop even when the reply was gathered in the dispatch. Approving the checkpoint does not write `photos.json`, so the photo-less build stays reachable without a consumer halt. It adds a stop and does not create the invariant.
- R8 Phase completion refuses without each site's `photos.json`. The hook does hold a non-checkpoint phase on failed verification (`posttool-core.ts:432-434`). But it covers only walks that pass through the gate phase, not entries at design or build. It also needs per-site outputs declared in the handoff. Not verified that the photo-gate handoff can declare them (`hooks/infrastructure/deliverable-verification.ts:298-345` read only as far as the log and `deliverable_dir` checks).
- R9 CLI `awaiting_reply` becomes a halt. The hook blocks on a line starting `HALT:` in the skill's final text (`hooks/infrastructure/halt-signal.ts:11-15`, `posttool/skill-completion.ts:320,508-509`). That depends on the agent relaying the line, so it is not deterministic. It also covers only the gate phase. It could be added later so the walk stays at the gate, but it is not needed for the invariant.
- R10 Halt inside `loadPhotosFile` for every caller (B's map position). Absence is legal for read-only peers, which "get no folders and no `photos.json`" (`photo-gate.md` step 2, last bullet), and for deployed snapshot trees (`verify-rendered-review.ts:652`). `network-text/index.ts:928` and four review-record readers (`satellite-review-records.ts:492,566,637,1658`) also call it. A halt there would refuse valid work.

### 3. Evidence

- E8 (code, read) Absent file reads as empty: `photos-file.ts:53-54`.
- E9 (code, read) Every reply writes the file per affected site: `photo-gate.ts:659-663`. `awaiting_reply` returns before any `photos.json` write (:584-586) and exits 0 (:759-763).
- E10 (code, read) Auto-advance: a non-checkpoint, non-parallel, non-`repairs_with` phase goes to `advanceFromChecked` (`posttool-core.ts:459-470`). `network-photo-gate` is such a phase (`satellite-network-v2.md` phases block, `checkpoint: false`, no `repairs_with`).
- E11 (code, read) `loadPhotosFile` callers, grep today: `site-dist.ts:834`, `satellite-review-records.ts:492,566,637,1658`, `network-text/index.ts:928`, `verify-rendered-review.ts:375,652,657`.
- E12 (lesson, 2026-09-28) Original case and the hook mechanism. The line numbers it cites (`:364-384`) have moved. The stale check is now at `posttool-core.ts:416-430`.
- E13 (report, unverified intake) #975 was not reproduced live. I did not reproduce it either.
- E14 (not verified) How the frozen pooled bundle reads `photos.json` at build. `loadPhotos` has one caller, the package render (`site-package-render.ts:707`). A pooled site may need the check in `run-sites` before the bundle runs.

### 4. Pitfalls

- F6 A pooled site skips design and may not pass through `loadPhotos` (E14). Removed by: the build caller sits in the per-site build entry that both lanes share. The leaf names that line after reading `run-sites.ts`.
- F7 An older network whose affected sites never had a `photos.json` now halts when entered directly at `network-build`. Removed by: the halt message names `--reply skip`, which writes the empty file. No migration code.
- F8 On an update cycle the file already exists from the last walk, so presence does not prove this walk's gate was answered. The build then uses the old placements, which is what `keep` means. Changed bodies under inline photos are caught by the build's content-hash check (`site-dist.ts:848-875`, read to :850 only). Removed by: nothing new. State it in the contract as accepted.
- F9 A caller could use the lenient reader by mistake on an affected site later. Removed by: the strict reader is the only photos reader exported for design-prep and the build. Review-side callers keep `loadPhotosFile`.
- F10 The step-3 text ("the phase auto-advances when the dispatch ends") stays true after P2. Removed by: keep the sentence and add the halt name the operator will see. No other doc change.

### 5. Questions the fork does not ask

- Q-e The CLI prints `HALT <code>` with no colon (`photo-gate.ts:768-770`). The hook matches only lines starting `HALT:` (`halt-signal.ts:13`). Do real photo-gate halts reach the hook as halts, or only through the agent's wording? Not verified. Likely its own report.
- Q-f Should the reply survive a later dispatch at all? With P2 the answer stays no, and the instruction text remains the convenience path. If the operator wants yes, R9 is the smallest addition, but it rests on text relay.
- Q-g Does any other `checkpoint: false` phase have an "ask, then a later run" step? The lesson is general. I checked only photo-gate.

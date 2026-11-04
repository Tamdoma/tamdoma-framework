# Slot C: opening map (four charts)

Read 2026-11-03 against `main` = `7720675756`. All four intake reports verified against source; mechanism verdicts inline. No code or issue files touched besides this file.

---

## Chart 1: stale-dispatch-close (#533, #534)

### Destination

A dispatch record whose worker provably ended — `end_turn` reply, or session death that took its shells — closes through a sanctioned command, so `advance-phase`, `enter-blueprint` and re-dispatch are unblocked. One chart; the two reports are the same record-closure surface but independent mechanisms: keep together, deliver as two leaves.

### Report verification

- **#533 holds on main.** `replayForkAttempt` recovers `agentId` from the caller's forked receipt (`recheck-completion.ts:616-628`), then `hasLedger` is false with no `agent_lifecycle` entry (`:629`), so `legacyTerminalEvidence` runs (`:642`). That function refuses unless `inspection.handbackMessage !== null` (`:443-446`) and ignores `inspection.terminal`. `inspectWorkerTranscript` already computes a `final-reply` terminal for an `end_turn` assistant reply and skips trailing `hook_` attachments (`effort-evidence.ts:574-606`). A forked worker never offered `SubagentHandback` can only reach `final-reply`, never `handback` — the refusal is permanent for this class. The child-side judge already accepts `final-reply` (`recheck-completion.ts:331-335`), so the rule exists; the worker-side legacy path just never adopted it. Not verified: whether `buildForkEvidence` then completes on that transcript — `lastEntryClosesRun` needs `lastAssistantMessage` equal to the last assistant text (`effort-evidence.ts:415-435`), and `legacyTerminalEvidence` returns no message today; the leaf must pass the final reply's text.
- **#534 holds on main.** Shell liveness is judged only from `stop.background_tasks` status snapshots (`hook-state-tracking.ts:1665-1670`); `rejudgeLatestWorkerStop` re-judges a suspended stop with `dispatch.suspended_stop.background_tasks` frozen at stop time (`recheck-completion.ts:397-403`), so a shell dead since the restart still reads `running` → `shell-running` refusal (`:455`). `stop-excluded-worker` exits 3 whenever `completed_at === undefined` (`stop-excluded-worker.ts:333-338`) and `findAttestation` only accepts a hook capture, `killed run` failure evidence, or a DONE log (`:213-221`) — none exist for a session-killed worker. `advance-phase` refuses unfinished forked records without a `termination_records` entry (`advance-phase.ts:426-433, 504-509`), `enter-blueprint` refuses on `completed_at === undefined` (`:936-940`), and blueprint admission refuses the same handoff (`hook-state-tracking.ts:288-293`). Full circle, no exit: every door needs `completed_at`, nothing can write it.

### Territory map

- **F1 — forked terminal rule.** What does `legacyTerminalEvidence` accept: `final-reply` too, or handback only?
- **F2 — killed-by-restart close.** Which command closes a record whose harness session is gone, and what proves the shells are dead?

Practitioner questions: does accepting `final-reply` let a record complete while its background shell still runs (no — open launches still refuse, `recheck-completion.ts:441-442`)? Does closing a killed record let advance-phase pass with unproven units (no — `recordExcusedByProof` still needs unit proof, `advance-phase.ts:426-433`)? Pitfall: a "session ended" judge that trusts the wrong liveness signal completes a live worker — completion safety carries from dispatch-close lock.

### F1 — forked terminal rule

- **Pick:** accept `inspection.terminal` shapes `handback` and `final-reply` in `legacyTerminalEvidence`; for `final-reply` return the last assistant text as both evidence and `lastAssistantMessage` so `buildForkEvidence`'s `lastEntryClosesRun` passes. Reject `ended` — harness-ended is not a success signal, matching the comment at `effort-evidence.ts:488-489`. Cost: the legacy route completes forked workers that answered but never handed back; open launches and non-terminal transcripts still refuse.
- **Rejected:** make the forked worker hand back (worker already ended; cannot retro-offer). Route the no-ledger case through `rejudgeLatestWorkerStop` (it requires a recorded stop; there is none). Transcript DONE-log check only (duplicates the terminal judge in weaker form).
- **Evidence:** better-than-training · `recheck-completion.ts:432-448` (legacy rule), `:610-646` (fork route), `:331-357` (child judge accepts final-reply) · `effort-evidence.ts:477-514, 574-635` (terminal shapes, trailers, launches) · `effort-evidence.ts:415-435` (`lastEntryClosesRun`) · read 2026-11-03.
- **Pitfalls:** a `final-reply` worker with an open background launch must not complete — `inspection.launches` check already runs first, keep order. Effort rebuild refusing the same transcript — pass the reply text as `lastAssistantMessage`, verify in the leaf's test. Hook trailer arrays growing (`hook_success`/`hook_cancelled`/`hook_non_blocking_error`) — already handled by `isHookTrailer` prefix match.
- **Unasked:** should `ended` (harness-terminated, e.g. killed mid-run but with a clean last text) ever count? Current answer no; a `final-reply`-only record that was in fact cancelled mid-reply has `stop_reason` non-end_turn and stays refused, correct.

### F2 — killed-by-restart close

- **Pick:** a sanctioned kill path on the existing stop surface: `stop-excluded-worker.ts` (or a thin `kill-dispatch` sibling) accepts an operator assertion that the launching session ended, requires `confirmStill` to pass over the record's write paths (`stop-excluded-worker.ts:63-93`), then stamps `completed_at` + `failure_evidence: 'killed run: session ended …'` (the shape `advance-phase.ts:379-381` already recognizes) and records termination through `recordTermination` (`hook-state-tracking.ts:1476-1479`). Reason: the termination record and killed-evidence shape already exist; the missing piece is an attestation class for "the harness cannot attest because the session is gone," which only the operator can supply. Cost: one new attestation kind and one script flag; no change to the terminal judge.
- **Rejected:** (a) re-judge shell liveness against the process table — harness task ids (`bwyw9vm06`) do not resolve to pids; nothing to probe. (b) Treat a different lease `session_id` as session death — the orchestration lease is not the harness session and could kill a live worker's record during a lease handoff. (c) Let `advance-phase` skip unfinished records superseded by a later same-skill record — a still-writing worker's record would be silently excused; violates the live-writer lock (`advance-phase.ts:502-509`). (d) Recheck flag that closes the record without termination — leaves shells unproven-dead.
- **Evidence:** better-than-training · `hook-state-tracking.ts:1630-1671` (snapshot-only liveness), `:1476-1497` (termination records), `:288-293` (admission refusal) · `stop-excluded-worker.ts:213-258, 333-338` (attestation chain, exit 3) · `advance-phase.ts:379-381, 426-433, 504-524` (killed + termination excusal) · `session-lease.ts:4-30` (lease scope) · read 2026-11-03.
- **Pitfalls:** closing a record while its shell genuinely runs — `confirmStill` plus the operator assertion is the only guard; name the residual risk in the refusal text. A second operator needing the same close must be idempotent — `getTerminationRecord` early-exit already exists. `isNeverForked` records need no termination (`advance-phase.ts:431`) — do not require it.
- **Unasked:** does the fork also cover a *claimed* suspended record whose session died (ledger stop suspended, snapshot frozen)? Same code path, yes — confirm the leaf's test seeds that record shape, not only the unclaimed r4 shape.

### Proposed leaves

- `forked-final-reply-replay` — `legacyTerminalEvidence` accepts `final-reply`. Done: a test seeds a forked record with no ledger entry, caller receipt, and a worker transcript ending on an `end_turn` reply plus a trailing `hook_cancelled` attachment → recheck completes the dispatch; the same transcript ending on a tool_use stays unresolved. Blocked-by: none. Deterministic; no live run.
- `restart-killed-dispatch` — sanctioned session-death close. Done: a suspended dispatch with frozen `shell-running` snapshot closes when the operator attests session end and writes settle; `enter-blueprint`, `advance-phase`, and handoff re-admission all proceed afterward; the command refuses while outputs still change. Blocked-by: none; run after `forked-final-reply-replay` only to avoid same-file merge noise (not a hard dependency).

### Off route

- Hook-state lock contention / file size / lock-timeout tuning: still locked off (lost-completion-replay Off route, satellite-walk-unblock dispatch-close lock) — no measured trace.
- Retrying a lost SubagentStop from the hook side: replay closes the record without it (lock).
- `advance-phase` supersession for unfinished records: rejected above; stays.

---

## Chart 2: copy-bound-accept (#535)

### Destination

An `accept`/`repair_again` decision for a residual recorded by a `VERIFY_COPY_BOUND` or `VERIFY_COPY_RESIDUAL` halt applies on the unchanged verdict's rerun and closes the gate — matching `verify.md` §5. No split.

### Report verification

**#535 holds on main.** `persistedCycle` writes this run's verdict as `verdict_snapshot` and the collected judged entries as `baseline` (`verify-network.ts:2472-2478`), and both `COPY_RESIDUAL` (`:2501-2504`) and `COPY_BOUND` (`:2510-2512`) call `persist(pending)` before throwing. On the decision rerun the finding still has no `reference` → `copyFindingReferences` returns null (`:1916-1924`) → not `kept` → the `changed` filter compares against the advanced baseline, which already contains the repaired entries → `COPY_VERDICT_INVALID: new finding names no changed page` (`:2063-2069`). The accept skip at `:2046-2048` only fires for a `snapshotReference`, which the rerun never computes. The `advance-phase` refusal for the halted gate record is designed behavior, not a second bug: failed records need supersession or acceptance evidence (`advance-phase.ts:559-562`) and a rerun writes the clean gate record that supersedes. The RESIDUAL path has the identical defect.

### Territory map

- **F1 — what the halt persists.** Snapshot/baseline advance on a halting verdict, or only on a verdict that routed?
- **F2 — decision application point.** Keep decisions ahead of routing (current) or move them?

Practitioner question: if the halt does not persist the verdict, does a rerun re-judge the same verdict as "new finding" and route a third wave anyway (no — routing compares named pages against the *pre-halt* baseline, where the repaired page is still changed, so it routes or stays residual per the same rules; the operator's decision consumes it first).

### F1 — halt snapshot boundary

- **Pick:** on halt paths (`COPY_RESIDUAL`, `COPY_BOUND`, `COPY_RESIDUAL unanswered`), persist awaiting/consumed and rounds, but keep the *prior* `verdict_snapshot` and `baseline`. The halting verdict only enters the snapshot when a later run actually routes it. Reason: the verdict that halted is definitionally unapplied — the operator has not decided on it yet, and the rerun contract is "same verdict + decisions file"; the state must let that verdict classify itself again, which requires the baseline from before its repair wave. One-line consequence: persist gains a flag or the halt paths pass `verdict_snapshot: cycle.verdict_snapshot, baseline: cycle.baseline`.
- **Rejected:** (a) fingerprint-match unreferenced findings into the snapshot on rerun (`finding.pages` subset compare of `finding` text — duplicates `copyFindingReferences` with a weaker key, and changes verdict semantics). (b) Baseline advanced only by *routed* runs but snapshot always recorded — snapshot without baseline still misclassifies the finding (pages unchanged since the new snapshot's bound evidence → wait, snapshot is only the verdict + evidence hash; classification uses `baseline` for `changed`. Keeping snapshot old is the same pick stated per-field; the clean version is: a halting run changes only awaiting/consumed/rounds). (c) Make the decisions file carry the snapshot reference — punts the defect to the operator.
- **Evidence:** better-than-training · `verify-network.ts:1916-1933` (reference resolution), `:2440-2538` (persist + halts), `:2019-2082` (`routeCopyVerdict`), `:1948-1984` (accept consume path) · `test/verify-network.test.ts:2519-2655` (existing bound/residual/accept tests) · `verify.md` §4–5 (documented contract) · read 2026-11-03.
- **Pitfalls:** `rebaseCopyDecisions` maps `snapshot_reference` indices — a snapshot that never changed keeps indices stable (good). A `pass` verdict after a halted findings verdict: keeping the old snapshot means the pass still sees the pre-halt baseline — acceptable, since `pass` records no findings to classify and advances state via the normal persist. Regression risk is bounded by the existing F1–F9 tests.
- **Unasked:** does the *successful* persist path also wrongly advance baseline when its verdict routed zero affected pages? Residuals are removed from `awaitingNow` before the final persist — looks consistent; leaf should still assert `rounds` and baseline behavior in its new test.

### Proposed leaves

- `halt-verdict-keeps-baseline` — halting runs record awaiting/consumed/rounds but not the halting verdict's snapshot/baseline. Done: red-first test — reach `COPY_BOUND` (and `COPY_RESIDUAL`) on a new finding, answer `accept` on the unchanged verdict, rerun exits 0 with `repairs: []` and the disposition emitted; `advance-phase --gate-handoff` acceptance documented or covered. Blocked-by: none. Deterministic.

### Off route

- The `reference: 0` workaround remains valid pre-fix; no migration needed.
- `advance-phase` gate-record refusal: not a defect.

---

## Chart 3: network-spread (#530, #536, #537)

### Destination

Cross-site footprints the gates currently miss — wayfinding heading formulas, design-lane convergence (lockup, pinning, per-kind formulas, package stock lines), and about titles capped at 3 — either gain a gate or a plan-level rule, or are shown already fixed. Keep as one chart with three independent leaves (they touch different files and different phases).

### Report verification

- **#530 mechanism holds; the miss is unproven.** `headingRepeatFindings` (`verify-network.ts:1441-1475`) groups only exact `normalizeSentence` matches — paraphrase formulas ("Where to begin"/"Where to start") never group; that half holds. But it *does* flag exact repeats carried by ≥2 sites when a carrier is an affected site (`:1463-1473`), and the writer-skeleton lock records the floor present in release `521ffe4a` (`writer-skeleton.md` Findings). Why "What we cover" on 6 sites produced no `cross_site_heading_repeat` is unexplained: candidates are (a) the sites carrying it were peers, not affected, in that verify run; (b) collected pages lacked headings; consumer evidence is absent (`sameness-contracts` Off route). Needs a reproduction before any fix.
- **#536 holds on main.** `network-plan.md` rules 1–5: rule 4 requires only *text-distinct* directions/ideas (`:37`), rule 5 requires nav-treatment variety only (`:38`, landed via nav-hierarchy). Nothing requires lockup-form, header-pinning, or per-kind layout-structure variety; `check-homepage-directions.ts` enforces string-inequality only (`:115-128`). Package-authored text is outside every copy check: `collectCopyEvidence` collects writer bodies/headings only (`verify-network.ts:1317-1394`). The variety judge (`rendered-satellite-variety.md` §Step 3) compares visuals, not literal chrome strings.
- **#537 holds on main.** The about page draws its slug from the 3-entry pool (`generate-sitemap.ts:599-611`, `SLUG_POOL_TOO_SMALL` only guards per-site count), and `display_title` falls back to `titleize(rawSlug)` (`:665`) since about gets no `pickedRecord`/`topicName`. Titles are therefore capped at pool size; nothing compares `display_title` across sites. `page-kind-about.md` no longer fixes a body outline (duties-only post-writer-skeleton), so the body-likeness half has no proven mechanism on main.

### Territory map

- **F1 — heading floor miss.** Why did exact repeats not fire: reproduce at scale, then decide whether anything needs changing at all.
- **F2 — design-lane variety.** Which axes get plan-level rules vs which need a deterministic package-text check.
- **F3 — about titles.** Decouple title from slug, or size the pool to the site count.

### F1 — heading floor miss

- **Pick:** a diagnostic-first leaf: add a deterministic test running `headingRepeatFindings`' path at real scale (10 collected sites, mixed affected/peer, headings planted per the #530 table). If it fires, the miss was scope (peer carriers never get findings — but the affected carriers should); then #530's uncovered part closes with the named reason, and the paraphrase question stays rejected by lock. If it does not fire, the test is the bug's reproduction and the leaf fixes it. Reason: no verified mechanism for the miss exists; writing a detector for paraphrases is locked (`heading-repeats` Taken 2026-10-29). Cost: one test at network scale, no production change if it passes.
- **Rejected:** widen the floor to paraphrase/semantic classes (locked; also the writer-skeleton removal means formulas are no longer mandated). Assume "affected-set scope" without proof (the consumer's ledger is unavailable; a wrong guess becomes a useless check).
- **Evidence:** better-than-training · `verify-network.ts:1437-1475` (exact-norm grouping, affected-only attachment) · `issues/chart/sameness-contracts/forks/writer-skeleton.md` Q4 (floor in 521ffe4a, consumer evidence absent) · `issues/chart/sameness-contracts/CHART.md` Off route · read 2026-11-03.
- **Pitfalls:** the test must use the real collected-sites shape (peers `read_only: true`) or it proves nothing about the production path. A "fix" that flags peers rewrites the verdict's scope contract — the floor attaches findings only to affected pages by design.
- **Unasked:** does the floor even run when a verify run's affected set is empty or body files are missing (`collectPageCopy` null body → headings empty)? Seed both in the test matrix.

### F2 — design-lane variety

- **Pick:** two-layer fix. (a) Plan level: extend `network-plan.md` rules — lockup form (icon+wordmark vs integrated) and header pinning become named per-site choices that must vary across the network, enforced by `check-homepage-directions.ts` (same validator pattern as nav rule 5). (b) Check level: a deterministic cross-site comparison of package-authored literal text (chrome.html/footer lines, static template strings), run where packages or rendered output exist — candidates: `review-prep`/`network-rendered-review` prep harness, or `check-site-design.ts` given the network's sibling packages. Reason: per 2026-10-29 lesson, the fix belongs on the layer that receives the converging field — plan fields vary by rule, designer literal text varies by comparison. Cost: one rule block plus one comparison check; about-layout formula stays under rule 4's text distinctness (a structural-formula detector is the paraphrase trap again — leave it to the variety judge's visual compare).
- **Rejected:** (a) extend `copy-verdict` surface to package files — wrong phase (packages don't exist at content-verify) and wrong owner (design lane). (b) New per-kind formula detector in the direction validator — semantic duplicate detection, same class as the rejected paraphrase comparator. (c) Writer/designer instruction "vary these things" with no check — rule 5's nav precedent shows the check is what makes it hold.
- **Evidence:** better-than-training · `network-plan.md:34-38` (rules 4–5) · `check-homepage-directions.ts:115-128` (string-equality validator) · `verify-network.ts:1370-1394` (copy evidence scope) · `rendered-satellite-variety.md` Step 3 (visual-only judge) · `site-design.md` constraints (package text surface) · LESSONS 2026-10-29 cross-site-repeat-layer · read 2026-11-03.
- **Pitfalls:** directions JSON gains fields → `check-homepage-directions.ts` schema and repair-mode semantics move together; existing networks' directions files lack the fields — decide "absent = no check" or migration. The validator is deterministic string logic; enumerating axes too narrowly invites the next uncovered axis — name the axis list openly in the rule. A package-text check keyed on rendered text must exclude renderer-owned strings (`{{{nav}}}` etc.) or it flags framework output, not designer output.
- **Unasked:** does `homepage-design-request.json` (operator redesign route) need to accept these axes too? Probably inherits from directions — confirm the spec fields reach `site-design` unchanged.

### F3 — about titles

- **Pick:** decouple `display_title` from the slug for kinds whose title is only `titleize(slug)`: draw the about title from a per-site source — e.g. a `title` field in the slug pool entries or a parallel title pool sized like the slug pool — so a 10-site network needs ≥10 distinct titles and `build-pools`/`pool-smell` enforces the floor. Reason: slug repetition across sites is normal and cheap; the defect is the title *being* the slug. Cost: one pool schema entry + one `generate-sitemap` branch + existing-network sitemaps keep `display_title` (drift-lock lesson: fix at creation, don't rewrite stored plans).
- **Rejected:** (a) widen the slug pool to ≥site-count — 10 slugs still produce 10 near-identical titles ("About Us", "Our Story", …); the footprint moves, not dies. (b) Cross-site title-equality check in verify — flags the symptom after sitemap commit; plan-time is cheaper. (c) Let writers pick titles — `display_title` is committed in the sitemap before content runs.
- **Evidence:** better-than-training · `generate-sitemap.ts:216-218, 599-611, 659-665` (pool draw, titleize fallback) · `build-pools.ts:328-335` (pool sizing per plan, not per network) · `page-kind-about.md` (duties now, no fixed outline) · LESSONS 2026-10-29 drift-locked plan values · read 2026-11-03.
- **Pitfalls:** pool files are consumer artifacts — who writes richer about pools: `build-pools.ts` observations (model-recorded, possibly paid) or a static fallback list? A shared static list makes two networks identical — mark that trade. `RESERVED_SLUGS` and route collisions across title-derived slugs unchanged (slug still drawn from pool).
- **Unasked:** should `thank_you`'s `titleize('thank-you')` (`:702`) and other singleton kinds get the same treatment? #504 closed the "Thank You" repeat class for templates — check whether sitemap titles were part of it before widening scope.

### Proposed leaves

- `heading-floor-repro` — 10-site-scale test of `cross_site_heading_repeat` incl. peer/affected mix; outcome is either the named reason it can't fire (then a targeted fix) or proof it does (closes #530's uncovered part). Done: test asserts findings attach to affected carriers at scale. Blocked-by: none. Deterministic.
- `design-variety-axes` — lockup form + header pinning as checked variety axes in `network-plan.md`/`check-homepage-directions.ts`. Done: directions validator refuses an all-same lockup/pinning set; repair mode rewrites only named entries. Blocked-by: none. Note: `network-plan.md` text feeds the design chain — if a committed recording replays it, a fresh paid call may be needed under a grant (homepage-chain recording, USD 15 bound per reference-index); prefer deterministic gate tests.
- `package-text-repeat` — deterministic cross-site check of package-authored literal strings (chrome/templates minus bindings). Done: identical designer footer text on ≥2 sites produces a finding at the gate that owns it (site-design save check or rendered-review prep); renderer-owned placeholders excluded. Blocked-by: none.
- `about-title-source` — about `display_title` drawn from a per-site title source, not `titleize(slug)`. Done: a 10-site sitemap yields ≥N distinct about titles where N is a stated floor; `SLUG_POOL_TOO_SMALL` semantics unchanged; existing committed sitemaps untouched. Blocked-by: none. Watch: pool-content provenance may need a recorded pool-builder run (paid) — prefer a static/niche-derived list if the contract allows.

### Off route

- Paraphrase/semantic heading classes and about-body likeness: no detector (locks), bodies already unfixed.
- Retro-fixing committed `display_title`/`directions` in live networks (drift-lock lesson).
- The operator's contributing nudge ("logo and wordmark match the site name") — an input wording issue, not framework code.

---

## Chart 4: content-unit-change (#516)

### Destination

A targeted IA change after content phases close retires or adds units in `manifest.yaml`, unit specs, link map and `_batch-assignments.yaml`, without invalidating `unit-outcomes.json` for untouched units. No merge; one blueprint (ecommerce-website / write-content lane).

### Report verification

**#516 holds on main.** `init-manifest.md` Rewrite Mode step 3 leaves `units[]`/`batching` untouched; `extract-unit-specs.md` Rewrite Mode step 1 halts `REWRITE_UNIT_UNKNOWN` for a spec-less id and step 3 skips `internal-links.yaml` and batch candidate. `apply-change.md` has no unit-lifecycle step. `requestIdFor` (`unit-outcomes.ts:134-149`) hashes `units` minus `status` — a full prep changes every unit row → new request id → all ~121 outcomes not `current` (`readOutcomes` `:675-680`). Escape hatch already exists: `request_manifest_path` keeps identity pinned to a frozen manifest (`:211-213`, `liveRequestIds` `:168-182`, `unfinishedUnits` iterates the live manifest's units `:684-701`). The 119-pending observation is a second, unproven mechanism (review-lane edits post-hash).

### Territory map

- **F1 — where unit lifecycle lives.** Extend apply-change, extend rewrite mode, or a new route?
- **F2 — outcome identity.** Pin `request_manifest_path`, or change what `requestIdFor` hashes?
- **F3 — the 119-pending anomaly.** Same leaf or separate defect?

### F1 — unit lifecycle lane

- **Pick:** extend rewrite mode into a `rewrite_unit_ids`-compatible unit lifecycle: allow ids not in the existing manifest when the IA maps them (extract path), allow a `retire_unit_ids` sibling input that drops units + their spec/batch/link rows. The prep lane stays the owner of spec/manifest/batch truth; `apply-change` keeps owning the page edits and ends with a prep handoff for the manifest part rather than `LOG_RESIDUE`. Reason: the residue text already names exactly these prep steps; the defect is that rewrite mode can't run them for new/removed units. Cost: rewrite mode gains two input semantics; existing unchanged-unit guarantees must hold (untouched specs keep `prep_run`, untouched manifest rows byte-stable).
- **Rejected:** (a) put retire/add in `apply-change` — the targeted lane has no spec/batch authority and would duplicate prep logic. (b) Full prep rerun with a "no-op detection" — the unit list changes so `requestIdFor` changes; keeping outcomes current needs F2 anyway, plus 121 re-dispatches. (c) Operator hand-edits manifest — forbidden class.
- **Evidence:** better-than-training · `init-manifest.md` Rewrite Mode steps 1–3 · `extract-unit-specs.md` Rewrite Mode steps 1–3, Step 6/8 · `apply-change.md` whole file · blueprint `ecommerce-website.md:35-61` (phase assignment) · read 2026-11-03.
- **Pitfalls:** batch assignments are immutable once published (`extract-unit-specs.md` Step 8.5) — adding a unit forces a new `_batch-assignments` lineage; decide whether the candidate file re-stages or the unit joins a new batch row. Internal links referencing retired routes must be cleaned from other units' link maps — rewrite mode skips Step 6 today. `REWRITE_SOURCES_CHANGED` halt still applies to re-specced units.
- **Unasked:** does the new unit need `custom-page` handling only, or any `unit_type`? #516's blog was custom; the contract should name the supported kinds. Also: what marks the retired units' already-written page files — delete, leave, or retired-set entries?

### F2 — outcome identity

- **Pick:** `request_manifest_path` pinning: the lifecycle update writes the new manifest but keeps `request_manifest_path` pointing at the create-time manifest (already-supported semantic — `requestManifestFor` loads it for hashing). Untouched units keep `current` because their request id never changes; the added unit is simply absent from the request's outcomes until its write-batch attempt records it; retired units vanish from the live manifest so `unfinishedUnits`/`unitStatus` stop asking. Reason: uses an existing, documented mechanism; zero changes to `unit-outcomes.ts`. Cost: the request manifest is a frozen file that must persist — lifecycle code must never rewrite it.
- **Rejected:** (a) change `requestIdFor` to hash only blueprint+output_dir — destroys the request boundary between two manifests in one dir and lets a corrupted manifest claim another request's outcomes; it exists to distinguish requests. (b) Re-hash and re-record all outcomes under the new id — 120 units "complete" under an id they never ran under; provenance fiction.
- **Evidence:** better-than-training · `unit-outcomes.ts:134-149` (hash inputs), `:168-182` (`liveRequestIds`), `:211-213` (`requestManifestFor`), `:675-680` (current=revisions match), `:684-701` (`unfinishedUnits` iterates live manifest) · `init-manifest.md` step 4 note (the `requestIdFor` rationale is already documented) · read 2026-11-03.
- **Pitfalls:** retired units still occupy rows in the frozen request manifest — harmless for `unfinishedUnits` (iterates live manifest) but `unitsProvenComplete`/`recordExcusedByProof` in `advance-phase` judge handoff unit ids, not manifest rows — verify no phase-close reads retired units from the frozen file. Two lifecycle passes must chain `request_manifest_path` (pin once, keep the original). `batch-lane.ts sync` marks `current` from the live manifest — the 119-pending anomaly suggests it already drifts; see F3.
- **Unasked:** what writes `request_manifest_path` today? Grep at leaf time; if nothing does, the leaf adds the pinning write + the frozen file's lifecycle (naming, location).

### F3 — 119-pending anomaly

- **Pick:** carry as a finding, not a fork. `batch-lane.ts sync` reporting 119/121 pending while the manifest showed complete means `revisionsMatch` failed on artifact or input hashes after `write-review-copy`'s 324 fixes — review edits after hash-recording is a real mechanism (suspected in report, consistent with `revisionsMatch` `:633-653`), but its blast radius on `advance-phase` proof-judging is unverified. If the lifecycle leaf exposes it again the evidence lands for free; otherwise it needs its own report with consumer state.
- **Evidence:** `unit-outcomes.ts:633-653, 675-680` · report's own run log (consumer, not local) · read 2026-11-03.
- **Unasked:** should a review-lane edit update the outcome's recorded revision rather than invalidate it? Deliberate design (edits invalidate proof) vs bug — decide with consumer data.

### Proposed leaves

- `unit-lifecycle-mode` — rewrite mode retires and adds units under `request_manifest_path` pinning. Done: retire+add on a fixture manifest leaves untouched units `current` under `readOutcomes`, adds the new unit pending with spec/batch/link rows, drops retired units and their link targets, and a second lifecycle pass keeps identity. Blocked-by: none. Deterministic; no live run.
- (conditional) `review-hash-invalidate` — only if F3 reproduces in-repo; otherwise a seed report, not a leaf.

### Off route

- Re-dispatching unchanged units or rewriting `unit-outcomes.ts` hashing.
- Wireframe/IA authority changes — apply-change already preserves them.
- `content-writing` phase-skill reassignment (write-content vs write-batch) — phase assignment is correct; the finalize phase is the right home.

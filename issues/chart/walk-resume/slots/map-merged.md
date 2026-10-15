# Merged map: 28 new framework seeds (#232 to #259)

Main 176e96f2d. Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the slots whose own file states the point. A spot-checked every line where slots disagree (2026-10-15); results are in section 1.

## 1. Disputed facts, settled by A's spot-check

- S1 #255 lock. issues/chart/legacy-update-adoption/forks/first-adoption.md:21 forecloses "trusting main history". A's pick (last merged framework commit as installed tree) breaks it and is dropped. Use exact shipped release tuples; readShippedTuples at run-factory-update.ts:555 already walks release history (B,C). The closed lock framework-update-snapshot/chart/forks/ownership.md round 2 also says "First adoption without a marker removes nothing retired", so this fix amends a closed decision (A from spot-check).
- S2 #250 lock. issues/closed/framework-update-snapshot/chart/forks/ownership.md Taken: ".github/ ship" and "Foreclosed: producer strip list beyond issues/" (C). #250's workflow-scope push failure is new evidence against the "harmless" premise in that file's Findings. Remove only release-branch.yml, not all of .github (B,C). A's whole-.github variant dropped.
- S3 #246. issues/chart/form-uploads/forks/botpoison-csp.md exists. Fold there (B,C). A's forms-wiring placement dropped.
- S4 #235. emdash-cms/CHART.md:75 locks D6 "recovery is placeholder redeploy, gate close, rerun" (B). C's claim that a retry leaks a new Access app is wrong: openGate halts ACCESS_GATE_ALREADY_OPEN when an open record exists (access-gate.ts:181-185). The real defect stands: started-before-call marker (launch-core.ts:634) makes recovery refuse (A,B,C).
- S5 #234. C's second defect (bare `require` in pattern-emdash-astro-config.mjs:13) is not on main: the file has no `require`. Fix is SITE in the spawn env only (A,B,C on SITE).
- S6 #244. Install text exists at page-measure.mjs:23 and :505 (B,C). Remaining gap: run-site-capture.ts:146-148 prefixes `CAPTURE_FAILED:` because BrowserUnavailableError is not a SiteCaptureHalt (C). finished-site-review.md:69 says the code is "on stderr", which the prefixed line still satisfies, so the gap is cosmetic (A from spot-check). A's "doctor checks blepsis" dropped.
- S7 #247 head comment. status-lead.js:1 contains `<head>` in a comment (C).
- S8 #258. project-init is phase 0 in all four blueprints (C).
- S9 #245. forms-declaration.md:55 says "Do not create forms.yaml" when there are no entries. C's fix (always write `forms: []`) reverses that line. A and B keep no-file and make the declared outputs conditional.

## 2. Grouping

Fold into open charts:
- script-lane-effort: #256, plus #240's admin-status effort-pin side note (A,B,C; side note B,C).
- emdash-convert-fit: #233 (A,B,C).
- workers-deploy-run: #251, #254 (A,B,C). #254 part C (output_dir) is already in that chart (B,C).
- form-uploads (botpoison-csp fork): #246 (B,C).

New charts. A and C group by outcome into six or seven charts. B proposes about twenty single-outcome charts (G4 to G24) and argues separate proofs justify separation. A's merge keeps the consolidated set because separate proofs fit as parallel leaves inside one chart, and the operator asked to consolidate.
1. emdash-launch: #234, #235, #236, #237, #239. Outcome: a first EmDash launch builds, comes up behind the gate, imports content and recovers safely (A,C). B splits #239 into its own chart (G6).
2. emdash-live-adoption: #232. Outcome: a live static site stays up while an EmDash candidate is built, accepted and cut over (A,B as separate chart; C puts it inside emdash-launch). Depends on emdash-launch and #236.
3. walk-resume: #240, #241. Outcome: an in-flight walk can always close its phase, after a framework update or a user-typed skill (C). A had #240 alone, B splits into blueprint-update-reconcile, gate-completion-consistency and user-skill-entry.
4. blueprint-walk: #258, #259. Outcome: a fresh walk leaves phase 0 and passes landing copy prep (A,C).
5. forms-wiring: #238, #245, #247, #248. Outcome: a site with or without forms passes composition, status pages, declaration and settings change (C; A had #245 under blueprint walk).
6. framework-update-clean: #250, #255, #249. Outcome: an update installs only consumer files and retires dead ones (A,C). #249 is held or closed per F9.
7. check-accuracy: #242, #243, #244, #252, #253, #257. Outcome: checks and extractors fail only on real defects (A,C).

## 3. Forks

- F1 Grouping above. Options: consolidated seven plus four fold-ins (A,C), or about twenty single-outcome charts (B). Consolidated costs nothing in proof: leaves stay independent. Twenty charts cost twenty handoffs.
- F2 Route per chart. Direct route fits small single-outcome work with no live run (#250, #253, #252, #243 style). Lifecycle fits charts with live proofs (emdash-launch, forms-wiring, check-accuracy's #257) (A).
- F3 #232. All agree on design: a separate candidate Worker, acceptance, then an explicit domain cutover with old production kept for rollback (A,B,C). Open: own later chart (A,B) or inside emdash-launch (C). Breaks later: in-place mutation hits live traffic with an unseeded 500 Worker (C). Candidate costs temporary resources and a retirement step (B,C). The emdash-cms one-Worker lock needs an explicit amendment (B).
- F4 #255 retirement. Shipped-tuple retirement for markerless updates, plus a repair pass for consumers already stamped with a marker (B,C). Without the repair pass, consumers that already updated keep the 363 retired files (C). Amends the closed "removes nothing" decision (S1).
- F5 #239 location. Explicit project field passed as `--location` on both create paths (A,B,C). Required (A) or optional (C). No inferred default (A,B). Existing database migration stays out (B). Drill edit coordinates with emdash-fleet-snapshot (B).
- F6 #241. Refuse a typed handoff skill before work (A,B) or register it at prompt submit (C offers both). Needs one real host probe before choosing the hook (B). A late refusal at log-write time is not "up front" (B).
- F7 #238. Explicit `update` command, provision unchanged (A,B,C), consistent with formspark-api form-settings.md:26. Narrow to provider-writable fields (B). Settled, no round needed.
- F8 #240. Gate completion skips residueDisposition (skill-completion.ts:1113-1138 per C, :278-307 per B), so S2 needs no reproduction. Path binding: normalize declared path inputs at the boundary (A,B,C). Phase index: automatic reconcile by unique name (C) or an explicit reconcile command that refuses removed or ambiguous phases (B). Finding replacement per gate run while keeping history (B,C). Side notes (npm bun, verify-csp-freshness cwd) stay separate, low confidence (A,B; C would fix them inline).
- F9 #249. pull-asset.ts does not exist on main and 76b36b75f is absent from local framework history (A,B,C). A and C read that as a consumer-local commit. B holds that absence does not prove provenance (B rebuttal R3). Close as not a framework defect (A), hold for the consumer's source (B), or write the command in the framework (C).
- F10 #245. Conditional outputs, no file when nothing to write (A,B) or always write an empty forms.yaml (C). See S9.
- F11 #258. Delete phase 0 from all four blueprints (C, and B when setup is already done) or complete it at entry (A). Deleting shifts indices by one, so it depends on F8's reconcile for walks already in progress (C). Consumers parked at project-init need explicit handling (B).
- F12 #233, inside emdash-convert-fit. Project-owned rows file with collision rules (A,B) or auto-derived passthrough rows (C). B rejects untyped passthrough that claims editability without a valid schema.
- F13 #254, inside workers-deploy-run. One owner for `_headers` carrying security and preview noindex rules (B,C). Delete the dead loadAnalyticsHeaders (deploy-core.ts:1222-1235) (C). Prove Worker-generated and review responses too (B).
- F14 #248 shown fields. Skip shown entries bound to a literal (C) or fix the producer and validate resolved props (B). Never exempt "formspark" from final action validation (B).
- F15 #242. Add metadata keys to a skip list (A,C) or check only content-owned visible fields (B). A negative fixture with real body text removed must still fail (B).

## 4. Pitfalls and what removes each

- P1 Fixing a writer while a reader keeps the old shape (B R1, C P4). Removed by running the real checker in each generator's tests: forms-declaration to parity to completion, extraction to rendered coverage, headers prep to review to go-live.
- P2 Acceptance vanishing on recheck or excusing a different build (B R2, C P2). One accepted-current evaluation shared by admission and completion, bound to evidence identity.
- P3 Partial launch retry leaking gates or exposing setup (B R3). Record provider IDs, reuse them, never close Access only because the local build failed.
- P4 Blanket skips hiding real missing copy (B R5). Negative fixture.
- P5 Export tab lists that still miss data (A, B R6). One real crawl proof with the installed Screaming Frog before handoff.
- P6 Deleting files that the consumer owns (A, B R7, C P5). Exact shipped tuples only, local edits preserved, a project-owned file under .claude in the fixture.
- P7 Tests that mutate this checkout (B R8, LESSONS). Isolated consumer fixtures.
- P8 Outside calls need proofs before handoff: `wrangler d1 create --location` (A), Screaming Frog tab names (A,B), Cloudflare cutover and rollback for #232 (B).
- P9 Consumer-local patches for #233, #251, #252, #254 show as local edits on every update until shipped (A).

## 5. Order

1. script-lane-effort fold-in, blueprint-walk, walk-resume: they unblock real walks today (A,B,C). If F11 deletes phase 0, land F8's reconcile first or together (C).
2. check-accuracy, forms-wiring, form-uploads fold-in, framework-update-clean (A,B,C, order differs slightly).
3. emdash-launch, then emdash-live-adoption (A,B,C).
4. workers-deploy-run fold-ins run independently (B).

## 6. Where slots differ

- Sizes: C rates most items small. B rates many medium because writer and reader must move together. A sits between.
- Chart count: see F1.
- #235 fix: upload marker after the real upload (A,C) versus restoring the locked D6 sequence with a proven placeholder first (B).
- #237: setup-route probe on first launch (A) versus also requiring content liveness after import (B,C).
- #259: make wireframe_path optional (A,C) versus also giving prep its real inputs so execution reads the section sequence (B; C covers execution too).
- #257: C adds the five `Security:Missing * Header` tabs; A and B require a real crawl to confirm columns first.

# Signposts notes, slot D

Read: scope, location, urgency and suspected cause of all 43 seeds in the nine intakes, `akrogon status`, the `issues/chart` folder list. Not read: LESSONS.md, destination source, existing charts' CHART.md. Overlaps in M1 are by folder name only.

## 1. Grouping

- G1. Move #633 from test-hygiene to its own chart or to the front of the order. It is the only test seed that blocks a client run: `framework:verify` never passes on a 22 GB machine and holds satellite-network-v2 at content-finalize.
- G2. Move #677 (astro-build-gates) and #684 (orchestrator-recovery) into one chart, "consumer state migration". Both say `framework:update` never migrates state created before a contract existed. #676 and #677 block the same `redirect-rebuild` phase, so that chart must be ordered with technical-seo-lane.
- G3. Move #652 from technical-seo-lane to orchestrator-recovery. The cause is the completion hook reading any `inputs.manifest_path` as a batch manifest (`skill-completion.ts:277`, `verification-gates.ts:99,190`).
- G4. Move #673 from test-hygiene to orchestrator-recovery. `resolveRepoPath` in `hooks/infrastructure/handoff.ts` drops attribution records.
- G5. Move #681 out of technical-seo-lane to astro-build-gates or its own leaf. It is a build-side writer change (`csp/scripts/write-policy.ts renderHeaders`) that affects every built site.
- G6. Split #647 inside astro-build-gates. Seven checks have three different causes: gate placed before pages exist (16, 18), patterns narrower than documented helpers (8, 12, 13), no `@import layer()` resolution (19). #657's check 23 lives in the same script.
- G7. Keep #646 and #662 as one leaf. Both are fixed by nav-closure reading the dist link graph. Keep #655 and #660 as a second leaf on `verify-schema-conformance.js`.

## 2. Draft questions

- Q1 order. Pick: order by blocked client run with a deadline, not by chart. First #651 (Korvat reaches the halt within a day, no workaround), then #633, #631 (live network stuck mid-cycle, no workaround), #675 (silent loss of 121 redirects). Then astro-build-gates, nav-schema-verifiers, technical-seo-lane, orchestrator-recovery.
- Q2 depth. Pick: remove the class where the seed names a duplicated source or a narrow match, patch the case otherwise. Class fixes: #642 (import the role list, delete the copy), #654 (fence-line parse), #655 (use `fileUrl`), #652 (rename or type the key). Patch only: #638, #639.
- Q3 unprovable gate. Pick: repair when a provable rule exists in data already parsed (#646, #662 link graph). Remove when the claim cannot hold at that position (#647 checks 16, 18 before page assembly). Never keep a pass that asserts nothing. #646's exit 0 must become an explicit skip record or a fail.
- Q4 doc drift. Pick: text only by default. Add a check only when the doc can be generated from or compared to one source at no new moving part (#637 verifier source list, #667 catalog vs manifests, #653 usage string). #638 and #639 get text only.
- Q5 leaf size. Pick: one leaf per shared mechanism with independently checkable outcomes.
- Q6 client data. Pick: yes, read-only. Not a signposts question, it is a standing boundary.

## 3. Missed questions

- M1. Overlap with existing charts. Option a: check each seed against open charts before forking and attach to the existing one. Option b: chart fresh. Pick a. Folder names suggest overlap: `live-dilutor-repair` and `satellite-update-loop` (#631), `photo-display-size` (#632), `verify-core-waves` (#633), `skills-typecheck` (#665), `redirect-continuity` and `redirect-inventory` (#675, #676), `framework-update-recovery` and `legacy-update-adoption` (#677, #684), `seo-sitemap-membership` (#683), `accepted-residue-phase` and `phase-lifecycle` (#680), `csp-authority` and `hsts-header` (#681), `website-checkers` and `checker-false-reports` (#647).
- M2. Pre-contract consumer state. Option a: `framework:update` migrates it. Option b: gates detect the pre-contract state and name a supported recovery command. Option c: both. Pick b now, because it removes the dead end without writing to consumer project files. This steers #677, #684, #646 and #676.
- M3. Stale-source seeds. Most reports read the installed consumer copy at release 7427df845 or cdaafb3ca, "not the destination source". Option a: every chart first proves the defect at framework head and closes seeds already fixed. Option b: trust the seed. Pick a. #647 cites three closed reports (#452, #453, #483) as still reproducing, which is either regression or an old consumer release.

## 4. Cross-chart pitfalls

- P1. `verify-nav-closure.js`: #646, #662, plus the #683 orphan definition on the audit side.
- P2. `verify-astro-architecture.js` and `motion-check.js`: #647 and #657.
- P3. `unit-outcomes.ts` and `batch-lane.ts`: #634, #652, #649. Serialize.
- P4. `advance-phase.ts` and the phase tuple: #680, #678, and #634's part-pending advance. One writer design, not three.
- P5. `write-policy.ts` and `verify-csp-freshness.ts`: #681 now, #648's `csp_contributions` later.
- P6. `redirect-continuity/extension.yaml`: #675, #676, #677, #661. #678 was filed because of #675. Fix #675 before any client rerun.
- P7. `package.json` verify scripts and the pinning test: #633, #665, #669. #669 means existing proof commands may run no test, so settle it before any leaf writes proofs.
- P9. Order: G2 chart and #675 before technical-seo-lane closes. #655 before #660, because #655 hides #660's findings on 193 routes.

## 5. Needs

- N1. Read access to client repos (Korvat, doctorlanna.com, the satellite network) for reproduction. No writes.
- N2. #631: operator approval before any rerun of network-plan on the live network, and before its redeploy.
- N3. #679: a PageSpeed API key call if a fresh response is needed. The agent cannot read `.env`.
- N5. #632: decision on a wider photo source means paid image generation.
- N7. #633: a machine near 22 GB to prove the fix, or operator acceptance of a measured memory cap as proof.

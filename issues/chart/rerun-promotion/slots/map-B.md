# Territory map: rerun-promotion, seat B

Read date: 2026-11-04. Independent map. No other seat map read.

## Findings

F1. Same-origin promotion metadata proves where a pack came from, not that it contains this run. `promoteSharedDeliverableForHandoff` checks shared obligations and returns `alreadyPromoted` without inspecting fresh local payload. E2.
F2. The problem starts before promotion: `evaluateVerificationDisposition` remaps local obligations to shared whenever `validatedPromotionRoots` matches the origin. Required files and placeholder scans can therefore inspect the old pack instead of the rerun. E2/E3.
F3. `deriveSharedDeliverableRoots` selects category/name, ignoring deeper path components. The reported site pack belongs to the broader `seo/technical-seo-audit` promotion root. Replacing that entire root can erase sibling sites. E2.
F4. Existing tests distinguish missing/foreign records, interrupted rename, marker repair, consumers preservation and failed completion. They do not test a new local payload beside a valid same-origin shared pack. E4.

## Material forks

D1. What satisfies a rerun with both roots populated?
- O1a, pick: visibly block completion when local payload remains beside an existing shared pack. Name both paths and say current output is unpromoted and shared may be stale. Reason: the intake explicitly accepts a warning, and this removes silent success without destructive replacement. Cost: publishing the rerun remains unresolved until the conflict is resolved.
- O1b: automatically refresh shared. Benefit: downstream consumers immediately receive new output. Cost/risk: must establish complete-pack versus partial-update semantics, preserve siblings and provenance, handle interruption, and avoid exposing partial publication. Existing rename cannot overwrite a populated directory safely.
- O1c: warning while recording success. Reject: downstream progression still consumes an old pack. Later callers can treat a successful completion as publication proof.

D2. What distinguishes interrupted promotion from fresh output?
- O2a, pick: permit existing same-origin retry only when local root is absent, empty, or contains promotion bookkeeping alone. Any additional entry is an unresolved payload conflict. Use filesystem entries and `promotion.yaml`, never log wording, marker prose or timestamps. Cost: conservatively blocks identical duplicate packs too. Do not classify arbitrary sidecar files as bookkeeping.
- O2b: compare relative file sets and content hashes, excluding named bookkeeping, and accept identical duplicates. Benefit: fewer false conflicts. Cost/risk: tree traversal, symlink semantics and partial copies need defined behavior. Equality proves matching bytes, not which differing pack is newer.
- O2c: trust handoff IDs or timestamps. Reject: current promotion record stores no dispatch identity or content version, and a different handoff does not prove publication. Adds unsupported freshness claims.

D3. Where should the mixed-root decision take effect?
- O3a, pick: determine the conflict before shared-root verification remapping and enforce the same decision in the promotion entry point. Keep existing shared remapping for payload-free interrupted retries. Reason: old shared files must not satisfy the new run. Cost: a shared state decision must serve both callers without duplicating the classifier.
- O3b: change only the `alreadyPromoted` branch. Smaller diff and blocks progression, but verification can still report success for stale files and future callers can reuse the misleading remap.
- O3c: always verify local files. Reject: breaks recovery after rename when required artifacts exist only in shared.

D4. What to do with a missing, malformed or foreign promotion record?
- O4a, pick: retain refusal and preserve both roots. Reason: ownership remains unproved. Cost: an older ambiguous pack stays blocked. The existing error/result path already reports failures, so add no repair command or client-data migration.
- O4b: infer ownership from paths, marker text or matching filenames and adopt/overwrite. Reject: permits unrelated shared content to be claimed and can destroy another workspace's output.

## Practitioner questions and proof

Q1. Is a rerun a complete replacement of category/name, a site subtree, or a partial update? Resolve before selecting O1b. A directory obligation proves only existence, not pack completeness.
Q2. Are downstream readers required to stop while a new pack is pending? O1a blocks this completion's progression but cannot stop independent consumers reading the previous shared pack.
Q3. What actually ran in the reported missing-record case? Current source refuses that state when promotion is reached. Need the consumer's exact hook build, handoff, dispatch record and event logs to attribute its silence. Early verification skips exist for absent log and user/system actors. Do not present the same-origin bug as proof of that incident's branch.
A1. Regression proof should use two distinct handoffs to the same directory, different payload bytes and a matching old record. Assert a visible conflict, no successful advancement, both payloads preserved, and no shared verification of the new run. Include a newly required file missing locally but present in shared.
A2. Preserve proofs for absent/empty/partial-marker retry, malformed/foreign/missing records, consumers metadata and untouched git index. Add nested sibling-site coverage if replacement is selected. No production client `.spec` edits.
A3. Recommended fix calls filesystem operations only, with no network, paid model or external service operation. No external proof call is needed. O1b would require a real filesystem replacement/interruption proof in an isolated fixture before handoff.

## Evidence

E1. Operator tier: `issues/chart/rerun-promotion/INTAKE.md`, Scope and imported operator provenance, read 2026-11-04. Requested result is refreshed shared output or visible stale-output warning. The consumer incident remains unverified intake.
E2. Better-than-training, inspected code: `.claude/hooks/infrastructure/shared-promotion.ts`, `deriveSharedDeliverableRoots`, `readPromotionRecord`, `validatedPromotionRoots`, `ensureSharedPromotion`, `promoteSharedDeliverableForHandoff`, read 2026-11-04. No hash/version comparison exists; existing shared root bypasses the initial rename path.
E3. Better-than-training, inspected code: `.claude/hooks/posttool/posttool-core.ts`, `evaluateVerificationDisposition` and `skipsDeliverableVerification`; `.claude/hooks/infrastructure/deliverable-verification.ts`, `remappedObligationPath`, `obligationSatisfied`, `runDeliverableVerification`, read 2026-11-04. Verification remaps before checking artifacts, then `alreadyPromoted` permits `finalize-ready`.
E4. Better-than-training, inspected and executed tests: `.claude/hooks/tests/shared-promotion.test.ts` and `promotion-recheck.test.ts`, named promotion/recovery cases, read/run 2026-11-04. `bun test --isolate` on these two files: 26 passed, 0 failed, 97 assertions. Baseline tests do not reproduce the new-payload case.
E5. Practitioner tier, repository contract: `.claude/workflow/orchestrator/handoff-schema.md`, Shared-Owned Output; `verification.md`, Deterministic Deliverable Verification step 6 and Execution Order, read 2026-11-04. Promotion follows QA and must succeed before progression, without git staging.
E6. Operator-session constraint: `issues/chart/rerun-promotion/forks/signposts.md`, Taken, read 2026-11-04. Picks are explicitly A's autopilot decisions, not direct operator words. Structured evidence decides; removing over adding; framework/fixture changes only, no client `.spec` edits.
E7. Model-knowledge tier, engineering judgment: O1b introduces publication and interruption semantics absent from the current initial-rename implementation. No external API claims relied upon.

## Fog

G1. The missing record and absent warning in the original consumer report are not explained by inspected source. Logs/build identity are unavailable here. No reproduced incident is claimed.
G2. Consumer freshness and retained `consumers` semantics after a genuine replacement are unspecified in the inspected surfaces. O1a avoids silently inventing those contracts.

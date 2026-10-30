# Blind fork notes, Slot B: rerun-state

Evidence date: 2026-10-29. Inspected checkout HEAD `654f303d19`. No other slot's notes or this fork's Findings were read. Picks are engineering judgments from the inspected sources, not practitioner testimony.

## Q1. Display-copy identity

### Pick, reason and cost

**D1:** Keep the existing site handoff file as the identity of outstanding work. If its declared log is not completed, retain its id. If completed, emit a numbered successor whose declared log is not completed, advancing through occupied candidates with the existing `logIsDone` helper. When no handoff exists, start with generation 1 and check its candidates the same way. Use one display-copy emitter at both call sites.

The persisted handoff preserves retries. The log is already the dispatch authority. Cost: a small change to handoff construction/emission and focused regression coverage. No new counter artifact, manifest generation field or recorder protocol is needed.

### Rejected options

- **O1:** Keep `-1` and replace only the handoff contents. Its declared log still collides.
- **O2:** Generate a fresh timestamp/UUID on every prep. It changes the identity of unfinished work and can dispatch duplicates.
- **O3:** Add a separate generation store. It duplicates state already present in handoff ids and logs and creates another partial-write problem.
- **O4:** Delete or overwrite completed logs. That discards evidence to bypass the existing admission rule.

### Evidence

**Better-than-training, inspected code, 2026-10-29:** `design-prep.ts:displayCopyHandoff` hardcodes `-1`; both missing-copy branches write only when the handoff file is absent. `planGeneration` and `logIsDone` already implement numbered identities and completed-log detection. The latter recognizes `result: DONE/PARTIAL` and equivalent successful/partial statuses, so do not introduce a second DONE-only interpretation.

**Better-than-training, inspected code/tests, 2026-10-29:** `record-design-step.ts` identifies effort evidence by handoff path and appends a usage record. `design-prep.test.ts`'s attempt-identity fixtures already exercise completed logs and actual pretool admission for plan/site handoffs. Extend that existing boundary proof to display copy.

### Pitfalls and removers

- **R1:** Fixing only one emission branch leaves the other trigger broken. Both call one emitter.
- **R2:** Losing the handoff file can expose an older occupied id. Check candidate log paths even when no handoff file exists.
- **R3:** Counting every prep as an attempt duplicates unfinished work. Preserve the persisted outstanding handoff, including after a failed attempt whose log does not count as completed.

### Additional question

**Q1a:** Does a completed PARTIAL display-copy dispatch need another attempt when the output is still absent? My pick is yes, matching the existing completed-log helper and avoiding a collision. No special display-copy completion vocabulary is needed.

## Q2. Renderer-upgrade lifecycle

### Pick, reason and cost

**D2:** Reconcile the existing intent against build records, then add this run's newly admitted upgrades. The pending intent is the durable selection. Today's `designUnits` are additions, not a replacement for that selection.

1. Read the existing `{to_version, site_ids}`. Retain each previously selected site until its build record shows a renderer at or above that recorded target. A missing record does not prove completion. Preserve pending sites outside today's affected subset.
2. Add newly admitted design sites with an existing build record below `RENDERER_VERSION`. Never-built sites continue using normal fresh-site resolution. A package merely existing on disk does not admit a site.
3. Deduplicate the resulting membership. On a zero-unit normal prep, still prune completed members and retain unfinished ones. Preserve the existing plan-only behavior of leaving the intent untouched.
4. Keep the recorded target while members remain pending. Once none remain, a new admission may establish today's target. Do not silently retarget unfinished work when the framework version changes.

Use the next normal prep as the reconciliation point. No builder acknowledgment or additional completion file is needed. Cost: read/reconcile/write in the existing selection block plus sequence tests. The build already writes the completion evidence.

A real representational limit must stay explicit: the current file has one target for all members. If new admissions require a different target while old members remain pending, my pick is a specific conflict refusal before prep mutates requests or chrome. Build the pending target first, then admit the new work. Do not add a per-site target schema for an unreported concurrent-upgrade requirement. No current single-target schema check can detect this semantic conflict by itself.

### Rejected options

- **O5:** Recompute from today's design units. This is #499.
- **O6:** Leave the file untouched only when there are zero units. A later nonempty subset can still drop other pending sites, and completed members never retire.
- **O7:** Union forever under today's target. It retains completed members and silently changes the target of unfinished work.
- **O8:** Upgrade every package below the running renderer. It changes unadmitted sites and violates the existing narrow selection contract.
- **O9:** Infer admission from package presence, request consumption or effort logs. A package may be deliberately pinned, requests are consumed at handoff emission, and effort records measure usage. None is a better upgrade-intent store than the file already consumed by the renderer.
- **O10:** Make the renderer clear the whole file on success. A partial network build can complete only some members. Per-site build records already express that result without a second writer.

### Evidence

**Better-than-training, inspected code, 2026-10-29:** `design-prep.ts`'s upgrade block filters only this run's `designUnits` and unconditionally writes the file. `loadNetwork` returns `affectedSites` in production, so reconciling only `siteIds` can erase a pending peer. `consume` records requests when emitting handoffs, before workers return.

**Better-than-training, inspected code, 2026-10-29:** `render-sites.ts:resolveRendererVersion` gives an explicit upgrade precedence over a build-record pin. `renderSiteRecorded` writes the actual rendered version after the frozen render. Its development-source path does not write a production build record. Therefore actual per-site records, not dispatch DONE status, decide retirement. An at-or-above comparison avoids reintroducing an older override after a newer build.

**Better-than-training, inspected tests, 2026-10-29:** `design-prep.test.ts` already requires unadmitted packages to retain their pins, never-built admissions to need no explicit upgrade, and plan-only prep to leave an existing intent byte-identical. Those contracts remain. The earlier baseline run passed 26 tests but did not prove this completed-repair rerun sequence.

### Pitfalls and removers

- **R4:** A partial build removes unbuilt peers. Retire members individually using their own records.
- **R5:** An affected-site subset loses an earlier selection. Reconcile all existing intent members, then add current admissions.
- **R6:** A framework bump converts an old pending intent into a new one. Retain its target and reject genuinely mixed-target admissions before mutation.
- **R7:** A failed audit is confused with a failed render. Retirement means the site was built at the target. Existing audit gates still decide whether the network can proceed.

### Additional questions

**Q2a:** Must one prep admit new-target designs while a different target remains pending? My default is no. If required, the file shape is a separate material decision rather than an implicit union policy.

**Q2b:** Is explicit cancellation of pending upgrades required? The intake does not request it. Do not infer cancellation from missing repair requests or a smaller affected set.

## Q3. One leaf or two?

### Pick, reason and cost

**D3:** One leaf with both regressions. Both changes are local to design-prep's rerun behavior, touch the same script/tests, and together establish the intake's repeatable design-cycle outcome. Cost: one implementation/review/merge cycle with two independently asserted behaviors. Neither fix depends on the other internally.

### Rejected options

- **O11:** Two leaves editing the same script and test file. It adds scheduling and merge work without a useful dependency boundary.
- **O12:** A generalized attempt/intent framework first. Existing handoffs, completed logs, upgrade intents and build records already carry the necessary state.

### Evidence

**Better-than-training, inspected code, 2026-10-29:** Both defects originate in `design-satellite-homepage/scripts/design-prep.ts`. `design-prep.test.ts` already contains attempt-identity and renderer-upgrade groups. `record-design-step.ts` needs no new generation protocol, and renderer resolution/build recording already supply the consumer contract.

### Pitfalls and removers

- **R8:** One leaf becomes one shallow happy-path assertion. Prove display-copy completed/outstanding identities through admission, and prove pending/partially completed upgrades through repeated prep and the real version resolver. Include a subsequent admission alongside an existing pending site, not just the zero-unit case.
- **R9:** Scope expands into unrelated nav, schema or renderer-version work. Keep existing renderer bundles and package contracts unchanged.

### Additional question

**Q3a:** Is any external dependency forcing separate landings? None appears in the permitted evidence. Keep one leaf unless such a dependency is identified.

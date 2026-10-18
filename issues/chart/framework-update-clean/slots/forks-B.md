# Slot B independent fork notes

Read 2026-10-17 at main `ef896529d494a25c03fc4b2c5e1a80b7c2b2e6d8`. Related branch inspected without checkout: `new-rules-pilot` at `e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e`. Recommendations below are not recorded operator decisions. Only this return file was written. No consumer inspection, external call, implementation or test execution was performed. The current chart's fork files and other slot drafts were not read.

## D1: stray-rule-files

### 1. Pick, reason and cost

Pick registered-file loading. Iterate the registry and require exactly `rules/<id>.ts`, verifying that the export's ID equals the requested ID and that it has the required executable contract. Keep missing directory, missing registered file, malformed registered export and registered import failures blocking, with the file and cause named. Never import a stray file, even to inspect its exported ID.

The registry already defines required enforcement. Directory enumeration gives retired or unrelated files control over all Skill calls and executes their top-level code before rejecting them. Loading registered paths removes that failure mechanism. The producer's tests must separately reject shipped rule files outside the registry and registered entries without their files.

Cost: this deliberately changes the closed unexpected-file refusal decision. Runtime stops diagnosing extra directory entries, so the producer inventory check becomes necessary. It does not authorize removing any registered rule. Because the agent-latitude decision reserves check changes to the operator, A must resolve that authority explicitly before treating demotion of this runtime check to a producer test as approved. Autopilot research alone is not an operator retirement decision.

### 2. Rejected option

Keep every stray file blocking: rejected. A stale file is not evidence that a required current rule is missing or broken. This conflates release cleanup with enforcement integrity and keeps the stale-file, blocked-Skill, hand-edit, failed-update loop intact. Retirement remains necessary because stray files can also break typechecking and other readers. Changing the engine alone does not finish #255 or #283.

### 3. Evidence

- E1, operator material, 2026-09-13 decision inspected 2026-10-17: `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md:6` explicitly requires refusal on unexpected files. This recommendation amends that decision, rather than claiming the current behavior is accidental.
- E2, primary code, inspected 2026-10-17: `.claude/hooks/infrastructure/enforcement/engine.ts:24` defines the required registry, `:57` enumerates all TypeScript files, `:67` imports before checking identity, and `:87` checks missing registered identities. Those last guarantees must remain.
- E3, primary code, inspected 2026-10-17: `.claude/hooks/tests/engine.test.ts:91` asserts stray-file refusal, and `:120` tests the CLI refusal using an unregistered broken file. Both need changed scenarios. A broken *registered* file must still exercise the real pretool refusal.
- E4, operator material, inspected 2026-10-17: `issues/chart/agent-latitude/CHART.md:12` reserves check changes to the operator. `:28` limits wider new-rules rollout. This fork does not migrate the pilot's artifact loaders.
- E5, primary code, inspected 2026-10-17: `new-rules-pilot:.claude/hooks/infrastructure/enforcement/engine.ts:24` removes `pending-halt` from the registry while `:56` retains directory enumeration. Exact-path `git ls-tree` finds the file on main and not on the pilot branch. This is a concrete future stale-file case, not a reason to restore the retired rule or create a blanket pilot dependency.

### 4. Lifetime pitfalls and what removes them

- R1: filtering after import still executes stray code. Remove it by selecting paths from the registry before requiring anything. Prove a full valid rule set loads with an extra file whose top-level code would throw.
- R2: a canonical file exports another registered ID, or a missing file is treated as an empty scope. Remove it with exact requested-ID validation and negative cases for missing, malformed and throwing registered files. Expected rules remain mandatory.
- R3: producer tests only count loaded rules and miss an unregistered shipped file. Remove it with an independent shipped-directory versus registry comparison, plus a planted extra-file failure. Keep the consumer runtime test distinct from the producer inventory test.
- R4: rebasing restores `pending-halt` accidentally because the registry differs between branches. Remove it by preserving the landing revision's registered set and checking every required identity, not hardcoding the old rule count. File overlap alone does not order these leaves.

### 5. Missing questions

Q1: Does the operator authorize moving the unexpected-file check from every consumer Skill call to producer verification? This is the exact policy amendment, distinct from deleting rules or weakening registered-rule failure handling.

## D2: retired-files

### 1. Pick, reason and cost

Pick retirement from exact shipped tuples for markerless consumers, with repair of leftovers on already-stamped consumers. Reuse trusted release history and compare path, Git mode and blob identity. Do not infer ownership from a directory name, a historical path alone, or a framework main commit. For additional historical candidates absent from the incoming release, an exact tracked HEAD tuple plus unchanged worktree is the automatic-deletion condition. Preserve existing installed-owned removal and local-edit behavior.

Qualify “one-time repair”: prefer one idempotent reconciliation rule that also runs when installed equals incoming, so each leftover is removed once without a second migration-complete marker. A marker naming the latest release does not prove cleanup happened. A literal one-shot migration needs its own durable completion and retry contract, which the fork currently lacks. The simpler rule costs a release-history scan when candidates exist and retains the cost of obtaining missing history.

This amends first-adoption non-removal. It does not amend the ban on trusting main history. Exact release matches cannot cover a file that only ever existed on main or a consumer-modified historical file. Those limitations must be explicit rather than reporting all reported leftovers fixed.

### 2. Rejected option

Keep retired files indefinitely: rejected. The report describes a permanent loss of ownership after the first marker is written, and the current owned-set calculation confirms it. Manual removal is the repeated workaround this chart must replace. Also reject an unstated “delete everything absent upstream” interpretation: it would delete consumer siblings and modified files without ownership evidence.

### 3. Evidence

- E6, operator-supplied intake, inspected 2026-10-17: `issues/chart/framework-update-clean/INTAKE.md:58` describes markerless adoption followed by persistent leftovers. `:156` reports #283 but does not establish that consumer's marker or exact tuples. These are reports, not a consumer replay performed here.
- E7, primary code, inspected 2026-10-17: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:325` considers installed and incoming paths, `:368` skips markerless retirement, and `:404` already removes installed-owned retired paths. The defect is not that the updater universally never deletes.
- E8, primary code, inspected 2026-10-17: the same file `:555` collects path/mode/blob tuples along first-parent release history to genesis. `:787` invokes provenance only for markerless overlaps with incoming paths. `:912` can return “Already at” after planning. Repair must participate before that return and cover absent-incoming candidates on stamped consumers too.
- E9, operator material, inspected 2026-10-17: `issues/closed/framework-update-snapshot/chart/forks/ownership.md:17` forbids first-adoption retirement and a maintained retired-path list. `issues/chart/legacy-update-adoption/forks/first-adoption.md:20` keeps published releases as the trusted source, and `:21` forecloses trusting main history. Amend only the first-adoption non-removal here.
- E10, primary tests, inspected 2026-10-17: `.claude/skills/admin-factory-update/test/retirement.fixtures.ts:26` covers installed-owned retirement beside a consumer file, `:61` covers local edits and explicit overwrite, and `:99` covers an already-deleted path. These existing behaviors need preservation, not replacement.

### 4. Lifetime pitfalls and what removes them

- R5: matching bytes at another path or ignoring executable/symlink mode falsely establishes ownership. Remove it by matching the full tuple at the same path, retaining protected/shared exclusions and existing dirty, staged and file/directory-clash guards before any writes.
- R6: path-only history turns modified or repurposed consumer files into automatic deletions. Remove it by leaving unmatched historical candidates intact and identifying them as unresolved historical-path differences. `--overwrite` must not manufacture missing ownership proof. Existing installed-owned local-edit semantics remain separate.
- R7: a stamped consumer or same-release rerun skips repair forever. Remove it with an end-to-end case that first reproduces markerless leftovers, stamps the current release, then runs the corrected updater against that same release and proves cleanup. Repeat it to prove no further change.
- R8: release ancestry is missing or traversal crosses into main. Remove it with the existing bounded first-parent-to-genesis provenance and explicit failure before mutation on unavailable required history. Never substitute the consumer's last framework merge.
- R9: only hand-authored planner inputs pass while real publication and update still disagree. Remove it with a producer-built release consumed by the actual updater for markerless and stamped cases, preserving a consumer sibling and rejecting a dirty/modified candidate. Synthetic cases supplement that boundary proof.
- R10: #283 is closed without identifying its actual mechanism. Remove it by checking the affected consumer's installed marker and the four reported rules' exact historical tuples before claiming full coverage. No such consumer evidence was available in this review.

### 5. Missing questions

Q2: Is “one-time repair” an idempotent cleanup effect or a separate migration state? Pick the former unless evidence requires the latter.

Q3: How are unmatched historical-path leftovers presented, and what ownership evidence would permit their removal? Pick preservation with a specific unresolved-path report. Do not silently classify them as harmless consumer files, and do not promise their automatic deletion under the existing trust lock.

## D3: release-workflow

### 1. Pick, reason and cost

Remove only `.github/workflows/release-branch.yml` from the published snapshot, while retaining it on framework main to publish releases. This is producer-only automation and causes reported consumer push failures. Amend the closed strip-list decision for this exact file. Preserve unrelated consumer-facing workflows and existing `issues/` exclusion.

Cost: update the publication proof along with the workflow transformation, and deliver removal to consumers that already installed it. Installed-owned copies can retire through the normal updater. Markerless-origin orphans require D2's repair. Consumer-deleted copies should remain absent without being restored or treated as new local edits once the incoming snapshot excludes the file.

### 2. Rejected option

Keep shipping it: rejected. The original decision called it harmless, but #250 supplies a concrete push and update failure. Consumer tokens gaining workflow scope does not establish any consumer purpose for this publisher. Removing all `.github/` is outside this fork and would discard unrelated files without evidence.

### 3. Evidence

- E11, operator-supplied intake, inspected 2026-10-17: `issues/chart/framework-update-clean/INTAKE.md:27` identifies the release and `:29` reports push failure and purposeless consumer publication. No authenticated push was attempted, so token behavior remains reported evidence.
- E12, primary code, inspected 2026-10-17: `.github/workflows/release-branch.yml:5` triggers on main, `:38` reads the main tree, `:39` strips only issues, and `:47` pushes the release branch. The producer includes its own workflow by construction.
- E13, operator material, 2026-09-21 decision inspected 2026-10-17: `issues/closed/framework-update-snapshot/chart/forks/ownership.md:10` explicitly ships `.github/` and forecloses further stripping. This recommendation is a narrow amendment on new failure evidence.
- E14, primary code, inspected 2026-10-17: `.claude/skills/admin-factory-update/test/release-publisher.ts:36` and `.claude/skills/admin-factory-update/test/replay-consumer.ts:244` independently reproduce the old transform. Tests can otherwise stay green while publishing the wrong file set.

### 4. Lifetime pitfalls and what removes them

- R11: deleting the workflow from main stops future publication. Remove it only from the temporary release index and verify that the source tree still contains it.
- R12: a copied test publisher proves its own outdated transform. Remove it with proof against the actual workflow's publication operation and assertions that the exact workflow is absent, an unrelated workflow survives and source main is unchanged.
- R13: removal is correct in new releases but existing consumers keep or repeatedly restore the workflow. Remove it with updater cases for intact, already-deleted and locally-modified installed copies, plus D2's markerless/stamped-orphan cases. Preserve local-edit protection for modified copies.

### 5. Missing questions

Q4: Does completion cover both publication and delivery of removal? It should. The producer change can be developed independently, but claiming existing markerless-origin consumers repaired needs D2. Do not add unrelated workflow cleanup.

## D4: lens-pull-asset

### 1. Pick, reason and cost

Hold #249 until the source and repository provenance of `76b36b75f` are supplied. The report asserts that the command exists, but this checkout has neither the implementation nor the cited commit. Absence locally cannot distinguish an omitted framework command from a consumer-local extension. Cost: #249 remains unresolved and the consumer's registration edits continue to require attention. Hold only this item, not the independently supported updater and release work.

### 2. Rejected options

Close as not a framework defect: rejected. That concludes provenance from absence and has not been established.

Write pull-asset in the framework now: rejected. The report supplies a registration patch, not the implementation, arguments, API contract, output semantics or ownership decision. Copying the registration alone imports a missing module. Reimplementing it from the title invents scope and may duplicate existing work.

### 3. Evidence

- E15, operator-supplied intake, inspected 2026-10-17: `issues/chart/framework-update-clean/INTAKE.md:97` names the alleged implementation commit. `:104` supplies only registration changes, including artifact scoping at `:124`.
- E16, primary code, inspected 2026-10-17: `integrations/lens/index.ts:22` has no pull-asset command and `:40` has no such artifact-scoped entry. `integrations/lens/config.yaml:23` likewise omits it.
- E17, local Git evidence, 2026-10-17 at the HEAD above: `git rev-parse --verify '76b36b75f^{commit}'` failed with “Needed a single revision”. `git cat-file -e HEAD:integrations/lens/commands/pull-asset.ts` reported that the path does not exist. A path-limited local `git log` returned no commits. These observations establish local absence only. No external lookup was permitted or performed.

### 4. Lifetime pitfalls and what removes them

- R14: recurring overwrite and manual re-registration are mistaken for resolution. Remove it by keeping the item open until command ownership and complete source are established, preserving consumer edits meanwhile.
- R15: registration is added without implementation or correct artifact binding. Remove it by reviewing the full source commit, its required helpers and call contract before selecting a leaf. If it belongs upstream, implementation, registration, artifact scoping and relevant verification must land together.
- R16: “GET-only” is treated as proof that the command has no write effects. Remove it by inspecting the supplied implementation's local output behavior and actual external operations. The report's adjective is not an implementation contract.

### 5. Missing questions

Q5: Which repository contains `76b36b75f`, and can the reporter provide its complete patch and the command's intended input/output contract? That is the evidence needed to choose framework restoration, consumer ownership, or a separately requested new command. No plugin API or framework extension mechanism should be invented to settle this intake.

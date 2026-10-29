# Slot B territory map

## Basis and limits

Inspected on 2026-10-28 against main HEAD `7ed70ac92334aa2478378b756869d587391290cf`. No other slot's files were read. The only repository write is this map. Measurements ran in a disposable `git archive HEAD` copy, with the installed dependencies linked read-only by convention. No real hooks ran against the working checkout.

Evidence tiers used here:

- **T1:** local invocation of current implementation, with controlled inputs. This proves the measured mechanism, not an unobserved consumer session.
- **T2:** current source or Git history establishing the rule or reachable failure window.
- **T3:** consumer report in `INTAKE.md`, including its release, observations and unverified explanation.

The intake's operator instruction authorizes autopilot charting with consultants. The map follows the brief's values: simplicity, function over form, removing redundant rules, and accounting for the whole producer-to-completion loop. Standing design read at `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`: use the smallest sufficient behavioral proof, keep real past-regression tests, and make writer/checker rules agree. No new proof runner is needed.

## Findings on HEAD

### F1 · #450 · Project interpolation still invents identity

**Status:** mechanism confirmed, T1/T2. The original national-brand CLI run was not recreated with its consumer artifacts.

`handoff-resolver.ts:258`, `interpolatePattern`, chooses `input.project || input.scope || input.blueprint || 'project'`. `createDraftHandoff` at 736 interpolates phase inputs before merging existing handoff inputs. `draft` at 1054 injects a project only when the blueprint's project binding supplies one. `resolveDraftIdentity` at 661 can supply the phase scope, so the reported default is reachable without an explicit `--scope` too. The current national-brand blueprint's page-assembly-prep input still contains `[project]` at 175 and its scope is `page-assembly-prep` at 173.

Scratch invocation of `draft` with workspace `website`, scope `page-assembly-prep`, existing `inputs.project_name: klobuk`, and the actual analytics path pattern returned `RESOLVED` with `analytics-config/page-assembly-prep/analytics-config.yaml`. A minimal injected receiving manifest isolated interpolation from unrelated required inputs. This proves that a known project in existing inputs does not bind that phase path. Binding-enabled blueprints already have a stronger project rule and must retain it.

**System failure:** the project input and the interpolated path have separate producers. A syntactically filled path is treated as resolved even when its project component came from a different domain, phase scope. This explains why ordinary placeholder checks cannot detect it.

### F2 · #451 · Workspace is known during drafting but absent from the receiving data

**Status:** mechanism confirmed, T1/T2.

`createDraftHandoff` creates `inputs` from phase inputs and existing inputs. It does not serialize the supplied workspace. `validate-handoff-schema.ts:269`, `validateSubroutineOutputParity`, substitutes every route entry's output at 300 using only `h.inputs`. Completion's `collectRouteObligations` does the same at `deliverable-verification.ts:122`. Both use the existing `substituteTemplateSegments` helper. This is missing data at their common boundary, not evidence that these two consumers need separate interpolation rules.

The scratch draft above omitted `inputs.workspace` despite `workspace: website`. Calling the real obligation collector for the real `dev-build-astro` prep route with only `project_name: klobuk` produced an unresolved `[workspace]` for `forms-provision`. Adding `workspace: website` resolved it. Dispatch's exact error follows directly from the validator's current branch. The earlier `[ia_sections_path]` report is T3 only and should not be promised fixed by adding workspace.

`resolveReceivingManifest` selects the route's first procedure manifest, while output parity visits every route entry. A later procedure's output can therefore depend on a key that the resolver's selected receiving manifest never asks for. That asymmetry is material context, but does not justify redesigning manifest composition for this reported missing workspace.

**System failure:** draft construction has contextual information that admission and completion cannot recover from the handoff they receive. Adding ambient workspace guesses to both checkers would create more independent producers of the same value.

### F3 · #454 · The declared output contradicts a valid no-forms result

**Status:** confirmed, T1/T2.

`forms-provision.md:32` unconditionally declares `form-keys.yaml`. Its Step 3, Output, checklist and Return Values explicitly allow zero network, no file, DONE. `collectRouteObligations` at 95 creates an obligation for every declared entry. It does not consult prose, DONE text, or an optional-output marker. `skill-completion.ts:399` blocks a failed deliverable verification.

Scratch collection with resolved workspace/project returned the form-keys file as a required obligation, with no unknown source. That obligation exists independently of whether any forms render.

Prior #338 fix `da6d0be8b` (2026-10-21) removed a staging candidate declaration and declared the actual published batch assignments at their publisher. It did not introduce optional obligations. That principle is reusable, but the details differ: this file itself is a legitimate final product when forms exist.

`compute-batch-assignments.md`'s form-key step says an absent map skips the step entirely. Its missing-key check is reached when a map is present. Thus simply deleting the declaration also removes a useful guaranteed-file check on form-bearing runs. A previous run's map is another consequence to account for when choosing the no-forms representation.

**System failure:** writer and checker disagree about the allowed output set. The checker enforces metadata correctly. Calling it a checker bug alone would conceal the contradictory contract.

### F4 · #457 · Pagination still emits pages with vulnerable leading newlines

**Status:** framework mismatch reproduced, T1/T2. The host's exact trimming policy remains T3, inferred from the reported consumer transcript rather than observed here.

`context-pages.ts:41`, `pageBodies`, cuts immediately after the last newline within `PAGE_USABLE`; it can leave the next newline at the next page's start. `paginate` at 71 appends a fingerprint after the body. `context-delivery.ts:146`, `joinBodies`, assumes fixed separators between fingerprint regions and derives the first body from the declared total length. `classifyDelivery` at 158 verifies the reconstructed body's hash.

Scratch input was `'x'.repeat(PAGE_USABLE - 1) + '\n\nrest'`. Page 2 began with `\nrest`. Joining all ten current pages with newlines passed. Applying the reported host transformation `p.replace(/^\n+/, '')` to each page before joining failed with `context-delivery incomplete (joined-body mismatch)`. Every fingerprint remained intact. No model call was needed to reproduce the encoder/checker disagreement under that transformation.

**System failure:** an exact-byte sensor assumes a transport framing rule the writer does not protect. Identical fingerprints prove agreement about intended content, not receipt of those bytes.

### F5 · #459 · Advance-phase still uses a different blueprint identity rule

**Status:** confirmed, T1/T2.

`advance-phase.ts:136`, `blueprintPhaseRecords`, still uses strict equality at 148. The four comparisons in `recordSuperseded` and `recordSupersededByRerun` at 233/244/257/268 also remain strict. Those compare handoffs with each other, but can still disagree when an earlier attempt uses a qualified reference and its rerun uses a bare reference. They are part of this same identity rule, not an unrelated cleanup.

In the scratch copy only, exporting the existing private `blueprintPhaseRecords` allowed direct invocation without changing its body. For a real parsed handoff carrying `website/ecommerce-website` and phase `mockups`, `sameBlueprintIdentity` against `ecommerce-website` returned true, but record selection returned zero for the bare name and one for the qualified name.

Prior #357 fix `1dea471a0` (2026-10-22) established the shared resolver-backed identity helper across hooks, resolver and route handling. It did not touch this progression script. Reusing that helper preserves package resolution and avoids treating equal basenames in distinct packages as equal.

**System failure:** completion accepts one semantic identity, progression filters it out with another. The fix stopped at one side of the completion-to-progression boundary.

### F6 · #466 · The reported harness-ended shape has no terminal classification

**Status:** missing classification confirmed, T1/T2. Exact original lifecycle state and trustworthy host termination evidence remain T3.

`effort-evidence.ts:417`, `inspectWorkerTranscript`, accepts a successful handback result or a final attributed assistant message with `stop_reason: end_turn`, nonempty text and no tool call. The same attributed final message with `stop_sequence` has no terminal. Scratch invocations proved exactly that difference using the reported diagnostic text.

`recheck-completion.ts:251`, `proveAbsentChildTerminal`, rejects a null terminal. `hook-state-tracking.ts:1310`, `evaluateAgentStopBefore`, invokes this transcript judge only for an absent child lifecycle entry. A retained child instead needs a prior terminal stop event in its ledger. Consequently, changing the absent-child transcript check alone cannot fix every form of this report. The intake did not inspect whether these three children were absent, retained, or had suspended stop events.

**System failure:** the sensor recognizes successful replies, not every way the host can end execution. A terminated failed helper and a still-running helper can both appear as “not yet terminal.” Terminal must mean execution ended, not work succeeded. The parent must still satisfy its own checks.

### F7 · #467 · Slot occupancy can outlive both admission and completion

**Status:** crash/interruption windows confirmed, T1/T2. The consumer's actual timeout and lock-contention cause is not established here.

`pretool-skill.ts:442` persists a slot claim before asynchronous enforcement, declared-output authority, directory creation and pin storage. Normal refusal and caught exceptions release it at 469/522. Host termination can interrupt without running that cleanup. If it occurs before a dispatch record exists, the claim has no corresponding producer record for the normal denied-dispatch reconciliation to visit.

Completion's `finalizeDispatch` and `releaseSlotDispatch` remain separate strict mutations at `skill-completion.ts:925/936`. A kill or lock failure between them can persist completion but retain occupancy. A kill before finalization matches the intake's missing completion fields. `pruneSlotDispatches` at 547 consults only the one-hour TTL. Missing completion fields do not identify which expensive operation was interrupted.

Two scratch checks isolated these windows. First, an existing claim with no dispatch survived `reconcileDeniedDispatchesInState`, even with a matching denial transcript supplied, because reconciliation returned before enumerating claims. Second, a real seeded dispatch was finalized as `passed`, but its claim survived until the separate release, and a subsequent claim still threw `slot meta-batch-slot-1 occupied`. These are interrupted-transition reproductions, not evidence that the normal completed hook forgets to call release.

The prior scan fix is present: `d9c0af17d` (2026-10-21), the #337-era denied-dispatch fix, groups records and streams each calling transcript once per reconcile. Do not reintroduce its old per-record rescan or claim this optimization is missing. Normal denied dispatches with records already retire their claim through `releaseAttemptSlotClaim`.

The hook budgets are still 8 seconds for pretool/posttool Skill. `hook-state-core.ts` permits a 5-second strict-lock wait and treats locks as stale after 10 seconds. Each strict mutation rereads state, backs it up, serializes the whole state and renames it. These facts support profiling that path under realistic volume, but do not prove it consumed the reported deadline. The reported 21.6 MB state, 1473 dispatches and 58.6 MB transcript are consumer measurements, T3, not measurements repeated here.

**System failure:** slot occupancy is another persisted representation of dispatch state, with independent writes and cleanup. Its lifetime depends on completion of the very hook that can be interrupted. TTL limits the symptom's duration rather than establishing whether a worker exists.

## Material forks and picks

### D1 · Project identity (#450)

**O1:** consult existing `project_name` before the current scope/blueprint fallbacks. Small diff, but still fabricates an identity when no project is supplied. **O2, pick:** resolve the actual project once from the supported authoritative inputs/bindings before interpolating dependent paths. Keep existing blueprint-binding agreement checks. When no actual project is available, leave/report it unresolved rather than substituting a phase or blueprint name.

**R1:** changing scope-based defaults can expose previously hidden missing project inputs. That refusal is preferable to publishing a wrong resolved path. Prove explicit project, existing project, configured binding and missing-project behavior. Do not reorder valid binding precedence incidentally.

### D2 · Workspace propagation (#451)

**O3, pick:** serialize the resolver's supplied workspace into the handoff inputs used by both existing substitution consumers. **O4:** teach admission and completion to reconstruct workspace from ambient state or add a second context channel. O4 adds another authority and can bind an old handoff to the currently selected workspace.

**R2:** an existing input that conflicts with the supplied workspace must not silently win. Settle the conflict at the producer boundary. Do not insert a fabricated `global` workspace when none was supplied. The cheap proof is a draft-to-validator-to-obligation-collector check, not three independent expected copies of interpolation logic.

### D3 · No-forms output contract (#454)

**O5:** remove the unconditional declaration, following #338's removal principle. This preserves no-write semantics but weakens the form-bearing run's guaranteed-file check. **O6, pick:** always publish the existing valid map shape, using `$schema: form-keys-v1` and `forms: []` when inventory contains no provisioned forms. Keep zero network on that path and retain the existing output obligation. **O7:** add a generic conditional-obligation language. O7 adds metadata, evaluation and agreement obligations for one optional result.

**R3:** O6 deliberately changes the documented no-file outcome. All current no-forms statements must agree, and downstream must accept the empty map. It also replaces a stale prior map instead of allowing old keys to survive a no-forms rerun. Prove zero calls plus an empty valid file through existing downstream consumption. If preserving literally no file is locked by A, choose O5 only with an explicit decision on how form-bearing missing-map failure stays enforced. Do not quietly remove that protection.

### D4 · Context transport (#457)

**O8:** move page cuts to avoid leading blank lines. This makes correctness depend on every boundary and still leaves a leading-newline first page. **O9, pick:** give each page an explicit nonblank start frame, alongside the existing fingerprint, and reconstruct body bytes from those frames. Account for framing bytes in the 28,000-character limit using the existing shared paging constants/helpers. **O10:** ignore blank-line differences or check fingerprints only. O10 weakens corruption detection.

**R4:** extra framing can exceed the host output limit or alter page-body consumers. Keep exact content verification, ten-page ordering and existing corruption refusals. Prove newline-leading bodies survive the reported trimming transformation, with corruption/missing page still rejected and maximal page output within budget. Do not claim the host's full whitespace policy is known from this synthetic test.

### D5 · Blueprint identity (#459)

**O11, pick:** use `sameBlueprintIdentity` in the record selector and the four same-domain supersession comparisons. **O12:** normalize only newly emitted handoffs. O12 leaves persisted attempts and old handoffs stranded. **O13:** compare basenames. O13 can merge distinct packages.

**R5:** loosening identity without real resolution could excuse an unrelated attempt. Existing helper resolution already addresses this. Prove bare/qualified equivalence through `--manifest` and mixed-reference rerun supersession, and retain a different-blueprint rejection. No new identity helper or migration is justified.

### D6 · Failed-child termination (#466)

**O14:** treat any `stop_sequence`, diagnostic-looking text, or absent task as terminal. Reject: those are not independently sufficient proof of execution ending. **O15, pick:** recognize a specifically evidenced host termination as failed terminal execution, with the same meaning in retained-ledger and transcript-recovery paths. Keep parent deliverable/completion checks intact.

**R6:** the intake does not include the raw attributed host entry or lifecycle ledger needed to settle the trusted signal. Obtain the smallest real failing child record and its event history before locking this leaf's signal contract. A model merely quoting the diagnostic must not close a running child. A later restart, live child, open descendants, unknown offer evidence, and genuine normal handback obligations must retain their relevant protections. Do not broaden all stop reasons to solve one observed harness failure.

### D7 · Slot lifecycle (#467)

**O16:** increase hook deadlines or shorten TTL. This changes how long the failure takes and can admit a second live worker. **O17, pick:** remove redundant completion-state writes by finalizing a dispatch and releasing its exact claim in one strict state mutation, then address interrupted admission using dispatch/tool-use identity and authoritative host denial evidence. A claim-only interrupted admission needs a recoverable relationship to that evidence. Keep normal live-worker exclusion. **O18:** scan all transcripts or build a new slot daemon/cache. Neither is justified by current evidence.

**R7:** atomic completion alone does not repair kills before completion, and late claim placement alone cannot remove the host gap between an allowed pretool return and worker launch. Recovery must be safe to retry and must not release a replacement claim for the same slot. Do not release from a DONE log or “no agents” observation alone. Profile admission/completion with existing fixture hooks and reported-size synthetic state/transcript before selecting any performance change. Record wall time and state/scan/lock work separately. Optimize only the measured cause, preserving attempt history and denial semantics. No arbitrary performance threshold or storage redesign follows from these reports.

## Proposed leaf split and proof boundaries

- **L1 · Project path identity (#450).** Resolver identity acquisition and dependent interpolation. Done when a known existing/bound project fills the path, and missing identity cannot produce a fake RESOLVED path. Smallest proof: real `draft` invocations with controlled existing manifest/context fixtures.
- **L2 · Workspace survives the handoff (#451).** Producer writes the contextual input once, with a conflict decision. Done when a resolver-produced handoff reaches admission and completion output resolution without manual workspace insertion. Keep unknown unrelated placeholders rejected. Existing validator/resolver fixtures suffice.
- **L3 · No-forms map contract (#454).** Apply D3's selected representation and align the single producer's metadata/instructions with it. Done when no-forms runs require no network and pass the real deliverable gate, while form-bearing missing output remains rejected. Include a stale-map-to-no-forms rerun. This is independently checkable from workspace resolution by supplying a correctly bound handoff in its own fixture.
- **L4 · Context page framing (#457).** Shared encoder, real renderer output and delivery decoder. Done when exact source bytes survive the reported trim at a page cut and at page 1, within output limits, while genuine corruption is rejected. Use the existing paging/delivery suites and CLI fixtures. No custom runner.
- **L5 · Progression identity (#459).** Advance-phase record selection and supersession use the established rule. Done when `--manifest` admits the same blueprint under either representation and recognizes its clean rerun, while an unrelated blueprint cannot close the phase. Use the existing phase-advance invocation harness.
- **L6 · Host-ended child termination (#466).** First settle R6 from real evidence, then adapt the shared terminal judgment and both retained/pruned-child paths. Done when the recorded ended helper is failed-terminal and the verified parent's completion can close, with a live or merely diagnostic-quoting child still blocking. Existing terminal-stop/pruned-child suites provide the fixture surface. Do not mark the original consumer symptom fully reproduced without that record.
- **L7 · Interrupted slot ownership (#467).** Atomic completion/release plus safe reconciliation of interrupted admission, using existing lifecycle evidence rather than TTL as the correctness rule. Done when an injected interruption before dispatch registration and between completion writes cannot strand a provably denied/ended attempt, and an active or replacement claim stays protected. Use `slot-dispatch.test.ts` and existing hook subprocess fixtures. Capture realistic-volume timings before committing to a performance repair. Missing consumer profiling is not permission to guess a storage fix.

There are no demonstrated product dependencies between these seven leaves. L1/L2 overlap the resolver, and L2/L3 overlap the reported forms scenario, but overlap is not a dependency. L6/L7 share lifecycle infrastructure but distinct outcomes. Schedule file conflicts or rebase them instead of inventing prerequisite edges. A later combined draft → admission → no-forms completion check can use existing fixtures without creating a new integration-harness leaf.

## Verification performed and remaining evidence

The scratch HEAD ran `bun test --isolate` on `context-pages.test.ts`, `context-delivery.test.ts`, `slot-dispatch.test.ts`, and `pruned-child-replay.test.ts`: **70 passed, 0 failed, 425 assertions, 4.29 seconds**. Existing passing tests do not disprove the reproduced gaps. Ad hoc invocations above reproduced their mechanisms separately. Full framework verification was not run for this read-only map.

**Q1:** retrieve #466's smallest raw child transcript plus retained/absent lifecycle state to define a trustworthy failed-terminal signal. **Q2:** obtain #467's actual timing/evidence, or profile a controlled realistic-volume reproduction, before selecting a timeout/performance remedy. These are evidence gaps in cause selection, not reasons to defer the other five independently proven defects.

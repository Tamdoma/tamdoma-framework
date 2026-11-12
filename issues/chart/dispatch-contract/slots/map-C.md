# Territory map: dispatch-contract, slot C

Evidence: slots/work-C-585-586.md, slots/work-C-594.md, slots/work-C-580.md, checked 2026-11-12 at HEAD aeb0b7f825.

## 1. Verified at HEAD

- F1 #585 TRUE. `.claude/hooks/userprompt/typed-entry.ts` main() blocks any typed command resolving to `argumentKind === 'handoff'`. `admin-design-mini-blueprint` declares `user-invocable: true`, `argument-kind: handoff`, `context: fork`, `effort: high`, and its Step 0 halts without handoff JSON. `user-invocable` is parsed by no registry or hook code. Removing only the refusal fixes nothing: the handoff-schema rule, inject-context, and Step 0 all still demand a handoff. Exactly 3 skills declare both flags, all handoff-only bodies: admin-create-resume-state, admin-design-mini-blueprint, dev-lens-connector. `admin-select-extensions` still tells the operator to type `/admin-design-mini-blueprint`.
- F2 #586 TRUE, example stale. `admin-mini-blueprint` does not exist at HEAD, and admin-design-mini-blueprint is fork+handoff so it cannot hit this path. The path is real for 7 inline positional script skills (admin-apply-framework-update, admin-factory-update, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions). In `posttool-skill.ts` main(), a recordless positional call with no effort pin falls through to `completeDispatch(null, ...)`, and `completeDispatchResult` in skill-completion.ts returns blocked NO_LOG because the launch output names no `Log:` line. `contracts-verify.ts` forbids effort without `context: fork`, so inline positionals can never take the pinned deferral instead. No test asserts silence here.
- F3 #594 TRUE. `validateOutputPaths` in validate-handoff-schema.ts checks `outputs.log_path` only for path safety and root policy. It never runs `decideSpecPath` (validate-spec-path.ts, category and YYYY-MM-DD refusal) or `decideSkillOutputPath` (validate-orchestrator-work.ts, skill-folder category match), which the Write lane runs later inside the fork. `.claude/hooks/infrastructure/handoff-resolver.ts` (intake's workflow/scripts path is stale) never fills or suggests log_path. Prefix differs from category in 6 of 8 cases (admin→administration, arch→architecture, cast→broadcasting, dev→development, test→testing, write→writing), so guessing `logs/<prefix>/` is usually wrong. Frontmatter `workspace: admin` is the spawn package, not the log workspace segment, and must not feed a fill.
- F4 #580 TRUE. `stampOverlapRoots` only ever adds `overlap_roots`; `applyOverlapHolds` in step-baseline.ts flips every frozen candidate under those roots to hold; `commitStepOutputs` in step-commit.ts skips holds and prints them to stderr. No release, re-commit, or announcement path exists. Phase-close commits feed the same frozen list back through the same classifier, so holds re-hold. Record prune drops `frozen` and `overlap_roots`, so after the dispatch ends a hold exists only as printed stderr. In the Soris consumer clone, the reported network directory and handoffs are absent from worktree and both branches, so the records were never committed anywhere reachable. Why site-local `08-domain/` and template files stayed uncommitted is not determinable from remaining evidence. Other hold reasons or never-declared outputs are as likely as overlap there.

## 2. Mechanisms

- M1 (#585, #586, #594) One internal fact, derived once per hook. Invocability is derived from argumentKind by typed-entry and from `user-invocable` by nobody. Completion is derived from log presence instead of dispatch-record existence. Log path validity is derived from root policy at dispatch and from category, skill folder, and date shape at Write, with the category set copied in 3 places and lane regexes in 3 families. The fix class is one named derivation that every lane calls (signpost 7a), not one more check per lane.
- M2 (#580) Different mechanism. Overlap hold is a state with no exit and no owner after its dispatch ends. Nothing derives it twice. It was designed permanent for the admission-to-completion interval (phase-lifecycle Taken 1a/2a, operator 2026-10-12) and a deferred review note waited for a real permanently held file to promote the release question. #580 is that trigger.

The four reports are two mechanisms, not one and not four.

## 3. Material forks

### Fork 1: #585, how does a typed operator start a handoff skill?

- O1 Typed entry synthesizes a handoff. Free text becomes `inputs.operator_prompt`, log_path comes from the Fork 3 fill, and the skill body, schema, and dispatch record stay unchanged. Break risk: typed skills historically created no dispatch record (#241, the typed-entry refusal's origin), so synthesis must create the same record a Skill dispatch creates or completion and step-commit silently skip the run. Pick: yes. One argument contract inside the skill, typed entry becomes another producer of the same record, no new kind.
- O2 Drop `user-invocable` from the 3 skills and fix admin-select-extensions to say ask the agent. Fewest parts, but it refuses the reported expected behavior. Pick only if the operator declines O1.
- O3 Add a third argument kind, dual, with a branch in each skill's Step 0. Invites per-skill drift of the same branch. Reject.
- The rename request stays out of this fork. Removing or renaming a typed entry goes to the needs sheet first (signpost 3a). No leaf renames the skill.

### Fork 2: #586, where does the false NO_LOG stop?

- O1 At the posttool-skill caller: a positional call with no dispatch record produces no completion at all. `completeDispatchResult(null, ...)` stays correct for its real callers (pinned positional reconcile, killed-run notices, both test-pinned). Pick: yes.
- O2 Silence the NO_LOG branch when handoff is null. Breaks the killed-run notice that shares that branch. Reject.

### Fork 3: #594, producer fill, dispatch check, or both?

- O1 Both, as one derivation. The resolver fills log_path from the registry (skill category, active workspace, existing date-basename rule), and `validateOutputPaths` runs the same `decideSpecPath` and `decideSkillOutputPath` the Write lane runs, plus the one comparison neither lane makes today: path skill folder equals `handoff.skill`. Fill alone leaves hand-authored and overlay paths uncovered, so the dispatch run of the write rule is needed either way. It moves an existing refusal earlier and adds no new refusal class, but it is still named in needs row N4 for the operator's reply. Open detail for the leaf: `.temp/` log paths are allowed by root policy and used by fixtures, so the leaf states whether they stay exempt. Pick: yes.
- O2 Fill only. Leaves every non-resolver producer in the late-failure shape of the 2026-09-19 lesson. Reject.

### Fork 4: #580, what ends an overlap hold?

- O1 Release on overlap end. When the last overlapping record finishes, held entries under that root that did not move re-classify to commit through the existing frozen-list and drift-check path, and phase or blueprint close announces any file still held. Holds cannot be pruned while pending. Respects the binding hold-during-interval decision and test C4. Pick: yes.
- O2 Announce only at close. Satisfies the report's weaker clause but leaves billable records uncommitted, which signpost 1a ranks as the top harm class. Reject as the whole fix. Keep the announcement as O1's backstop.
- O3 Commit held files at phase close regardless of overlap. Violates the frozen-list-only decision and reintroduces wrong-owner absorption. Reject.
- Scope risk: a fix written only against the overlapping-dispatch reason may miss the site-local files in F4. The leaf's proof fixture decides which reasons actually hold per-site outputs, and the leaf covers what the fixture shows or names the rest out.

## 4. Practitioner questions and pitfalls

Sources are primary local code and records, tier 1, read 2026-11-12. Paths as cited.

- Q1 Will hook rules drift apart again? Yes, unless both lanes import one function. The category set already exists in 3 places and lane regexes in 3 families (skill-registry.ts, validate-spec-path.ts, validate-write-lane-reachability.ts, batch-lane.ts, log-route.ts). A copied rule in validate-handoff-schema.ts would be copy 4.
- Q2 Do holds survive a session end? Today the record is pruned and the hold is gone with nothing committed (step-commit.ts, step-baseline.ts). The release owner must run before prune, or pending holds must block prune. A release that only works inside one session repeats #580 on any interrupted run.
- Q3 What breaks if typed entry creates no dispatch record? Completion, gates, and step-commit all key off the record, so a recordless typed run is invisible to all three (posttool-skill.ts, skill-completion.ts, origin report #241 via intake).
- Q4 Which date goes into a filled log path? Two builders exist, local-time `localToday` in batch-size-fit.ts and UTC slices in proof scripts. One must win or paths flip at midnight boundaries between resolver and worker.
- Q5 Has this late log failure happened before by another producer? Yes. learnings/LESSONS.md 2026-09-19 records an unprefixed log filename blocked inside a live fork, and closed #24 records batch script paths passing dispatch and failing at the worker's Write (cited in intake #594). Any fix that only covers resolver drafts repeats it.

## 5. Proposed split

- L1 One log path derivation (#594). Resolver fills log_path from the registry. Dispatch runs the Write lane's own path decisions plus the skill-folder comparison. Duplicate category sets and broken doc examples go. Checkable by hook tests: a wrong-category handoff is refused at dispatch naming the expected path, and a resolver draft needs no guessed path. Independent.
- L2 No completion for recordless positional launches (#586). Checkable by a posttool test asserting silence for each of the 7 inline positional shapes and a kept killed-run NO_LOG. Independent.
- L3 Typed entry for user-invocable handoff skills (#585) via synthesized handoff and dispatch record. Depends on L1 for the filled log_path. Checkable by a typed-entry and dispatch test on admin-design-mini-blueprint. No rename.
- L4 Overlap hold release and close announcement (#580). Independent. Checkable by a two-overlapping-dispatch fixture ending with a clean git status, plus an announcement case for a file still held at close.

## 6. Outside operations

None. Every leaf proves on local fixtures. The #580 consumer evidence is gone from the clone, so its smallest real observation is the fixture's git status after release, not a real purchase. No live or paid call.

## 7. Redundant parts that can go

- The 3 copied category derivations and 3 lane regex families, replaced by the registry mapping and the two write-lane decisions called from dispatch (L1).
- The UTC date basename builders, once one date rule fills paths (L1).
- Broken log path examples in handoff-schema.md and batching.md that skip or misplace the category segment (L1).
- The unread `user-invocable` flag as a free-floating declaration: the registry parses it in L3 or it comes off the 3 skills under Fork 1 O2. It cannot stay as documentation no code reads.
- The typed-entry handoff refusal, once synthesis replaces it (L3). What still catches a bad typed run is the same handoff schema and dispatch admission every Skill dispatch passes.
- Dead positional branches in the completion path (the log fallback and killed-run emit no positional caller reaches), once recordless positionals stop entering completion (L2).

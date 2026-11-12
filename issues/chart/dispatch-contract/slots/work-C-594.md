---
issue: 594
slot: C
head: d8314d882d1841fe0a1e36c6d88c334d9007a780
verified: true
---

# #594 slot C map — outputs.log_path dispatch/write contract

## 1. Dispatch path (what runs on outputs.log_path at Skill PreToolUse)

- pretool/pretool-skill.ts `runAdmission` → `runEnforcement(invocation, {phase:'pre'})` → enforcement/rules/handoff-schema.ts (priority 20) → `validateHandoffSchema(invocation.handoff, resolvedSkillName, ctx)` at validate-handoff-schema.ts:1485.
- `validateOutputPaths` (validate-handoff-schema.ts:1359-1386) is the ONLY check on `outputs.log_path` / `outputs.deliverable_dir` inside schema validation:
  - `validatePathSecurity` (infrastructure/path-security.ts:46): string, non-empty, no `..`, no Windows-abs/UNC, no .git/.env/credentials/secrets segments, prefix must be /.spec/ .spec/ /.claude/ .claude/ /.temp/ .temp/ ./ or active named workspace artifact root, or bare relative.
  - `validateOutputPathPolicy` (path-security.ts:98): must start /.spec/ .spec/ /.temp/ .temp/ or workspace spec prefix; only `outputs.deliverable_dir` may instead hit the active named workspace artifact root.
  - warns when parent dir missing (non-blocking).
- `validateHandoffOutputs` (line 1140) only requires `outputs.log_path` non-empty (via `getRequiredOutputKeys`, line 1128: always log_path; deliverable_dir unless `outputType==='log'` or work.items batch).
- pretool-skill.ts also runs a log-collision check on declared log_path (existing DONE log blocks redispatch) and opens the declared-output window via pretool/declared-output-window.ts:73 → buildDeclaredOutputAuthority (hook-state-tracking.ts:195): log_path lands in `exact_paths`.
- CONFIRMED: nothing at dispatch runs decideSpecPath, decideSkillOutputPath, validateSpecPath, or specPathFamily on outputs.log_path. No category check, no skill-name-folder check, no YYYY-MM-DD filename check, no logs/ lane check at dispatch.
- The handoff FILE itself is written under .spec/(workspaces/<ws>/)?orchestrator/handoffs/*.json → orchestrator-owned lane; decideSpecPath's runtime pattern admits it (validate-spec-path.ts orchestrator/handoffs pattern).

## 2. Write path (what the worker's log Write hits)

.claude/hooks/index.ts `preWriteValidation` order:
1. validateForkScratch
2. validateSelectionFields
3. validateOrchestratorWork (validate-orchestrator-work.ts:405 → validateWritePath:361)
   - orchestrator-owned paths allowed (.spec/orchestrator/, .spec/patches/, .spec/config.md, .spec/schema.md)
   - business-write gate (business-write-gate)
   - isSkillOutputPath → decideSkillOutputPath (line 223):
     - logPatterns: ^\.spec/[^/]+/logs/ AND (workspace) ^\.spec/workspaces/<ws>/logs/[^/]+/[^/]+/ + ^\.spec/workspaces/<ws>/[^/]+/logs/ (note: also matches category-first workspace layout here)
     - parseCanonicalLogPath (line 189): root .spec/<cat>/logs/<skill>/ ; workspace .spec/workspaces/<ws>/logs/<cat>/<skill>/
     - allowed iff exactSkillLookup(skill).category === path category AND owner.outputType !== null
     - else blocked type 'log': "Writing to logs/ requires an exact skill-name, category-matched registered output contract"
     - caller.agentId + matchDeclaredOutputWindow(path) → allowed (window coverage)
   - NO date-prefix or .md filename check here.
4. validateProgressionTuple (state.md only)
5. validateSpecPath (validate-spec-path.ts:683) → decideSpecPath (line 561):
   - workspace pattern: ^.spec/workspaces/<ws>/logs/([a-z-]+)/([a-z0-9-]+)/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md
   - root pattern: ^.spec/([a-z-]+)/logs/([a-z0-9-]+)/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md
   - unmatched structured-logs paths → BLOCKED "Malformed structured logs path" via structuredFamilyFromPath (logs in first two segments)
   - matched logs family + category not in registeredCategories → BLOCKED "Unregistered category"
   - registeredCategories = new Set(getSkillRegistry().skills.map(s => s.category)) — categories are PREFIX_TO_CATEGORY-derived, not frontmatter.
   - NOTE: decideSpecPath does NOT check the skill-name folder segment against the dispatching skill. Any registered skill name satisfies the regex; category is what must be registered.
6. validateLogSize, validateLogRoute (log-route.ts): requires log_path to be the declared output of a dispatched handoff (logFactsContextForLogPath reads hook-state active windows + skill_dispatches); resolves skill from path segment; checks route entries/local_plans resolve to subroutine files; parseLogFacts on content.

So a dispatched log_path fails at Write when: wrong/missing workspace runtime segment, category-first layout, unregistered category segment, missing YYYY-MM-DD- basename, missing .md, unregistered/ wrong-category skill folder, or not the declared log path of that dispatch.

## 3. handoff-resolver at HEAD

- HEAD location: .claude/hooks/infrastructure/handoff-resolver.ts (+ .claude/hooks/tests/handoff-resolver.test.ts). The consumer-copy citation of .claude/workflow/scripts/handoff-resolver.ts is STALE — no such file under workflow/scripts (only workflow/orchestrator docs cite the hooks path, and workflow/scripts/lib/phase-capture.ts RESOLVER_REL uses .claude/hooks/infrastructure/handoff-resolver.ts).
- resolver does NOT fill log_path. outputs comes from existingHandoff or userOverlay passthrough (applyPassThroughFields; overlay.outputs merged). `outputOverlayError` reuses the same two security/policy checks.
- When required outputs absent → missingFields entry {key:'outputs.log_path', status:'MISSING', source:'handoff_contract'} + nextStep {type:'provide_output', message: 'Supply outputs.log_path via --existing-handoff or --overlay per invoke-contract Step 5; ...'} (lines ~1203-1217). Resolver emits report, never a suggested path.
- Resolver already has every input needed to fill deterministically: skillName (→ getSkillByName → category via PREFIX_TO_CATEGORY/extractCategory), activeWorkspace() (or 'global'→root lane), draftHandoff.id (existing.id || randomUUID()). Missing today: a date function and a slug rule — precedent exists in batch-size-fit.ts logBasename(id) = localToday() + '-' + slug(id) + '.md'.

## 4. Every place the log path rule / category list is derived or enforced

- P1 skill-registry.ts: PREFIX_TO_CATEGORY {admin:administration, arch:architecture, cast:broadcasting, design:design, dev:development, meta:meta, test:testing, write:writing} + extractCategory (prefix from dir name → category). Single source of category truth.
- P2 validate-spec-path.ts decideSpecPath: canonical lane regexes (date prefix, slug, .md, logs/<category>/<skill> segment order, root + workspace forms), unregistered-category refusal, Malformed structured logs path. Category set built in validateSpecPath.
- P3 validate-orchestrator-work.ts decideSkillOutputPath + parseCanonicalLogPath: skill-folder must be a registered skill whose category equals the path segment and outputType non-null; blocks non-agent writes (window bypass).
- P4 validate-write-lane-reachability.ts registeredLogCategories: SECOND copy of the category-set derivation; test-only static audit (checkSkillWriteLanes + evaluateLiveWriteLaneProbe reuse decideSpecPath + decideSkillOutputPath; called only from tests write-lane-reachability.test.ts, unit-outcome-consumers.test.ts, output-dir-identity.test.ts).
- P5 skills/_shared/scripts/batch-lane.ts laneCheck: THIRD copy of the category-set derivation; producer-side, runs decideSpecPath + specPathFamily on emitted log paths before writing handoffs. This is the only existing producer-side lane check.
- P6 skills/_shared/scripts/batch-size-fit.ts logBasename + localToday: the only log filename builder (date via LOCAL time). Batch-lane default --log-dir '/.spec/orchestrator/logs' is not a valid logs lane → laneCheck would reject; callers pass a real logs dir.
- P7 validate-log-route.ts ROOT_LOG_PATTERN / WORKSPACE_LOG_PATTERN: re-derives the two lane shapes (skill segment positions differ root vs workspace); gates content facts against the dispatch that declared the path.
- P8 log-facts.ts logFactsContextForLogPath: path must equal a declared log_path in hook-state (dispatch record / window) — post-dispatch binding.
- P9 pretool-skill.ts log-collision + dirname mkdir: consumes log_path, creates its parent dir after admission.
- P10 Docs: workflow/orchestrator/handoff-schema.md examples (line 750 example is DRIFTED: '.spec/workspaces/website/logs/design-create-design-system/...' missing category segment); batching.md:116 '.spec/[workspace]/logs/[workspace]/[skill]/...' is ALSO drifted (names workspace as category).
- Proof scripts (run-*.ts) hand-build log paths with new Date().toISOString().slice(0,10) (UTC, not local) — second date convention.
- .temp/ log_path is a real supported form (validateOutputPathPolicy allows; many fixtures use it) — escapes every lane check at Write too.

## 5. Mechanism of #594

Dispatch validates that outputs.log_path is a safe, policy-allowed string and nothing more; the structural log contract (workspace namespace, logs/<category>/<skill>/<YYYY-MM-DD>-<slug>.md, registered category, registered+category-matched skill folder) is enforced only at the worker's Write by decideSpecPath + decideSkillOutputPath, plus the post-write binding that the path be the declared output of that dispatch. A producer can therefore pass handoff-schema cleanly and still have the fork's first log Write blocked — exactly the 2026-09-19 LESSONS.md case (unprefixed filename, blocked inside a live window with agent_id). Failure latency: one wasted fork per bad path.

## 6. Options analysis

- O1 producer-fix (resolver fills log_path): inputs all present (skill→category, activeWorkspace, handoff id→slug). Removes the class for resolver-drafted handoffs; deterministic naming also kills DONE-log collisions on retry. Gaps: only helps resolver lane (batch-lane already self-fills); hand-authored/overlay outputs still need revalidation anyway; needs a slug convention decision (handoff id vs project vs phase) and date-timezone pick (localToday precedent vs UTC precedent); filled paths for no-active-workspace skills must use the root .spec/<cat>/logs/ form, and 'global' is not a runtime workspace. skill.workspace frontmatter ('admin','development') is the spawn-context package (.claude/workspaces/<ws>), NOT the logs workspace segment — a naive fill using it produces wrong paths.
- O2 dispatch check reusing decideSpecPath: validateSpecPath-style call on outputs.log_path inside validateOutputPaths (or enforcement rule). Reuses the single lane definition; write-lane parity guaranteed (same function). Watch: (a) must also assert path's skill-folder === dispatched worker name — neither decideSpecPath (category only) nor decideSkillOutputPath (any category-matched registered owner) enforces that today, so reuse alone leaves a residual gap vs the write lane's effective behavior; simplest is compare parseCanonicalLogPath(...).skillName to handoff.skill. (b) workspace binding must mirror the write-time read (activeWorkspace() ?? packageWorkspaceOf — exported wrapper validateSpecPath does this; decideSpecPath alone needs categories + workspace args). (c) .temp/ log_path must be exempted or reclassified — allowed by policy and used by fixtures/proofs. (d) error should name the canonical lane shape; unregistered-category refusal already lists registered categories.
- Either way: P4 and P5's duplicated category-set derivations argue for exporting one registeredLogCategories() helper (registry or spec-path module) rather than adding a fourth call site.

## 7. Redundant / drifted parts

- R1 category-set derivation duplicated in 3 places (P2 caller, P4, P5) — no shared helper at HEAD.
- R2 doc examples drifted: handoff-schema.md:750 (skill-as-category), batching.md:116 (workspace-as-category).
- R3 date conventions split: batch-size-fit localToday() (local) vs proof scripts toISOString().slice(0,10) (UTC).
- R4 two canonical-lane regex families maintained in parallel: spec-path patterns vs orchestrator-work parseCanonicalLogPattern — plus log-route's third pair of regexes extracting the skill segment.
- R5 stale consumer-copy citation: intake's .claude/workflow/scripts/handoff-resolver.ts; actual resolver lives under .claude/hooks/infrastructure/.
- R6 dispatch-time gap confirmed at HEAD: outputs.log_path shape unchecked; the ONLY write-lane rules dispatch doesn't run are exactly the spec-path structured-logs rules + orchestrator-work owner check.

## 8. Prefix != category enumeration

admin→administration, arch→architecture, cast→broadcasting, dev→development, test→testing, write→writing all differ; only design→design and meta→meta are equal. A producer pattern 'logs/<prefix>/...' is wrong in 6 of 8 cases.

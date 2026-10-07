# Design: bash-guard-removal

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From bash-capabilities chart fork operation-capability, Taken
Operator 2026-10-06: Round 21 "1c - the new models are very good, no need to guard this anymore | 2 - no blocks anymore.", Round 21b "1c - they're too good these days to do that. | 2a".

Reason (operator): current models no longer need terminal command guards.

- Framework Bash PreToolUse enforcement is removed. Supersedes 2026-09-18 O2 (closed output-path-guards chart fork bash-grammar). Write/Edit/Skill/Read hooks and settings.json Bash permission denials (:26-56) are unchanged. Integration runner checks inside the program (_runner.ts:51-59,199) stay.
- Runtime removal: settings.json:122 Bash matcher; pretool/pretool-bash-astro-init.ts in full; validation/classify-spec-bash-mutation.ts in full; engine rules variant-builder-no-browser.ts and integration-write-non-canonical.ts in full with their IDs out of engine.ts:31-32; browser-path-policy.ts drops its Bash branch (:3,12) and its '*' applicability becomes the Skill/Agent identities (:21).
- Shared modules kept: validate-spec-path.ts, validate-yaml-frontmatter.ts, business-write-gate.ts (bash-* operation cases :17 and Bash branches :288,295,305, isBusinessAncestorOrSelf :335, hasBusinessSymlinkComponent :345 retire; real-path logic and Write/Edit branches from :309 stay), browser-policy.ts static/MCP/Skill exports (command classifier and shell parser retire only with their consumers), stdin readers, logger, paths, session lease, normalization, engine.
- Lease: a non-blocking Bash PreToolUse observer calls refreshLease (session-lease.ts:322-356). It never runs enforcement and never blocks on bad input or refresh failure. Tests: owned lease refreshes, other session's lease unchanged, malformed input passes.
- Tests: delete classify-spec-bash-mutation.test.ts, variant-builder-no-browser.test.ts, integration-write-non-canonical.test.ts. Trim write-lane-reachability.test.ts (:32,177, Bash cases :590-1175, Bash halves :523,549,1079,1103,1116; keep Write/Edit, advisories :570, malformed Write/Skill :1077, readers :1124,1131, resolution :1141, placeholders :1164), batch-assignment-staging.test.ts (:10,21-22), business-write-process.test.ts (:119,176,227,241), browser-policy-hooks.test.ts (:94,109,162,174), browser-path-policy.test.ts (:51,63 replaced by an applicability check), rule-pipeline-order.test.ts:171-172, hook-syntax.test.ts:43,169, integrations/tests/lens-closure-proof.test.ts:849-858 (adapter stage only; runner and closure assertions kept). Fixtures hook-cases.json Bash entries (:2,32,53) removed, Skill cases kept, classifier-cases.json command arrays follow their tests.
- Docs: orchestrator.md:36, architecture.md:80, validation.md:71-75 (keep Write/log reachability scope and Write/Edit/Skill protocol failures), browser-default.md:109,121,131, hooks/README.md:39,186. Regenerate checksums.json via scripts/generate-checksums.ts. LESSONS :25,72,131 stay as history.
- Operations then run as prescribed: blepsis evidence into the run directory, `bun run integration lens ...`, review-state writes, staging cleanup, sed/paste and inline read scripts.
- Pending pre-handoff proof: one real blepsis evidence capture into a .spec run directory and one real Lens operation (upload to a disposable project with read-back and cleanup) after removal, plus the lease observer.

Foreclosed: narrow command rules (1a); owned entry points as a guard workaround (1b); keeping any Bash PreToolUse block (21b 1a, 1b); block message rework (no blocks remain).

Door proofs (A,B): P1 blepsis passed 2026-10-06. P2 Lens passed 2026-10-07 on the retained Lens Upload Verification project: upload mirror and prune, ensure-domain and review-link reuse, with exact-path cleanup and absence read back. Both ran in Codex outside the guard, so they prove the commands, not the removal. Done-criterion 6 proves the removal.

### From bash-capabilities chart fork lens-staging, Taken
Operator 2026-10-06: Round 21b "2a".

Reason: the question existed only to dodge the Bash guard, which is gone.

- Staging stays at <deliverable_dir>/_lens-publish/round-NNN/ as prescribed (publish.md:58).
- Carried into the leaf: review-state functions (review-state.ts:213-265) are invoked by agent-chosen inline code, no CLI required; pull keeps the byte-identical durable annotation snapshot per round (pull.md:33-43, resolve.md:63); upload uses the complete serving set without local review metadata (publish.md:51,61,89); cleanup removes only the disposable staged set, never round evidence or durable state.

Foreclosed: moving staging out of .spec; a Lens CLI under .claude/ to pass the guard.

### From consumer-repo-health chart fork hook-test-budget, Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). No choice (Round 24): closed as moot.

Reason: the slow test (write-lane-reachability.test.ts:866-911) spawns the Bash adapter that bash-capabilities/forks/operation-capability.md Taken deletes with its cases (:27,30) (A,B).

- No separate leaf. The test retires with the bash-capabilities leaf. Do not raise the timeout or keep a Bash classifier to make it pass. Remaining Write/Edit/Skill tests and the lease observer checks stay.
- #133 closes on GitHub when the bash-capabilities leaf delivers, with that leaf as deliverer.

Foreclosed: in-process classifier rewrite; raised budget; split cases.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O2a: one retained Lens proof project (owner operator, remove_by 2027-01-31, cost none, exposure private project, cleanup route operator via Lens admin, reason Lens has no project DELETE). Each proof deletes its own mockup paths and reads back absence.
- O4a: debate 'no', phase plan.synthesis.
- Operator decision 2026-10-07 (A,B): the retained project is "Lens Upload Verification" (slug lens-upload-verification, id 012e1556-e25e-45c8-8630-233b30214988), with the O2a terms. Its key and id are `LENS_PROJECT_API_KEY_PROD` and `LENS_PROJECT_ID_PROD` in the framework `.env`.
- G3 approved: Lens proof project uploads and deletes only.
- Foreclosed: a new disposable Lens project per proof (Lens has no `DELETE /v1/projects/:projectId`, lens `workers/api/src/v1Routes.ts:209-223`).

### Explicit exclusions
- The placeholder Write/Edit rule and its `spec-bash-write-unresolved` history belong to placeholder-scope/placeholder-binding-scope. This leaf only removes the Bash path to it.
- The WebFetch unban and the `default-browser-policy.ts` instruction rules belong to the analytics-setup leaves (lookup-tools-webfetch, docs-source-identity).
- The relay scan scope in `default-browser-policy.ts`/`browser-policy.ts` belongs to consumer-repo-health/release-owned-scan.
- These files overlap only. They are not prerequisites.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test:
  - Hook behavior is proven at the real hook boundary, with a real stdin payload into the registered hook command.
  - The lease observer gets its three criterion tests: owned refresh, foreign lease untouched, malformed input passes.
  - No unit test is added for removed code.
- Deleting tests: tests of the removed classifier and the engine rules are deleted with the code because their expectation is now false. The batch of deletions is judged together. Every Write/Edit/Skill/Read case that guards a past regression is kept. When a mixed file is trimmed, the report names the kept test that still catches each kept behavior.
- Settings change: this leaf changes `settings.json`, which is the harness settings. So it runs one real call through its consumer, the Claude Code headless session in done-criterion 6. The report names the property proved: no framework block on the prescribed commands, and the lease is refreshed. It records the capture command and date.
- Launch mode (B): `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer`, rebuilt from the leaf commit, with any skill child on Sonnet 5.5. This is the only launch mode proven on 2.1.292 (the 2.1.292 launcher proof (verifier-boundaries chart)). That proof's limits are a positional probe in print mode with consumer hooks from the 2026-10-05 build, so the leaf's run is the first proof of the shipped settings.
- No mocked auth (B): the round uses two real credentials from the framework `.env`. The partner key does the read-only project lookup and the `mockup_host` read. The Lens Upload Verification project key (`LENS_PROJECT_API_KEY_PROD`) does upload, list and delete (A,B).
- Lens reuse only (B): the lookup is partner `GET /v1/projects` matched by id against `LENS_PROJECT_ID_PROD` (A,B). `ensure-project` is never run in the leaf, because it creates a project and reveals key material when no match exists (`integrations/lens/commands/ensure-project.ts:27-55`).
- Lens cleanup (B): upload mirrors and prunes the whole project root (`upload.ts:64-75`), so the run requires an empty remote list before upload. Lens deletes one exact path per call (lens `workers/api/src/handlers/mockups.ts:173-186`), so the run records the upload result's `written` paths and deletes each one on success and on failure. It then reads back list absence and served-URL 404.
- Writer and checker: the Write/Edit hooks keep one rule definition in `validate-spec-path.ts`. No second copy for Bash survives.

## Leaf architecture
- Owned surfaces:
  - `.claude/settings.json` (Bash PreToolUse entry replaced by the observer command)
  - `.claude/hooks/pretool/` (new observer, `pretool-bash-astro-init.ts` deleted)
  - `.claude/hooks/validation/classify-spec-bash-mutation.ts` (deleted)
  - `.claude/hooks/` engine rules and `engine.ts:31-32`
  - `browser-path-policy.ts`
  - `business-write-gate.ts` (Bash branches)
  - `browser-policy.ts` (classifier/parser only when no consumer remains)
  - the listed tests and fixtures
  - the listed docs
  - `checksums.json`
  - `dev-lens-connector` publish/pull/resolve/cleanup instructions, where they state the carried lens-staging mechanisms
- Interfaces:
  - Observer: reads the PreToolUse stdin. If the session id parses, it calls `refreshLease(sessionId, leaseNow())`. It always exits 0 with no decision output.
  - Settings: the Bash matcher lists only the observer.
- Not changed:
  - Write/Edit/Skill/Read hooks
  - the `settings.json` permission denials `:26-56`
  - the integration runner's own checks (`_runner.ts:51-59,199`)
  - LESSONS history
  - anything in the issue tracker
- External (B): Lens production API, on the retained Lens Upload Verification project only (grants in readiness.yaml) (A,B). Upload runs through `bun run integration lens upload` with the framework `.env` project id and key (A,B). The lookup and per-path delete run as inline code over `integrations/lens/shared.ts` request helpers. blepsis 0.1.0 is local, at `/home/ivan/.local/bin/blepsis`.
- blepsis runtime (B): the default runtime is settled on this host (`~/.blepsis/runtime` exists, blepsis `scripts/cdp-core.mjs:97-114`). An isolated runtime must be a pre-created short path. A missing dir refuses with `legacy-runtime-unmigrated` while legacy entries remain, and a long path fails the daemon socket with `daemon_start_failed` (P1 record).
- Designed from framework HEAD 09f8b8047. Stopsol's local patches against release dbfc9b7db are not ported.
- Delivering this leaf closes #137, #146, #147 and #133.

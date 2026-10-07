# How sanctioned operations pass the guard

## Question
Q1: What must the Bash guard on skill output trees protect, and how do the framework's own prescribed commands (blepsis evidence, Lens upload/pull/resolve, read-only text pipelines) pass without a hand-grown command list?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L09 update ownership / blepsis cutover: issues/closed/blepsis-cutover/blepsis-link/brief.md:4,12-15.

## Findings
- A F3.1 O1-O4; B C09-Q1 prefers reuse of the existing trusted-operation mechanism without trusting general interpreters.
- Round 21 exchange (2026-10-06): A view slots/operation-capability-A.md, B blind round slots/operation-capability-B.md, merged slots/operation-capability-merged.md (B rebuttal B1-B2 applied), rebuttal slots/operation-capability-rebuttal-B.md. A moved from O3 (drop allow-list) to 1b on B's #31 evidence: the guard protects authorship, and existing checks cannot see sed -i or indirect writes. Recommend 1b owned entry points, 2a block names the classifier and the reason (A,B).
- Operator 2026-10-06 verbatim (Round 21): "1c - the new models are very good, no need to guard this anymore | 2 - no blocks anymore."
- 1c removes a mechanism and supersedes the 2026-09-18 O2 choice (issues/closed/output-path-guards/chart/forks/bash-grammar.md Taken). "No blocks anymore" may cover only the output-tree allow-list or every Bash block on .spec. Shape slots/operation-capability-final-shape.md sent to B to map what each remaining block protects.
- Final-shape check slots/operation-capability-final-check-B.md: F1, F2 and the removal inventory accepted (A,B). Remaining Bash blocks inventoried B1-B13 (B): B1-B5 .spec path/schema/interpreter checks, B6-B7 business data gate, B8 variant worker browser ban, B9 Lens canonical handoff, B10 browser path policy, B11-B12 hook input and enforcement errors, B13 Astro scaffold.
- Open for operator (Round 21b): Q1 which remaining blocks "no blocks anymore" covers. Q2 close forks/lens-staging.md and carry its mechanisms into the leaf.
- Round 21b operator 2026-10-06 verbatim: "1c - they're too good these days to do that. | 2a"
- 21b 1c removes every Bash PreToolUse block (B1-B13). Shape slots/operation-capability-final-shape-r2.md sent to B for check.
- B check r2 slots/operation-capability-final-check-r2-B.md F1-F6 accepted (A,B): settings.json Bash permission denials (:26-56) stay outside this change, two engine rules retire with their IDs, browser-path-policy keeps Skill/Agent, lease refresh survives as a non-blocking observer, mixed test files trimmed not deleted, checksums regenerated. consumer-repo-health hook-test-budget becomes moot. placeholder-scope's Bash route becomes historical.

## Taken
Operator 2026-10-06: Round 21 "1c - the new models are very good, no need to guard this anymore | 2 - no blocks anymore.", Round 21b "1c - they're too good these days to do that. | 2a".

Reason (operator): current models no longer need terminal command guards.

- Framework Bash PreToolUse enforcement is removed. Supersedes 2026-09-18 O2 (issues/closed/output-path-guards/chart/forks/bash-grammar.md). Write/Edit/Skill/Read hooks and settings.json Bash permission denials (:26-56) are unchanged. Integration runner checks inside the program (_runner.ts:51-59,199) stay.
- Runtime removal: settings.json:122 Bash matcher; pretool/pretool-bash-astro-init.ts in full; validation/classify-spec-bash-mutation.ts in full; engine rules variant-builder-no-browser.ts and integration-write-non-canonical.ts in full with their IDs out of engine.ts:31-32; browser-path-policy.ts drops its Bash branch (:3,12) and its '*' applicability becomes the Skill/Agent identities (:21).
- Shared modules kept: validate-spec-path.ts, validate-yaml-frontmatter.ts, business-write-gate.ts (bash-* operation cases :17 and Bash branches :288,295,305, isBusinessAncestorOrSelf :335, hasBusinessSymlinkComponent :345 retire; real-path logic and Write/Edit branches from :309 stay), browser-policy.ts static/MCP/Skill exports (command classifier and shell parser retire only with their consumers), stdin readers, logger, paths, session lease, normalization, engine.
- Lease: a non-blocking Bash PreToolUse observer calls refreshLease (session-lease.ts:322-356). It never runs enforcement and never blocks on bad input or refresh failure. Tests: owned lease refreshes, other session's lease unchanged, malformed input passes.
- Tests: delete classify-spec-bash-mutation.test.ts, variant-builder-no-browser.test.ts, integration-write-non-canonical.test.ts. Trim write-lane-reachability.test.ts (:32,177, Bash cases :590-1175, Bash halves :523,549,1079,1103,1116; keep Write/Edit, advisories :570, malformed Write/Skill :1077, readers :1124,1131, resolution :1141, placeholders :1164), batch-assignment-staging.test.ts (:10,21-22), business-write-process.test.ts (:119,176,227,241), browser-policy-hooks.test.ts (:94,109,162,174), browser-path-policy.test.ts (:51,63 replaced by an applicability check), rule-pipeline-order.test.ts:171-172, hook-syntax.test.ts:43,169, integrations/tests/lens-closure-proof.test.ts:849-858 (adapter stage only; runner and closure assertions kept). Fixtures hook-cases.json Bash entries (:2,32,53) removed, Skill cases kept, classifier-cases.json command arrays follow their tests.
- Docs: orchestrator.md:36, architecture.md:80, validation.md:71-75 (keep Write/log reachability scope and Write/Edit/Skill protocol failures), browser-default.md:109,121,131, hooks/README.md:39,186. Regenerate checksums.json via scripts/generate-checksums.ts. LESSONS :25,72,131 stay as history.
- Operations then run as prescribed: blepsis evidence into the run directory, `bun run integration lens ...`, review-state writes, staging cleanup, sed/paste and inline read scripts.
- Pending pre-handoff proof: one real blepsis evidence capture into a .spec run directory and one real Lens operation (upload to a disposable project with read-back and cleanup) after removal, plus the lease observer.

Foreclosed: narrow command rules (1a); owned entry points as a guard workaround (1b); keeping any Bash PreToolUse block (21b 1a, 1b); block message rework (no blocks remain).

## Door proofs (2026-10-06)
- P1 blepsis: passed. Record: scratchpad blepsisproof/B-result.md.
  - Why B ran it: B is Codex and runs no Claude Code Bash hook. A's own attempt to write the proof files was blocked by the current guard (`user-phase-write`), and A's Lens write was blocked too (`integration-write-non-canonical`).
  - Run: blepsis 0.1.0 and /usr/bin/google-chrome-stable, with an isolated runtime in scratch. A screenshot and an html capture went into `.spec/runs/proof-20261006/`: a 2544x1445 PNG of 24,843 bytes (sha256 d23941bc...) and a 124-byte html file.
  - Cleanup: `blepsis stop`, then the proof tab was closed via CDP, `.spec` was removed, and A stopped the proof Chrome (scratch profile). Absence was read back each time.
  - Finding 1: an isolated `BLEPSIS_RUNTIME_DIR` that does not exist yet refuses with `legacy-runtime-unmigrated` while a legacy runtime exists at /home/ivan/.tamdoma/browser-core/runtime (cdp-core.mjs:97-114). The default runtime ~/.blepsis/runtime already exists, so default runs are unaffected and no migration is needed. An isolated runtime must be created before launch.
  - Finding 2: a long `BLEPSIS_RUNTIME_DIR` path made the daemon socket fail with `daemon_start_failed`. A shorter path worked.
  - Limits: this was not a Claude Code turn after the guard removal. The leaf's settings run covers that.
- P2 Lens: passed 2026-10-07, run by B in Codex because A's Bash guard blocks Lens runner writes. The guard denial is the defect this leaf removes. Project "Lens Upload Verification" (id 012e1556-e25e-45c8-8630-233b30214988), operator decision 2026-10-07. Identity: `LENS_PROJECT_API_KEY_PROD` for upload, list and delete, and `LENS_PARTNER_API_KEY_PROD` (replaced by the operator 2026-10-07) for ensure-domain and ensure-review-link, both from the framework .env. Lens 84f6433. The `bun run integration lens upload|ensure-domain|ensure-review-link --agent-acknowledged-write true --connector-handoff <file>` commands all exited 0. The full record is in mockup-delivery/forks/lens-review-set.md (Lens write proofs 2026-10-07). Limit: this proves the runner commands work outside the guard. It does not prove the guard's removal, which is the leaf's own work.

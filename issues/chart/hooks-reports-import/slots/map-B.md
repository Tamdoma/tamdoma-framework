# Slot B: hooks reports import territory map

Reviewed 2026-09-13 against local `main` = `c5ecc121c2edfd42f0bc47ee3fc1f8ed90802bbe`, also checkout HEAD. Inspected implementation files match main. No repository files edited. No browser launched or external platform behavior asserted. Open leaf files are present but untracked in this checkout, so their plans are coordination evidence, not shipped behavior.

Read `INTAKE.md`, `CHART.md`, and `decisions/import-boundary.md`. The operator resolution at `issues/chart/hooks-reports-import/decisions/import-boundary.md:15` keeps both self-marked Fixed reports as records. It permits only the pending-log normalizer residual from those two. That residual is now fixed too. Keep provenance rather than dispatching those fixes again. The browser additions make thirteen reports despite the eleven-report wording still in the decision.

## Per-report findings

### H01 — hooks-typecheck-cross-project-scope-leak

**Verdict: still live, already covered by the open retirement leaf.** The import boundary still leaks even though today's typecheck passes.

Evidence: `.claude/workflow/scripts/classify-merge-for-docs-review.ts:5` imports `DiffEntry` from the issue scripts. `issues/.scripts/audit-reference-index-drift.ts:6` imports the lifecycle facade, which imports CLI code at `issues/.scripts/lifecycle.ts:3`. `tsconfig.hooks.json:15` includes hooks/workflow roots without severing that bridge. Running the installed `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json --listFiles` exited 0 but listed **163 files under issues/**, including a nested dependency declaration. These are resolved files, not 163 hook-owned source files.

The historical ambient-type and dependency claims are stale: `tsconfig.hooks.json:2` has no restricted `types` array, root `package.json:123` declares Bun types, and `issues/.scripts/package.json:33` now declares js-yaml 5.2.2. Its typecheck script also changed (`issues/.scripts/package.json:11`). Do not copy the old three-error diagnosis into a current brief.

`issues/open/legacy-scripts-retirement/retire-issue-scripts/brief.md:4` already deletes both the importer and the imported subsystem. `design.md:36` explicitly rejects relocating DiffEntry. Its `state.yaml:2` currently says `plan.synthesis`. Keep H01 live until that deletion lands, then verify the resolved file set. No competing bridge-repair leaf.

### H02 — hooks-typecheck-toolchain

**Verdict: fixed.** Local TypeScript is declared at `package.json:126` and resolved to 5.9.3 at `bun.lock:151`. The installed compiler successfully checks `tsconfig.hooks.json`, which still uses `moduleResolution: node` at line 6. That option is accepted by this declared toolchain.

The original absent-local-compiler failure is addressed. Fetching an unrelated current compiler with bunx is not the framework's pinned-lockfile path. No TypeScript upgrade or module-resolution migration follows from this report. A fresh dependency installation was not performed.

### H03 — bash-pretool-command-substitution-crash

**Verdict: still live, reproduced.** The crash is narrower than “every command containing $(...)”.

Read-only invocation of `classifySpecBashMutation(command, 'website')` throws the reported TypeError for `F=$(ls .spec/ | head -1); echo "$F"`. It also throws with `&&` or `;` inside the substitution followed by an outer command. `F=$(ls .spec/)`, `ls .spec/ && echo ok`, and the equivalent quoted substitution pass.

Evidence: `.claude/hooks/validation/classify-spec-bash-mutation.ts:70` requires a `.spec/` signal. Line 972 skips the classifier otherwise. The browser splitter at `.claude/hooks/infrastructure/browser-policy.ts:130` splits separators without tracking substitution nesting. The subsequent expansion scan can drop an incomplete fragment at `.claude/hooks/validation/classify-spec-bash-mutation.ts:426`. `shellSeparators` then reconstructs offsets from those fragments and dereferences a null match at line 885. `hasOpaqueInterpreter` combines the scanners at line 906. The live Bash adapter invokes this at `.claude/hooks/pretool/pretool-bash-astro-init.ts:154` and converts exceptions to a block at line 178.

The secondary policy complaint is distinct: opaque nested interpreters mentioning `.spec/` deliberately block at classifier line 976. Schema-bound copy/move blocks at line 944 and non-reconstructable mutation content at line 947. Fixing the offset failure must not automatically admit these writes.

### H04 — output-window-lifetime

**Verdict: moot because surface gone, for the reported Agent dispatch/admission defect.** Commit `bc1542c9c` deleted `pretool-agent.ts` and `posttool-agent.ts`. The current main tree also has no spawn-gate rule. `.claude/settings.json:80` and `:122` register Skill hooks instead, and `.claude/hooks/infrastructure/enforcement/normalize.ts:64` normalizes Skill invocations.

The replacement opens authority at `.claude/hooks/pretool/pretool-skill.ts:115`. Its post-hook recognizes async launch receipts before closing at `.claude/hooks/posttool/posttool-skill.ts:492`, while terminal returns close at line 507. Thus the exact unconditional launch-time close and finalized-Agent-admission trap should not be reimplemented or repaired.

Windows themselves survive. Their absolute one-hour limit at `.claude/hooks/infrastructure/hook-state-tracking.ts:19` can still terminate authority before a long-running worker finishes. Their async completion concerns belong with H10, not a second H04 leaf.

### H05 — declared-output-window-blocks-versioning

**Verdict: moot because surface gone.** The removed surface is the single-file handoff authority contract, not the entire window implementation.

`.claude/workflow/orchestrator/handoff-schema.md:227` explicitly removes `outputs.deliverable_path`, requires `deliverable_dir` except for log-only skills, and requires it for single-file outputs too. `.claude/hooks/pretool/declared-output-window.ts:22` grants an exact log plus a directory root. `.claude/hooks/infrastructure/hook-state-tracking.ts:74` matches descendants of that root, including sibling snapshots. The versioning mandate remains at `.claude/workflow/orchestrator/invoke-contract.md:171`.

Do not add a snapshot-key/prefix exception for an invalid handoff shape. Today's directory authority is broader than the old report wanted, but changing that deliberate current contract would be a new design decision, not fulfillment of this legacy fix.

### H06 — async-agent-declared-output-window

**Verdict: fixed, record only under the settled import boundary.** The response mapping survives at `.claude/hooks/infrastructure/hook-logger.ts:150`, reading `tool_response`. The Agent adapters were subsequently deleted in `bc1542c9c`.

The current Skill replacement checks `isAsync`/`async_launched` at `.claude/hooks/posttool/posttool-skill.ts:418` and keeps the window open at line 492. `.claude/hooks/tests/declared-output-window.test.ts:710` explicitly covers the async launch shape. These are current source/test assertions, not a fresh live Claude Code session trace. Its residual concern is already represented by independent report H10, so do not reopen H06.

### H07 — pending-log-path-mismatch

**Verdict: fixed, including the only residual authorized by the import boundary.** `.claude/hooks/infrastructure/paths.ts:84` now exports the shared `normalizeRepoRelative`. `.claude/hooks/infrastructure/hook-state-tracking.ts:306` uses it on both sides of pending-log comparison. `.claude/hooks/validation/validate-orchestrator-work.ts:41` imports the same helper and uses it at line 241. The private duplicated normalizers are gone. Git identifies `6bef3e172` as the shared-normalizer change.

The Read adapter clears the matching entry at `.claude/hooks/posttool/posttool-read.ts:80`, subject to actual frontmatter-read coverage. Do not interpret an intentionally partial log read as recurrence of the path mismatch. No leaf.

### H08 — orphaned-refactor-consumers

**Verdict: still live only for runtime rule-load integrity.** The named pending-qa/routing-lock rules, routing userprompt hook, routing validator/config directory and lightweight-QA helper are absent from main. No current hook importer of `getAllPendingQaTasks`, `getRoutingDecision`, or `reserveRoutingDecision` was found. The current typecheck passes.

However `.claude/hooks/infrastructure/enforcement/engine.ts:58` still discovers rule files dynamically, lines 67–72 silently omit modules failing the id/run filter, and lines 73–75 log load exceptions and continue. A missing rules directory returns an empty list at line 54. This behavior is used by the current Skill lane (`.claude/hooks/pretool/pretool-skill.ts:108`).

The report's “no release integrity gate” claim is outdated: `.claude/hooks/tests/engine.test.ts:24` compares loaded rules with expected priorities, and line 42 verifies expected IDs. `package.json:99` runs typecheck and selftest in hooks verification. Existing checks must be reused. The remaining decision is the authoritative runtime rule set and what a failed/malformed load does, not whether to restore removed QA/routing features.

### H09 — unscoped-library-load

**Verdict: not hooks for the remaining concern.** The hook injection rule and SubagentStart library hook were deleted in `bc1542c9c`. No current delivery fix should target `updatedInput.prompt`, Agent sidecars, or `handoff.subroutines`.

The replacement is skill-owned: `.claude/workflow/skill-shape-contract.md:79` specifies SKILL.md command injection, and `.claude/skills/dev-build-astro/SKILL.md:365` invokes the injector. `.claude/skills/_shared/scripts/inject-context.ts:143` selects a named route, then lines 161–172 load always-libraries plus libraries for the selected route's subroutines, or the full set if selection is empty. Handoff libraries/subroutines are explicitly removed at `.claude/workflow/orchestrator/handoff-schema.md:162`.

This is materially different from the report's legacy full sidecar, but not its proposed execution-time, per-subroutine-file loading contract. A residual scope/volume question exists in the skills loader. Its current byte cost and effect on a targeted run were not measured. Route that question separately only if the operator still wants that contract changed. Do not declare the whole report's intended loading model implemented merely because its hook was deleted.

### H10 — claude-code-async-agent-model

**Verdict: still live in part on the replacement Skill surface.** The Agent-specific spawn-admission and output parser are gone, but the current code explicitly supports async Skill receipts.

`.claude/hooks/posttool/posttool-skill.ts:492` records a pending log, leaves authority open and exits before gates/progression/HALT processing. Its notice at line 500 promises processing when the log is read. Yet `.claude/hooks/posttool/posttool-read.ts:80` only clears pending reads, then exits at line 90. The current hook registrations in `.claude/settings.json:122` have no separate completion hook. Window closure's only production caller is the terminal Skill-return path at `.claude/hooks/posttool/posttool-skill.ts:428`; otherwise authority expires by absolute TTL at `.claude/hooks/infrastructure/hook-state-tracking.ts:19`.

The missing-log deadlock is already addressed: `reconcilePendingLogReads` at `.claude/hooks/infrastructure/hook-state-tracking.ts:171` exempts missing in-flight logs and deletes missing dead entries, and `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts:35` uses it. Terminal no-log returns are handled at `.claude/hooks/posttool/posttool-skill.ts:511`.

Remaining scope: authoritative async completion and post-completion processing/window closure, including interrupted and longer-than-TTL runs. The gap is statically evidenced for the code's supported receipt branch. Whether deployed Skill invocations actually produce that branch and a later terminal return is not established by this audit. Resolve that runtime contract before specifying an implementation. Do not import historical Claude Code Agent behavior as proof of current Skill behavior.

### H11 — activate-workspace-ordering

**Verdict: still live, primary failure reproduced.** `.claude/skills/admin-activate-workspace/SKILL.md:81` creates runtime state before line 88 sets the root sentinel. `.claude/hooks/validation/validate-spec-path.ts:75` cannot produce an active-workspace pattern without a selection, and line 533 explicitly rejects the inactive target.

Read-only `decideSpecPath('.spec/workspaces/website/orchestrator/state.md', null)` returned blocked; the same path with workspace `website` returned allowed. Validate the package first, then establish the selected workspace before its runtime writes. Include first activation and switching from a different active workspace in the eventual acceptance check.

The init subreport also has a live instruction mismatch: `.claude/skills/admin-project-init/SKILL.md:58` asks for byte-identical copying, while `.claude/hooks/validation/classify-spec-bash-mutation.ts:944` rejects schema-bound cp/mv. Byte-identical content can be written through canonical Write, so this does not prove an impossible task. Decide whether to make the existing Read/Write procedure explicit or authorize a new narrowly scoped copy lane. This is independently checkable from activation ordering.

### H12 — browser-cdp-launch-policy

**Verdict: still live, mixed hooks and browser-core ownership.** Calling `classifyBrowserCommand('google-chrome-stable --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1')` returned `chrome-debug-launch`. `.claude/hooks/infrastructure/browser-policy.ts:56` has no CDP launch allowance, and lines 70–72 recognize Chrome-family debugging launches before the block at line 198. The reported consumer allowance is not on main.

The discovery half also remains: `.claude/browser-core/scripts/cdp-core.mjs:274` chooses the first existing candidate without checking liveness. However an explicit-port solution has since shipped: `.claude/browser-core/scripts/cdp-core.mjs:298` probes `/json/version`, and line 348 writes the runtime port file. `.claude/browser-core/scripts/browser-core.mjs:283` exposes `--port`. This removes the need to hand-write port files when the live port is known, but does not repair automatic stale-candidate selection.

Separate the policy decision about framework-controlled browser launches from the connector discovery contract. No live Chrome instance was touched, and the report's specific Chromium version/port-file behavior was not reverified.

### H13 — open-tab-steals-focus

**Verdict: fixed. Ownership is browser-core, not hooks.** `.claude/browser-core/scripts/browser-core.mjs:62` maps `open_tab` to the internal `open` operation. `.claude/browser-core/scripts/cdp-core.mjs:2293` now sends `Target.createTarget` with `background: true`. No `Page.bringToFront` call remains in either inspected control script. Git attributes introduction of `background: true` to `88ffd25fe`.

This establishes that the reported foreground-create implementation was corrected. Desktop focus behavior was not exercised in a real browser. The suggested foreground opt-in is not necessary to close this defect and should not become an extra feature by default.

## Material forks for the operator

- **Q1 — Async completion contract (H10, residual H04):** Does the supported Skill lane receive one terminal return after an async receipt, or must a separate observation complete the run? Obtain a current receipt/terminal trace or authoritative local harness contract before choosing the signal. If async receipts are supported, one completion path must own window closure and verification/progression/HALT effects. Merely clearing a pending-read entry is not that completion path. The absolute TTL also needs an explicit relationship to permitted run duration.
- **Q2 — Rule-set authority (H08):** Is the active set the explicit priority registry or all files in the directory? Recommend an explicit mandatory set that must load successfully, with loading failures propagated into the existing pretool blocking boundary. Decide how an unexpected file is treated. A discovered arbitrary file and a mandatory configured rule should not silently become the same contract by accident. Reuse the existing engine tests and blocking verify chain.
- **Q3 — Bootstrap writes (H11):** Recommend selecting the validated workspace before runtime scaffolding and expressing template copying through Read/Write. A schema-aware copy exception is a separate policy choice if byte-copy ergonomics are actually required. Account for a failure after sentinel selection and the next activation's ability to finish scaffolding.
- **Q4 — Browser setup (H12):** Should the framework admit a narrowly constrained loopback debug launch, or retain operator-managed launch as its intentional policy? The report favors the first. Decide command ownership, supported argument forms, and approval/profile handling before writing its policy tests. For attachment, independently choose automatic liveness-checked discovery or explicit `--port` as the documented contract. The existing explicit-port path is real shipped behavior, not a proposed fallback.
- **Q5 — Remaining library intent (H09):** Close the obsolete hook delivery mechanism and retain the current route-selected loader, or carry a separately scoped skills issue for loading only the always-set before local planning and reading other libraries when each subroutine runs? Recommend keeping this outside a hooks leaf. Measure a current narrow invocation before claiming the old byte figures still apply.

H01's importer-deletion choice and H06/H07's record-only treatment are already settled. H05's removed single-file contract is not a reason to reopen current directory authority implicitly. H03's crash repair needs no platform-policy debate, but its requested interpreter-policy relaxation does.

## Pitfalls

- **P1 — Deleted filenames are insufficient evidence.** Agent adapters disappeared, but windows, pending logs, and an explicit async receipt branch migrated to Skill. Conversely, surviving window helpers do not imply the old deliverable_path contract survives.
- **P2 — Plans are not main.** H01 remains reachable today. The open retirement leaf owns its removal; do not label it shipped or create a local DiffEntry replacement that the leaf will delete.
- **P3 — “Typecheck green” answers only compilation.** It does not establish project ownership. The program still includes 163 issues paths. Avoid adding Bun types or changing js-yaml based on errors that no longer reproduce.
- **P4 — Preserve parser evidence.** The crash needs a `.spec/` signal and an interacting command shape. A test with `.spec` alone or a single simple substitution can pass without exercising the failure. Fix source offsets/nesting, not a null-match early return that could silently skip a mutation.
- **P5 — Separate bug repair from policy changes.** Interpreter blocking, required output directories, browser launch restrictions, and route-directed context are current contracts. Imported historical recommendations do not automatically authorize changing all of them.
- **P6 — Avoid duplicate gates and false guarantees.** Engine load checks and blocking hook selftests already exist. Their existence does not make the runtime catch-and-continue safe, and count-only checks must not substitute for mandatory rule identity/integrity.
- **P7 — Do not import external runtime assumptions.** Async Agent reports do not prove async Skill completion semantics. Background-tab source behavior does not prove the current window manager never steals focus. This audit deliberately used source and pure calls without touching a user's browser.
- **P8 — Preserve imported record boundaries.** The browser launch source heading is embedded in the activation anchor at `INTAKE.md:883`, with an activation fragment left after the tab report. All thirteen reports were considered by provenance/content, not only headings matched at line starts. Repairing intake formatting is outside this task.

## Proposed issues and leaves

These are proposals, not new repository artifacts or dispatch authorization. Separate issues can proceed independently. Shared files alone do not justify dependency edges.

| Group | Proposed issue and leaves | Reports and readiness |
|---|---|---|
| G1 | Existing `legacy-scripts-retirement/retire-issue-scripts` | H01 belongs here. After its merge, confirm the hooks program no longer includes issues code. No new typecheck/toolchain leaf. H02 is fixed. |
| G2 | `hooks-shell-command-scan` → `preserve-substitution-boundaries` | H03 crash only. Ready for a bounded implementation contract from the concrete reproduction. Verify nested substitutions, outer separators, ordinary shell pipelines, and preserved `.spec` write blocks. Any interpreter-policy change is separately decided. |
| G3 | `workspace-bootstrap-write-order` → `activate-before-scaffold`; optionally `template-write-procedure` | H11. Activation ordering and init copying are independent outcomes and can be separate leaves in the same issue. The second leaf depends on Q3's chosen procedure, not on the first leaf's code. |
| G4 | `hook-rule-load-integrity` → `mandatory-rule-loading` | H08 residual only. Settle Q2, then implement one coherent runtime-load contract plus meaningful failure coverage. Do not restore routing/QA or add a duplicate verify script. |
| G5 | `skill-async-completion` → `completion-lifecycle` | H10 plus the surviving lifetime concern from H04. Hold the design until Q1's current runtime contract is grounded. Window closure and terminal effects should share one authoritative completion transition, so they are one leaf unless the chosen mechanism proves an actual separable outcome. Missing-log cleanup is already present. H06/H07 are record references, not implementation work. |
| G6 | `browser-cdp-setup` → `loopback-launch-policy`; optionally `live-candidate-discovery` | H12. Settle Q4. One hook-policy leaf and one connector leaf, each independently checkable and neither blocked by the other. The discovery leaf exists only if automatic stale-file recovery is selected instead of the shipped explicit-port contract. H13 is fixed and gets no focus feature leaf. |
| G7 | Optional separate skills chart, then `skill-execution-context-loading` → leaves only after current measurement and Q5 | H09's remaining loading objective. No hook injection rewrite. No preassigned migration of the whole skill catalog without a settled current contract and measured target. |

Suggested dispatch order by readiness: G2 and the selected narrow G3 repair can advance while G1 proceeds in its existing lane. G4, G5 and G6 await their named decisions. G7 is outside hooks and awaits an explicit carry. There is no required dependency among G2–G6 merely because several inspect hook files.

## Verification and limits

The installed hooks compiler completed successfully and its resolved file list demonstrated H01. Pure classifier calls reproduced H03 and H12, and a pure path-policy call reproduced H11 with/without the active workspace. Git tree/history checks confirmed the deleted Agent surfaces, shared-normalizer change and background-tab code. Existing tests were inspected where cited, not claimed as executed. No full hook runner, framework verification, dependency install, real browser operation, repository refresh or repository write was performed.

Current disposition: six reports retain live mechanisms (H01, H03, H08, H10, H11, H12), four are fixed records (H02, H06, H07, H13), two are moot in their reported form (H04, H05), and one has only a non-hook residual (H09). H01 is already owned by an open leaf. The actionable new map is therefore much smaller than thirteen legacy fixes.

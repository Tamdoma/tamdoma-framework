# Slot B territory map

Read-only inspection, 2026-09-18. HEAD `16184d20a3270e274885073d013a48637d844a19`, clean worktree. Read intake fully, both locks, relevant code/tests/docs and learnings/LESSONS.md. No repo edits, installation, browser interaction or live Skill dispatch performed. References below are repo-relative unless absolute. This is independent of A's map.

## 1. Reports, verified causes and smallest complete fixes

### F1 · #13: three distinct mechanisms, not just an old installation

**Endpoint identity is still wrong at HEAD.** `.claude/browser-core/scripts/cdp-core.mjs:326-353` probes `/json/version`, discards its body at :347, then returns the UUID from the port file at :348. A live port with a stale UUID therefore still fails. `applyPortOverride` at :364-391 already obtains the live `webSocketDebuggerUrl`. Installed `/home/ivan/.claude/skills/browser-core/scripts/cdp-core.mjs:271-284` is older: first existing file wins, without any probe. The reported exact stale UUID's origin is not established by source inspection.

Systemic: daemon startup and direct operations share `getWsUrl` at :1899, :2460, :2473. Discovery tests actually preserve the wrong behavior: `tests/unit/discovery.test.mjs:58-60` supplies one live URL but :116-120 expects the different port-file UUID. `tests/unit/port-override.test.mjs:75,100,132` also expects file identity.

Elegant fix: resolve a port candidate once through `/json/version`, validate its live WebSocket identity, and use that result everywhere. Share the resolver with explicit `--port`. Add the live-port/stale-UUID case, malformed version response, dead-first/live-second discovery and host override tests. This removes stale-file identity dependence instead of adding cache deletion recipes. Keep any connection-race retry bounded and separate from discovery selection.

**Installed payload drift is real.** HEAD adapter has `launch` at `.claude/browser-core/scripts/browser-core.mjs:56`; installed adapter search finds none. Connector :25 requires separate global installation and :30 documents launch. `scripts/install.mjs:59-62,85-89` copies payloads to both harness roots. `scripts/verify-install.mjs:49-88` checks presence and generic self-check strings, not compatibility with the connector's operations. A green existing install verification can therefore coexist with this report.

Elegant fix: make the existing install/verification boundary check the capabilities required by the shipped connector and update the global payload from the authoritative checkout. Do not build a second launcher or assume a source merge updates global installations. A consumer's newer connector and an older global install must produce an actionable compatibility failure.

**Browser policy examines text, not execution identity.** `.claude/hooks/infrastructure/browser-policy.ts:58` allows a whole literal adapter command; :63, :204-214 scans raw text for violations. `infrastructure/enforcement/rules/browser-path-policy.ts:11-16` passes the entire Bash command. Heredoc prose can match; variables can hide identity. A plain `node ~/.../browser-core/scripts/browser-core.mjs list_tabs` should match the allow rule at HEAD, so the reported tilde-only distinction needs its exact command and installed hook revision before calling that detail reproduced.

Systemic siblings: inline engine imports (:69), MCP registration text (:74), static raw invocation scanning (:86,253-265). Runtime prose/execution separation should cover the classifier, not only one regex. Static instruction lint has a different purpose and must retain intentional instruction checks. Personal MCP WARN is deliberate policy, not an implementation accident: `.claude/docs/browser-default.md:66-69,119-128` and `browser-policy.ts:234-237`.

Elegant fix: classify executable shell command nodes/arguments, exclude quoted data and heredoc bodies, and resolve supported literal adapter paths consistently. Do not execute arbitrary shell to discover identities or claim arbitrary variable/program resolution. Make the supported enforcement boundary explicit. Preserve the connector as one browser implementation.

Research: **operator** · intake #13. **better-than-training** · inspected code/tests above. **practitioner** · Will Harris, Chrome's first-party remote-debugging change announcement, [Chrome developer blog](https://developer.chrome.com/blog/remote-debugging-port), read 2026-09-18. Chrome 136+ disallows the debug switches against the default data directory. This contradicts promising automatic launch against every existing personal profile.

### F2 · #14: confirmed single-root contract violation

`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:28-34` declares only project outputs but :184-200 writes workspace `forms.yaml`. `.claude/hooks/validation/validate-handoff-schema.ts:297-316` requires one deliverable directory to cover resolved non-context outputs. `pretool/declared-output-window.ts:22-27` opens only that directory plus the exact log. The contract intentionally forbids authority from arbitrary path inputs (`.claude/workflow/orchestrator/handoff-schema.md:227-238`). Neither swapping the root nor merely adding the missing forms declaration solves the two-root route.

Elegant fix: the reported forms-declaration route split, with explicit collection/dispatch before form validation, keeping one writer and current merge semantics. Include the returned `form_entries` contract and a real consumer call path. The proposed three-file patch is not automatically a complete workflow fix: local-business blueprint :158-167 proceeds straight from page finalization to render verification. The new route must actually be invoked with its own handoff, log and forms root.

Systemic reach: the same finalize route is used in `.claude/workspaces/website/blueprints/{local-business-website:158,national-brand-website:154,ecommerce-website:154}.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:117`, and global blueprint `_template.md:98`. These are instances of the same affected route, not proof of unrelated dual-root writers. Additional declaration drift in this very subroutine: :150-156 modifies archetype pages and :204 writes `src/utils/section-content.ts`, neither listed at :28-34. Both remain inside the project root, so they are not the same denial mechanism, but the output contract is incomplete.

Formspark is correctly return-only (`.claude/skills/_shared/subroutines/forms/formspark.md:67-89`). Preserve empty input = no write and merge-by-(action,source). Update the actual single-writer references in `forms-config.md:79-82` and page-assembly :131. Put required inputs on the routed subroutine: effective manifests replace the skill manifest at `validate-handoff-schema.ts:1178-1196`. Do not copy a skill-level `when: subroutines` variant without proving that it is reachable.

Research: **operator** · intake #14 and its consumer verification, not independently rerun. **better-than-training** · inspected code and contracts above. No broader schema change is justified by the one verified dual-root route.

### F3 · #15: lifecycle assumption conflicts with documented current runtime

`pretool-skill.ts:115-118` opens authority; `posttool-skill.ts:489` closes it before inspecting completion. :493-498 treats an absent log as a killed worker. :508-513 owns gates/progression. `.claude/settings.json:120-141` has no subsequent completion handler. `posttool-read.ts:80-88` only clears a pending read. Leaving a window open alone would not restore the missing completion work.

**New decisive external evidence:** [Claude Code skills docs, Run skills in a subagent](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent), read 2026-09-18, explicitly says background fork execution is the default from v2.1.218 and `background: false` waits for the result. Non-interactive `-p` also waits. This explains why a terminal-only harness test can pass while interactive dispatch fails. The reported installed 2.1.276 is newer than that boundary, although this pass did not capture its actual hook payloads.

Systemic: 71 `context: fork` manifests. `arch-create-ia/SKILL.md:14` and `dev-build-astro/SKILL.md:335` omit an explicit foreground setting. Ten skills explicitly request background at line 6: write-batch, test-schema-batch, test-meta-tag-batch, test-check-batch, dev-extract-batch, dev-assemble-batch, arch-template-build-batch, design-variant-batch, design-shape-extraction-batch, design-compose-batch. Template `_template/SKILL.md:34` perpetuates unspecified fork scheduling.

Fewest moving parts: explicitly foreground the canonical Skill lane, retaining isolated fork contexts and terminal processing. But this has a material cost: existing batch concurrency is intentional (`dev-assemble-batch/SKILL.md:6`, local-business blueprint :153, invoke-contract.md:84,120,155-158). Do not silently change ten explicit background requests or leave them as unhandled exceptions. If concurrency must remain, reopen the lock and build one complete run lifecycle with proven launch-to-completion identity, completion processing exactly once, and expiry/cancellation cleanup. No wording-based “running in the background” detector or TTL-only pseudo-completion.

Research: **operator** · #15, terminal lock and prior B rebuttal. **better-than-training** · inspected hook code and Anthropic primary documentation. The runtime failure is strongly supported but not independently reproduced here.

## 2. Material operator forks

### Q1 · Must canonical Skill dispatch retain background batch concurrency, or may all framework handoff skills wait for completion?

- **A (recommended for minimum mechanism):** Explicit `background: false` across the canonical handoff lane and its authoring surfaces, including the ten explicit background workers, with the corresponding parallel policy revised. Keeps the terminal lock, eliminates the premature-return mismatch, trades away concurrent Skill dispatch.
- **B:** Preserve background workers and reopen the 2026-09-13 lock. Implement correlated launch/completion processing for the complete lifecycle. More moving parts, but retains existing parallel behavior.

Research: **operator** · existing terminal lock and #15. **better-than-training** · F3 and current Anthropic skills docs. The docs change this from “guess an async receipt” to an explicit scheduling choice. Pitfall: A is not a harmless metadata repair for batch workers. B is not just “delete closeWindow”.

### Q2 · When no attachable browser exists, should browser-core launch its persistent dedicated profile automatically or require explicit launch?

- **A (recommended):** Attach to an available CDP browser, otherwise automatically launch/reuse browser-core's dedicated profile. Matches the desired unattended workflow within supported Chrome behavior.
- **B:** Keep explicit launch and return the exact missing-CDP prerequisite. Simpler operation contract, but operator intervention remains.

Research: **operator** · #13 requests automatic launch with an existing profile. **practitioner** · Will Harris/Chrome blog above. **better-than-training** · `cdp-core.mjs:430-435,471-481` already uses a persistent dedicated profile. Recommendation contradicts the report if “existing profile” means the personal default profile: Chrome's restriction prevents promising that launch behavior. Pitfall: an already-open browser without CDP is not attachable through this adapter. Do not kill/restart it to satisfy discovery.

### Q3 · Does “browser-core only” remove the existing explicit personal-browser exception?

- **A (recommended):** Retain the documented operator-directed exception and repair command/data classification. Framework automation still uses the connector.
- **B:** Remove the exception and block the observed personal MCP identity and personal browser skills too. Changes policy, not just its implementation.

Research: **operator** · #13's exclusivity request. **better-than-training** · `.claude/docs/browser-default.md:66-69,119-133`, classifier :220-237 and tests/browser-policy.test.ts:89-92. Pitfall: Bash text cannot prove whether an allowed adapter command came from reading the connector, or resolve all variable-built shell programs. Do not sell a bounded classifier as complete execution enforcement.

### Q4 · Should forms declarations become a separately dispatched single-root operation or should handoffs gain multiple output roots?

- **A (recommended):** Split the forms writer and wire it into affected callers before validation. Preserves current authority and the single writer with the smallest contract change.
- **B:** Add explicit multiple-root handoff authority and migrate parity, ownership, hooks, schemas and consumers together. Broader change requiring more evidence of unsplittable routes.

Research: **operator** · #14's working consumer split. **better-than-training** · F2, effective input resolution and handoff schema. Pitfall: a route available in a catalog but never dispatched does not fix the build. A broad repository root is not an acceptable shortcut.

## 3. Practitioner pitfalls and the previous rebuttal

- **R1 · The lock still binds.** `issues/chart/hooks-reports-import/forks/skill-async-completion.md` and closed leaf `terminal-skill-return/design.md` explicitly foreclose an async completion path. Q1-A preserves that decision by controlling scheduling. Q1-B requires an explicit superseding decision before implementation. The prior B rebuttal was right: absence of a Skill background argument or observed receipt did not establish terminal behavior. Current primary docs now contradict A's historical universal claim. This does not prove the deleted Agent-shaped receipt fixture was the correct Skill protocol.
- **R2 · Test the actual scheduling mode.** `declared-output-window.test.ts:710-729` asserts an invented async receipt closes the window. That proves the implementation's assumption, not Claude's behavior. Validate selected scheduling with an interactive supported version and captured hook event order. A `claude -p` probe cannot establish interactive foreground/background behavior. No such experiment ran in this read-only map.
- **R3 · Completion ownership exceeds write permission.** An async design must correlate run identity, not skill name or just handoff path, handle reused handoffs and concurrent runs, and execute gates/progression once. [Anthropic hooks reference](https://code.claude.com/docs/en/hooks#subagentstop) supplies agent identity at SubagentStop, not an automatic handoff mapping. It also warns that newer SubagentHandback reports need not equal last_assistant_message. Inspect actual receipts before designing correlation.
- **R4 · TTL is not liveness.** `hook-state-tracking.ts:20,24-34,71-88` expires authority 60 minutes after dispatch, without write renewal. Long foreground runs can still fail. Retaining a background window until TTL permits writes after a completed run and loses completion processing. Q1's final contract must explicitly settle permitted run duration or completion-bound lifetime.
- **R5 · Do not invent an owner in diagnostics.** `validate-orchestrator-work.ts:248-255` has only path/type and “none-matched”. Multiple handoffs can share a root. Report known handoff/route evidence and absence/expiry accurately, or list candidates. Do not claim the blocked path identifies one owning route.
- **R6 · Keep prior intake separate.** The 2026-09-15 argument-kind lock is fixer-owned (`issues/chart/skill-lane-argument-kind/forks/argument-kind-contract.md:18-20`). No new leaf for #6/#10/#11, no file-existence inference or `|| true`. Coordinate any same-file edits. Its unresolved injection defect can preempt a live Skill acceptance run, but does not explain this independent return-window defect.
- **R7 · Installation is a separate completion boundary.** Existing install verification does not prove current feature support. Reinstalling alone also does not cure HEAD's discarded live UUID. Verify endpoint behavior and installed capabilities separately, without touching personal browser state in a unit test.

Research for R1-R7: **operator** locks/reports, **better-than-training** inspected source/tests plus primary docs cited. No model-knowledge-only factual claims. External searches used `site.code.claude.com docs hooks SubagentStop context fork skills background` and `site:developer.chrome.com remote debugging port Chrome 136 default profile`, then primary sources directly. No independent named Claude practitioner evidence stronger than its current product documentation was found in that search. Chrome's named first-party practitioner supplies the profile constraint.

## 4. Proposed grouping, destination and dependency

All upstream code destinations: `/home/ivan/Work/infra/tamdoma/framework`. Runtime installations/consumer upgrades are rollout verification targets, not silent additional repo destinations.

- **I1 · Browser operation reliability (#13).** Independent leaves: **L1** live endpoint identity plus discovery regression coverage; **L2** installation/connector capability compatibility using the existing installer/verifier; **L3** attach-or-launch behavior after Q2. L3 depends on L1's usable-endpoint definition. L2 can proceed independently, but final rollout verification uses the completed payload. Do not reimplement launch, which already exists at HEAD.
- **I2 · Browser policy command classification (#13).** **L4** command/data distinction and canonical adapter path handling across runtime classifier families, with policy/docs/tests matching Q3. Independent of I1 source work. One leaf owns the related classifier family changes, avoiding competing regex patches.
- **I3 · Forms single-writer authority (#14).** **L5** chosen output contract plus complete producer→finalize→forms dispatch→validation path, affected blueprint callers and authoring template. Keep route creation and its callers together so the leaf is independently usable. No dependency on I1/I2 for code work. Full interactive acceptance also needs I4 and any preempting argument-kind fix.
- **I4 · Skill scheduling/completion contract (#15).** **L6** implement Q1 across affected manifests, template, lifecycle docs and appropriate hooks/tests. If Q1-B, first settle measured receipt/correlation shape before leaf handoff. This is one lifecycle outcome, not parallel “keep window open” and “run gates later” leaves.
- **I5 · Declared-output denial explanation (#14 secondary).** **L7** report known handoff/window context without guessing ownership. Independent if it uses current state. If Q1-B changes state shape, depend on L6's settled shape rather than causing an artificial dependency among the actual fixes.

Do not order independent issues because files overlap. The foreground/background choice is the largest unresolved contract: source inspection found ten intentional background workers, so a complete #15 fix requires that explicit operator decision.

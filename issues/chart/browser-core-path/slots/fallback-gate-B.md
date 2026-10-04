This round defines “blepsis strongly preferred” while keeping Claude-in-Chrome available, and makes the missing-blepsis stopping choice concrete. The operator's correction preserves native Chrome rather than removing it. Framework evidence is HEAD `14cd7b66785a20b544edcb165ea3a39759c2f8e1`, inspected 2026-10-03. Paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`, except explicitly named external paths. Questions 1–4 cover Q-a through Q-c, question 5 covers Q-d, question 6 covers Q-e, and question 7 covers Q-f. Question 8 covers fallback readiness and operation support that the proposed list omitted.

### 1 · When blepsis is installed, should an explicit operator request still allow Claude-in-Chrome?

The standing framework rule reserves personal-tab tools for explicit operator requests and routes routine work through the dedicated profile. Today the native MCP path only warns, so the hook does not establish that the operator requested it. The correction says keep Claude-in-Chrome and strongly prefer blepsis, without choosing a new hard ban.

Research: operator · `issues/chart/browser-core-path/slots/framework-link-final-shape-2.md:4-5`, read 2026-10-03 · Claude-in-Chrome stays and blepsis is strongly preferred · recommends preserving the explicit-request exception while changing the default. Better-than-training · `.claude/docs/browser-default.md:67-70,120-124`, `.claude/hooks/infrastructure/browser-policy.ts:106-107,689-692`, `.claude/hooks/pretool/pretool-web-surface.ts:37-44`, read 2026-10-03 · current native calls receive a warning, not a request-verification gate · distinguishes instructions from runtime enforcement.

- **1a (recommended)** Make blepsis the default for all agent-initiated framework browser work. Keep native Chrome for explicit operator requests and redirect other native calls toward blepsis with a strong warning. This preserves the existing personal-tab exception and the operator's correction without imposing a new approval gate when blepsis works.
- **1b** Require a stopping operator choice before native Chrome even when blepsis is installed. This enforces preference more strongly but adds a new checkpoint for requests the operator has already made.

Pitfalls: 1a is a preference rule, not proof that every native call was explicitly requested. If the operator needs enforcement rather than guidance, choose 1b and apply the approval mechanism below to installed-tool cases too. Neither choice changes which personal profile blepsis may access. That remains profile-rules.

### 2 · Where should missing blepsis first trigger the stopping choice?

Framework instructions and subprocess callers will run `blepsis`, so waiting until a native MCP call is attempted misses the first failure. The existing Bash and native matchers are separate. Presence should mean that the command resolves on the actual caller's PATH, not that a clone or skill folder exists.

Research: operator · `issues/chart/browser-core-path/slots/framework-link-final-shape-2.md:4,12,18`, read 2026-10-03 · the absent-tool condition must stop for installation or native use · requires a trigger before browser work proceeds. Better-than-training · `.claude/settings.json:122-137`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md:20-23,93-107`, `.claude/skills/_shared/libraries/page-measure.mjs:255-271`, `/home/ivan/Work/infra/blepsis/scripts/install.mjs:223-226`, read 2026-10-03 · Bash, native tools and executable callers have different entry surfaces, and installation does not repair PATH · recommends a scoped absence check and shared instructions.

- **2a (recommended)** Check command resolution before classified framework blepsis calls and before native calls that need the absent-tool exception. Have the connector explain the same stopping choice, and have executable callers report missing blepsis without silently switching engines. This catches both the intended path and a premature native call.
- **2b** Let `blepsis` fail, then rely on connector instructions to ask the operator. This changes less runtime code, but direct callers and native attempts can miss the stopping point.

Pitfalls: An executable that resolves but fails is broken or unavailable for that operation, not automatically “not installed.” A nested shell can change PATH, so hook resolution must not claim to predict arbitrary shell programs. Keep shell indirection limits in their own fork. Do not treat any exit 127 from an operation as proof that blepsis itself is absent.

### 3 · Should the stopping choice use a blocked call and an explicit user reply, or the harness permission prompt?

The current web-surface hook emits warning context or blocks a call. It does not collect installation decisions. A two-choice prompt must offer installation and native continuation, and absence of a response must leave browser work stopped.

Research: better-than-training · [Claude Code hook decision control](https://code.claude.com/docs/en/hooks#pretooluse-decision-control), read 2026-10-03 · `ask` requests confirmation, `deny` prevents execution, and noninteractive calls can be denied when no one can answer · distinguishes a permission prompt from a workflow choice. [Claude Code permissions](https://code.claude.com/docs/en/permissions), read 2026-10-03 · bypass mode skips permission prompts · leaves the interaction with hook-requested prompts requiring proof on the actual seat. Local evidence: `/home/ivan/Work/infra/akrogon/config.yaml:12`, `.claude/hooks/infrastructure/hook-logger.ts:254-256`, `.claude/hooks/userprompt/userprompt-controls.ts:102-132`, read 2026-10-03 · seats use bypass permissions, and the framework already resolves pending checkpoints from user input · recommends that existing pattern.

- **3a (recommended)** Block browser execution, create a pending choice, and have the agent stop and present “install blepsis” or “continue with Claude-in-Chrome.” Accept continuation only from the operator's actual reply through the user-input boundary. This supports the requested two-choice interaction without assuming bypass mode displays a permission prompt.
- **3b** Use native `PreToolUse` `permissionDecision: ask` for each proposed native call, with installation named in the prompt reason. This avoids a custom approval record, but a permission confirmation is not a full installation workflow and must be proven under the actual launch mode before handoff.

Pitfalls: A deny result stops that tool call, not necessarily the agent's turn. Instructions must explicitly require waiting, and the pending gate must reject browser retries until answered. `AskUserQuestion` can present the question, but its tool result is not a `UserPromptSubmit` event. Choose and prove one actual response boundary rather than claiming both are interchangeable. Do not wait for human input inside the eight-second hook process (`.claude/settings.json:127,137`).

### 4 · How long should permission to continue with native Chrome last?

Native browser work usually takes several calls. A per-call question is disruptive, while a permanent exception weakens the preference. A successful native tool call is not evidence that the operator answered the pending choice.

Research: better-than-training · [Claude Code hook input and subagent behavior](https://code.claude.com/docs/en/hooks), read 2026-10-03 · events carry session identity and configured hooks also run in subagents · provides scope boundaries. `.claude/hooks/pretool/pretool-web-surface.ts:32-35`, `.claude/hooks/userprompt/userprompt-controls.ts:108-132`, `.claude/settings.json:142-149`, read 2026-10-03 · session and agent IDs are available, user-input handling resolves a gate, and existing PostToolUse registration does not establish a native-browser grant · favors a user-sourced limited record.

- **4a (recommended)** Record explicit continuation for the current browser workflow in the current session. Apply it to the agent or agents named by that approval, end it when the workflow finishes or the operator revokes it, and return to blepsis once the command becomes available. This avoids repeated questions while limiting the exception to the work accepted.
- **4b** Approve each native call separately. This needs less grant lifecycle state but interrupts navigation, inspection and screenshots repeatedly.
- **4c** Approve native Chrome for the entire session, including all subagents. This is simpler than workflow scope but grants more work than the operator may intend.

Pitfalls: Never create a grant from PostToolUse success or agent-written text alone. State needs the actual user answer and the pending scope. Parallel subagents must not borrow a parent's exception unless included. An resumed session must not silently widen an unfinished workflow's approval, and approval of native browser use does not override existing worker restrictions.

### 5 · What should Codex, Pi or an unattended seat do when blepsis is absent?

Claude-in-Chrome is a Claude integration with its own setup. Codex and Pi can expose other tools, so “no Claude-in-Chrome” does not prove “no browser capability.” It does mean this particular native fallback cannot be assumed available or equivalent.

Research: better-than-training · [Claude Code Chrome prerequisites](https://code.claude.com/docs/en/chrome#prerequisites), [Codex MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), [Pi extension documentation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md), read 2026-10-03 · Claude's Chrome integration needs its extension and account setup, Codex supports configured third-party tools, and Pi supports tool extensions and MCP; Pi print and JSON modes have no UI · makes fallback a verified capability rather than a harness-name assumption.

- **5a (recommended)** If that seat lacks the approved native integration or cannot obtain a human answer, stop browser work and name `blepsis install`. Return the blocker to the attending operator or parent agent. This honors the stopping requirement without adding another browser connector.
- **5b** Add equivalent browser fallbacks and approval adapters for Codex and Pi now. This extends the scope into integrations that are not established by the operator's answer or the inspected framework.

Pitfalls: Do not claim `.claude/settings.json` governs Codex or Pi. Their instructions can require stopping, but a hard runtime gate needs their own integration. Neither silence nor headless execution is consent. Current upstream Pi APIs are documentation evidence, not proof that the operator's installed Pi version exposes the same APIs.

### 6 · Does the removal sweep preserve intentional rejection fixtures and historical records?

The operator asked to remove all browser-core leftovers, then corrected only the Claude-in-Chrome removal. Obsolete-path rejection fixtures and closed issues retain those literal names for a different purpose from active instructions. This boundary was not answered by the correction.

Research: operator · `issues/chart/browser-core-path/slots/framework-link-final-shape-2.md:4-5,11,21`, read 2026-10-03 · the all-leftovers request remains, with the boundary open · requires an explicit choice. Better-than-training · `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json:4-13,266-275`, `.claude/docs/browser-default.md:141-145`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:237-244`, read 2026-10-03 · fixtures encode old paths, the scanner excludes fixtures, and the updater protects issue records · distinguishes active content from evidence.

- **6a (recommended)** Remove browser-core from shipped runtime, active instructions, current docs, schemas, filenames and package scripts. Preserve obsolete-path rejection tests and historical issue records with their original names. This keeps evidence and rejection coverage without directing agents toward the old tool.
- **6b** Remove the literal name from every tracked file and path, including fixtures and history. This satisfies a literal zero-match sweep but discards historical evidence and requires a different way to test legacy-path rejection.

Pitfalls: Do not use a fixed match count as acceptance. Review schema IDs, fixture filenames and executable error names as active contracts too. Existing allowed browser-core fixtures must change or disappear. Keeping rejection evidence does not preserve an old positive allowance.

### 7 · Should the separate chrome-cdp skill remain an exception?

The correction names Claude-in-Chrome, not every personal browser tool. The framework currently allows chrome-cdp as a skill, but it has no proven native MCP matcher. Treating it as the same fallback would add an engine path the operator has not selected.

Research: operator · `issues/chart/browser-core-path/slots/framework-link-final-shape-2.md:5,22`, read 2026-10-03 · native Claude Chrome is preserved and chrome-cdp remains an explicit open choice · avoids inferring a broader exception. Better-than-training · `.claude/hooks/infrastructure/browser-policy.ts:106,683-686`, `.claude/docs/browser-default.md:67-70,134-137`, read 2026-10-03 · chrome-cdp is currently a personal-tab skill allowance without a concrete MCP gate · identifies the additional bypass if retained.

- **7a (recommended)** Remove chrome-cdp's framework allowance and current instructions, while leaving the user's installed skill untouched. Keep the selected native exception specifically Claude-in-Chrome. This avoids a second framework fallback and keeps blepsis the shared CLI path.
- **7b** Retain chrome-cdp only for explicit operator-directed personal-tab work. This preserves the standing exception but needs its own clear limits and must not count as the missing-blepsis fallback.
- **7c** Give chrome-cdp the same fallback approval as Claude-in-Chrome. This widens the accepted tool set and requires evidence for its distinct calling surface.

Pitfalls: A framework policy change cannot uninstall a user skill. A permitted skill name does not verify who requested its browser operations. Do not invent an MCP matcher for a server identity that has not been observed.

### 8 · What happens when the operator chooses native Chrome but it cannot perform the required work?

The native integration may not be connected, and its operations are not the blepsis command contract. A workflow that spawns `blepsis render_pdf` cannot automatically turn that subprocess into a native MCP call. Permission to use native Chrome must not become a false claim that verification completed.

Research: better-than-training · [Claude Code Chrome setup and connection](https://code.claude.com/docs/en/chrome), read 2026-10-03 · `/chrome` reports connection status and integration requires setup · makes native readiness a separate requirement. `.claude/skills/_shared/libraries/page-measure.mjs:255-271`, `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:705-716`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md:20-33`, read 2026-10-03 · framework consumers depend on specific subprocess operations and outputs · prevents assuming an interchangeable engine.

- **8a (recommended)** Permit native fallback only for browser work the agent can actually perform through the connected native tools while preserving the workflow's required evidence. Stop with a specific missing prerequisite or unsupported operation otherwise. Keep automated subprocess workflows blocked until blepsis is installed. This avoids adding a translation layer or weakening validation.
- **8b** Build native implementations for every framework browser consumer in this change. This makes fallback broader but adds a second operation implementation and substantial work outside the current link change.

Pitfalls: Native continuation permits a tool choice, not reduced acceptance criteria. Installation and native connection setup are separate steps. Resume from the uncompleted operation after installation, not from a success marker. Keep dedicated-profile permissions and personal-profile changes in profile-rules.

Reply `1a 2a 3a 4a 5a 6a 7a 8a`, or a numbered free-text answer.

Challenge check

The main tradeoff is enforcement strength. Question 1a preserves a warning-based preference when blepsis exists. It does not guarantee that the model follows that preference. Questions 2–4 propose a hard missing-tool boundary using a user-sourced gate, which requires an actual tested response path before handoff. Question 4a also needs a concrete framework workflow identity and completion signal. If that cannot be tied to existing lifecycle state, 4b or 4c is the more implementable scope rather than inventing unreliable completion detection.

Claude's docs specify hook decisions but do not settle hook `ask` under the actual bypass-permissions seats. Search `site:code.claude.com/docs "ask" "bypass" hooks` supplied no stronger combined guarantee. Probe the chosen mechanism on the real harness and launch flags before claiming it is a stopping prompt. A denied tool call alone cannot guarantee the model ends its turn. Hooks can time out; the current native hook has an eight-second budget, so human input must happen outside it. No runtime proof was performed in this read-only research pass.

All recommendations use operator material or inspected primary code/docs, not model-knowledge-only claims. External research is restricted to harness contracts, so practitioner experience cannot establish the missing API guarantee. No slot A fallback round was read and no peer agreement is claimed. The existing variant-worker restriction must still take priority over a fallback grant (`.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts:55-81`). Current availability of blepsis on this machine does not prove another consumer has installed it or that native fallback is connected.

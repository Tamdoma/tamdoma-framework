# Territory map, slot B: business-write-grant

The first fork is compatibility with documented producers. The report requires default denial for every phase and permits an operator grant only during info-gathering (`INTAKE.md:38`). Several existing workflows deliberately write generated artifacts beneath that same business root after info-gathering. A grant mechanism alone does not resolve that conflict.

Research: operator + better-than-training · named intake, targeted hook, blueprint and producer code, read 2026-10-01; [Anthropic's hooks reference](https://code.claude.com/docs/en/hooks#userpromptsubmit) for the runtime event boundary. No other slot file was read. No repository-wide audit or real business-data write was run.

## F1 · Today's permissions depend on tool and phase

Business data is global across workspaces, not workspace-local (`.claude/hooks/infrastructure/paths.ts:48-60`). The validator compares the normalized business root and descendants, then resolves the current selected workspace's actor (`.claude/hooks/validation/validate-orchestrator-work.ts:115-127`).

| Surface | Current business-write decision |
| --- | --- |
| Write or Edit, resolved user actor | Denied for the whole business root, including `from-client`, structured facts, strategy, manifests and media. No per-skill or declared-output grant overrides this decision. |
| Write or Edit, resolved system/skill actor | Allowed by the business rule. Other path/schema validation can still refuse the operation. |
| Write or Edit, unavailable actor or resolved null actor | Allowed by the business rule. This includes missing/non-blueprint context and unresolved current phase. |
| Write or Edit, invalid extension selection | Denied as `extension-selection-invalid`. |
| Bash | Uses a separate spec-mutation classifier, not the business actor rule. Recognized writes can be allowed in every phase. Opaque interpreters mentioning `.spec/` can be refused for a different reason. |

Evidence: `.claude/hooks/validation/validate-orchestrator-work.ts:120-168,304-318`; `.claude/hooks/infrastructure/phase-actor.ts:741-756`. Write/Edit registration is `.claude/settings.json:76-92`. Although `validateOrchestratorWork('Edit', ...)` alone returns allowed (`validate-orchestrator-work.ts:330-335`), the actual Edit adapter correctly passes through `preWriteValidation`, which calls the validator as Write (`.claude/hooks/index.ts:147,253-267`). Do not misdiagnose a production Edit bypass from the standalone function signature.

Bash registration is `.claude/settings.json:116-122`; its adapter invokes the classifier at `.claude/hooks/pretool/pretool-bash-astro-init.ts:160-165`. Business is absent from its guarded output-path families (`.claude/hooks/validation/classify-spec-bash-mutation.ts:804-811`), while business descendants are valid spec paths (`.claude/hooks/validation/validate-spec-path.ts:354-355,610-628`). Recognized mutation targets receive path/schema checks rather than actor checks (`classify-spec-bash-mutation.ts:1026-1064`).

Measured classification only: importing the actual classifier and supplying workspace `website`, cwd at this repository, returned `allowed: true` for `echo test > .spec/shared/business/business/info.md` and `cp /tmp/example.jpg .spec/shared/business/media/photos/example.jpg`. These strings were classified, never executed. This proves the classifier decisions, not complete Bash adapter admission or filesystem effects.

The root sentinel currently has no selected workspace (`.spec/orchestrator/state.md:5`). Clearing selection is not an authorization record. Current selection controls which workspace state gets read (`.claude/hooks/infrastructure/paths.ts:159-184`), so parking changes more than business permissions. The separate Skill gate still blocks known framework Skill dispatch at user phases (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts:23-48`). #106's agreed single-identity exception grants no business write authority.

## F2 · Default denial affects documented writers

| Writer and phase | Current intended write | Effect of literal default deny |
| --- | --- | --- |
| Orchestrator during system `project-init` | Creates business structure/templates. | Template file creation is denied unless explicitly redesigned or authorized. Empty directory creation needs an operations decision too. |
| Human during user `info-gathering` | Populates business facts. | Direct human filesystem edits are outside these Claude tool hooks. Agent-assisted transfer needs the new explicit grant. |
| `dev-build-astro` media integration | Auto-generates the canonical media manifest when photos exist and no manifest was supplied. | The default auto path fails when it writes under business. |
| Development prep / team CSV parsing | Produces structured team JSON; its documented example output is under business/team. | That destination fails. The parser accepts an output path, so relocation is possible but consumers must agree. |
| `test-audit-journey-strategy`, extension phase `journey-strategy-distill` | Writes nine consumables under business/strategy after the audit, which itself runs after info-gathering. | Distillation fails. A grant valid only while currently at info-gathering cannot authorize this phase. |

Evidence: initialization and human responsibilities at `.claude/workspaces/website/blueprints/local-business-website.md:11-18,564-580,610-619`. The blueprint assigns template creation to the orchestrator, not directly to `admin-project-init`; that skill currently initializes only root control-plane files (`.claude/skills/admin-project-init/SKILL.md:5,20-22`). Treat the blueprint's template step as a documented responsibility, not a measured execution.

Media: `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md:101-123`; `.claude/skills/_shared/subroutines/media/resolve-assets.md:139-143`; `.claude/workflow/skill-dependencies.yaml:165-176` also makes that destination a consumer contract. Team: `.claude/skills/_shared/subroutines/prep/parse-team-csv.md:32-41`; development references the parser at `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:269`. Strategy: `.claude/extensions/journey-strategy-buildout/extension.yaml:3,12-21`; `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md:20-22,58`. The extension explicitly passes business/strategy to downstream phases, so changing only the producer default would not repair it.

Architecture, writing and design skills mainly consume the populated business inputs. Their reads need no new permission. The inspected writers above are enough to establish a material compatibility fork, without claiming this is an exhaustive inventory of every possible script.

## F3 · Existing controls establish an event boundary, not tamper-proof authority

UserPromptSubmit is registered at `.claude/settings.json:63-72`. Existing exact checkpoint replies are whole-prompt matches (`.claude/hooks/userprompt/userprompt-controls.ts:87-99`), require an actionable existing checkpoint, and invoke its resolver (`:102-112`). Checkpoint and parallel overrides are recognized in that hook (`:154-176`). Their multiline regexes can match a token embedded in a larger pasted message, so copying those regexes would make a weak grant parser.

The runtime supplies submitted user text to UserPromptSubmit before model processing. That event distinguishes a submitted prompt from ordinary model tool arguments under [Anthropic's documented contract](https://code.claude.com/docs/en/hooks#userpromptsubmit). It does not prove a human physically typed the text, and a quoted client document is not explicit authorization.

The override setters themselves accept no origin credential. They mutate ordinary hook state (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:427-438`; `hook-state-gates.ts:73-84`). The file lives under the selected workspace's orchestrator directory (`hook-state-core.ts:190-191`), which the write validator considers orchestrator-owned and allows before the business check (`validate-orchestrator-work.ts:297-310`). A grant flag there would be forgeable through allowed agent state writes unless the new design prevents that route. Arbitrary code running with the same OS identity also limits what file-based authorization can guarantee.

## Material forks, in order

### Q1 · How should default deny coexist with generated business artifacts?

- **1a (recommended direction)** Preserve literal protection of the entire business root. Explicitly settle bootstrap and generated-output destinations before implementation. Move derived outputs to existing artifact ownership where appropriate and update their consumers. Cost: bounded producer/consumer changes, especially strategy contributions and the media dependency contract.
- **1b** Keep current destinations and allow named producers outside info-gathering. Cost: this reopens the operator's every-phase requirement. A schema-valid handoff or checkpoint approval is not automatically permission to change business data.
- **1c** Keep destinations but require the operator to perform those later writes manually. Cost: breaks current automatic media handling and strategy distillation. Do not choose this implicitly by adding the deny rule.

Research: operator requirement at `INTAKE.md:38`, contrasted with F2's primary contracts. This fork decides the scope of the fix and should precede grant syntax.

### Q2 · What action creates a grant, and what proves its origin?

- **2a (recommended)** A dedicated, whole-prompt UserPromptSubmit control containing an explicit grant action and selected destinations. The hook checks the current info-gathering context and records session/workspace/phase identity. Ordinary assistant prose, Skill arguments and business document contents cannot mint it.
- **2b** A user-typed command with a trusted command-event handler. Cost: prove typed expansion on the installed runtime, and distinguish it from a model-initiated Skill call. The project currently registers no UserPromptExpansion handler; [Anthropic documents their distinct paths](https://code.claude.com/docs/en/hooks#userpromptexpansion).
- **2c** An operator-created state file or standalone CLI grant. Cost: greater persistence and editing burden, and neither a file nor CLI invocation is operator-only while the agent can write/run it under the same identity. Requires an explicit storage and trust-boundary decision.

Research: F3's actual control mechanism. Recommended origin is the runtime event, not a string such as “operator-approved” in a handoff. Decide whether the guarantee concerns normal tool behavior or resistance to arbitrary same-user code. Existing controls prove only the former routing convention, not the latter.

### Q3 · What exactly can a grant authorize?

- **3a (recommended)** Selected destinations beneath the canonical business root, create/update through Write/Edit, main session only initially. Keep `from-client` read-only unless explicitly selected. Keep actor semantics and Skill dispatch protections unchanged.
- **3b** Whole business root or delegated workers. Cost: unrelated workspaces share that root, so bind worker/session identities and prevent unrelated calls from inheriting permission. Decide media copy, rename and deletion separately. Write/Edit cannot by themselves provide binary photo copying.

Research: global root at `paths.ts:48-60`; report's client files and media at `INTAKE.md:25`; current business verdict precedes declared-output windows (`validate-orchestrator-work.ts:310-318`). Reuse neither output windows nor a parked sentinel as implicit business grants.

### Q4 · When does permission end, including failure and resume?

- **4a (recommended)** One work turn, bound to the granting session and exact workspace/blueprint/phase occurrence. Deny after phase/selection change, revocation, expiry or session replacement. Clear on normal completion and next prompt. Reads must reject stale grants even if cleanup never ran. Settle any asynchronous worker lifetime before permitting delegation.
- **4b** Explicit begin/end across several turns. Cost: durable permission, timeout and crash recovery, visible outstanding-grant state and concurrent-session handling.
- **4c** Park and restore. Cost: broader permission changes, restoration after every exit and interrupted process, plus selection concurrency. It still cannot satisfy default deny outside user phases without an independent business rule.

Research: selection changes workspace-aware state location (`paths.ts:159-184`; `hook-state-core.ts:190-191`); current controls already use timestamped override state (`hook-state-gates.ts:77-101`). Cleanup is not the authorization predicate. Preserve selection and phase throughout rather than introducing restoration work.

## Practitioner pitfalls and proof needed

- **R1:** A Write-only fix leaves the measured Bash route open. Recognized redirection/copy/move and trusted runners need the same business decision. Opaque scripts with no literal business path are not proven safe by textual command classification (`classify-spec-bash-mutation.ts:1040-1043`). State the actual enforcement boundary.
- **R2:** Path aliases, `..`, symlinks, prefix lookalikes and copy/move source deletion can escape a lexical destination grant. Existing normalization is not realpath resolution (`paths.ts:84-98`). Protect the grant's own file from agent mutation too.
- **R3:** Checkpoint approval may advance a phase. Do not reuse APPROVE as business permission or advance info-gathering merely to permit writes (`userprompt-controls.ts:102-112`). A grant should leave the original phase and sentinel unchanged.
- **R4:** Root business data is shared. A grant in website must not become an ambient permission for another session or workspace. Expired, malformed and unavailable context must deny under the new requirement, replacing today's fail-open behavior.
- **R5:** Default-deny changes existing expected outcomes, not just adds tests: system/non-blueprint/missing-state business writes currently pass (`.claude/hooks/tests/user-phase-gate.test.ts:194-218`). Verify those become denied, granted Write/Edit succeed only in scope, recognized Bash cannot bypass, forgery is refused, stale grants fail, and each F2 producer has its explicitly chosen outcome.

The map recommends settling generated-output compatibility first, then a narrow event-created grant with unchanged workspace state. The remaining uncertainty is how strong an operator-origin guarantee the framework promises within its current same-user execution model.

# generated-outputs-relocation/brief.md and design.md

**F1. The owned reader list and literal scan miss strategy discovery.** Brief:15 and design:24-30 omit `.claude/skills/_shared/business-data-discovery.md:11,31-39`, which reads all nine consumables through `<business_data_path>/strategy/`. Those references pass the proposed literal scan. Consumers include `.claude/skills/arch-create-ia/SKILL.md:246`, `write-content/SKILL.md:305` and `design-create-design-system/SKILL.md:219`.

Exact replacement for brief criterion 1 and the strategy ownership list addition:
> Own `.claude/skills/_shared/business-data-discovery.md` and its calling handoff contracts. Strategy discovery and precedence use the selected workspace/client's distilled strategy path, while raw fact discovery continues using `business_data_path`. Remove discovery of generated strategy under the business root. Tests under `.claude/hooks/tests/` cover all nine relocated consumables and their consumer handoffs. A production-reference scan supplements these tests rather than proving reader coverage by itself.

**F2. Relocation changes writer authorization, not just paths.** Design:17-18,50 treats this as a path-only change. Team parsing explicitly runs as orchestrator preparation (`.claude/skills/_shared/subroutines/prep/parse-team-csv.md:32-41`), and media/team have orchestrator preparation with `producer_skill: null` (`.claude/workflow/skill-dependencies.yaml:174-177,271-274`). The new deliverable paths deny main-session writes (`.claude/hooks/validation/validate-orchestrator-work.ts:193-206,237-239`). Authorization requires both a subagent identity and a declared output window (`:315-324`). Changing canonical input paths does not establish either.

Exact replacement for design's path-only proof and ownership statement:
> Own the media/team preparation invocation and handoff/output contracts needed to execute these producers as declared artifact-writing subagents. Register their relocated outputs in the existing output-window mechanism. Do not add a main-session deliverable bypass. Hook tests prove each producer's declared subagent write succeeds at the new destination and undeclared/main-session writes remain denied. These tests run through `hooks:selftest`.

Exact replacement for brief:9:
> After this leaf, none of these generated-artifact producers writes into the business root. Operator-fact writes during info-gathering and creation of missing blank templates remain governed by the dependent leaf.

**F3. The workspace/client strategy binding has no owned implementation or executable proof.** Brief:17 and design:30,45 assume a resolved client-specific extension path. `.claude/hooks/infrastructure/handoff-resolver.ts:258-266` interpolates workspace/project/skill patterns but not `client_slug`. Phase inputs are copied unchanged at `:623` and treated as resolved at `:766-773`. Editing extension strings can therefore leave placeholders in consumer paths. Contract verification alone does not prove this runtime binding.

Exact replacement for brief criterion 3 and design's strategy interface:
> Own extension phase-input binding and the necessary handoff resolver/extension integration tests. Bind both the strategy producer output and every contributed `strategy_path` to the same concrete selected workspace and run `client_slug` before dispatch. Tests under `.claude/hooks/tests/` resolve the registered extension for two workspaces and two clients, verify exact producer/consumer path agreement, and reject unresolved placeholders. Run these tests through `hooks:selftest`, alongside `contracts:verify`.

# info-gathering-business-writes/brief.md and design.md

**F4. Denying a `from-client` source contradicts the settled operation.** Brief:26 and design:37 deny or describe copying as moving originals. The actual successful probe copied `from-client/butilka.jpg` into business media (`issues/chart/business-write-grant/forks/grant.md:20`). Taken:28 forbids deleting/renaming originals, not reading them. A literal `cp` preserves its source.

Exact replacement for brief:26 and design:37:
> During info-gathering, literal `cp` may read explicit source files under `from-client/`. Resolve every source and resulting destination, including directory destinations. Deny writes into `from-client/`, source deletion or renaming, and disallowed symlink/path aliases. `mkdir -p` may not target `from-client/`. Test copying the supplied client image to business media and verify the original remains byte-identical.

**F5. The proposed Bash process test exercises an entry point that immediately allows Bash.** Brief:30 and design:24,43 name only `index.ts`. `.claude/hooks/index.ts:253-255` exits allow for anything except Write/Edit. The registered Bash entry is `.claude/settings.json:116-122`, specifically `.claude/hooks/pretool/pretool-bash-astro-init.ts`.

Exact replacement for brief criterion 3 and design's process proof:
> Add process tests under `.claude/hooks/tests/` using temporary project roots and actual PreToolUse stdin JSON. Invoke the registered Write/Edit entry `.claude/hooks/index.ts` and the registered Bash entry `.claude/hooks/pretool/pretool-bash-astro-init.ts` separately. Assert allowed operations during info-gathering and denied operations in a later phase, including the block code and message. Run through `hooks:selftest`.

**F6. Create-missing is broader than the approved blank-template exception.** Brief:4,22 and design:20,33 permit populated facts during project-init. `issues/chart/business-write-grant/forks/owners.md:28` permits only a missing *blank template*. Content cannot be ignored. The current adapter discards content and passes every operation as Write (`.claude/hooks/index.ts:140-147`), so the listed validator-only surfaces cannot enforce the exception. Design:20 also cites the wrong blueprint section. Creation is at `.claude/workspaces/website/blueprints/local-business-website.md:564-575`.

Exact replacement for the exception and owned surfaces:
> During resolved project-init, permit only Write creating a missing business template with that template's defined blank content. Define the permitted template paths and blank content as part of this leaf. Deny populated new files, overwrites, Edit, and creation under from-client. Own `.claude/hooks/index.ts` to pass the original operation and proposed content to the business validator. Unit and registered-entry process tests prove all cases. The blueprint's creation instruction is at local-business-website.md:564-575.

**F7. Real-path proof is limited to Bash although Write/Edit use the same protected root.** Brief:29 covers only the Bash matrix. `.claude/hooks/validation/validate-orchestrator-work.ts:115-127` currently classifies the business root lexically. An allowed-looking business path can alias protected originals unless both adapters use the same path rule. Taken requires real paths and rejects symlinks/prefix lookalikes (`issues/chart/business-write-grant/forks/grant.md:28`).

Exact replacement for the real-path criterion and shared predicate:
> Apply the same real-path classification and symlink rejection to Write, Edit, cp destinations and mkdir targets. Resolve existing targets and the existing parent of new targets. Tests cover aliases into from-client, aliases outside the business root, relative paths and business-x prefix lookalikes for both adapters. Phase permission does not bypass path protection.

**F8. Explicitly distinguish single mode from physically missing state and cover the compatibility change.** Brief:31 groups project-init, single mode and missing state as system-phase expectations. `.claude/hooks/tests/user-phase-gate.test.ts:206-212` creates an existing `mode: single` state. It resolves as unavailable with `non-blueprint-mode` (`.claude/hooks/infrastructure/phase-actor.ts:531-534`), whereas absent/unparseable state returns `missing-state` (`:513-526`). Both lack a resolved info-gathering phase and must deny under Taken (`issues/chart/business-write-grant/forks/grant.md:27`). Direct-mode agent writes previously allowed by that test will stop. Direct-mode business reads remain supported (`.claude/skills/_shared/business-data-discovery.md:48,52`), and basic project initialization writes config/state rather than business facts (`.claude/skills/admin-project-init/SKILL.md:19-22,54-56`).

Exact replacement for brief criterion 4 and design's unavailable-state treatment:
> Test and deny mode: single/non-blueprint state, physically missing or unparseable workspace state, invalid selection and a resolved state without a current phase. Single mode is not a missing state file, but it supplies no blueprint-phase authorization. This intentionally stops Direct-mode agent business writes without changing business reads or basic project initialization. Preserve the narrowly defined blank-template exception during resolved project-init. Update each old allow assertion according to its actual case, then run hooks:selftest and hooks:parity.

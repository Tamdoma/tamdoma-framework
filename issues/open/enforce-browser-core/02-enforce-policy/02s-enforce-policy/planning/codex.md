# Position

The static-plus-runtime direction is correct, but the brief is not implementation-ready without four corrections to its runtime model.

First, a new rule file is not reachable from every requested tool surface by registration alone. The enforcement engine loads only rule IDs present in `RULE_PRIORITIES`; Task/Agent and registered framework Skill calls reach that engine, but Bash is wired to the standalone Astro-scaffolding hook, and the Skill hook exits before normalization for any name absent from the framework skill registry. Therefore the implementation must change `engine.ts`, the existing Bash hook, and the existing Skill hook in addition to adding the rule. (`.claude/hooks/infrastructure/enforcement/engine.ts`; `.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-skill.ts`)

Second, MCP policy currently conflates two registries. `.claude/mcp-tools.json` is the framework's skill-tool metadata catalogue, while root `.mcp.json` is the live Claude Code server-registration surface; the current scanner reads only the former even though the latter contains the actual `mcpServers` map. Static enforcement must scan both, and runtime enforcement should treat browser-shaped `claude mcp add ...` or `codex mcp add ...` commands as Bash violations because no distinct MCP-registration matcher is wired in `.claude/settings.json`. (`.claude/mcp-tools.json`; `.mcp.json`; `.claude/hooks/infrastructure/default-browser-policy.ts`; `.claude/settings.json`)

Third, the runtime rule can enforce mechanism choice, but it cannot prove connector provenance. The connector itself instructs agents to execute `node "$ENTRY" <operation> ...`; a direct adapter call has the same Bash shape, so a PreToolUse Bash rule cannot distinguish an authorized connector expansion from a hand-written call. The runtime contract should therefore block browser engines outside browser-core—Playwright/Puppeteer launch paths, direct Chrome debugging launches, browser-shaped native Skill calls, and browser MCP additions—while allowing the canonical browser-core adapter shape. Enforcing "connector invocation rather than an identical direct adapter command" would require an attested wrapper or connector protocol change, both excluded by this leaf. (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`; `.claude/docs/browser-default.md`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

Fourth, "manifest-declared integration needs" is not an existing carve-out primitive. Integration configs admit only `integration`, `status`, `profiles`, `auth`, `commands`, `cli`, and `settings`, and none of the three live configs declares a browser-policy exception. Do not invent an unused manifest field in this leaf; encode only current, evidenced exceptions and continue to use the documented-exception contract when a future integration genuinely needs one. (`integrations/_internal/types.ts`; `integrations/_internal/config.ts`; `integrations/seo-spider/config.yaml`; `integrations/lens/config.yaml`; `integrations/hyperframes/config.yaml`; `.claude/docs/browser-default.md`)

The existing reference-index description also overstates current reach by saying the enforcement engine runs rules "across all tool types"; the live hook wiring confirms Task/Agent/Skill engine adapters and a separate Bash-only scaffolding hook. The implementation should make that indexed claim true for the new browser rule, or narrow the index wording if the engine remains selectively wired. (`.claude/docs/reference-index.md` under `## Hooks`; `.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

# Recommended Direction

Use one shared, pure browser-policy module plus one enforcement rule, with the existing scanner and hook adapters consuming the shared classifiers.

1. Add `.claude/hooks/infrastructure/browser-policy.ts` as the single policy-data and classification surface. Keep it free of filesystem access. It should expose typed path carve-outs, non-executable prose markers, approved browser-core maintenance commands, approved user-level Skill carve-outs, and pure classifiers for Bash commands, Skill names, and browser-shaped MCP records. This earns the extra file by preventing the scanner, rule, and hook adapters from growing three subtly different lists.

2. Extend `.claude/hooks/infrastructure/default-browser-policy.ts` rather than adding a second scanner. Candidate collection should include workspace blueprints, workspace `scripts/`, `.claude/scripts/`, browser-pack `pack.md`, and `.claude/docs/` text files. The scanner should parse both `.claude/mcp-tools.json` and root `.mcp.json` at their JSON boundaries, with path-specific errors and their distinct shapes preserved. (`.claude/hooks/infrastructure/default-browser-policy.ts`; `.claude/mcp-tools.json`; `.mcp.json`)

3. Keep static carve-outs concrete:
   - `.claude/browser-core/**` remains an engine-internal path carve-out.
   - `dev-build-astro` gets exact authored-tooling carve-outs for `kit/pattern-playwright.config.template.ts` and `libraries/testing-setup.md`; generated site E2E suites need no framework-tree carve-out because they live in product output, not the scanned `.claude/` engine tree. (`.claude/browser-core/README.md`; `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`; `.claude/skills/dev-build-astro/libraries/testing-setup.md`; `.claude/docs/llm-context.md` under `## Three Zones`)
   - Hyperframes remains the already-documented third-party internal-driver exception; its CLI commands do not expose Playwright/Puppeteer/Chrome launch syntax to the hook and therefore should not need a broad runtime bypass. (`.claude/docs/browser-default.md` under `#### Hyperframes Internal Browser Driver`; `integrations/hyperframes/config.yaml`)

4. Make documentation scanning executable-prose aware, not documentation-blind. Rename the current negation concept to non-executable context and include explicit prohibition language such as `forbidden`/`treat ... as forbidden`, while continuing to scan ordinary code fences and skipping only `historical` and `deprecated` fences. Otherwise `browser-default.md` self-violates on its own Tier 3 examples as soon as `.claude/docs/` leaves `ALLOWLIST_PREFIXES`. (`.claude/hooks/infrastructure/default-browser-policy.ts`; `.claude/docs/browser-default.md` under `## Precedence Rule` and `## Verifier Overview`)

5. Add one rule, recommended ID `browser-path-policy` at priority 18, applying to `Bash` and `Skill`. Priority 18 keeps its typed browser-specific halt ahead of the generic priority-19 Skill canonicality rule while preserving the existing lifecycle gates at priorities 10–14. Register the ID in `RULE_PRIORITIES`; engine loading otherwise silently rejects the file. (`.claude/hooks/infrastructure/enforcement/engine.ts`; `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`)

6. Normalize Bash explicitly. Add a non-nullable `command` field to `NormalizedInvocation`, populate it for Bash, and have the rule consume that field rather than repeatedly casting `invocation.raw.command`. The existing normalizer preserves unknown tools only as raw input and currently has no Bash case. (`.claude/hooks/types/index.ts` at `NormalizedInvocation`; `.claude/hooks/infrastructure/enforcement/normalize.ts` at `normalizeInvocation`)

7. Wire the existing adapters with the smallest behavior change:
   - In `pretool-bash-astro-init.ts`, run the shared engine for every Bash invocation before the existing scaffolding decision, fail closed on enforcement errors, and preserve the current scaffolding outcomes unchanged.
   - In `pretool-skill.ts`, continue allowing unrelated non-framework skills, but route browser-capability Skill names through the engine even when the framework registry does not know them. The prefilter should reuse the shared classifier, not carry a legacy-name list.
   - No new `.claude/settings.json` hook entry is needed because Bash and Skill already point at those two adapters. (`.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-skill.ts`)

8. Use bounded command classification:
   - Block direct Playwright/Puppeteer CLI launches and inline `node`/`bun` loads, plus Chrome-family executable launches carrying `--remote-debugging-port`.
   - Allow the exact Playwright install command needed by generated E2E tooling and let product tests run through their documented `npm run test:e2e*` scripts; the hook sees the package-script command rather than the child Playwright process. (`.claude/skills/dev-build-astro/libraries/testing-setup.md` under `## Playwright Setup`)
   - Allow the connector's canonical `node .../browser-core/scripts/browser-core.mjs <canonical-op> ...` shape and the root `bun run browser-core:*` maintenance scripts. (`.claude/skills/_shared/subroutines/connectors/browser-automation.md` under `## Invocation`; `package.json` scripts `browser-core:*`)
   - Block browser-capability native Skill names except `browser-core` and the operator-locked `chrome-cdp` / `claude-in-chrome` user-tool carve-outs; match the capability family rather than enumerating retired names. Browser-core is the required engine, while the two user-tool exceptions come from this leaf's inherited non-goals. (`.claude/skills/_shared/subroutines/connectors/browser-automation.md` under `## Purpose`; `issues/open/enforce-browser-core/02-enforce-policy/02s-enforce-policy/planning/plan.md` under `## Non-Goals`)
   - Block browser-shaped `claude mcp add ...` and `codex mcp add ...`, but allow non-browser MCP additions; committed `.mcp.json` and `.claude/mcp-tools.json` drift remains the static scanner's responsibility because Write/Edit inspection is explicitly excluded. (`.mcp.json`; `.claude/settings.json`; `.claude/hooks/infrastructure/default-browser-policy.ts` at `scanMcpTools`)

9. Update `.claude/docs/browser-default.md` in the implementation. Its verifier overview currently promises that all `.claude/docs/**` are skipped and mentions only `.claude/mcp-tools.json`; both statements become stale once the intended scanner lands. (`.claude/docs/browser-default.md` under `## Verifier Overview`)

# Risks

1. **Critical — false enforcement claim.** If the plan changes only the rule and priority table, Bash calls and external browser Skill calls still bypass it because their adapters do not currently dispatch those inputs to the engine. Verify reachability through spawned hook-process tests, not rule-unit tests alone. (`.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-skill.ts`)

2. **High — impossible provenance distinction.** Blocking the raw browser-core adapter command would also block the connector, because the connector expands to that same command. Acceptance must say "outside browser-core engines are blocked" rather than claim that Bash can prove which prose path generated an identical adapter call. (`.claude/skills/_shared/subroutines/connectors/browser-automation.md` under `### Typical flow`)

3. **High — wrong MCP surface.** Continuing to scan only `.claude/mcp-tools.json` leaves committed server registrations in root `.mcp.json` invisible. Conversely, treating every `mcp add` as browser-related would break legitimate documentation servers; both JSON shape and Bash payload need browser-specific classification. (`.claude/mcp-tools.json`; `.mcp.json`)

4. **High — shell-pattern overclaim.** A bounded PreToolUse classifier can deterministically catch the specified command families, but it cannot prove that every arbitrary shell script is browser-free without inspecting executed file contents or mediating the shell. The `Done Means` language should be read against the enumerated red-team contract, not as a proof over every obfuscated shell program; broader shell mediation and Write/Edit inspection are outside this leaf. (`.claude/hooks/pretool/pretool-bash-astro-init.ts`; `issues/open/enforce-browser-core/02-enforce-policy/02s-enforce-policy/planning/plan.md` under `## Non-Goals`)

5. **Medium — documentation false positives.** Removing the docs prefix allowlist without expanding non-executable-context recognition makes the canonical policy document fail its own rule. Tests need both forbidden instructional examples and allowed prohibition/teaching examples. (`.claude/hooks/infrastructure/default-browser-policy.ts` at `hasNegationContext`; `.claude/docs/browser-default.md` under `## Precedence Rule`)

6. **Medium — product-test regression.** A broad `playwright` Bash regex would block the exact install/setup flow that `dev-build-astro` authors. The allow path must be command-shaped and narrow; do not allow every Playwright subcommand. (`.claude/skills/dev-build-astro/libraries/testing-setup.md` under `### Install Playwright` and `### Add E2E Scripts`)

7. **Medium — integrity and parity drift.** Every changed or added hook source and test must enter `checksums.json`, and the engine smoke/pipeline tests must observe the new registered rule. The checksum generator is the existing maintenance path. (`.claude/hooks/checksums.json`; `.claude/hooks/scripts/generate-checksums.ts`; `.claude/hooks/tests/test-engine-v2-smoke.ts`; `.claude/hooks/tests/test-rule-pipeline-order.ts`)

# Simpler Alternative

The closest simpler option is to widen only `default-browser-policy.ts` and omit live enforcement. It would preserve the current architecture and catch committed drift, but it fails the operator-locked requirement to stop Bash, Skill, and MCP-registration violations before execution, so I do not recommend it.

Putting ad hoc browser checks directly into the existing Bash and Skill hooks is also smaller by file count, but it duplicates policy and violates the requested "one runtime rule" shape. The shared pure policy module plus one registered rule is the lowest net-complexity option that satisfies the full acceptance contract.

# Checklist

- [ ] Amend the planning decision so the runtime promise is mechanism-level: block browser engines outside browser-core; do not claim Bash can attest connector provenance.
- [ ] Settle Fork 1 on a shared pure `.claude/hooks/infrastructure/browser-policy.ts` module consumed by both static and runtime enforcement.
- [ ] Settle Fork 2 on explicit block/allow command families, including Playwright install and `npm run test:e2e*` preservation.
- [ ] Settle Fork 3 on two layers: scan both MCP JSON registries statically and block browser-shaped MCP CLI additions through Bash at runtime.
- [ ] Remove speculative manifest-declared integration carve-outs from this leaf; retain only evidenced path, command, and user-tool exceptions.
- [ ] Extend `default-browser-policy.ts` candidate gathering for blueprints, workspace scripts, `.claude/scripts/`, `pack.md`, and docs.
- [ ] Parse `.claude/mcp-tools.json` and `.mcp.json` as distinct boundary schemas and report the source path in parse failures and violations.
- [ ] Replace the docs-wide allowlist with non-executable-context handling that preserves prohibition prose and `historical`/`deprecated` fences.
- [ ] Add exact static carve-outs for browser-core internals and the two current dev-build-astro authored Playwright-tooling files.
- [ ] Add `NormalizedInvocation.command` and a Bash normalization case.
- [ ] Add and register the `browser-path-policy` rule at priority 18 for Bash and Skill.
- [ ] Route every Bash invocation through the engine in the existing Bash adapter without changing the existing scaffolding rule's observable behavior.
- [ ] Route browser-capability external Skill names through the engine while continuing to allow unrelated non-framework skills.
- [ ] Add synthetic-root scanner fixtures that prove candidate discovery on every newly scanned directory; do not use `forceScanPaths` as the only proof because it bypasses candidate gathering.
- [ ] Add static positive/negative fixtures for docs prose, browser-core/dev-build carve-outs, `.claude/mcp-tools.json`, and `.mcp.json`.
- [ ] Add direct rule-unit cases for every Bash and Skill block/allow family and assert the typed halt code plus canonical replacement text.
- [ ] Add spawned hook-process tests proving the Bash and Skill adapters actually reach the rule, including a regression case for the existing Astro scaffolding block.
- [ ] Add red-team blocks for Playwright launch, Puppeteer inline load, direct Chrome debugging launch, browser-capability Skill invocation, and browser-shaped MCP add.
- [ ] Add preservation passes for browser-core adapter operations, all root `browser-core:*` scripts, Playwright install, `npm run test:e2e*`, approved user-level Skill carve-outs, a non-browser Skill, and a non-browser MCP add.
- [ ] Update `browser-default.md` so verifier scope, MCP files, runtime limits, and carve-outs match the landed behavior.
- [ ] Update `reference-index.md` if the final Bash wiring changes the enforcement-engine reach claim or adds a new contract-bearing shared module/rule/test.
- [ ] Run `bun .claude/hooks/scripts/generate-checksums.ts` after all hook and test edits.
- [ ] Verify `bun run hooks:typecheck`, the focused scanner/rule/adapter tests, `bun run hooks:verify`, and the extended repo-tree zero-violations sweep.

## Rebuttal Addendum

Claude's independent position confirms the important structural corrections: the Bash adapter and normalizer must join the engine lane, the new rule must be allowlisted in `RULE_PRIORITIES`, root `.mcp.json` must join the committed scan, and browser-shaped session MCP registration is a Bash-command case rather than a separate tool surface. I would also adopt Claude's operational refinement to raise the Bash hook timeout from 3 seconds to the 8-second budget already used by the engine-backed Task/Agent and Skill hooks, then prove the adapter path with spawned-process tests. (`.claude/settings.json`; `.claude/hooks/infrastructure/enforcement/engine.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/infrastructure/enforcement/normalize.ts`; `.mcp.json`)

Three parts should be narrowed before synthesis.

1. Keep the shared module named and shaped as policy, not merely a registry. Claude's proposed `browser-policy-registry.ts` would contain classifiers and command predicates in addition to carve-out data, so `browser-policy.ts` describes its responsibility more accurately and avoids implying that it is only an enumerated catalogue. The current scanner already mixes policy predicates with candidate discovery; the extraction should move only the pure cross-layer classification and carve-out logic, leaving filesystem gathering and JSON boundary parsing in `default-browser-policy.ts`. (`.claude/hooks/infrastructure/default-browser-policy.ts`)

2. Do not make `Task` coverage part of the acceptance claim for retired or external browser skills. Task/Agent normalization detects free-text skill names only by iterating the current framework registry; after the purge, an unregistered legacy browser name in arbitrary Task prose resolves to no `skillNameFromText`. A browser rule may harmlessly include `Task` to catch a browser-shaped skill explicitly carried by a parsed handoff or still present in the registry, but that is defense in depth, not the operator-locked native Skill surface and not proof against free-form legacy names. The required runtime matches remain Bash and Skill, with MCP additions classified inside Bash. (`.claude/hooks/infrastructure/enforcement/normalize.ts` at `detectSkillNameFromText` and `normalizeInvocation`; `.claude/hooks/pretool/pretool-task.ts`)

3. Do not broadly allow direct `npx playwright test`. The live product-testing guide requires `npx playwright install` (including `--with-deps` in CI) but routes actual suites through the declared `npm run test:e2e*` scripts; allowing every direct Playwright `test` command creates a larger live browser lane than the documented carve-out needs. Preserve the exact install commands and the package-script entrypoints, while blocking direct Playwright CLI use outside those cases. (`.claude/skills/dev-build-astro/libraries/testing-setup.md` under `## Playwright Setup`, `### Add E2E Scripts`, and `## CI Integration`; `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`)

The error posture also needs exact wording. The current Bash hook broadly fails open, but the existing Task and Skill adapters fail closed when `runEnforcement` rejects; separately, the engine catches an individual rule exception and converts it into a warning while continuing. The Bash adapter should mirror the existing adapter splitâ€”preserve the current malformed-input/pre-enforcement behavior, but block a rejected enforcement callâ€”and the new rule should be pure and total with branch-complete tests. Neither plan should claim that adapter wiring makes individual rule exceptions fail closed unless this leaf deliberately changes the engine's global catch policy, which would be broader than requested. (`.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-task.ts`; `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/infrastructure/enforcement/engine.ts` at `runEnforcement`)

Finally, Hyperframes needs no explicit runtime allow predicate if the block classifier remains mechanism-specific: `npx hyperframes render|preview` contains none of the Playwright, Puppeteer, direct-Chrome-debug, or browser-MCP command shapes being denied. Its documented exception should remain in policy prose and static verification, without turning every non-matching sanctioned command into registry data. (`.claude/docs/browser-default.md` under `#### Hyperframes Internal Browser Driver`)

With those adjustments, the positions are close enough for synthesis: one pure shared policy module, the extended scanner over both MCP JSON shapes and the added text surfaces, one registered rule reached by the existing Bash and Skill adapters, bounded command families, explicit current carve-outs, updated browser-policy documentation, and direct plus spawned-hook regression proof.

## Addendum Log

- 2026-07-09: Scaffold created at series materialization.
- 2026-07-09: Codex wrote the independent planning position after grounding scanner scope, hook reachability, browser-core command shapes, product E2E carve-outs, and both MCP registries.
- 2026-07-09: Codex completed planning rebuttal round 1 against Claude's independent position, accepting the shared architecture while narrowing Task reach, Playwright passes, module responsibility, and failure-semantics claims.

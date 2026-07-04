# Position

Codex recommends approving this planning brief with one tightening: treat the repo browser-core dev home as the source of truth, treat both global skill folders as installed mirrors, and treat `integrations/` as a separate root-owned bridge contract with its own verifier. The leaf is already scoped correctly because `.claude/browser-core/README.md` says the shipped browser-core payload is only `SKILL.md` plus `scripts/`, while README, package metadata, jsconfig, and tests stay dev-only. `.claude/browser-core/README.md`

The browser-core operation names should be frozen at the adapter map, not rediscovered file by file during implementation. `COMMAND_MAP` is the single dispatch table from canonical operation names to either `cdp-core.mjs` or `render.mjs`, and the adapter forwards the rest of the arguments unchanged to the selected engine. `.claude/browser-core/scripts/browser-core.mjs`

The implementation plan should explicitly include the newer adapter commands that are present in code but underrepresented in the brief's example list: `set_viewport`, `set_user_agent`, `emulate_device`, `press_key`, `scroll`, `select_option`, `wait_for_selector`, `upload_file`, `back`, and `reload`. These are live canonical commands in the adapter map and should be protected by frozen-token checks alongside the names already listed in the brief. `.claude/browser-core/scripts/browser-core.mjs`

The integration side should preserve the no-kind model. The contract says integrations declare universal fields plus optional capability blocks and that consumers branch on block presence, while `validateIntegrationConfig` rejects unknown root fields through `ROOT_FIELDS`. `integrations/docs/integration-contract.md`; `integrations/_internal/config.ts`

The current `browser-core.zip` finding should stay as an investigation item rather than becoming a cleanup task by default. It exists only beside the Claude global skill folder in this checkout, and the install verifier's required payload list does not include any zip artifact. `C:/Users/ijura/.claude/skills/browser-core.zip`; `.claude/browser-core/scripts/verify-install.mjs`

# Recommended Direction

Plan this leaf as a parity-first polish pass with three bounded lanes.

Lane 1 is browser-core source polish. Start in `.claude/browser-core/`, baseline `npm test`, `npm run test:integration`, `node scripts/verify-install.mjs`, and the repo-level `bun run browser-core:install-verify` before edits. Then polish `scripts/browser-core.mjs`, `scripts/cdp-core.mjs`, `scripts/render.mjs`, install scripts, SKILL prose, and tests only when the change preserves the adapter contract and the relevant test assertion semantics. `.claude/browser-core/package.json`; `.claude/docs/quality-standards.md`

Lane 2 is integration bridge polish. Keep `integrations/_runner.ts`, `_internal/*`, per-integration commands, and `integrations/docs/*` aligned with the existing capability-block contract. The runner already resolves registry, profile, auth, write guards, artifact scoping, and command dispatch through one canonical entrypoint, so implementation should reshape this path rather than add a parallel bridge layer. `integrations/_runner.ts`; `integrations/docs/integration-contract.md`

Lane 3 is mirror propagation. Edit the repo dev home first, run the installer or apply byte-identical edits to both global mirrors, then prove `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/` have no content diff. The global folders are currently content-identical; the only observed diff command output was Git line-ending warnings. `C:/Users/ijura/.claude/skills/browser-core/SKILL.md`; `C:/Users/ijura/.codex/skills/browser-core/SKILL.md`

# Risks

- Scope creep risk: browser-core and integrations both touch external systems, so "quality polish" can accidentally become behavioral repair. The quality standard allows replacing implementation only with provably equivalent behavior and says semantic fixes should be deferred unless separately approved. `.claude/docs/quality-standards.md`
- Contract-freeze risk: the plan's visible operation list is shorter than the current adapter map, so an implementer might preserve the old examples while accidentally changing newer commands. `.claude/browser-core/scripts/browser-core.mjs`
- Verification risk: render tests and install verification depend on local Node/Chrome/global-skill state, while integration verification depends on Bun's TypeScript import path. The plan should require baseline recording before edits so environment failures are distinguished from regressions. `.claude/browser-core/package.json`; `package.json`
- Documentation drift risk: integration docs, config validation, registry validation, and runner behavior describe the same capability model. Edits should reduce divergence without duplicating the contract across more files. `integrations/docs/README.md`; `integrations/_internal/registry.ts`
- Artifact ambiguity risk: `browser-core.zip` may be stale packaging or operator-owned distribution material. It should not be deleted unless reference checks and operator intent make that safe. `C:/Users/ijura/.claude/skills/browser-core.zip`

# Simpler Alternative

The smaller acceptable plan is to limit implementation to docs/prose cleanup plus baseline verification, with no code reshaping except mechanical formatting or duplicated prose removal. That would reduce risk but leave the code-quality half of the leaf mostly deferred, so it is only appropriate if baseline tests are unstable or if the browser-core/integration code reveals too much hidden behavior to polish safely in this issue. `.claude/docs/quality-standards.md`

# Checklist

- [ ] Record baseline results for `bun run browser-core:test`, `bun run browser-core:test-render`, `bun run browser-core:install-verify`, and `bun run integrations:verify`; classify failures as environment, pre-existing product behavior, or true blocker before editing. `package.json`
- [ ] Freeze the complete `COMMAND_MAP` key set before edits and compare it after edits, including the newer device/input/navigation helper commands. `.claude/browser-core/scripts/browser-core.mjs`
- [ ] Preserve the browser-core install payload boundary: shipped files remain `SKILL.md` and `scripts/`; dev-only files remain unshipped. `.claude/browser-core/README.md`
- [ ] Preserve the browser-core engine split: CDP control and managed-CDP render stay behind the unified adapter; consumers do not choose engines directly. `.claude/browser-core/SKILL.md`
- [ ] Preserve browser-core typed error serialization and observable NDJSON behavior unless a separate issue explicitly changes it. `.claude/browser-core/scripts/cdp-core.mjs`; `.claude/browser-core/scripts/render.mjs`
- [ ] Preserve integrations' capability-block model: no `kind` discriminator, no new root config keys, no registry side channel, and no package-level edits for a single integration. `integrations/docs/integration-contract.md`; `integrations/_internal/config.ts`; `integrations/_internal/registry.ts`
- [ ] Keep command-bearing integrations on `bun run integration <slug> <command>` and preserve write-command confirmation behavior. `integrations/_runner.ts`
- [ ] Keep config-only and CLI integrations within the existing verifier expectations, including docs and `SETUP.md` requirements. `integrations/verify.ts`
- [ ] Investigate `C:/Users/ijura/.claude/skills/browser-core.zip` by reference search and operator-visible role; either document it as retained or remove it only with evidence. `C:/Users/ijura/.claude/skills/browser-core.zip`
- [ ] End with mirror parity: run install/verify and a recursive no-index diff across the two global browser-core skill folders. `.claude/browser-core/scripts/install.mjs`; `.claude/browser-core/scripts/verify-install.mjs`
- [ ] Add per-file parity notes for every changed code or agent-prose file, explaining why observable bridge behavior is unchanged. `.claude/docs/quality-standards.md`

## Rebuttal Addendum

Claude's independent position finds a material gap in my initial framing: mirror parity alone is not sufficient, because the two global browser-core mirrors are byte-identical to each other while stale against the repo dev home. The repo adapter exposes 26 canonical operations, including `set_geolocation`, device overrides, input helpers, navigation helpers, and `render_pdf`, while the global adapter exposes 14 and still describes the render path as Playwright-backed. `.claude/browser-core/scripts/browser-core.mjs`; `C:/Users/ijura/.claude/skills/browser-core/scripts/browser-core.mjs`; `C:/Users/ijura/.claude/skills/browser-core/SKILL.md`

I agree with Claude that the synthesis must make the repo-to-global relationship explicit before implementation. The repo browser-core README says the shipped form lives in both global skill homes after `browser-core:install`, and its installer/verifier payload is `SKILL.md` plus `scripts/`; that supports a source-of-truth rule of repo dev home -> installed globals rather than treating the stale global scripts as separate first-class source. `.claude/browser-core/README.md`; `.claude/browser-core/scripts/verify-install.mjs`

Where I would sharpen Claude's fork is the default. I would not make "document drift" the default path unless the operator explicitly rejects propagation. Leaving the global mirrors stale under the same phase/version story preserves today's behavior, but it makes the issue's requested outcome impossible: the brief asks for repo browser-core and both global browser-core skill mirrors to be polished with bridge behavior preserved, and the live repo contract now includes the 26-operation adapter map. `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/planning/plan.md`; `.claude/browser-core/tests/unit/adapter.test.mjs`

The safer synthesis wording is: baseline current global behavior, record the 14-vs-26 drift as a pre-existing finding, polish the repo dev home, run the sanctioned install propagation into both globals, and then verify both globals are byte-identical and match the repo-shipped payload. If implementation discovers that propagation would break an operator-owned workflow, stop and record that as a blocker rather than silently switching to installed-truth documentation. `.claude/browser-core/scripts/install.mjs`; `.claude/browser-core/scripts/verify-install.mjs`

I disagree with one integration freeze detail in Claude's position. There is no live integration `kind` taxonomy to freeze as `http-runner|cli-shellout`; the docs say there is no kind discriminator, `IntegrationConfig` has no `kind` field, and the runner tests reject `kind` as an unknown root field. The frozen integration contract should remain the capability-block model: universal `integration` and `status`, optional `profiles`, `auth`, `commands`, `cli`, and `settings`, with unknown root fields rejected. `integrations/docs/integration-contract.md`; `integrations/_internal/types.ts`; `integrations/_internal/config.ts`; `integrations/tests/runner.test.ts`

I also agree that `browser-core.zip` stays an investigation item, not a cleanup task. It exists beside the Claude global folder, is absent beside the Codex global folder, and is not part of the install verifier's required payload, so deletion needs evidence beyond this planning pass. `C:/Users/ijura/.claude/skills/browser-core.zip`; `.claude/browser-core/scripts/verify-install.mjs`

For synthesis, I would keep Claude's concrete code findings as implementation candidates, not as mandatory micro-edits unless they survive the behavior-preserving bar. The governing planning decision should be the source-of-truth and propagation rule; individual JSDoc, duplicate helper, silent-catch, and prose cleanups can be sequenced under that rule with the four verification lanes as parity instruments. `.claude/docs/quality-standards.md`; `package.json`

## Rebuttal of Rebuttal Addendum

Claude's rebuttal usefully separates two questions that my independent lane compressed: "Are the two global mirrors byte-identical?" and "Do the global mirrors match the repo dev home?" The first is currently true; the second is currently false. I agree synthesis should preserve that distinction explicitly, because an across-global diff can pass while the installed skill remains stale against the repo source. `C:/Users/ijura/.claude/skills/browser-core/scripts/browser-core.mjs`; `C:/Users/ijura/.codex/skills/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/browser-core.mjs`

I also accept Claude's two contract corrections. The frozen integration contract is the no-kind capability-block model, and Hyperframes' extra fields live inside the allowed `settings` bucket rather than exposing an unknown-root-field validator gap. Those points should be adopted directly in synthesis and should replace any stale `IntegrationKind` or hyperframes-validator wording from either consultant file. `integrations/docs/integration-contract.md`; `integrations/_internal/config.ts`; `integrations/verify.ts`; `integrations/hyperframes/config.yaml`

My remaining disagreement is the default posture for the mirror lane. Claude is right that "run the installer" is not equivalent to "edit stale globals in place"; it propagates the repo's 26-operation payload into installed skill homes that currently expose 14 operations. But the repo README and installer define that propagation as the sanctioned relationship for this subsystem, and the issue brief explicitly includes both global mirrors in scope. Treating stale globals as a durable installed-truth branch would preserve today's behavior by preserving a known drift, not by preserving the intended bridge contract. `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`; `.claude/browser-core/tests/unit/adapter.test.mjs`

So I would phrase the synthesis gate this way: baseline the current globals, record the 14-vs-26 drift and version collision as pre-existing, then choose repo-dev-home -> sanctioned install -> two byte-identical globals as the planned path. If the operator wants the stale installed behavior intentionally frozen, or if baseline evidence shows propagation would break an operator-owned workflow, that becomes the explicit exception and should be recorded as a blocker or operator choice. The default should not be "document drift"; the default should be "repair drift through the existing install lane, with an escape hatch for an explicit freeze." `.claude/browser-core/scripts/verify-install.mjs`; `package.json`

Claude's per-file truth-source rule is still useful, but only as a phase-sensitive rule: before propagation, global docs must describe the installed 14-operation build; after propagation, global docs should describe the repo-shipped payload because the installed payload has been replaced. That avoids the real danger Claude names, which is copying repo docs onto stale code without installing the matching scripts. `C:/Users/ijura/.claude/skills/browser-core/SKILL.md`; `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`

For synthesis, the clean merge is therefore: adopt Claude's staleness report, version-collision finding, truth-source caution, integration correction, and hyperframes correction; adopt Codex's source-of-truth rule, payload-boundary constraint, complete adapter-map freeze, and "propagate unless explicitly blocked" default. That gives implementation a visible fork without turning the stale global build into a parallel long-term source. `.claude/docs/quality-standards.md`; `.claude/browser-core/scripts/verify-install.mjs`; `integrations/docs/integration-contract.md`

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and live codebase grounding; peer consultant file intentionally not read.
- Codex planning rebuttal written against Claude's independent position; Claude's rebuttal addendum intentionally not read.
- Codex deeper planning rebuttal written against Claude's rebuttal addendum after explicit operator request for a rebuttal-of-rebuttal.

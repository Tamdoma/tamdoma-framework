# Position

The current implementation brief is still a scaffold, so implementation planning should be derived from the synthesized planning brief rather than treated as execution-ready. The planning decision is clear enough to support an implementation plan: baseline first, polish the repo dev home and integrations in place, then propagate the repo browser-core payload through the sanctioned installer into both global mirrors. `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/planning/plan.md`; `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`

My implementation position is that this leaf should be handled as a behavior-preserving bridge cleanup with one narrow sanctioned behavior change: replacing stale installed browser-core mirrors with the repo-shipped payload after repo work is complete. The repo dev home already defines the shipping boundary as `SKILL.md` plus `scripts/`, and the installer already targets both `~/.claude/skills/browser-core/` and `~/.codex/skills/browser-core/`, so implementation should reuse that lane instead of editing globals as an independent source. `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`

The strongest guardrail is the existing adapter contract. The repo adapter exposes 26 canonical operations and `adapter.test.mjs` asserts that exact set, while both global installs currently expose 14 operations and still carry Playwright-era prose. That makes the mirror lane a payload-drift repair, not an open-ended API redesign. `.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/tests/unit/adapter.test.mjs`; `C:/Users/ijura/.claude/skills/browser-core/SKILL.md`; `C:/Users/ijura/.codex/skills/browser-core/SKILL.md`

The integrations lane should be lighter-touch than the browser-core lane. The live contract is already the no-kind capability-block model: `integration` and `status` are universal, optional blocks declare capability, and unknown root fields are rejected. Implementation should preserve that model, polish only current docs/code that still violates quality standards, and avoid resurrecting retired findings from the pre-revamp tree. `integrations/docs/integration-contract.md`; `integrations/_internal/types.ts`; `integrations/_internal/config.ts`; `integrations/tests/runner.test.ts`

# Recommended Direction

Rewrite `implementation/plan.md` into an execution-grade plan with four ordered workstreams:

1. Baseline all verification and drift evidence before edits.
2. Polish repo browser-core and integrations inside their existing boundaries.
3. Run the sanctioned browser-core install once after repo work is green.
4. Prove mirror parity, repo-payload match, and unchanged runtime contracts.

The baseline workstream should record results for `bun run browser-core:test`, `bun run browser-core:test-render`, `bun run browser-core:install-verify`, `bun run integrations:verify`, `.claude/browser-core` `npm run typecheck`, and `bun test integrations/tests`, with skipped environment-dependent render tests recorded as baseline facts. `package.json`; `.claude/browser-core/package.json`

For browser-core repo polish, the implementation plan should make `COMMAND_MAP` and its tests the inner-loop freeze point. Code edits should be limited to behavior-preserving Part I candidates that can be typechecked and tested: narrow JSDoc `any` cleanup where safe, possible `sleep` dedup if it does not introduce a new cross-module abstraction burden, `waitForDevToolsActivePort` readability only if timing stays fixed, and ledgering catch sites whose semantics cannot be changed in this leaf. `.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/cdp-core.mjs`; `.claude/browser-core/scripts/render.mjs`; `.claude/browser-core/tests/unit/adapter.test.mjs`; `.claude/docs/quality-standards.md`

For browser-core docs, the highest-value repo doc fix is completing the repo `SKILL.md` operation table to match the 26-operation adapter surface, then removing the dead `BROWSER_CORE_PROFILE_DIR` prose only after zero-reference evidence is recorded. The installed global docs should not be separately hand-edited before install; after install, they should match the repo payload by construction. `.claude/browser-core/SKILL.md`; `.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/install.mjs`

For integrations, implementation should preserve the single config contract and existing runner shape. The plan should focus review on `integrations/_internal/config.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts`, the four canonical docs under `integrations/docs/`, and per-integration configs/readmes only where live wording conflicts with the current capability-block model. `integrations/docs/README.md`; `integrations/docs/add-integration.md`; `integrations/docs/app-api-contract.md`; `integrations/docs/integration-contract.md`; `integrations/_internal/config.ts`; `integrations/_internal/registry.ts`; `integrations/_runner.ts`

The reinstall workstream should be a gate, not a general edit license: run the repo installer once, verify `verify-install.mjs`, diff the two global mirrors, and diff installed payload files against `.claude/browser-core/SKILL.md` plus `.claude/browser-core/scripts/`. Dev-home-only files such as README, package metadata, jsconfig, tests, and any adjacent zip are outside the shipped payload unless evidence says otherwise. `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`; `.claude/browser-core/scripts/verify-install.mjs`

# Risks

The main risk is accidentally making the stale global install look correct without actually installing the matching scripts. That would create a worse split-brain state: docs describing 26 CDP-backed operations over a 14-operation Playwright-era payload. The implementation plan should explicitly forbid global doc copying before install. `C:/Users/ijura/.claude/skills/browser-core/SKILL.md`; `C:/Users/ijura/.codex/skills/browser-core/SKILL.md`; `.claude/browser-core/scripts/install.mjs`

The second risk is treating broad quality findings as permission to alter runtime semantics. Silent catch sites, typed error serialization, NDJSON event names, environment variables, integration command names, config root fields, and adapter operation names are observable contracts; violations should be ledgered when they cannot be safely repaired without changing behavior. `.claude/docs/quality-standards.md`; `.claude/browser-core/scripts/cdp-core.mjs`; `.claude/browser-core/scripts/render.mjs`; `integrations/_internal/config.ts`; `integrations/_runner.ts`

The third risk is stale implementation work from round-one integration findings. Hyperframes extra data lives under the allowed `settings` bucket, Lens uses the live `/v1` auth shape with configured `exchange_path` and `token_field`, and the tests already reject the deleted `kind` taxonomy. The implementation brief should name those as preserved current state, not as tasks to "fix." `integrations/hyperframes/config.yaml`; `integrations/lens/config.yaml`; `integrations/tests/runner.test.ts`

The fourth risk is verifier interpretation. Some browser-core render integration tests depend on local Chrome availability, so a skipped or environment-blocked lane should be recorded with exact output rather than treated as success-shaped proof. `package.json`; `.claude/browser-core/package.json`

# Simpler Alternative

The simpler safe alternative is to make implementation synthesis a repo-browser-core-only plan and defer integrations plus global reinstall. I do not recommend that default because it fails the planning decision and leaves the stale installed skill as a known drift, but it is the smallest fallback if baseline evidence proves the reinstall would break an operator-owned workflow. `.claude/browser-core/README.md`; `.claude/browser-core/scripts/install.mjs`; `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/planning/plan.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into the four-workstream execution plan above, carrying forward the operator-locked reinstall verdict and the blocker escape.
- [ ] Define baseline commands exactly: `bun run browser-core:test`, `bun run browser-core:test-render`, `bun run browser-core:install-verify`, `bun run integrations:verify`, `cd .claude/browser-core && npm run typecheck`, and `bun test integrations/tests`.
- [ ] Require pre-edit drift evidence: repo/global op counts, missing global operations, version collision, Playwright-era global prose, and mirror-to-mirror byte parity.
- [ ] Freeze browser-core runtime tokens: 26 `COMMAND_MAP` names, typed error JSON behavior, NDJSON `render.start` / `render.ok`, and documented environment variables except dead entries removed with zero-reference evidence.
- [ ] Bound browser-core edits to repo dev home first; do not hand-edit global mirrors before the sanctioned install.
- [ ] Bound integrations edits to live contract surfaces; preserve no-kind capability blocks, `settings` passthrough, declared-command exact-match validation, write guard, and auth exchange behavior.
- [ ] After repo work is green, run the installer once and verify both global mirrors are byte-identical and match repo-shipped payload.
- [ ] Require a deferred-findings ledger for behavior-changing candidates, unsafe catch semantics that cannot be changed here, and the `browser-core.zip` disposition.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in three concrete ways that should be adopted in synthesis. First, it names the dev-home `npm run typecheck` lane explicitly, which is the right instrument for the proposed JSDoc cleanup because the repo-root browser-core scripts do not include that typecheck directly. `.claude/browser-core/package.json`; `package.json`

Second, it correctly adds the installed-skill hook presence test to the baseline and post-install gates. The repo `hooks:selftest` script ends with `bun .claude/hooks/tests/test-browser-core-install.ts`, and that test verifies that at least one global `browser-core` install is present while leaving live Chrome readiness to `browser-core:install-verify`. `package.json`; `.claude/hooks/tests/test-browser-core-install.ts`

Third, it sharpens the reinstall ordering: install should run after repo work is green, and if later review fixes touch `SKILL.md` or any shipped `scripts/*.mjs`, install and parity verification must run again against the final payload. That matches the actual payload boundary: shipped form is repo `SKILL.md` plus `scripts/`, and `install.mjs` copies that payload to both global mirrors. `.claude/browser-core/package.json`; `.claude/browser-core/scripts/install.mjs`

The main correction is that Claude overstates the installer risk when it says the global writes have no rollback. The live installer does attempt cross-target rollback for targets already completed if a later target fails, but it is not a git-backed rollback and it deliberately avoids per-target stage-and-rename atomicity on Windows. The implementation plan should preserve Claude's caution while wording the risk precisely: global writes are externally visible, mostly outside version control, and have best-effort installer rollback rather than full transactional safety. `.claude/browser-core/scripts/install.mjs`

The second correction is around the proposed `sleep` dedup. Claude describes it as one import plus one deletion because `render.mjs` already imports from `cdp-core.mjs`, but `sleep` is currently a module-local constant in both files and is not exported from `cdp-core.mjs`. Dedup would therefore require expanding the exported helper surface or creating another shared primitive, so it should stay a behavior-gated optional candidate, not a required step. `.claude/browser-core/scripts/cdp-core.mjs`; `.claude/browser-core/scripts/render.mjs`; `.claude/docs/quality-standards.md`

I agree with Claude's tighter six-step execution order if synthesis folds in those corrections. The merged plan should keep Codex's source-of-truth rule and payload-match acceptance, add Claude's hook selftest and C-fix reinstall rerun rule, keep integrations light-touch against the no-kind capability-block contract, and avoid promising specific code reshapes until baseline plus typecheck/test evidence proves them safe. `.claude/browser-core/tests/unit/adapter.test.mjs`; `integrations/docs/integration-contract.md`; `integrations/_internal/config.ts`; `integrations/_runner.ts`

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding only; peer implementation file intentionally not read.
- Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum intentionally not read.

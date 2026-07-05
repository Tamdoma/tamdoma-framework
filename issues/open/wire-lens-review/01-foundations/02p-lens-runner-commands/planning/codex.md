# Position

The plan should proceed as a narrow Lens integration expansion on top of the command model that already exists: one command string, one command file, one result object, and explicit registration in both `config.yaml` and `index.ts`. The generic runner accepts exactly one command positional after the integration name, ignores no declared subcommand grammar, validates command names against `config.yaml`, and applies `writeCommands`, `artifactScopedCommands`, and `credentialTolerantCommands` from the module export. `integrations/_runner.ts`; `integrations/_internal/registry.ts`; `integrations/lens/index.ts`; `integrations/lens/config.yaml`

The live branch already contains the dependency seam this leaf was waiting for: `mint-key` and `rotate-key` use the partner API key command-locally, are credential-tolerant, and bypass runner-managed project-key exchange. That confirms the right implementation shape for project/domain/review-link/partner provisioning commands: reuse `exchangeLensPartnerSession`, add focused command modules, and keep the generic runner unchanged. `integrations/lens/commands/mint-key.ts`; `integrations/lens/commands/rotate-key.ts`; `integrations/lens/shared.ts`; `integrations/docs/integration-contract.md`

The planning brief is directionally right but slightly stale. It says the README documents exactly four commands; live docs/config/code now declare six because `mint-key` and `rotate-key` landed. That does not weaken the issue. It narrows the missing surface to the publish/provision commands: project ensure, domain ensure, review-link ensure, partner mockup_host ensure, and upload. `integrations/lens/README.md`; `integrations/lens/config.yaml`; `integrations/lens/index.ts`

# Recommended Direction

Use five narrow hyphenated commands instead of noun-first subcommands or one composite publish-prep command:

- `project-ensure`
- `domain-ensure`
- `review-link-ensure`
- `partner-ensure-mockup-host`
- `upload`

Hyphenated command names fit the current runner and match the existing `mint-key` / `rotate-key` naming precedent, while noun-first names such as `project ensure` would require a generic runner grammar change that this leaf does not need. `integrations/_runner.ts`; `integrations/lens/index.ts`; `integrations/lens/config.yaml`

Keep the provisioning commands partner-key based and command-local. They are bootstrapping surfaces that may run before a project key exists, so they fit the same narrow `credentialTolerantCommands` category as `mint-key`; every one that can write must also be listed in `writeCommands` and require `--confirmed-by-user true`. `integrations/docs/integration-contract.md`; `integrations/_runner.ts`; `integrations/lens/commands/mint-key.ts`; `integrations/lens/commands/rotate-key.ts`

Do not add a generic per-command scope configuration in this leaf. The current integration contract exposes one runner-managed `auth.required_scopes` set, while partner-key commands already own their requested scopes through command-local exchange; if `upload` can run with the normal project key, use the runner-managed exchange and document its required scope in the Lens README, and if the Lens route requires partner auth, make `upload` command-local for that specific route rather than changing the generic runner. `integrations/docs/integration-contract.md`; `integrations/_runner.ts`; `integrations/lens/shared.ts`

For `client_slug`, prefer Lens-owned derivation and collision handling. The framework runner should send the stable project identity inputs the Lens API contract requires, then trust the returned slug and persist it in the command artifact; duplicating `deriveClientSlug` framework-side would create a second slug authority and make per-partner collision suffixing easy to drift. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

For upload, plan around replace-the-folder semantics for the project mockup folder. Publishing audited variants and later publishing the canon should not leave stale HTML from an earlier round; if the Lens-side route lands as additive-only, this framework leaf should stay blocked until the route exposes delete/replace semantics or a precise manifest-based deletion contract. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

For review links, implement ensure/reuse rather than always create. Stable client-facing URLs fit the operator-gated review loop better than minting a fresh URL per publish, and the command can still create when no active link exists for the expected gallery `start_url`. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

# Risks

- **Runner-shape creep:** noun-first commands or a composite mode would pull this leaf into generic CLI semantics. The current command registry is intentionally exact-match and file-backed, so the smallest safe change is adding command files and declarations only under `integrations/lens/`. `integrations/_runner.ts`; `integrations/_internal/registry.ts`; `integrations/docs/integration-contract.md`
- **Scope-model mismatch:** the brief asks for per-command scope declarations, but the current config model has only integration-wide `auth.required_scopes`. Treat per-command scope needs as command-local implementation details or README documentation unless a separate issue deliberately changes the generic contract. `integrations/lens/config.yaml`; `integrations/docs/integration-contract.md`; `integrations/_runner.ts`
- **Stale upload residue:** additive uploads can leave old variants or stale canon files visible to clients. The upload command should not ship live verification until the Lens route contract proves folder replacement or equivalent deletion behavior. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`
- **Unverified sibling API details:** the phase brief cites `tamdoma-lens` route and data-model files, but that sibling repo is not present in this checkout, so implementation must re-confirm exact route paths, auth scopes, body shapes, idempotency codes, and review-link constraints before coding against them. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`
- **Secret leakage:** key bootstrap already avoids returning plaintext credentials in JSON results; new partner-key commands must keep that discipline for project ids, returned links, and artifacts, and must never print or persist partner/project API keys. `integrations/lens/commands/mint-key.ts`; `integrations/lens/commands/rotate-key.ts`; `integrations/lens/shared.ts`

# Simpler Alternative

Skip the composite provisioning command entirely and let the later `dev-lens-connector` skill compose the narrow commands in order. This keeps leaf 02 responsible for runner primitives only, while leaf 04 owns orchestration, HALT flows, operator prompts, and retry sequencing. `issues/open/wire-lens-review/SERIES.md`; `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

If synthesis wants an operator-friendly one-shot later, add it in the connector skill as an orchestration subroutine over the narrow commands, not as another Lens runner mode. That preserves the integration runner's existing single-purpose command pattern. `integrations/lens/commands/project.ts`; `integrations/lens/commands/pull.ts`; `integrations/lens/commands/resolve.ts`

# Checklist

- [ ] Update the implementation plan to name hyphenated commands and avoid noun-first subcommand grammar.
- [ ] Add one command module per new command under `integrations/lens/commands/`.
- [ ] Register every new command in `integrations/lens/config.yaml` and `integrations/lens/index.ts`; keep registry exact-match behavior green.
- [ ] Put all provisioning writes in `writeCommands`; require `--confirmed-by-user true` even for idempotent ensure commands.
- [ ] Put partner-key bootstrap/provisioning commands in `credentialTolerantCommands` only when they truly cannot rely on an existing project key.
- [ ] Reuse `exchangeLensPartnerSession`, `lensRequestJson`, `lensProjectRoute`, and boundary parsers instead of adding a second HTTP helper stack.
- [ ] Persist machine-readable artifacts under `.temp/integrations/lens/`, with command-specific filenames that do not collide with `annotations.latest.{json,md}`.
- [ ] Use Lens-returned `client_slug` as authority and record it in project/domain/review-link/upload artifacts.
- [ ] Implement `review-link-ensure` as reuse-then-create for the gallery `start_url`.
- [ ] Block `upload` implementation or live verification until the Lens-side route contract is available and supports replacement semantics.
- [ ] Extend Lens tests for command registration, write guards, credential-tolerant partner exchange, plaintext-free errors, idempotent ensure behavior, and artifact output shape.
- [ ] Run the existing integration test surface after implementation, including Lens command tests and registry/runner tests.

## Rebuttal Addendum

Claude's independent position is mostly aligned with the host-codebase reality: keep this leaf to narrow runner commands, reuse the partner-key command-local exchange, keep the generic runner unchanged, and re-confirm the sibling Lens API contract through the documented `/v1/openapi.json` discovery lane before implementation locks request shapes. `integrations/lens/README.md`; `integrations/lens/shared.ts`; `integrations/_runner.ts`

I agree with Claude's correction on command grammar and would revise my earlier `project-ensure` naming recommendation. The runner consumes exactly one command positional after the integration slug and the shipped write/bootstrap commands use verb-noun hyphenated names, so `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link`, and `upload` fit better than noun-first examples or my earlier noun-verb flat tokens. `integrations/_runner.ts`; `integrations/lens/config.yaml`; `integrations/lens/index.ts`

I also agree that the four ensure commands should not use runner-managed artifact scoping. `artifactScopedCommands` calls `resolveLensArtifactId`, which reads `LENS_PROJECT_ID_PROD`; that is wrong for `ensure-project` and fragile for any bootstrap command that exists to establish or report the project id. The safer implementation is unscoped runner artifacts at `.temp/integrations/lens/` plus command-owned project subdirectories only after the response supplies a project id. `integrations/_runner.ts`; `integrations/lens/shared.ts`

The main place I push back is upload. Claude says that if Lens lands additive-only, the framework can ship additive and record the stale-file limitation. I think that would miss the acceptance contract: the review loop republishes variants and canon over time, and stale HTML remaining under the client slug can make the client see files from a previous round. If the Lens route is additive-only, this leaf should keep `upload` blocked as a complete publish command until Lens exposes replacement semantics or a manifest-based delete contract; shipping an additive uploader is only acceptable as a consciously reduced, not-done interim and should not satisfy this issue's `upload` acceptance. `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

One smaller caution: Claude's `ensure-project` "prints the project id for the operator to paste into `.env`" is reasonable only as terminal guidance, not as a secret-style reveal convention. Project ids are operational settings, not plaintext credentials; the command result and artifact should carry the id and returned `client_slug` machine-readably so leaf 04 can continue automation without scraping terminal prose. `integrations/docs/integration-contract.md`; `integrations/lens/README.md`; `integrations/_internal/types.ts`

For synthesis, I would adopt Claude's command names and artifact-scope correction, keep both consultants' shared position against composite orchestration, and preserve my stricter upload gate. The resulting decision should be: flat `ensure-*` primitives now, no generic runner changes, no declarative per-command scope model, OpenAPI confirmation before coding route details, and `upload` complete only when the Lens route can prevent stale mockup residue. `integrations/docs/integration-contract.md`; `integrations/lens/README.md`; `integrations/_runner.ts`

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal correctly catches the remaining naming issue. The command set should be `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link`, and `upload`; that is both parseable by the one-positional runner and closer to the existing verb-first `mint-key` / `rotate-key` surface than my initial `project-ensure` wording. `integrations/_runner.ts`; `integrations/lens/config.yaml`; `integrations/lens/index.ts`

I also accept Claude's credential-path correction for the ensure set. My earlier "only when they truly cannot rely on an existing project key" phrasing leaves too much room for a split implementation, while the operator-locked bootstrap case requires all four ensure commands to run before a project key may exist; the implementation plan should therefore make all four ensure commands partner-key, command-local, and credential-tolerant, with no runner-managed exchange path for those commands. `integrations/docs/integration-contract.md`; `integrations/lens/README.md`; `integrations/lens/commands/mint-key.ts`; `integrations/lens/shared.ts`

Claude's artifact-scope point is not a dispute with my rebuttal, but synthesis should still spell it out because it is easy to regress during implementation: none of the provisioning commands should join `artifactScopedCommands`, since runner-managed scoping calls `resolveLensArtifactId`, which reads `LENS_PROJECT_ID_PROD` before `ensure-project` has had a chance to establish or report the project id. `integrations/_runner.ts`; `integrations/lens/shared.ts`

Two calibrations are fair. First, my independent-position wording around secret leakage was too broad if read as "never print anything sensitive"; the shipped key commands intentionally print a plaintext key once while keeping the JSON result and errors plaintext-free, so the real invariant is "one-time plaintext can go to the terminal, never to artifacts or error text." `integrations/lens/shared.ts`; `integrations/lens/commands/mint-key.ts`; `integrations/tests/lens.test.ts` Second, a Lens test surface does exist and should be extended when these commands land. `integrations/tests/lens.test.ts`

I still disagree on upload completion. Claude is right that the framework should not guess an unbuilt sibling route, and an additive upload adapter could be useful as an interim command after the route exists. But it should not satisfy this leaf's upload acceptance unless the plan is deliberately narrowed, because the review loop republishes the mockup folder over time and stale files left under the client slug can make the served review state differ from the current canon. The synthesis should phrase the gate as: implement `upload` only from the confirmed `/v1/openapi.json` contract; count the issue done only if the route supports folder replacement, manifest-based deletion, or another confirmed stale-file prevention mechanism; if Lens lands additive-only, either mark upload partial/blocked or make the reduced first-publish-only behavior an explicit user-approved scope change. `integrations/lens/README.md`; `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent planning position written from the phase brief and live Lens integration surfaces; sibling `tamdoma-lens` files cited by the brief were not present in this checkout.
- 2026-07-05: Codex rebuttal addendum written after reading Claude's independent planning position; adopted the flat verb-noun `ensure-*` naming correction and kept the stricter upload-completeness gate.
- 2026-07-05: Codex rebuttal-of-rebuttal addendum written after reading Claude's rebuttal; accepted the remaining naming, credential-path, artifact-scope, reveal, and test-surface corrections while preserving the stricter upload-completeness gate.

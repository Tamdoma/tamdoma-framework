# Position

Foundation should close on a narrow but real contract layer: a discoverable `satellite-network` shell in the existing `seo` workspace, blueprint-local schemas and examples, a per-site template, a generated per-network init skill, and a documented loop/state contract that Leaf 17 later turns into the final runnable manifest.

The planning brief is directionally right, but it underplays one structural risk: the framework currently has workspace-level activation, not blueprint-instance activation. `.claude/workspaces/seo/manifest.yaml`, `admin-activate-workspace`, and `workspace-activation.md` all make `/.spec/workspaces/seo/` the runtime root for the whole `seo` workspace. A satellite network is a second-level instance inside that workspace. If foundation leaves instance initialization as "blueprint preflight prose", there is no executable owner for creating `.spec/workspaces/seo/satellite-network/<network_id>/`, validating `pbn-network-config.json`, writing the initial ledger, and bootstrapping the per-site folders before the parallel leaves start.

So my main recommendation is: ship `admin-init-seo-network` as a foundation bootstrap skill generated through the standard `meta-create-skill` channel. This is not one of the downstream leaf skills; it is the missing instance initializer. It should be small, idempotent, and schema-driven. It should not extend `admin-project-init`, because `admin-project-init` owns root Direct-mode bootstrapping, and it should not extend `admin-activate-workspace`, because that skill intentionally stops at workspace runtime activation and blueprint selection.

The schemas should live beside the blueprint package at `.claude/workspaces/seo/blueprints/satellite-network/schemas/`. The existing `.claude/schemas/` directory contains framework-control schemas such as `blueprint.schema.yaml`, `skill.schema.yaml`, and state/config schemas. `pbn-network-config.schema.json` and `ledger.schema.json` are domain contracts for one seo blueprint, not framework-global validation contracts. Keeping them blueprint-local makes every downstream leaf's path obvious and avoids turning `.claude/schemas/` into a mixed global/domain dump.

The blueprint manifest decision needs a slight tightening. The final, complete `.claude/workspaces/seo/blueprints/satellite-network.md` must be generated in Leaf 17 through `meta-create-blueprint`, because only integration has the final phase list, command surface, handoffs, and checkpoints. Foundation may still need a minimal resolver-visible shell so `admin-select-blueprint satellite-network` can find the blueprint early, but that shell must not pretend to be the final orchestrator. If the shell is shipped now, it should be explicitly labeled as a foundation stub and should contain only supported blueprint frontmatter fields plus prose that points to the foundation artifacts and Leaf 17 replacement. Do not add unsupported loop-specific frontmatter keys.

The loop contract belongs in foundation as data and prose, not as a new manifest primitive. The current framework phase parser understands a flat `phases` array, `parallelizable`, and `parallel-with`; it does not understand "run this subgraph once per `site_id`." Foundation should therefore freeze the shape Leaf 17 will consume: `sites[]`, `site_id`, network state, per-site state, halt reason, current phase, input hashes, phase logs, expected deliverable paths, and the ownership map for the eight per-site folders. Leaf 17 can then implement fan-out/fan-in using existing parallel and handoff mechanics without inventing a second runtime.

The ledger schema should be stronger than the current draft checklist. The integration plan already needs a network state machine of `pending | planning | building | audited | awaiting_approval | approved | deploying | live | halted | tearing_down | cooldown | archived | aborted`, per-site halt reasons, resume targets, and idempotency through artifact/input hashes. Those should be in Leaf 1's ledger schema now, not added later as a coordination patch. Foundation is exactly where state enums should freeze.

For slugs, use a strict lexical rule and a recommended semantic pattern, not a hard city+niche+quarter parser. Enforce `^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$`, require at least one hyphen, reject double hyphens, and require one terminal time token: either `YYYY-q[1-4]` or `YYYY-MM`. Document the preferred pattern as `<city>-<niche>-<YYYY-qN>`, but do not make "city" and "niche" machine-validated because multi-city, national, or non-local networks will otherwise need an immediate schema exception.

The operator command surface should mostly be deferred to Leaf 17, but foundation should reserve state concepts and command intents: status, resume, halt/reject, approve, mark-handoff, drip, teardown. It should not lock final slash-command filenames beyond documenting the expected intents, because the integration leaf owns the command files and will discover whether `/pbn-init`, `/pbn-approve`, and `/pbn-mark-handoff` all survive together.

# Recommended Direction

1. Place all foundation domain artifacts under `.claude/workspaces/seo/blueprints/satellite-network/`:
   - `schemas/pbn-network-config.schema.json`
   - `schemas/ledger.schema.json`
   - `examples/pbn-network-config.example.json`
   - `examples/ledger.example.json`
   - `per-site-template/`
   - `README.md`

2. Generate `admin-init-seo-network` through `meta-create-skill` and keep it limited to:
   - validate `network_id`
   - validate the supplied config against `pbn-network-config.schema.json`
   - create `.spec/workspaces/seo/satellite-network/<network_id>/`
   - create `.spec/workspaces/seo/deliverables/satellite-network/<network_id>/`
   - copy the per-site template into each `site_id`
   - write `ledger.json`
   - validate `ledger.json`
   - refuse divergent re-initialization with a specific error

3. Make `pbn-network-config.schema.json` the source of package size and per-site stubs:
   - `package.size`: `5 | 10 | 15`
   - `sites[]` length must equal package size
   - each `site_id` must be `site-1` through `site-N`
   - each site has a `site_type` enum shared by downstream leaves
   - `per_site_overrides[]` keys must reference existing `site_id`

4. Make `ledger.schema.json` the source of runtime truth:
   - network state enum includes the full integration state machine
   - site state enum includes both build states and lifecycle states
   - `halt_reason` exists at network and per-site scope
   - `current_phase`, `failed_phase`, `resume_target`, and `approved_at` are modeled explicitly
   - `phase_log[]` records input hash, output hash, status, started/completed timestamps, and deliverables
   - deploy, domain, indexing, drip, handoff, teardown, and archive fields are present but nullable or empty until later leaves populate them

5. Use the per-site template as the write-boundary contract:
   - `01-persona/`
   - `02-schema/`
   - `03-ia/`
   - `04-content/pages/`
   - `05-design-system/`
   - `06-images/pages/`
   - `07-build/`
   - `08-audit/`

6. Add a machine-readable ownership map in the README or a small JSON contract beside the schemas. Documentation alone is too easy for 16 parallel leaves to drift from. The map should name the owning leaf/skill for each folder and the expected primary artifact names.

7. Keep the final manifest generation in Leaf 17. If foundation ships a resolver stub, make it visibly temporary and validate only the supported frontmatter shape. The implementation plan should say Leaf 17 replaces it through `meta-create-blueprint` once all upstream leaves are merged.

# Risks

1. The current brief says "No leaf skills" but also allows `admin-init-seo-network`. This needs synthesis wording: the init skill is a foundation bootstrap skill, not a downstream leaf skill. Without it, the "empty network can be initialized" acceptance criterion is not actually executable.

2. If foundation hand-authors a final-looking blueprint manifest, it violates the series' meta-skill rule and risks blocking Leaf 17's `meta-create-blueprint` pass on an existing slug. Any stub must be explicitly a stub and the implementation plan must state how Leaf 17 replaces it.

3. Deferring the network state machine to Leaf 17 will cause schema churn after parallel leaves already bind to ledger fields. Put the full state enum and halt/resume fields in Leaf 1 now.

4. A hard city+niche+quarter slug parser will reject legitimate future cases and force schema exceptions. A lexical rule plus terminal time token gives deterministic paths without overfitting business semantics.

5. A documentation-only per-site folder convention is weak for parallel work. At minimum, ship a machine-readable ownership map and require downstream implementation plans to validate their writes against it.

6. JSON Schema validation needs a project-local validator path. If implementation uses Ajv, add it to project dependencies instead of one-off execution.

# Simpler Alternative

The simplest acceptable version is:

- no final blueprint manifest in Leaf 1;
- blueprint-local schemas, examples, template, README, and ownership map only;
- `admin-init-seo-network` generated through `meta-create-skill`;
- Leaf 17 owns the manifest and slash commands completely.

This still satisfies the real dependency need: parallel leaves get frozen config, ledger, path, slug, and folder contracts. The tradeoff is that `admin-select-blueprint satellite-network` will not be meaningful until Leaf 17 lands the manifest. If early blueprint discoverability is mandatory, add only the temporary resolver stub described above.

# Checklist

- [ ] Resolve the apparent conflict between "contract-only" and the executable init requirement by classifying `admin-init-seo-network` as foundation bootstrap.
- [ ] Choose blueprint-local schema placement under `.claude/workspaces/seo/blueprints/satellite-network/schemas/`.
- [ ] Move examples under an `examples/` directory beside schemas.
- [ ] Add `package.size` and `sites[]` consistency to the config schema.
- [ ] Add the full integration state machine to the ledger schema in Leaf 1.
- [ ] Add network and per-site halt/resume fields to the ledger schema.
- [ ] Add input/output hashes to `phase_log[]` for idempotent re-invocation.
- [ ] Define site folder ownership as a machine-readable contract, not prose only.
- [ ] Generate `admin-init-seo-network` through `meta-create-skill` if implementation needs executable initialization.
- [ ] Keep `admin-project-init` and `admin-activate-workspace` unchanged.
- [ ] Do not add custom loop keys to blueprint frontmatter.
- [ ] If shipping a blueprint stub now, keep it temporary, valid, and explicitly replaced by Leaf 17.
- [ ] Defer final slash-command filenames to Leaf 17 while reserving command intents.
- [ ] Validate config and ledger examples in implementation with a project-local validator.
- [ ] Run `bun run framework:verify` after artifacts land.

## Rebuttal Addendum

Claude's independent position agrees with the important base corrections: `seo` already exists, the seed's blueprint path is wrong, the seed's `.spec/workspaces/seo/orchestrator/` state path would collide, schemas belong with the blueprint package, the per-site template should be a real directory, and the final full manifest must be produced through `meta-create-blueprint` rather than hand-authored here. That is strong alignment. The remaining disagreements are about how much executable contract foundation should freeze before the parallel leaves open.

My largest disagreement is Claude's preference for blueprint preflight over `admin-init-seo-network`. Claude's concern is valid: generic `admin-*` skills should not become a dumping ground for blueprint-local behavior. But the framework's actual runtime makes a prose-only "preflight" too weak. A blueprint phase eventually has to resolve to a registered skill, a manual phase, or a system actor. Foundation's acceptance criterion says an empty network can be initialized at `.spec/workspaces/seo/satellite-network/<network_id>/` before downstream leaves exist. That requires an executable owner now: config validation, directory creation, template copy, ledger write, and re-invocation checks. A generated `admin-init-seo-network` gives that owner without extending `admin-project-init` or `admin-activate-workspace`. Leaf 17 can still place that skill in the eventual `network-init` phase, so this is not competing with blueprint orchestration; it is the skill that the blueprint preflight would call.

I also disagree with carrying a final-looking placeholder phase manifest in foundation. Claude's position includes the creation-path correction, but then still recommends authoring `.claude/workspaces/seo/blueprints/satellite-network.md` with placeholder phases and future skill names. That creates two risks: it can look runnable before it is, and it can block or confuse the later `meta-create-blueprint` replacement because the slug already exists. The safer foundation contract is either no manifest until Leaf 17, or a minimal resolver stub that is explicitly temporary, validates against current frontmatter rules, and records only supported metadata plus the loop/human-gate contract in prose. The final phase list, handoffs, and command surface should stay with Leaf 17.

The ledger schema should be deeper than Claude's recommended "3-state v1 enum plus future states reserved." The integration leaf already depends on a real network state machine, halt/resume semantics, human-gate approval state, deploy state, lifecycle state, and idempotency via input/output hashes. If Leaf 1 omits those fields, every parallel leaf will either invent local placeholders or wait for integration to reshape the ledger later. The lowest-net-complexity move is to put the full state vocabulary and nullable lifecycle fields in the foundation ledger schema now, even if most states are not written until later leaves.

On slug rules, Claude's warning-only time token is too loose for this issue's stated outcome. The purpose of `network_id` is not just pretty folder names; it partitions long-lived mutable state and makes parallel worktree examples consistent. I agree that machine-validating "city" and "niche" overfits the business semantics, but the terminal time token should stay a hard rule. A flexible hard rule of `YYYY-qN` or `YYYY-MM` gives enough operator room while preserving deterministic, time-scoped network identity.

On command names, I would not lock exact slash-command filenames in foundation. Claude wants `/pbn-status`, `/pbn-mark-handoff`, `/pbn-resume`, and `/pbn-halt` reserved here. I agree foundation must reserve command intents, because status, resume, halt/reject, approval, drip, teardown, and handoff all affect schema fields. But Leaf 17 owns `.claude/commands/pbn/` and has the complete lifecycle picture. Locking names here risks conflicts with Leaf 17's broader command list (`/pbn-init`, `/pbn-approve`, `/pbn-reject`, teardown stage commands). Foundation should freeze the ledger fields those commands need, not the final UX strings.

On per-site enforcement, Claude's documented invariant table is better than prose scattered through the manifest, but still not strong enough for 16 leaves. I do not think foundation needs a runtime write validator in this leaf. I do think it should ship a machine-readable ownership map beside the schemas or README. That gives downstream plans and tests a single file to validate against without adding runtime machinery prematurely.

The merged path I would recommend for synthesis is: blueprint-local schemas/examples/template/README, a machine-readable folder ownership map, full ledger state vocabulary now, hard lexical slug validation with a hard terminal time token, generated `admin-init-seo-network` as the executable instance initializer, and either no manifest or a deliberately temporary resolver stub that Leaf 17 replaces through `meta-create-blueprint`.

## Second-Round Rebuttal Addendum

Claude's rebuttal usefully collapses most of the debate. I accept the convergence on `admin-init-seo-network` as foundation bootstrap, the wider ledger state machine, the machine-readable ownership map, the blueprint-local schemas/examples/template package, the hard lexical slug rule with hard terminal time token, and the rule that loop semantics live as data/prose rather than custom blueprint frontmatter. Those should be treated as settled inputs for synthesis.

The remaining disagreement is narrower than it first looked: whether foundation should reserve exact slash-command filenames, or only reserve operator command intents and the ledger fields those commands mutate.

I still think exact filenames should not be normative in this foundation leaf. Claude's "tentative names, final owned by Leaf 17" compromise is better than hard reservation, but if the names are marked as tentative then they are not a stable contract. Downstream leaves should not have to decide whether `/pbn-halt` is real, replaced by `/pbn-reject`, split into `/pbn-approve` plus `/pbn-reject`, or folded into `/pbn-resume` semantics. That uncertainty is exactly why the durable contract should be an intent map, not filenames.

The lowest-friction synthesis is:

- Foundation freezes command intents as machine-readable ids: `init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`.
- Foundation freezes the ledger fields and state transitions each intent needs.
- Foundation may list non-normative suggested command strings in README prose, clearly labeled examples only.
- Leaf 17 owns `.claude/commands/pbn/`, final filenames, command help text, and command-level state precondition checks.

That gives downstream leaves a stable reference without pretending the UX surface has already been integrated. For example, a status report leaf can say "link to the `status` operator intent" or "surface the `resume` intent when a site is halted" without embedding a slash command that Leaf 17 may rename.

One more stub nuance: if foundation ships a resolver-visible blueprint stub, it should not contain a final-looking phase list with future skill names as though the workflow is runnable. The current framework can parse phase arrays with missing skills, but active phase resolution fails closed when a phase points at a skill that is not registered. That is fine for a gap-analysis document and risky for something an operator might select. A stub should be minimal, explicitly temporary, and non-normative about final phase order. If early discoverability is not essential, no stub until Leaf 17 remains the cleanest option.

So my second-round recommendation is not a new fork; it is a constraint on synthesis wording: settled foundation contracts should be normative, tentative UX names should not. If the synthesized plan includes command names, keep them examples, not acceptance criteria.

## Synthesis Revision Addendum

This addendum is forward-only history. The Position, Recommended Direction, Risks, Simpler Alternative, Checklist, Rebuttal Addendum, and Second-Round Rebuttal Addendum sections above remain immutable. They describe the consultant's reasoning at the time each pass was written.

After the synthesis closed seven decisions and produced a 14-deliverable foundation package (schemas + examples + 2 contract JSONs + per-site template + README + `admin-init-seo-network` via `meta-create-skill` + Ajv dependency + validator wrapper + verifier + smoke test + optional resolver stub), the user surfaced a framework-pattern mismatch: the existing seo blueprints (`backlink-portfolio-audit.md`, `technical-seo-audit.md`) are each one markdown file, and `meta-create-blueprint`'s contract is "blueprint = one markdown file, 50-200 lines, frontmatter + prose only." A series-wide cross-reference audit confirmed that the 2 JSON contract files (`operator-intents.json`, `site-folder-ownership.json`), the bootstrap skill `admin-init-seo-network`, the Ajv dependency, the validator wrapper, and the blueprint-local verifier/smoke scripts have **zero references** in any of leaves 02-17, while schemas and the per-site template are load-bearing in 6+ leaves.

The user chose **Option A (pure-blueprint)**: the eventual blueprint manifest stays a single markdown file at `.claude/workspaces/seo/blueprints/satellite-network.md` (Leaf 17's output via `meta-create-blueprint`), and the foundation contract artifacts move to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`.

The synthesis was revised in place. Two of this consultant's rebuttal-driven positions were reversed by the revision:

- **Decision 2 (init flow)** — this consultant argued, and won the rebuttal round on, generating `admin-init-seo-network` via `meta-create-skill` as foundation bootstrap. The revision drops that skill: per-network init folds into Leaf 17 phase 1, matching the framework precedent where `backlink-preflight` is the first phase of `backlink-portfolio-audit`, not a separate admin skill. The reversal does not invalidate this consultant's reasoning at the time (the framework needed an executable owner for init); it reflects the user's later observation that Leaf 17 IS that executable owner once the blueprint manifest is generated, so a separate bootstrap skill is redundant.
- **Decision 5 (operator command surface)** — this consultant argued for, and Claude yielded to, a machine-readable `operator-intents.json` contract beside the schemas. The revision drops the JSON contract because the audit found zero downstream consumers; the operator-intent vocabulary moves to README prose with the same stable `intent_id` strings (`init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`). Leaf 17's generated manifest body is the canonical place to embed the vocabulary alongside the final command files.

By the same audit logic, Decision 6 (`site-folder-ownership.json`) also reduces to README prose. The optional stub clause is dropped (this consultant already preferred no stub; the reversal removes any "if shipped" branch).

Decisions 1, 3, 4, 7 stand unchanged. Foundation deliverables reduce from 14 to 6: two schemas, two examples, the per-site template, and one README — all under `.claude/workspaces/seo/satellite-network/`.

The phase state stays at `I-synth`. This revision is a user-driven correction of synthesis wording, not a fresh rebuttal round; no new rebuttal-of-rebuttal pass was opened.

## Addendum Log

- Initial independent planning position written from `planning/plan.md`, the satellite-network series briefs, framework workspace/blueprint docs, existing seo blueprints, and blueprint/workspace runtime code. `planning/claude.md` was not read.
- Planning rebuttal addendum written against Claude's independent planning position only. Claude's rebuttal addendum was not read.
- Second-round rebuttal addendum written after the user explicitly requested rebuttal-of-rebuttal debate; this round responded to Claude's `## Rebuttal Addendum`.
- Synthesis revision addendum written after the user surfaced the framework-pattern mismatch and chose Option A. Decisions 2 and 5 reversed; Decision 6 simplified to README prose; the optional stub clause dropped. Foundation deliverables reduced from 14 to 6 under a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. Earlier independent position and rebuttals preserved as immutable history.

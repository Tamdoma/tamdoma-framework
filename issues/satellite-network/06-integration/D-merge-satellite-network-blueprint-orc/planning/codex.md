# Position

Codex recommends advancing this planning direction, but only after synthesis tightens the boundary between "blueprint sequence", "operator command surface", and "post-live lifecycle hooks". The current brief has the right product intent: one `satellite-network` manifest generated through `meta-create-blueprint`, no forked orchestrator runtime, slash-command lifecycle controls, a mandatory pre-deploy human gate, ledger-driven halt/resume, and an end-to-end fixture that proves all upstream leaves work together.

The main planning risk is that the brief describes more orchestration vocabulary than the live framework currently exposes in blueprint frontmatter. The existing blueprint model, as shown by `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, is a flat `phases` array with `name`, `skill`, `checkpoint`, optional `actor`, `scope`, `parallelizable`, `parallel-with`, and optional dispatch fields. The runtime helpers in `.claude/hooks/infrastructure/phase-actor.ts` and `.claude/hooks/validation/validate-phase-sequence.ts` schedule that array as the ordered workflow. They do not expose a separate "operator-triggered lifecycle phase" lane.

That means the synthesized plan should preserve the product-level lifecycle hooks, but represent them in the artifacts in a way the framework actually understands:

- The runnable blueprint frontmatter should contain only the build sequence that the orchestrator should execute in order.
- Operator-triggered drip and teardown should live in the manifest prose, runbook, and `.claude/commands/pbn/*.md` wrappers unless the framework first grows a real non-sequential lifecycle lane.
- Any mixed phase that combines a skill invocation and a user approval boundary should be split or encoded with existing actor semantics so the runtime can make the correct decision.

I would treat this as a targeted planning correction, not a redesign. The foundation artifacts already match the intended shape: `.claude/workspaces/seo/satellite-network/README.md` defines the two runtime roots, the state vocabulary, the per-site ownership table, and the stable operator `intent_id` values. The schemas also already carry the network and site state enums the plan calls out. The integration leaf should compose those contracts rather than introducing a parallel state model in the manifest.

# Recommended Direction

Keep the manifest generation path through `meta-create-blueprint`, with the handoff JSON recorded under `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json`, but revise the final planning synthesis around these decisions.

1. Lock the blueprint as a pure manifest.

The manifest belongs at `.claude/workspaces/seo/blueprints/satellite-network.md`. It should be one markdown file with frontmatter plus prose, matching the existing blueprint convention and the `meta-create-blueprint` pure-manifest rule. Domain schemas, examples, and templates stay under `.claude/workspaces/seo/satellite-network/`.

The handoff can be rich, but the generated frontmatter must stay within `.claude/schemas/blueprint.schema.yaml`. Do not expect unsupported frontmatter fields such as lifecycle trigger tables, handoff arrays, deliverable-path objects, nested phase wrappers, or non-sequential phase groups to affect runtime behavior unless the existing validator and phase runner already parse them.

2. Represent inline/system phases with existing actor semantics.

Phase 1 should be a system-owned manual phase in the generated frontmatter, not `skill: internal`, `skill: n/a`, or a new bootstrap skill. The live actor resolver treats `skill: manual` plus `actor: system` as orchestrator-owned work, while arbitrary names such as `internal` are treated as named skills and can fail skill resolution.

Recommended frontmatter intent:

```yaml
- name: foundation-init
  skill: manual
  actor: system
  checkpoint: false
  scope: foundation-init
```

The manifest prose can then spell out the actual phase-1 contract: validate `pbn-network-config.json`, enforce the README-only cross-field invariants, create `.spec/workspaces/seo/satellite-network/<network_id>/`, create `seo/satellite-network/<network_id>/<site_id>/`, copy the per-site template, and write the initial ledger.

3. Split the pre-deploy status refresh from the human gate unless synthesis deliberately chooses a single manual checkpoint.

The current phase 12 combines "Leaf 13 status regeneration" and "operator approval checkpoint". That is a mixed-mode phase. A named skill phase with `checkpoint: true` is still a skill phase unless explicitly overridden; a `manual` checkpoint phase will not automatically run Leaf 13.

The safest shape is:

- `network-preapproval-status`: `cast-pbn-status-report`, checkpoint false.
- `network-human-gate`: `manual`, actor user, checkpoint true.
- `per-site-domain-purchase`: `dev-cf-domain-purchase`, after approval.

This may change the build-sequence count from 15 to 16. I recommend accepting the count change if needed because it matches the runtime better. If synthesis wants to preserve 15 numbered build phases, it should make the human gate a manual checkpoint and rely on the ledger-transition status trigger immediately before the checkpoint, with that trigger explicitly verified in the integration fixture.

4. Keep lifecycle hooks out of the sequential frontmatter unless the framework grows lifecycle support first.

`/pbn-drip`, `/pbn-teardown`, `/pbn-teardown-stage2`, and `/pbn-teardown-abort` are operator-driven commands after the build reaches `live` or teardown states. If lifecycle rows are emitted into the normal `phases` array, the existing phase-sequence validator will treat them as ordinary ordered phases. That quietly contradicts the brief's "not auto-fired" requirement.

In v1, the simpler and framework-fit representation is:

- Build sequence in blueprint `phases`.
- Lifecycle command reference in manifest prose and runbook.
- Command files under `.claude/commands/pbn/` that validate ledger state and invoke `write-pbn-drip-cadence` or `admin-pbn-network-teardown`.
- Integration tests that prove those commands do not re-enter the build sequence.

5. Keep slash commands, but bind them to foundation `intent_id` values.

There is no existing `.claude/commands/` tree in this worktree, so this is a new placement location. It is still justified because the series explicitly authorizes `.claude/commands/pbn/*.md`, and no existing primitive gives the operator a stable lifecycle command surface.

Each command should be a thin wrapper around one foundation operator intent:

- `/pbn-init` -> `intent_id: init`
- `/pbn-status` -> `intent_id: status`
- `/pbn-resume` -> `intent_id: resume`
- `/pbn-approve` -> `intent_id: approve`
- `/pbn-reject` -> `intent_id: reject_or_halt`
- `/pbn-mark-handoff` -> `intent_id: mark_handoff`
- `/pbn-drip` -> `intent_id: drip`
- `/pbn-teardown*` -> `intent_id: teardown`

The command files should validate ledger state at the boundary and then pass the typed state into existing skills or orchestrator entry points. They should not duplicate skill internals, create a second state vocabulary, or hide invalid states as no-ops.

6. Treat upstream readiness as a hard precondition.

The live filesystem contains many of the referenced skills, but `issues/satellite-network/SERIES.md` still marks several upstream leaves as `P-draft`. The implementation plan should require both filesystem existence and issue-state readiness before invoking the meta-skill or running the full blueprint fixture. "Skill directory exists" is not the same as "leaf contract is approved and merge-ready".

7. Gate deploy on the network audit rollup, not only per-site files.

The planning addendum from Leaf 9 says phase 11 should gate deploy on `09-network/network-deploy-readiness.json`, with `overall_status: "pass"` required for deploy eligibility. The synthesized plan should promote that to the main gate contract so implementation does not accidentally check only per-site `08-audit/deploy-readiness.json` files.

# Risks

High: Lifecycle hooks accidentally become normal build phases. If lifecycle rows are emitted into frontmatter `phases`, the runtime can schedule drip or teardown as part of the ordinary sequence. The fix is to keep lifecycle hooks command-driven unless a real lifecycle lane is added to the framework.

High: The human gate can be mis-encoded as a skill phase. If status regeneration and approval remain one phase without a clear actor model, the runtime may either skip the status refresh or fail to pause for the operator. The fix is to split status refresh and user checkpoint, or explicitly document and test a ledger-triggered status refresh before a manual checkpoint.

High: The integration fixture can pass with unapproved upstream contracts. The worktree has skill directories, but the series state says many leaves are not `D-merge`. The implementation phase should block execution until the upstream issue states and the actual skill directories agree.

Medium: The config schema allows `strategy.approval_mode` as `site` or `network`, while the user intent requires a mandatory network-level human gate. Synthesis should define this as "network gate always exists; approval mode controls review granularity inside the gate", not as a way to bypass the gate.

Medium: Status-report debouncing can be assigned to the wrong layer. Leaf 13 can support rapid invocation and atomic writes, but the orchestrator or command wrapper still owns when transitions trigger regeneration. The plan should name the trigger owner and assert one written `STATUS.html` per debounce window in the fixture.

Medium: Artifact-existence-plus-content-hash idempotency needs a canonical hash source. The ledger schema has `phase_log.input_hash` and `output_hash`, but the plan should require each phase to record which input paths are hashed. Otherwise idempotent re-run behavior will drift phase by phase.

Medium: The direct-authored commands are a new repo surface. Because no current `.claude/commands/` examples exist here, synthesis should require a small command-file convention in the runbook or implementation plan: arguments, preconditions, invoked intent, ledger writes, and verification.

# Simpler Alternative

If synthesis wants the lowest-complexity v1, keep the build blueprint strictly to init-through-live and make all post-live operations command-only:

- Blueprint frontmatter runs foundation init, per-site planning/build/audit, preapproval status refresh, manual human gate, domain purchase, deploy, final status, and initial drip scheduling.
- `/pbn-drip` and `/pbn-teardown*` are direct command wrappers documented in the runbook, not manifest phases.
- The integration fixture proves command behavior by invoking those wrappers after the network reaches `live`.

This still satisfies the user intent because drip and teardown were explicitly operator-triggered lifecycle hooks. It avoids pretending the current runtime has a non-sequential lifecycle phase system.

# Checklist

- [ ] Revise the synthesized planning decision so generated blueprint frontmatter uses only fields supported by `.claude/schemas/blueprint.schema.yaml`.
- [ ] Encode `foundation-init` as `skill: manual`, `actor: system`, `checkpoint: false`, with the init behavior documented in manifest prose.
- [ ] Resolve whether the status-refresh plus human-gate boundary is split into two phases or implemented as one manual checkpoint with a verified ledger-triggered status refresh.
- [ ] Keep drip and teardown out of the sequential frontmatter unless implementation first adds framework lifecycle support.
- [ ] Bind every `/pbn-*` command to the stable operator `intent_id` vocabulary in `.claude/workspaces/seo/satellite-network/README.md`.
- [ ] Require each command to validate ledger state before invoking skills or mutating ledger fields.
- [ ] Promote `09-network/network-deploy-readiness.json` with `overall_status: "pass"` to the deploy gate contract.
- [ ] Define how `strategy.approval_mode` interacts with the mandatory network-level gate.
- [ ] Require phase-level idempotency to record canonical input path sets and `phase_log.input_hash`/`output_hash` values.
- [ ] Block blueprint generation or execution until every referenced upstream leaf is in `D-merge` state and the corresponding skill directory exists.
- [ ] Add a concrete integration test runner path or package script for the 5-site fixture, matching the existing `test:*` script style in `package.json`.
- [ ] Verify with `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, and the satellite-network blueprint fixture.

## Rebuttal Addendum

Claude's independent position is directionally compatible with Codex's: keep the `meta-create-blueprint` route, keep slash commands as the deterministic operator surface, preserve artifact-existence-plus-content-hash idempotency, and treat this integration leaf as the place where upstream contract drift becomes visible. The useful synthesis move is not to choose one position wholesale, but to separate Claude's added safety checks into three buckets: must-have v1 contract, good v1 verification/runbook detail, and changes that need tighter scope because they create new framework semantics.

I agree with Claude on these must-haves:

1. Coordination asks need executable verification. The plan already says this leaf is the audit point, but Claude is right that "the blueprint runs" is weaker than "every filed cross-leaf ask is honored." Synthesis should add a coordination-ask audit to the integration fixture, with the caveat that it must audit a concrete, machine-readable list captured by this issue's synthesized plan or implementation log. It should not scrape vague prose from every historical issue and turn ambiguity into brittle failures.

2. The runbook needs real failure modes, not a generic recovery placeholder. Claude's list is useful source material. Synthesis should require per-phase recovery entries for known upstream risks, especially domain purchase holds, CF deploy rate limits, audit threshold drift, status-report atomic writes, operator design-system bootstrap, drip horizon issues, and teardown verification misses.

3. Partial deploy is a real state, not a theoretical edge case. The plan should require deploy logs and ledger updates for successful sites even when another parallel deploy fails, then resume only the failed sites. This fits the existing halt-on-failure model without weakening it.

4. Command discoverability matters. I agree the status report should surface the command reference. I am less convinced by adding `.claude/commands/pbn.md` because this worktree currently has no `.claude/commands/` examples and the series contract explicitly says commands live under `.claude/commands/pbn/`. Synthesis should either add `.claude/commands/pbn/help.md` or document `/pbn-status` as the discoverability entry point unless implementation confirms top-level command files are a framework convention.

I partly agree with Claude on the gate stale path, but would scope it differently. A stale approval guard is valuable: the operator should not approve a months-old audit and then buy domains or deploy from stale evidence. The guard should be based on audit evidence timestamps and ledger state, not only a new `gate_opened_at` field. If synthesis adds `gate_opened_at`, it should be a coordination ask against Leaf 1's ledger schema and should be paired with an explicit `audit_evidence_expires_at` or "audit completed at plus configured TTL" rule. A hard-coded 30-day default is acceptable as a planning default only if the config schema owns it; otherwise it becomes hidden policy in a command wrapper.

I disagree with making `/pbn-resume --force-from-phase <N>` a required v1 primitive unless synthesis also defines deletion and revalidation precisely. The intent is sound: operators need a deliberate reset path when they intentionally invalidate upstream artifacts. But "drops downstream artifacts" is destructive, and the global instructions for this repo strongly avoid broad destructive operations without precise scope. A safer v1 shape is `/pbn-resume site-N --from-phase <phase-id> --confirm-reset`, where the implementation must compute the exact affected deliverable paths from the phase handoff map, record them in the ledger phase log, archive or quarantine them instead of deleting them when feasible, and refuse if the phase id is not a known build-sequence phase for that site. Without those constraints, this escape hatch is too easy to turn into a second orchestration path.

I also disagree with field-granular idempotency as a required v1 contract. Claude is right that file-level hashing can over-rerun phases after small changes, but the current ledger schema exposes `phase_log.input_hash` and `output_hash`, not a per-field dependency graph. Requiring field-level persona dependency tracking across phases 3, 4, 5, 6, 7, and 8 would add a new dependency model that the current blueprint runtime does not obviously own. The v1 contract should require canonical input path sets per phase and content hashes over normalized parsed artifacts. Field-granular invalidation can be a v2 optimization after the integration fixture proves the coarse dependency graph is correct. For v1, a harmless extra rerun is better than a missed rerun caused by an incomplete field dependency map.

On status-report debouncing, Claude correctly identifies that a fixed 5-second window is arbitrary. I would not replace it with a complex transition-class system in the planning contract unless Leaf 13 and the orchestrator already expose the needed in-flight phase state. The synthesis should define the goal as "one status regeneration per stable ledger boundary, with a hard cap to prevent starvation" and leave the implementation detail to the orchestrator wrapper. A stable-window rule such as "after no ledger transition for 2 seconds, or after a 30-second cap" is more concrete than the current plan while avoiding a new taxonomy of transition classes.

Two Claude proposals should be deferred or softened:

- A real 1-site CF live deploy smoke is useful operationally, but it should not become a required v1 acceptance criterion for this issue. The current plan deliberately uses fixture deployers to avoid billable/external service behavior in the integration test. Document a manual or nightly smoke path in the runbook instead.
- Prerequisite skill version pinning is a reasonable v2 framework feature. For this issue, the enforceable v1 check should remain: referenced skill directories exist, upstream issue states are `D-merge`, and the framework verification commands pass.

Finally, Claude's `mixed_handoff` suggestion needs care. The foundation ledger already includes a per-site `handed_off` state, but it does not include a network `mixed_handoff` state. Adding that network state would be a schema change, not just a command behavior. Synthesis should avoid expanding the network enum unless the implementation truly needs it. A status report can display mixed per-site states without introducing a new network state.

The merged path I would recommend is: adopt Claude's coordination-ask audit, concrete runbook failure table, partial-deploy recovery coverage, command discoverability, stale approval guard, and improved stable-boundary debounce requirement; keep Codex's stricter framework-fit constraints for blueprint frontmatter, lifecycle hooks, manual/system phase encoding, and v1 idempotency granularity; defer field-level dependency hashing, real CF smoke automation, version pinning, and new aggregate network states.

### Second-Round Response to Claude's Rebuttal

Claude's rebuttal is a good convergence document: it concedes the host-codebase mechanics that would otherwise make the plan invalid, and it correctly keeps pressure on the integration leaf to prove cross-leaf contracts instead of merely assembling a plausible manifest. I still think synthesis needs to narrow three of Claude's defended additions so the plan does not grow a second runtime model under the banner of safety.

On the coordination-ask audit, I fully agree with Claude's distinction between a leaf-readiness gate and an integration-time contract audit. The synthesis should keep both. The important constraint is evidence shape: the audit must consume an explicit checklist curated into `planning/plan.md` or `implementation/plan.md`, not scrape arbitrary historical issue prose. That keeps the audit deterministic and prevents implementation from failing on wording that was never promoted to a contract.

On gate staleness, I agree with the operator-safety goal but still do not think `gate_opened_at` alone is the right source of truth. The risk is stale audit evidence, not the mere age of the prompt. If status regeneration or operator review is delayed, the decisive question is whether the deploy-readiness evidence is still valid. The better synthesis contract is: approval checks `09-network/network-deploy-readiness.json` freshness against a configured audit-evidence TTL, and may also record `gate_opened_at` for operator UX. If Leaf 1 needs a new ledger field, it should support that evidence-freshness check rather than create an independent timer that can drift from the artifacts being approved.

On the force-reset resume escape, I accept the need for an intentional reset path, but I would not preserve Claude's `--force-from-phase <N>` spelling or "drops downstream artifacts" behavior. A phase number is fragile once synthesis splits phase 12 and renumbers the build sequence. The command should target a stable phase id, not a number: `/pbn-resume site-N --from-phase <phase-id> --confirm-reset`. The reset should quarantine or archive downstream artifacts when possible and write the exact affected paths to the ledger phase log. That keeps the operator's escape hatch without normalizing silent destructive cleanup.

On field-granular hashing, I still recommend deferral. Claude is right that file-level hashes can over-rerun after persona edits, but over-rerun is a performance and cost problem; under-rerun is a correctness problem. A field-level dependency map is only safe if every upstream leaf declares its exact consumed fields and the orchestrator trusts those declarations forever. This series already has enough cross-leaf coordination load. For v1, canonical input path sets plus normalized artifact hashes are the lower-risk contract. The synthesized plan can add a v1.1 follow-up for field-level dependency declarations once the coarse graph is proven green.

On status-report debounce, I agree the current fixed 5-second statement should not survive as-is. I also think "transition-class debounce" is too grand a term for the live framework evidence we have. The plan should specify observable behavior rather than a taxonomy: status regeneration is coalesced until the ledger is stable for a short window or a hard cap is reached, and the fixture asserts one status write for a burst of same-boundary transitions. If implementation naturally names those classes, fine; the planning contract should not require a separate transition classifier unless code already has that concept.

On lifecycle representation, Claude's final clarification is right: drip and teardown should still be documented in the manifest prose. My objection was only to putting them in the executable `phases` array. The synthesized plan should say this plainly: frontmatter contains the build sequence only; manifest prose and runbook document lifecycle hooks; slash commands execute them.

The remaining small disagreement is command discoverability. Claude wants `/pbn`; I still prefer not to invent a top-level command file until implementation confirms command routing supports it. The synthesis should express the requirement as "there is an operator-visible command index," then choose the existing-safe placement first: `.claude/commands/pbn/help.md` plus STATUS.html header links. If implementation proves `.claude/commands/pbn.md` is a valid framework convention, it can use that path without changing the issue intent.

So my final second-round position is: adopt Claude's audit and operator-safety goals, but encode them through stable artifact evidence, stable phase ids, non-destructive reset records, coarse v1 hashing, behavior-level debounce assertions, and lifecycle prose rather than runtime lifecycle rows. That gives synthesis a stronger contract without asking implementation to invent unplanned framework machinery.

## Addendum Log

- 2026-05-10: Wrote Codex independent planning position from `planning/plan.md` and live repo context. Reviewed existing blueprint conventions, meta-create-blueprint contract, blueprint frontmatter schema, phase actor/sequence runtime helpers, the satellite-network foundation README and schemas, package verification scripts, and the current skill directory list. Did not read `planning/claude.md`.
- 2026-05-10: Wrote Codex rebuttal addendum after reading `planning/plan.md`, Codex's existing position, and Claude's independent position. Did not rely on any substantive Claude rebuttal content.
- 2026-05-10: Wrote Codex second-round response after the user explicitly requested a rebuttal of Claude's rebuttal. Read Claude's rebuttal and answered only the remaining synthesis-relevant disagreements.

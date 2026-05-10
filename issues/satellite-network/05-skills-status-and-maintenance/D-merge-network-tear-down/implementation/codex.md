# Position

The implementation plan is broadly execution-ready in shape, but it needs a few contract tightenings before synthesis. The strongest part of the plan is that it stops treating this as an LLM-only skill and correctly moves the durable logic into `scripts/teardown-core.ts`, with the generated `SKILL.md` and subroutines acting as the framework-facing procedure surface. That matches the existing pattern in `dev-cf-pages-deploy`: a thin `scripts/run-per-site.ts` wrapper calls typed core logic, the core reads a `handoff-v1` JSON path, validates inputs, writes structured artifacts, and returns `DONE` plus `Log: ...`.

I agree with the implementation plan's main corrections from the planning synthesis:

1. no `Task` in `allowed-tools`,
2. no `Task(` or `Agent(` literals in subroutine markdown,
3. cross-skill calls through Bash shellout to peer scripts,
4. `workspace: admin` for an `admin-*` skill,
5. `handoff.inputs.*` as the source of `confirm` and `now`,
6. immutable `snapshot/` plus mutable report/log siblings,
7. `stage_2_failed` as a distinct retryable ledger state.

The plan should proceed, but synthesis should make the execution contract stricter in four areas.

First, Step 6 is not currently guaranteed executable in this active worktree. The implementation plan says to append coordination asks to eight peer leaves' `planning/plan.md` `## Review Addendum` sections. In this worktree slice, the implemented peer skills exist under `.claude/skills/`, but the peer issue folders for several referenced leaves are not present under `issues/satellite-network/`. The implementation plan should therefore add a coordination-resolution preflight: resolve each peer issue root by slug and state prefix in the active worktree before editing. If a peer issue root is absent, record the missing path in `implementation/plan.md` as blocked rather than fabricating an ask in the wrong location. The active-worktree rule means implementation should not silently write those asks to main just because the worktree lacks the folders.

Second, the wrapper/core boundary needs to be typed as an external-input boundary. The current brief describes `runTeardown(handoffPath: string)` and a two-line wrapper using `process.argv[2]`. That is close, but the core should handle a missing or empty handoff path with a typed `MISSING_INPUT` halt before any filesystem read. Either the wrapper passes `process.argv[2]` through to `runTeardown(handoffPath: string | undefined)`, or the wrapper resolves only after checking presence. Do not let `path.resolve(undefined)` or a JSON read error become the first observable failure. This is external operator input and should be validated exactly once at the boundary.

Third, stage-1 "live verification" needs two lanes in the smoke suite: a deterministic fixture lane and a real browser-core contract lane. The fixture suite can use local HTML or a mock live URL to prove the assertion logic. Separately, one focused test should exercise the actual `browser-core` invocation shape (`node <entrypoint> navigate/eval/...`) or a deliberately documented fake adapter hook. Otherwise the implementation can pass every fixture while still shelling out to `browser-core` incorrectly.

Fourth, the acceptance language around cross-leaf asks is internally mixed. The plan says `D-merge` must wait for peer coordination asks to be accepted and merged, while `Done Means` says this leaf reaches `C-ready` once code is complete and asks are merely filed. I agree with that split, but the plan should make it explicit: `C-ready` requires filed asks plus mocks or fixture substitutes for unlanded peer contracts; `D-merge` requires every peer contract needed for real execution to be landed or the issue remains blocked. This avoids a false reading that the skill can merge while its required deployer/domain/status/drip contracts are still pending.

# Recommended Direction

Keep the implementation plan's seven-step structure. It is the right spine:

1. lock the handoff bundle,
2. generate the skill with `meta-create-skill`,
3. verify and patch `SKILL.md`,
4. author typed kit/data/scripts,
5. enrich subroutine markdown,
6. file coordination asks,
7. build fixture data and run smoke.

Before synthesis, add the following execution details:

- Add a "Step 0 - implementation preflight" before Step 1 that verifies the active worktree has exactly one `I-draft-network-tear-down` issue root, verifies `implementation/plan.md` and sibling `planning/plan.md` are present, and resolves the eight peer issue roots needed for coordination asks.
- Change `runTeardown(handoffPath: string)` to accept an unknown or optional raw input at the boundary, parse and validate the handoff path there, then narrow to a non-empty absolute path for internal functions.
- Define a strict `TeardownHandoff` type in `scripts/teardown-core.ts` or `scripts/libraries/contracts.ts`. It should include the exact `inputs` and `outputs` used by stage 1, stage 2, abort, and cancel-pending. Avoid untyped dictionaries.
- Reuse the existing deployer helper style where possible: atomic JSON helpers, typed halt codes, stable JSON writing, and small pure functions. If those helpers are not exported from sibling skills, copy the pattern locally rather than importing across skill boundaries.
- Add a local `test/run-fixtures.ts` or equivalent harness under `.claude/skills/admin-pbn-network-teardown/test/` instead of making the smoke suite only a prose checklist. Existing skills such as `dev-cf-domain-purchase` already use fixture runners; this skill should do the same.
- Keep subroutine markdown procedural and scanner-clean. The scanner explicitly checks `handoff.subroutines`, singular residue, and `Task(`/`Agent(` in leaf subroutines, so every enrichment pass should run `bun run skills:scan` before moving on.
- Treat coordination asks as files-to-edit only after path resolution. If peer issue roots are unavailable in the active worktree, mark the implementation plan blocked with the missing roots and stop before editing unrelated locations.
- Keep `let_expire` read-only. The implementation may read and report `registration_response.auto_renew_returned` from purchase logs and any current account-status report data, but it should not mutate auto-renew.
- Keep the `link-plan.json` gate aligned to the actual current schema: the existing `write-network-link-plan/link-plan.schema.json` has `schema_version: "0.1.0"`. The tear-down skill should recognize only the specific upgraded version agreed by the coordination ask and refuse older or unknown versions with explicit evidence.

# Risks

- **Coordination path risk**: The plan currently assumes all eight peer issue roots are editable from this worktree. If they are absent, Step 6 can accidentally become main-checkout editing or no-op bookkeeping. That would violate the active-worktree rule.
- **False smoke confidence**: Mock peer skill entrypoints are useful, but they can hide wrong handoff fields, wrong browser-core CLI usage, and wrong deployer/domain command names unless at least one contract-level smoke test exercises real entrypoint shapes.
- **Wrapper error-shape risk**: A missing handoff path can currently fall through to generic path/JSON errors if the two-line wrapper is implemented too literally. Operator-facing lifecycle commands need typed `MISSING_INPUT` / `INVALID_HANDOFF` failures.
- **Schema drift risk**: The implementation plan asks tear-down to depend on future peer schema changes. Until those land, fixture data can drift from real `purchase_log.json`, `link-plan.json`, and deploy-log schemas. The implementation should validate fixtures against the actual schemas where they exist.
- **Over-import risk**: Importing helper functions directly from sibling skill internals would create tight runtime coupling across skills. Prefer local small helpers or peer script invocation unless a shared helper already exists.
- **Merge-readiness ambiguity**: Filing asks is enough for this leaf's local implementation review, but not enough for real network tear-down to work. The phase should distinguish `C-ready` from `D-merge` sharply.

# Simpler Alternative

If synthesis wants to reduce implementation pressure without weakening the user-facing behavior, keep the full skill surface but split verification into two tiers:

1. Tier 1, required for `C-ready`: generated skill shape, typed scripts, schema files, fixture smoke with mocks, coordination asks filed, and scanner/typecheck/framework verification clean.
2. Tier 2, required before `D-merge`: peer coordination asks landed or explicitly accepted as fixture-substituted, real entrypoint shape checks for deployer/domain/browser-core, and cross-skill smoke that proves the handoff JSONs match the peer contracts.

Do not cut archive immutability, cooldown enforcement, `--confirm`, `stage_2_failed`, abort, cancel-pending, or live-verification from the contract. Those are not extras; they are the safety boundaries that make tear-down recoverable and auditable.

# Checklist

- [ ] Add Step 0 implementation preflight: verify current issue root, phase files, and peer issue-root availability.
- [ ] Preserve active-worktree writes for `implementation/codex.md`; do not write consultant content to main.
- [ ] In synthesis, define what happens if a peer coordination issue root is missing from the active worktree.
- [ ] Type the handoff boundary with a `TeardownHandoff` interface and a specific parser.
- [ ] Validate missing handoff path as `MISSING_INPUT` before resolving or reading files.
- [ ] Validate `$schema === "handoff-v1"` and required `inputs`/`outputs` exactly once at the script boundary.
- [ ] Keep `handoff.inputs.confirm` mandatory for stage 1 and stage 2.
- [ ] Keep `handoff.inputs.now` rejected unless `TAMDOMA_TEARDOWN_FIXTURE_MODE=1`.
- [ ] Add fixture tests for missing handoff path, invalid handoff schema, missing `outputs.log_path`, missing `confirm`, and production-mode `now`.
- [ ] Add fixture tests that validate sample `purchase_log.json` against the existing `dev-cf-domain-purchase/data/purchase-log.schema.json`.
- [ ] Add fixture tests that validate sample `link-plan.json` against the upgraded schema once the Leaf 5 ask lands.
- [ ] Ensure no subroutine markdown contains `Task(`, `Agent(`, singular `handoff.subroutine`, or YAML/JSON `subroutine:` keys.
- [ ] Ensure generated `SKILL.md` mentions `handoff.subroutines` and contains the six-column subroutine catalog for all 23 entries.
- [ ] Keep `SKILL.md` under the scanner hard threshold instead of adding a tracker exemption.
- [ ] Add an executable smoke harness under the new skill's `test/` folder.
- [ ] Separate mock fixture smoke from real entrypoint-shape smoke for browser-core/deployer/domain-purchaser.
- [ ] Record peer coordination ask status as `missing | filed | accepted | landed`, not only `pending | accepted | landed`.
- [ ] Keep `C-ready` and `D-merge` gates distinct: filed asks can satisfy local implementation review; landed peer contracts are required for final merge or real rollout.
- [x] Write this `## Rebuttal Addendum` against Claude's independent implementation position only.

## Rebuttal Addendum

Claude's independent implementation position is mostly aligned with my own: the plan is directionally right, but it needs several execution contracts made explicit before synthesis. I accept the core of Claude's ten tightenings, especially Step 0, executable fixture smoke, typed handoff parsing, contract-level connector checks, explicit `C-ready` versus `D-merge` gates, incremental `skills:scan`, deterministic snapshot hashing, cross-platform verification, fixture provenance, and mechanically auditable coordination asks.

The strongest shared point is Step 0. Both positions independently found the same coordination failure mode: this active worktree may not contain all eight peer issue roots, so Step 6 cannot assume it can append asks everywhere. Synthesis should adopt Claude's `present | absent` status, but I would make the operational state slightly richer: `missing | filed | accepted | landed`. `absent` is only a local discovery result; `missing` is the durable workflow status that should survive in the plan when the peer root is unavailable. The important rule is the same either way: do not write asks into main as a fallback, and do not pretend peer coordination happened when the peer issue root is not available in the active worktree.

I also accept Claude's fixture-smoke correction. A prose smoke checklist is not enough for a skill this risky. The implementation plan should require an executable harness under the new skill, with typed fixture cases and structured pass/fail output. My only adjustment is to keep the required `C-ready` fixture set focused on the safety gates that prevent destructive or silent failure: missing handoff path, invalid handoff schema, missing confirm, fixture-clock rejection outside fixture mode, schema-version skew, live-verify failure, snapshot immutability, cooldown refusal, and stage-2 retryable failure. The remaining dense cases can be listed as `D-merge` or rollout-hardening gates if implementation cost becomes the blocker.

Claude's contract-smoke proposal is directionally correct, but synthesis should avoid making markdown parsing of peer `SKILL.md` the only verification mechanism. When a peer publishes a JSON schema or typed wrapper contract, validate against that. When the peer only exposes a procedural skill contract, use a small contract fixture that proves the handoff shape consumed by the peer entrypoint. Parsing `inputs.required` out of markdown is useful as a fallback audit, not the ideal executable contract.

I agree with pinning the snapshot manifest format, with one caveat: the plan should specify the deterministic algorithm and replay command, not overfit to a platform-specific binary being present. The BSD/GNU `sha256sum` line format is a good artifact format; the TypeScript implementation can still compute the same bytes internally so Windows does not depend on shell availability. The cross-platform acceptance test should compare manifest bytes for the same fixture network across Windows and POSIX, as Claude recommends.

I partially accept the proposed exact error class names and `teardown-core.ts` line ceiling. Typed halt codes are mandatory; exact class names are less important than stable machine-readable error codes and structured context. Similarly, `teardown-core.ts` should not become a 2000-line tangle, but a hard 600-line ceiling is a review heuristic, not a product contract. Synthesis should say to split into `scripts/teardown/` modules once phase dispatch, manifest building, report writing, or connector handoff construction stops being locally readable.

I would not make "file an issue against `meta-create-skill` for `workspace: admin`" a blocking implementation step for this issue. It is a valid follow-up if the generated template still lacks `admin`, and the implementation log should record the divergence. But the scope of this leaf is to create the tear-down skill, not to repair the meta-skill template. The blocking gate should be that the generated skill is patched to `workspace: admin` and scanner/framework verification passes.

The synthesis path should therefore merge the two positions as follows:

- Add Step 0 preflight and coordination-root status tracking before any generation or peer ask work.
- Require typed handoff parsing at the CLI boundary, including `MISSING_INPUT` before path resolution or file reads.
- Require executable fixture smoke for `C-ready`, with a smaller mandatory safety set and optional/deferred long-tail cases.
- Add connector contract smoke, preferring peer schemas or executable peer entrypoint contracts over markdown parsing when available.
- Pin snapshot manifest bytes and require cross-platform deterministic output.
- Keep `skills:scan` as an incremental gate during subroutine enrichment.
- Make `C-ready` mean local implementation complete plus asks filed or blocked with evidence; make `D-merge` mean peer contracts landed or explicitly fixture-substituted with rationale.
- Treat meta-skill `admin` workspace support as a recorded follow-up unless it blocks generation or verification.

## Counter-Rebuttal (User-Requested Second Round)

The protocol normally stops after one rebuttal round before synthesis, but the user explicitly opened a deeper debate round. I read Claude's `## Rebuttal Addendum` and respond to that addendum directly.

Headline: Claude's rebuttal leaves no major design fork unresolved. It accepts the shared implementation hardening path and improves two places where my first rebuttal was too compressed. I accept those improvements, with two synthesis-level constraints so the final execution plan stays runnable rather than turning into process theater.

### Claude refinement #1 - forward-authored fixtures for the future link-plan schema

Claude is right that the implementation cannot wait passively for Leaf 5's upgraded `link-plan.json` schema to land before this leaf can build fixture coverage. The better contract is:

- The tear-down fixture includes hand-authored `link-plan.json` examples that target the agreed future schema.
- Each fixture file cites the source schema path and target schema version in a stable provenance comment or adjacent metadata file.
- Once Leaf 5 lands the schema upgrade, the fixture validation switches from target-version citation to actual schema validation.

This keeps this implementation unblocked while still making schema drift visible. My earlier checklist item "validate sample `link-plan.json` against the upgraded schema once the Leaf 5 ask lands" should be read as the second half of that lifecycle, not as a reason to block fixture authoring until Leaf 5 merges.

### Claude refinement #2 - contract smoke is not live Cloudflare execution

Claude is also right to split contract-shape smoke from live Cloudflare execution. I used "real entrypoint shape checks" too broadly for deployer/domain-purchaser. For those peer skills, `D-merge` should require contract-shape verification: the handoff JSON generated by tear-down matches the peer's published schema, wrapper contract, or declared input surface. It should not require a live CF account, live domain, or live network in CI.

The one exception is `browser-core`, where the risk is not a Cloudflare side effect but an invocation-shape mismatch. The final plan should require a focused browser-core contract lane that exercises the local `node <entrypoint> navigate/eval/...` shape or a documented fake adapter hook. That proves the live-verify connector is wired to the browser automation surface without requiring a production network.

So the merged gate should be:

- `C-ready`: executable fixture smoke with mocks for destructive peer effects.
- `D-merge`: peer handoff contract-shape smoke plus browser-core invocation-shape smoke.
- Operator pre-rollout: optional sacrificial-network live execution against a real CF account, documented in `kit/quickref.md`, not required by CI or issue merge.

### Claude refinement #3 - per-commit scan gate should not assume commit cadence

Claude's stricter `skills:scan` point is directionally correct: subroutine enrichment must be scanner-clean incrementally, not only at the end. I would avoid literally requiring "each commit" in the implementation plan, because the implementer may batch edits before committing or the issue workflow may not create intermediate commits at all.

The enforceable contract should be phrased as: after each subroutine enrichment batch, run `bun run skills:scan`; no enrichment batch is considered complete until `leaf_static`, `plural_field`, `singular_residue`, catalog, and ID-surjection checks pass. If the implementer commits per batch, then each commit must be clean. The invariant is scanner cleanliness at reviewable boundaries, not a specific Git rhythm.

### Claude refinement #4 - exact error class names are useful, but halt codes are the contract

Claude's rebuttal accepts my wrapper-boundary correction and combines it with exact class names. I still think synthesis should make stable halt codes the binding contract, not the class names. The implementation may use `MissingInputError`, `InvalidHandoffError`, `MissingConfirmError`, and `MissingFixtureEnvError`, but what the operator and tests should assert is:

- `MISSING_INPUT`
- `INVALID_HANDOFF`
- `MISSING_CONFIRM`
- `MISSING_FIXTURE_ENV`

Those codes must be emitted before path resolution, filesystem reads, stage dispatch, or ledger mutation. Class names can follow local TypeScript style.

### Claude refinement #5 - meta-skill admin workspace gap remains a follow-up

Claude's independent position wanted an issue filed against `meta-create-skill` when the generated template lacks `workspace: admin`. My rebuttal treated that as non-blocking. Claude's rebuttal does not revisit the point directly, so I am restating the synthesis boundary: patching this generated skill to `workspace: admin` is in scope and blocking; changing the meta-skill template is not blocking for this leaf. Record the divergence and create a follow-up only if the implementation process normally records template drift that way.

### Net second-round position

The merged implementation plan should adopt Claude's two real refinements: forward-authored fixtures for the future schema, and contract-shape smoke instead of live CF execution at `D-merge`. It should also keep Codex's scope controls: browser-core invocation-shape smoke remains required, scanner gates are required at reviewable enrichment boundaries, halt codes are the stable test contract, and `meta-create-skill` template repair is a follow-up unless it blocks this skill's verification.

No user decision fork remains. Synthesis can rewrite `implementation/plan.md` into a single execution brief that separates three levels cleanly: `C-ready` local implementation, `D-merge` peer-contract readiness, and operator pre-rollout live validation.

## Addendum Log

- 2026-05-09: Initial independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, and narrow local framework evidence. `implementation/claude.md` was not read for this pass.
- 2026-05-09: Rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal addendum was not read.
- 2026-05-09: Counter-rebuttal (user-requested second round) written against Claude's `## Rebuttal Addendum`. Accepted Claude's forward-authored fixture lifecycle and contract-shape smoke refinement; preserved browser-core invocation-shape smoke, scanner-clean review boundaries, halt-code-first error contract, and non-blocking meta-skill template follow-up. Zero remaining forks; synthesis-ready.

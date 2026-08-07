# Seeded Issue

## User Intent Snapshot

An orchestrator drove a shipped blueprint whose declared job is to pull remote crawl evidence onto disk. The blueprint states where that evidence goes. The integration writes it exactly there. The handoff validator then refused the dispatch because that location may not be named in a handoff's `outputs`. The orchestrator was left with three moves: name a path nothing writes, omit a field the validator requires, or stop. Two of those are fabrication and the third abandons a phase the framework itself declares.

## Observed Symptom

`validateOutputPathPolicy()` admits only paths prefixed `/.spec/`, `.spec/`, `/.temp/`, `.temp/`, or a workspace spec prefix. Anything else is refused.

Separately, the handoff validator requires every handoff to declare `outputs.deliverable_path` or `outputs.deliverable_dir`. The requirement does not vary by skill `output-type` or by what the target subroutine actually produces.

Neither rule is aware of `artifact_root`, the blueprint frontmatter field that declares where a workspace's artifacts live.

The two rules collide with framework-declared reality in two independent ways:

**Artifact roots cannot be declared.** All thirteen blueprints in the framework declare an `artifact_root` outside `.spec/` — `seo/`, `website/`, `landing-pages/`, `pitch/`, `strategy/`, `docs/`, and others, including `_template.md`, the template every new blueprint is authored from. The activation skill deliberately materializes that directory at repo root for `workspace_scope: named` packages. The framework therefore creates the directory, documents it as the artifact root, resolves it at runtime as `repoRoot()` joined to the declared value, writes real artifacts into it — and forbids any handoff from naming it as an output.

**Deliverables are required from phases that produce none.** Four shipped subroutines declare `log_path` as their sole output: `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, and three under `dev-build-astro`. Skills whose frontmatter is `output-type: log`, such as `admin-activate-workspace`, are equally affected. Dispatching any of them requires declaring a deliverable that the subroutine contract says does not exist.

The failure mode is identical in both cases: a correct dispatch is refused, and the only way forward is to write a path that does not describe what will happen.

## Expected Behavior

A handoff should be able to declare the outputs a phase actually produces, at the locations the framework itself declares for them.

`artifact_root` should be a first-class output location. If a blueprint declares artifacts live at `seo/`, a handoff for a phase of that blueprint should be able to say so.

The deliverable requirement should track what the target actually produces. A phase whose contract declares only a log should be dispatchable by declaring only a log. Requiring more invites invention, and invention is what the validator exists to prevent.

## Violated Intent

The output policy exists to stop skills scattering writes across the repo, and the deliverable requirement exists so that every dispatch has a verifiable artifact to check afterwards. Both intents are sound.

The violation is that neither rule can distinguish "an undeclared location" from "the location this framework declared". `artifact_root` is the framework's own answer to where artifacts belong, and the policy treats it as if it were an arbitrary path a skill invented. The containment rule ends up policing the framework's own design.

The deeper harm is to verification. The deliverable requirement exists so an orchestrator can confirm on disk that a phase did what it claimed. When the required field cannot name the real output, the orchestrator declares something else — and the post-run check then verifies a path chosen to satisfy a validator rather than to describe the work. A verification step pointed at a fabricated target does not verify anything, while still reporting that it did. That is worse than having no check, because it produces false assurance.

Both facets push the same way: toward writing something untrue to get moving. Every occurrence trains whoever hits it that output declarations are paperwork to be satisfied rather than claims to be honoured.

## Why This Is Systemic

The conflict is structural and framework-wide, not a stale path in one skill:

- Every blueprint is affected. Thirteen of thirteen declare a non-`.spec` `artifact_root`, and the template does too, so every future blueprint inherits it by default.
- The two contracts were authored against different vocabularies. `artifact_root` is a blueprint-schema concept; the output policy is a hard-coded prefix allowlist. Nothing reconciles them, and no test asserts that a blueprint's declared artifact root is a legal output.
- Runtime already resolves the declared root — the integration joins `repoRoot()` to the blueprint's `artifact_root` and writes there — so the value is honoured everywhere except where it must be declared.
- Activation materializes the directory on purpose for named workspaces, making the framework the author of a location it will not let handoffs name.
- The deliverable requirement is unconditional, so it contradicts every subroutine and skill whose contract legitimately produces only a log, and there is no way for a contract to express "log only".
- Both failures surface at dispatch, after the phase has been correctly resolved and the work correctly scoped, so the orchestrator has already committed to the phase before discovering it cannot be expressed.

Any blueprint with a repo-root artifact root, and any phase producing only a log, inherits this identically. It is a property of how the contracts were written, not of any one skill, blueprint, or project.

## Broken Systemic Contract

The contract as relied upon: "a handoff declares the outputs a phase produces, at the locations the framework declares for them."

The contract as implemented: "a handoff must declare a deliverable, even when the phase produces none, and may not name the artifact root the blueprint declared."

## Scope Of The Problem

Thirteen blueprints across seven workspace packages declare a non-`.spec` `artifact_root`, including `_template.md`.

Four shipped subroutines declare `log_path` as their only output, across `test-audit-technical-seo` and `dev-build-astro`. Skills declaring `output-type: log` are affected identically.

Encountered concretely on two consecutive phases of `technical-seo-audit`: `seo-spider-preflight` (deliverable required, none produced) and `seo-spider-crawl` (artifact root undeclarable).

## Recommended Direction

Make the framework's own declared locations legal, and make the deliverable requirement conditional.

Worth weighing jointly rather than in isolation:

- Teach `validateOutputPathPolicy()` about the active blueprint's `artifact_root`, so declared artifact roots are admissible outputs while arbitrary repo paths stay refused.
- Make the deliverable requirement conditional on what the resolved target declares — if the subroutine or skill contract produces only a log, accept a log-only handoff.
- Where a phase genuinely writes outside `.spec/`, let the handoff say so rather than forcing a proxy artifact, so post-run verification checks the real thing.

The test of a fix is that no orchestrator has to write a path it knows is not where the work lands.

## Acceptance Criteria

- A handoff for a phase of a blueprint declaring `artifact_root: seo/` can declare an output under that root.
- A phase whose target subroutine declares only `log_path` dispatches without declaring a deliverable.
- `admin-activate-workspace` and other `output-type: log` skills dispatch without a fabricated deliverable.
- Arbitrary repo paths with no basis in a declared artifact root are still refused; containment is not weakened.
- A test asserts that every shipped blueprint's `artifact_root` is a legal output location.
- A test asserts that every shipped subroutine's declared outputs are sufficient to satisfy the handoff validator for a dispatch targeting it.

## Constraints And Exclusions

- Do not weaken containment generally. Admitting declared artifact roots is not the same as admitting arbitrary repo paths, and the distinction must be enforced from the blueprint declaration rather than from a caller-supplied value.
- Do not resolve this by relocating artifact roots under `.spec/`. The separation of durable artifacts from planning state is deliberate, spans every blueprint, and would be a far larger change than the defect warrants.
- Do not resolve it by making the deliverable field optional unconditionally; that removes the verification anchor for phases that genuinely produce deliverables.
- Two sibling issues, `unit-execution-mandate-overreach` and `intra-phase-dependency-undispatchable`, block other phases of this same blueprint through different contracts. All three produce the same fabrication pressure; plan them together, do not merge them.

## Sanitized Evidence Summary

An orchestrator ran the opening two phases of a first-party audit blueprint against a live site.

On the first phase, a doctor-first readiness check, the target subroutine declares `log_path` as its only output. The handoff validator refused the dispatch for a missing deliverable, so the orchestrator invented one. The dispatched worker was then blocked writing that invented path by the orchestrator-write guard, and correctly declined to write hook state to grant itself the authority, reporting the block instead. No evidence was lost — the readiness content was already in the log — but a worker spent effort failing to produce a file that should never have been declared.

On the second phase, a single remote crawl, the blueprint declares its artifacts live at a repo-root artifact root, and the integration resolves and writes exactly there. The output policy refused that path outright. No legal declaration described where the work lands.

In both cases the phase was correctly chosen, the work correctly scoped, and the framework's own declarations correctly followed. The refusals were of the framework's own shape, and the path of least resistance in each case was to write something untrue.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/hooks/infrastructure/path-security.ts
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/validation/validate-orchestrator-work.ts
- .claude/workflow/orchestrator/handoff-schema.md
- .claude/skills/admin-activate-workspace/SKILL.md
- .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md
- .claude/workspaces/seo/blueprints/technical-seo-audit.md
- .claude/workspaces/global/blueprints/_template.md

## Doc/Code Tensions

- Blueprint frontmatter declares `artifact_root` as the workspace's artifact location and runtime resolves it against `repoRoot()`, while `validateOutputPathPolicy()` admits only `.spec/` and `.temp/` prefixes and has no knowledge of the field; every shipped blueprint's artifact root is an illegal output (diverged).
- The activation skill deliberately materializes the named artifact root at repo root, while the output policy forbids any handoff from naming the directory it just created (diverged).
- The handoff validator requires a deliverable output unconditionally, while subroutine contracts and skill `output-type: log` declare targets that legitimately produce only a log (diverged).
- `handoff-schema.md` presents `outputs` as a description of what a phase produces, while the validator's requirements make it partly a compliance artifact that cannot describe some phases truthfully (diverged).
- The orchestrator-write guard and its declared-output-window mechanism are internally consistent and correctly enforced; the guard blocked a write to a path that should never have been declared, so it is the declaration requirement, not the guard, that creates the conflict (confirmed).

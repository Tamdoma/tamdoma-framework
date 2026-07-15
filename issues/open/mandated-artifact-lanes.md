# Seeded Framework Issue

**Slug:** `P-draft-mandated-artifact-lanes`
**Ownership:** framework-owned
**Seeded from:** a Tamdoma consumer project (Windows 11, Claude Code, bun) during an `/admin-factory-update` run
**Contains:** two defects sharing one root cause class, plus one cross-cutting activation finding

## User Intent Snapshot

The operator asked to compact context mid-workspace-run. The orchestrator's own runbook (`.claude/workflow/orchestrator/compact-boundary-resume.md`) mandates parking the workspace via `admin-create-resume-state` *before* compaction, so resume state survives the boundary. The park could not complete: the framework blocked the skill from writing the very artifacts its contract requires it to produce.

## Observed Symptom

Two mandated writes were refused by the framework's own PreToolUse guards.

**Defect C — the Workspace Resume State artifact cannot be written.**
Every attempt to write `/.spec/workspaces/<workspace>/orchestrator/resume-state.md` is refused with the operator-visible error:

```
BLOCKED: Path doesn't match .spec/ conventions: .spec/workspaces/<workspace>/orchestrator/resume-state.md
Expected patterns:
  ...
  - .spec/orchestrator/(state|handoffs|decisions).md
  - .spec/learnings/(corrections|improvements).md
```

**Defect D — the mandated skill log cannot be written either.**
`admin-create-resume-state` declares `output-type: log` and its Step 5 requires emitting a log to `handoff.outputs.log_path`. A direct write under a workspace `logs/` path is refused by `validate-orchestrator-work.ts` with *"only Task subagents should write skill logs; use Task tool"*. Complying with that instruction and routing the write through the canonical spawn lane then trips `pretool-task.ts`:

```
[tamdoma][BLOCK][spawn-confirmation-required] ... Type PROCEED to continue.
```

That is an operator-authority gate the skill cannot self-grant and the orchestrator cannot satisfy on the skill's behalf. The result is a skill contractually required to emit an artifact for which no permitted lane exists.

Observed live: the park completed its `resume-state.md` and `state.md` writes (after Defect C was patched locally) but could not emit its execution log. Corroborating evidence that this is long-standing rather than new: the workspace's `admin-create-resume-state` log directory contains no logs for the most recent several parks.

## Expected Behavior

A skill that the framework mandates should be able to write the artifacts the framework mandates, through a lane the framework permits, without operator intervention beyond the authority the framework already collected to run the skill at all.

Concretely:

1. `admin-create-resume-state` writes `resume-state.md` through the canonical Write lane and it passes validation — because the framework requires the artifact, ships a schema for it, and schema-validates it on write.
2. The same skill emits its mandated execution log through some permitted lane, without requiring a second, separate operator confirmation that the skill has no way to obtain.

## Violated Framework Intent

The framework's stated architecture (`.claude/docs/framework-overview.md`) casts hooks as "the guardrails — quality enforcement", and `.claude/docs/validation.md` establishes deterministic verification as a first-class contract. The intent is that guards enforce contracts.

Here the guards **contradict** the contracts. The framework simultaneously:

| Surface | Says about `resume-state.md` |
|---|---|
| `.claude/skills/admin-create-resume-state/SKILL.md` Step 3 | **REQUIRES** writing it |
| `.claude/schemas/resume-state.schema.yaml` | **Defines a schema** for it |
| `.claude/hooks/validation/validate-yaml-frontmatter.ts:95,115-116` | **Schema-validates** it, keyed to its exact path |
| `.claude/hooks/validation/validate-orchestrator-work.ts:271` | **Exempts** the skill that writes it |
| `.claude/hooks/validation/validate-spec-path.ts` (~215-231) | **BLOCKS the write** |

Four surfaces know the artifact by name. The fifth forbids it. A guardrail that blocks a mandated artifact is not enforcing a contract — it is breaking one.

The operational consequence is worse than a failed skill: the compact-boundary-resume runbook mandates a park before compaction. With the park lane blocked, operators either **lose resume state across a compaction boundary** (the exact data-loss the mechanism exists to prevent) or are **pushed toward bypassing the guard** — which is how validation regimes decay.

## Why This Is Framework-Owned

Every cited file lives under `.claude/`. None are consumer-authored. The framework can fix both defects without any knowledge of consumer-app internals. The defect reproduces for any consumer running the mandated park flow, on any platform — the missing allowlist pattern is platform-independent.

Both defects are **pre-existing, not merge regressions**. Verified: neither `validate-spec-path.ts` nor `validate-orchestrator-work.ts` appears in `git diff <pre-merge> <post-merge> --name-only` for the framework update that surfaced them.

## Broken Systemic Contract

**The framework has no conformance check that a mandated output path is actually writable under its own live hook set.**

That is the single systemic contract failure. Defects C and D are two instances of it. The framework validates the *shape* of artifacts (schemas, frontmatter validators) and the *authority* to produce them (spawn gates), but never asserts the trivial precondition that **a permitted write lane exists at all**.

The evidence that this is a genuine blind spot rather than an oversight in one file: `.claude/hooks/tests/test-resume-state-contract.ts` is a dedicated regression suite for the Workspace Resume State contract — covering schema mapping, freshness predicates, compact prompts, and canonical spawn-lane resume-dispatch blocking. It contains **zero references to spec-path validation**. The framework tests that the artifact is well-formed, fresh, and correctly gates dispatch — and never tests that it can be written.

### Cross-cutting finding: the update did not introduce these defects — it activated them

This matters more than either defect, because it predicts more of them.

The framework update rewrote **every** hook command in `.claude/settings.json` from a relative path to an absolute one:

```
BEFORE:  "bun .claude/hooks/index.ts"
AFTER:   "bun \"$CLAUDE_PROJECT_DIR/.claude/hooks/index.ts\""
```

(Same for `pretool-task.ts`, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-astro-init.ts`; the update also added `WebFetch` and `mcp__claude-in-chrome__.*` matchers wired to a new `pretool-web-surface.ts`.)

This is upstream **hardening hook resolution** — a good change. But it had an unanticipated consequence: **guards that were previously not running on some consumer setups are now actually executing.**

Hard evidence: a prior park in this consumer project **successfully wrote** `resume-state.md` before the update — yet the allowlist pattern permitting that write **did not exist pre-update either** (`git show <pre-merge>:.claude/hooks/validation/validate-spec-path.ts | grep -c resume-state` returns `0`). Had the Write-path guard been running then, that write would have been blocked then too. Therefore the update did not *introduce* Defect C; it *activated* it.

**Stated as inference, not proven fact** — the precise dormancy mechanism was not isolated. Two candidate explanations, both worth the maintainer's attention:

- **(a)** The relative hook command failed to resolve under the consumer's hook working directory, so the hook silently no-op'd or fail-opened. If a hook that cannot resolve its own script fails *open*, that is itself a fail-closed violation worth a separate look.
- **(b)** The earlier park wrote the file via a Bash heredoc or copy, which **bypasses `.spec/` path validation entirely** — because `settings.json` wires `validate-spec-path` only to the `Write` and `Edit` matchers, never to `Bash`. This is independently significant: **any agent can bypass every `.spec/` path guard by shelling out.**

Either way, the implication for the framework owner is the same: **consumers adopting this update may see previously-dormant validation hooks begin firing and blocking contract-mandated writes.** Defects C and D may not be the only two.

(For further corroboration that this update surfaced multiple simultaneous hook-layer failures, the same operator independently hit a Windows path-normalization bug in `.claude/hooks/infrastructure/skill-registry.ts` that broke *every* skill spawn. That defect is **already reported from another project and is explicitly out of scope for this report** — cited here only as evidence of the activation pattern.)

## Scope Of The Framework Problem

In scope:

- The missing `orchestrator/resume-state.md` pattern in the `.spec/` path allowlist (Defect C).
- The unreachable log-write lane for `output-type: log` skills that the orchestrator-work guard bars from direct `logs/` writes (Defect D).
- The absent conformance check binding mandated output paths to permitted write lanes (the systemic contract).
- The activation risk carried by the hook-resolution hardening, and the audit it warrants.

Out of scope:

- The `skill-registry.ts` path-normalization defect (already reported separately).
- Any consumer-app remediation.

## Recommended Direction

**1. Close Defect C (mechanical, low risk).**
Add the missing pattern to the runtime-prefix allowlist loop in `validate-spec-path.ts`, beside the existing orchestrator-file pattern:

```ts
{
  pattern: new RegExp(`^${prefix}orchestrator/resume-state\\.md$`),
  description: 'workspace resume state',
  extractAgent: () => null
},
```

This **completes** the allowlist rather than weakening it. Verified in the consumer project: `hooks:typecheck` passes; the resume-state path now ALLOWs; the orchestrator `state.md` path still ALLOWs; a bogus `orchestrator/` path still BLOCKs; and `validate-yaml-frontmatter` still schema-checks every write to the path. After the patch, `admin-create-resume-state` wrote the artifact through the canonical Write lane, passing both the allowlist and the schema validator.

**2. Resolve Defect D (design fork — framework owner decides).**
No fix was applied locally, because the correct shape is a design decision, not a mechanical one:

- **(a)** Make the `logs/` guard skill-aware, mirroring the sibling exemption already present at `validate-orchestrator-work.ts:271`; or
- **(b)** Grant `output-type: log` skills an explicit log-write lane; or
- **(c)** Drop the log mandate from the skill contract if direct-executed admin skills are not expected to log.

The guard's intent — *"only Task subagents should write skill logs"* — is reasonable. The bug is that it is a **pure path guard with no skill-name awareness**, so it cannot distinguish the sanctioned writer from an unsanctioned one, and the sanctioned writer has no way to earn the exemption.

**3. Close the systemic contract (the durable fix).**
Add a conformance check asserting that, for every skill declaring a mandated output path or `output-type`, **a permitted write lane exists for that path under the live hook set.**

This is not a novel mechanism — the framework already does exactly this shape of check elsewhere. `.claude/docs/validation.md` documents a *blocking live-repository scan* (`scanLiveProducerConsumerBindings`) that fails `framework:verify` on any unbound live `produces[].consumers[]` deliverable. **Extend that established doctrine to write-lane reachability.** Both C and D would have been caught by that single check, before any consumer saw them.

**4. Audit the activation surface.**
Given that hook-resolution hardening switched dormant guards on, sweep for other contract-mandated writes that the now-live guards may block. And decide explicitly whether a hook that cannot resolve its own script should fail open or closed.

## Acceptance Criteria

- [ ] `admin-create-resume-state` writes `resume-state.md` through the canonical Write lane with no hook bypass, and the write passes both the `.spec/` path allowlist and the `resume-state.schema.yaml` frontmatter validator.
- [ ] A bogus path under `orchestrator/` is still BLOCKED after the allowlist change (the allowlist is completed, not loosened).
- [ ] `admin-create-resume-state` emits its mandated execution log through a permitted lane without requiring an operator confirmation the skill cannot obtain — or the log mandate is explicitly removed from its contract.
- [ ] A conformance check fails `framework:verify` when any skill declares a mandated output path with no permitted write lane under the live hook set.
- [ ] `test-resume-state-contract.ts` (or the new conformance check) covers **write-lane reachability**, not only schema shape, freshness, and dispatch-blocking.
- [ ] A documented decision exists on whether `.spec/` path validation should also cover the `Bash` lane, closing the shell-out bypass.

## Constraints And Exclusions

- Do not weaken `.spec/` path validation to fix Defect C. The allowlist must be *completed*; unknown `orchestrator/` paths must still block, and schema validation must still run on every permitted write.
- Do not resolve Defect D by having skills bypass hooks or shell out around validation. The lane must be *granted*, not *evaded*.
- The `skill-registry.ts` path-normalization defect is out of scope (reported separately).
- No consumer-app remediation belongs in this issue.

## Sanitized Evidence Summary

- The framework mandates a Workspace Resume State artifact across four surfaces (skill contract, schema, frontmatter validator, orchestrator-work exemption) while a fifth surface — the `.spec/` path allowlist — omits its write pattern entirely, so every compact-boundary park is refused at PreToolUse.
- A skill declaring `output-type: log` is barred from writing its mandated log directly, and the lane it is instructed to use instead requires an operator-authority confirmation the skill cannot self-grant.
- The framework's dedicated regression suite for the resume-state contract covers schema mapping, freshness, and dispatch-blocking, but contains no assertion that the artifact can be written at all.
- A framework update that hardened hook resolution from relative to absolute script paths appears to have activated guards that were previously dormant on some consumer setups, surfacing multiple simultaneous hook-layer failures that had been latent for an unknown period.
- `.spec/` path validation is wired only to the `Write` and `Edit` tool matchers, leaving the `Bash` lane as an unguarded bypass for every `.spec/` path rule.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-create-resume-state/SKILL.md` — Step 3 (write `resume-state.md`), Step 4 (park workspace state), Step 5 (emit log); frontmatter `output-type: log`
- `.claude/skills/admin-schema-sync/` — adjacent admin surface consulted during the same update run
- `.claude/skills/admin-factory-update/` — the composed update flow under which both defects surfaced

### Documentation

- `.claude/docs/reference-index.md` — primary lookup surface; rows for `admin-create-resume-state`, `resume-state.schema.yaml`, `hooks/index.ts`, and `test-resume-state-contract.ts`
- `.claude/docs/framework-overview.md` — hooks as "the guardrails — quality enforcement"; canonical spawn-lane contract
- `.claude/docs/architecture.md` — framework intent vs framework contract
- `.claude/docs/validation.md` — deterministic verification doctrine; the `scanLiveProducerConsumerBindings` blocking live-repository scan precedent

### Workflow

- `.claude/workflow/orchestrator/compact-boundary-resume.md` — mandates the park before compaction
- `.claude/workflow/orchestrator/startup.md` — the resume gate that consumes the artifact
- `.claude/workflow/skill-shape-contract.md` — durable skill shape contract

### Principles

- None consulted for this report.

### Root Artifacts

- `.claude/hooks/validation/validate-spec-path.ts` — the omitted allowlist pattern (Defect C)
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the `logs/` path guard and its skill exemption (Defect D)
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `RESUME_STATE_PATH_PATTERN`, schema binding
- `.claude/hooks/index.ts` — hook entrypoint invoking `validateSpecPath`
- `.claude/hooks/pretool/pretool-task.ts` — the spawn-confirmation gate
- `.claude/hooks/tests/test-resume-state-contract.ts` — the regression suite with no write-lane coverage
- `.claude/schemas/resume-state.schema.yaml` — the schema for the blocked artifact
- `.claude/settings.json` — hook wiring; the relative→absolute command change; `Write`/`Edit`-only path-guard matchers

## Doc/Code Tensions

1. **`framework-overview.md` casts hooks as guardrails enforcing quality; the live guard blocks a framework-mandated artifact.** The doc's model of hooks (enforce the contract) is inverted in practice (break the contract). Resolved framework term: this is a **validation-hook allowlist gap**, not a skill defect — the skill contract is correct and the guard is wrong.

2. **`reference-index.md:510` describes `test-resume-state-contract.ts` as a "regression suite for Workspace Resume State schema mapping, freshness predicates, compact prompts, and canonical spawn-lane resume-dispatch blocking" — and the live suite honors exactly that scope.** The tension is not doc-vs-code drift but a **contract the docs never claimed**: nothing anywhere asserts write-lane reachability. The doc is accurate; the *coverage model* is incomplete.

3. **`validation.md` documents a blocking live-repository scan for producer-consumer binding reachability, establishing the doctrine that declared contracts must be checked against live surfaces.** That doctrine is not applied to output-path write lanes. The precedent exists; the application is missing.

4. **`compact-boundary-resume.md` mandates a park before compaction as a data-loss-prevention contract, but the park lane was blocked at PreToolUse.** A mandated safety mechanism whose only lane is barred does not degrade gracefully — it pushes operators toward bypassing the guard.

# Seeded Framework Issue

## User Intent Snapshot

An operator's agent performed routine project-state upkeep: logging externally received answers into a long-lived coordination document that has lived under `.spec/` since before the current path conventions existed. The operator expects consumer-owned `.spec/` state to stay writable through the canonical Write/Edit lane, and expects the framework's tightening of the Bash escape hatch to never leave legitimate consumer state with no sanctioned way to be updated.

## Observed Symptom

Two instances of the same class, months apart:

1. A PreToolUse Edit to an existing consumer-owned document at a root-scoped category path (`.spec/<category>/<project>/<doc>.md`) was blocked by the `.spec/` path allowlist with `BLOCKED: Path doesn't match .spec/ conventions`. The file predates the allowlist, is consumer-authored planning state, and gates real project work. The agent completed the write through a Bash nested-interpreter heredoc instead — the exact lane the framework's new Bash `.spec/` mutation classifier is documented to close.
2. Historically, the framework's own compact-boundary park workflow required `orchestrator/resume-state.md`, but the allowlist had no pattern for it; sixteen consecutive park runs placed the artifact via shell. That single instance was later fixed upstream by adding a dedicated pattern — confirming the gap class is real while fixing it one path at a time.

Secondary symptom: the BLOCK diagnostic lists expected patterns but omits the sanctioned freeform consumer lane (`user/`) that the same validator accepts, so a blocked agent is steered toward the shell bypass rather than toward a sanctioned destination.

## Expected Behavior

- Every legitimate resident of `.spec/` — framework-required runtime artifacts and consumer-owned documents alike — has a reachable, sanctioned write lane through the validated Write/Edit path.
- The BLOCK diagnostic enumerates all accepted lanes, including the freeform consumer lane, and tells the agent what a legitimate-but-unrecognized file's sanctioned options are (recognized pattern, `user/` lane, or a documented migration).
- Closing the Bash mutation lane is sequenced after (or together with) write-lane coverage for consumer-owned state, so no file transitions from "writable via workaround" to "writable via nothing."

## Violated Framework Intent

- `.spec/` is defined as mutable, root-owned project truth ("THE PROJECT TRUTH", "the project binder and notes") — consumer state the framework must protect, not fence off. The fetch/merge transaction honors this with an explicit consumer-preservation exception: conflicted `.spec/**` always keeps the local version.
- The framework's own write-lane reachability principle requires every declared `produces[].output_path_pattern` to materialize to a permitted path — declared outputs may not be unwritable. Consumer-owned state receives no equivalent guarantee: the allowlist is a closed enumeration, and anything outside it has no lane at all once the Bash classifier closes.

## Why This Is Framework-Owned

The path allowlist, the BLOCK diagnostic, the Bash mutation classifier, and the sequencing between them are all framework code and framework docs; fixing them requires no consumer-project internals. Precedent: the resume-state instance of this exact gap was fixed entirely upstream by adding a pattern. Ownership is mixed only in the narrow sense that a consumer may separately choose to migrate legacy documents into recognized locations — that app-local cleanup is explicitly out of scope here.

## Broken Systemic Contract

The write-lane contract for `.spec/` is defined solely by a closed pattern enumeration, while the only historical relief valve (Bash writes) is being closed by the mutation classifier. A closed enumeration plus a closing escape hatch yields unreachable consumer-owned state: files the merge machinery promises to preserve cannot be updated through any sanctioned lane. The system currently survives on two accidents — agents bypassing via shell, and classifier seams (a stdin-script interpreter write mentioning `.spec/` passed despite the documented `spec-bash-write-unresolved` rule) — which is the worst of both worlds: the protection does not protect, and the legitimate write is not sanctioned.

## Scope Of The Framework Problem

- The `.spec/` path allowlist decision function (unmatched → hard block) and its diagnostic message.
- The Bash `.spec/` mutation classifier and its documented closure of redirection/heredoc/`tee`/`cp`/`mv`/nested-interpreter lanes.
- The validation documentation that describes both, and any adoption/migration guidance for consumer files predating current conventions.
- Recurrence risk: every consumer install with pre-convention `.spec/` layouts hits this again each time the allowlist tightens or the classifier's coverage seams close.

## Recommended Direction

1. **Surface the sanctioned freeform lane in the diagnostic.** The BLOCK message should enumerate the `user/` file lane alongside the structured patterns, and say explicitly what to do with a legitimate consumer document that matches no structured pattern.
2. **Give consumer-owned state a write-lane story.** Either (a) a recognized consumer-document lane (for example a declarable allowlist or a documented freeform bucket per category), or (b) an explicit migration/adoption contract for pre-convention files (what moves where, and what tooling or guidance performs it). An advisory-not-blocking tier for edits to files that already exist on disk under `.spec/` is one possible shape; choosing the mechanism belongs to planning, not to this seed.
3. **Sequence the Bash-lane closure behind that story.** The mutation classifier reaching full coverage (including interpreter-seam shapes) must not precede write-lane coverage for legitimate consumer state; otherwise the classifier converts a friction bug into a hard dead end.
4. **Extend the write-lane reachability idea to the consumer side.** The framework already refuses to let a skill declare an unwritable output; the mirror check — "does every protected-and-preserved `.spec/` resident class have a reachable lane?" — closes this gap class instead of the next single instance.

## Acceptance Criteria

- [ ] A consumer-owned document under `.spec/` that matches no structured pattern has at least one documented, sanctioned, validator-accepted update path (lane, migration, or advisory tier).
- [ ] The `.spec/` BLOCK diagnostic enumerates every lane the decision function actually accepts, including the freeform consumer lane.
- [ ] The Bash mutation classifier's closure is sequenced so that no legitimate `.spec/` resident class loses its last working write path before a sanctioned path exists.
- [ ] Validation docs state the consumer-state write-lane contract explicitly (what is guaranteed writable, what is blocked, what migrates).
- [ ] A regression check covers the gap class, not just named paths — adding a framework-required runtime artifact or documented consumer lane without allowlist coverage fails verification.

## Constraints And Exclusions

- Do not weaken protection against genuinely wrong paths (typos, wrong workspace, traversal); the allowlist's core purpose stands.
- Consumer-repo cleanup (migrating this project's legacy documents into recognized locations) is out of scope for the framework issue.
- The adjacent placeholder-scan friction (a content validator rejecting bracketed tokens inside an already-sent historical document) is a separate validator concern and is excluded; it is noted only as evidence that blocked agents route around validators.
- No commitment to a specific mechanism in this seed; direction options are listed for planning to weigh.

## Sanitized Evidence Summary

- During routine state capture, an Edit to a pre-convention consumer-owned document under a root-scoped category directory was hard-blocked by the `.spec/` path allowlist; the agent completed the write through a Bash nested-interpreter seam that the validation docs say should itself block.
- The framework's park workflow historically required a runtime artifact its own allowlist rejected; sixteen consecutive runs placed it via shell before a dedicated pattern was added upstream.
- The BLOCK diagnostic omits the freeform `user/` lane the decision function accepts, steering blocked agents toward bypass instead of toward a sanctioned destination.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-fetchmerge/` — consumer-preservation exception: conflicted `.spec/**` keeps the local version in framework merges.

### Documentation

- `.claude/docs/reference-index.md` — lookup map; entries for the spec-path allowlist, Bash mutation classifier, and write-lane reachability validator.
- `.claude/docs/architecture.md` — `.spec/` as root-owned mutable runtime state; consumer-owned vs framework-owned leaves; root-scoped category path validity.
- `.claude/docs/framework-overview.md` — `.spec/` as project truth/memory; deliverable and shared-state buckets.
- `.claude/docs/validation.md` — Write-Lane Enforcement section: Bash adapter applies the same path decisions; nested interpreters mentioning `.spec/` documented to block as `spec-bash-write-unresolved`; write-lane reachability validator for `produces[].output_path_pattern`.

### Workflow

- `.claude/workflow/orchestrator.md` — orchestrator ownership of state management surfaces under `.spec/`.

### Principles

- None consulted.

### Root Artifacts

- None; live validator sources under `.claude/hooks/validation/` were inspected as concrete surfaces (`validate-spec-path.ts`, `classify-spec-bash-mutation.ts`).

## Doc/Code Tensions

1. `validation.md` states nested interpreters that mention `.spec/` block as `spec-bash-write-unresolved`; a live stdin-script interpreter write mentioning `.spec/` succeeded — the classifier's interpreter recognition covers execution-flag shapes but not the stdin-script shape, so the documented closure is ahead of actual coverage.
2. The spec-path decision function accepts a freeform `user/` lane, but the BLOCK diagnostic's expected-pattern list omits it — the code offers a lane the operator-facing contract surface never mentions.
3. Historical (since fixed upstream): the framework's compact-boundary park contract required `orchestrator/resume-state.md` while the allowlist rejected it — the docs' write-lane reachability promise for declared outputs had no counterpart for framework-required runtime artifacts, and the fix added the single missing pattern rather than a gap-class check.

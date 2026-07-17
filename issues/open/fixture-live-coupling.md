# Seeded Framework Issue

**Slug:** `P-draft-fixture-live-coupling`
**Ownership:** framework-owned
**Seeded from:** a Tamdoma consumer project during an `/admin-factory-update` run
**Severity framing:** consumer harm occurred — `bun run hooks:verify` is red in the consumer purely as a function of that consumer's legitimate runtime state, and cannot be made green without editing framework software

## User Intent Snapshot

The operator ran `/admin-factory-update` to pull upstream framework changes, then ran the framework's own verification gate to confirm the merged framework was healthy. They expected the framework's verification suite to report on the *framework's* correctness. Instead it reported on the consumer's runtime state, and failed — while the identical suite passes in the framework repo.

## Observed Symptom

A fixture-enforced test wired into `hooks:selftest` fails deterministically in a consumer project, and passes deterministically upstream. The same commit, the same code, opposite results.

The test constructs a Blueprint-mode handoff object that hardcodes one blueprint name and asserts the handoff validates. The handoff-schema validator resolves the **active workspace's** blueprint from live runtime state and compares it to the handoff's declared blueprint, emitting `handoff-blueprint-mismatch` when they differ.

The resolution helper the validator calls has no injection point, stub, or override. The fixture therefore cannot express its own precondition: it silently inherits whatever blueprint the consuming project's active workspace happens to be walking.

The failure is not probabilistic. It fires 100% of the time in any consumer whose active workspace resolves a blueprint other than the single one the fixture hardcodes.

## Expected Behavior

A test wired into the framework's verification gate must assert a property of framework software, and must reach the same verdict in the framework repo and in every consumer.

Concretely, either:

- the fixture supplies its own workspace/blueprint precondition and validates hermetically, or
- the live-state assertion is lifted out of the fixture lane into an explicitly named live-repository scan, consistent with how the framework already handles live checks elsewhere.

What must not happen is the current third thing: a fixture that reads live mutable runtime state through an implicit, undeclared dependency.

## Violated Framework Intent

`framework-overview.md` states the contract directly, for the framework's other mutable surface:

> Scripts wired into `bun run framework:verify` must not source canonical live issue data from `issues/open/`: live `issues/open/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, and root seeds are **mutable lifecycle surfaces, not fixtures**. […] the lifecycle module's `--self-test` lane is **fixture-only and verification-safe**, while `--audit-bridge` remains an **explicit live-issue audit outside `framework:verify`**.

The intent is unambiguous: verification-wired scripts do not source mutable live state; fixture lanes are fixture-only; live audits are explicit and named.

`architecture.md` establishes the ownership boundary that makes this binding:

> `/.claude/` is framework software.
> `/.spec/` is mutable root-owned project state and is gitignored in this repo.

Workspace runtime state is the *same class of surface* as `issues/open/` — mutable, root-owned, not a fixture. The stated rule was written naming only one of the two mutable surfaces. This defect is what walks through that gap.

## Why This Is Framework-Owned

The consumer has done nothing wrong and has no remedy.

- The consumer's active workspace and its blueprint are legitimate, contract-conformant runtime state. Selecting a blueprint is the framework's own sanctioned workflow.
- Nothing the consumer can author under `/.spec/` fixes the test, short of abandoning their active workspace or switching to the one blueprint the fixture hardcodes — neither of which is a real option.
- The only durable fix lives in `/.claude/`, which is framework software and upstream-preferred on merge. A consumer-side edit would be reverted by the next `/admin-factory-update`. This was observed in the same session: two prior local `.claude/` edits were discarded as already-superseded upstream, and a third divergent framework file survived only as an unresolved local/upstream split that the merge preferred to keep.

The framework can fix this without any knowledge of consumer-app internals. Framework-owned.

## Broken Systemic Contract

**A fixture-enforced lane acquired an undeclared dependency on mutable, consumer-owned runtime state, and the framework's own environment structurally cannot detect it.**

Three properties compound into the defect:

1. **The validator reads live state during schema validation.** Blueprint-mode handoff validation resolves the active workspace's effective phases from live runtime state, with no seam for a caller to supply that context.
2. **The fixture lane has no hermeticity guard.** Nothing prevents a `hooks:selftest` test from transitively reaching live runtime state. The framework already separates fixture-enforced checks from explicitly named blocking live-repository scans for at least two validators — but that separation is a convention honored case-by-case, not an enforced property of the lane.
3. **The gap is invisible upstream by construction.** `/.spec/` is gitignored in the framework repo, so live resolution there returns `unavailable` and the validator takes an early return *before* the comparison. The assertion passes vacuously — it never evaluates the branch it exists to cover. The framework's verification suite cannot go red on this class of defect, so it ships green.

Property 3 is the systemic one. Any present or future verification-wired check that reads `/.spec/` inherits it: silently vacuous upstream, and a live-state assertion in every consumer. The failing test is one instance, not the class.

## Scope Of The Framework Problem

In scope:

- the hermeticity contract for the fixture-enforced verification lane, and whether it is enforced or conventional
- the vacuous-pass hazard for any verification-wired check that reads a surface absent from the framework repo by design
- the absent seam for supplying workspace/blueprint context to Blueprint-mode handoff validation
- generalizing the stated `framework:verify` mutable-surface prohibition beyond `issues/open/` to `/.spec/`

Out of scope:

- the specific blueprint names involved; they are incidental to the mechanism
- any consumer-side workspace, blueprint, or runtime-state change
- unrelated verification failures in the same suite

## Recommended Direction

Diagnosis-level direction only; the dual-consult planning pass owns the decision.

The narrow repair is to make the fixture hermetic — give Blueprint-mode handoff validation an explicit seam for workspace/blueprint context so a fixture states its own precondition instead of inheriting one. That fixes this test.

It does not fix the class. Two further directions deserve planning weight:

1. **Close the vacuous-pass hazard.** A check that silently no-ops in the only environment that runs it is not a check. Options range from failing loudly when a verification-wired assertion resolves `unavailable`, to requiring fixtures to declare the runtime preconditions they depend on. The goal is that an upstream green means something.
2. **Generalize the stated contract.** `framework-overview.md` forbids sourcing live `issues/open/` data from `framework:verify`-wired scripts. Extend that rule to name `/.spec/` — the other mutable root-owned surface — so the prohibition covers mutable surfaces as a class rather than by enumeration, and record whether live checks must therefore be explicitly named scans as the two existing validators already are.

The existing named live-scan validators are the precedent worth pattern-matching: fixture lane and live lane are distinct, and the live lane is named at its call site rather than reached implicitly.

## Acceptance Criteria

- [ ] The framework's verification gate reaches an identical verdict in the framework repo and in a consumer with an active workspace on any blueprint.
- [ ] Blueprint-mode handoff validation exposes a seam for supplying workspace/blueprint context; the fixture supplies its own precondition rather than inheriting live state.
- [ ] The fixture actually exercises the `handoff-blueprint-mismatch` branch — both the match and mismatch paths — rather than passing via an early `unavailable` return.
- [ ] A verification-wired assertion that silently resolves to a no-op in the framework repo is either impossible by construction or fails loudly.
- [ ] The `framework:verify` mutable-surface prohibition names `/.spec/` alongside `issues/open/`, or states the rule for mutable surfaces as a class.
- [ ] A regression check would fail if a future fixture-enforced test reads live workspace runtime state through an undeclared path.
- [ ] No consumer-side runtime state, workspace, or blueprint change is required to satisfy any of the above.

## Constraints And Exclusions

- Do not resolve this by pinning fixtures to whatever blueprint the framework repo happens to resolve; that re-creates the same coupling with a different constant.
- Do not resolve this by having the consumer align its active workspace to the fixture.
- Do not weaken or remove the `handoff-blueprint-mismatch` check itself. The validator's runtime behavior appears correct and valuable — a Blueprint-mode handoff that names a different blueprint than the active workspace *should* block at runtime. The defect is that a fixture reaches that runtime-state-dependent path, not that the path exists.
- Preserve the `/.claude/` vs `/.spec/` ownership boundary; the fix belongs entirely in framework software.

## Sanitized Evidence Summary

- An operator pulled framework updates through the composed update flow. The merge applied cleanly, the structural-delta front-gate reported no skill renames, additions, or removals, and set-aware workspace reconciliation reported zero repairs, zero hard-blocks, and zero manual-attention items. Framework state was healthy by every gate the update flow owns.
- Immediately afterward, the framework's own verification gate failed on a test that had passed before the same merge. The merge had rewritten the handoff-schema validator substantially and added the failing test alongside it.
- The failure message compared a blueprint the fixture declared against a blueprint the *active workspace* resolved — a value originating entirely in consumer-owned runtime state, not in the fixture.
- Inspection of the validator showed live resolution with an early return when runtime state is unavailable, and a mismatch error otherwise. Inspection of the framework's documented ownership model showed the runtime-state root is gitignored in the framework repo — making the unavailable branch the only branch reachable upstream.
- Consequence: the assertion is vacuous in the environment that gates the framework, and load-bearing in every environment that consumes it.
- The failure also masks a second, unrelated pre-existing violation later in the same suite, which the short-circuiting runner never reaches.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-factory-update/` — the composed update flow whose post-merge verification exposed the defect
- `.claude/skills/admin-fetchmerge/` — establishes `.claude/**` upstream-preferred vs `.spec/**` consumer-preserved merge ownership, which is why a consumer-side fix is not durable

### Documentation

- `.claude/docs/reference-index.md` — required first lookup surface
- `.claude/docs/framework-overview.md` — the stated `framework:verify` prohibition on sourcing live mutable lifecycle surfaces; fixture-only vs explicit live-audit lane separation
- `.claude/docs/architecture.md` — `/.claude/` framework software vs `/.spec/` mutable root-owned state; runtime-state root gitignored in the framework repo
- `.claude/docs/validation.md` — the honored precedent: fixture-enforced checks plus separately named blocking live-repository scans

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` — Blueprint-mode handoff contract and blueprint declaration semantics

### Principles

- None consulted.

### Root Artifacts

- `package.json` — wires the fixture lane into the verification gate as a short-circuiting chain, which is why this failure masks later checks

## Doc/Code Tensions

- **The stated prohibition is under-generalized.** `framework-overview.md` forbids `framework:verify`-wired scripts from sourcing live mutable data, but names only `issues/open/` surfaces. `architecture.md` identifies `/.spec/` as the framework's other mutable root-owned surface. Nothing states the prohibition for `/.spec/`, and the live surface does not honor it — a fixture-enforced test reads live workspace runtime state. Either the rule is about mutable surfaces as a class and the doc under-states its scope, or `/.spec/` is deliberately exempt and the doc never says so. Resolving which is a planning input.
- **Fixture/live-lane separation is documented as fact, not as law.** `validation.md` describes two validators as fixture-enforced *plus* an explicitly named blocking live-repository scan. That reads as a description of two implementations rather than a contract binding new tests. The failing test violates the pattern without violating any stated rule.
- **Terminology resolution.** The consumer-side framing that surfaced this called it an "environment-dependent test." Resolved against the vocabulary surfaces, the precise framing is a **fixture-enforced lane with an undeclared live-repository dependency** — the framework already distinguishes "fixture-enforced" from "live-repository scan," and this defect is the absence of that distinction where it was needed. Recorded here because the imprecise framing hides that a *named live scan reading the same state would be entirely legitimate*; the defect is the undeclared coupling, not the reading.

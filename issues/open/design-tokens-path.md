Archived: imported into satellite-producer-contracts/design-tokens-path on 2026-08-24
# Seeded Issue

## User Intent Snapshot

**Requested change:** Guarantee that a satellite site's design-system tokens reach the single canonical path every downstream phase reads (`05-design-system/tokens.yaml`), so that regenerating a site's design system cannot silently leave the image-bootstrap and build phases consuming a stale or absent token file.

**Outcome sought:** After the design-system phase runs (or re-runs) for any satellite site, the deterministic image-bootstrap and per-site-build phases consume exactly those tokens with no orchestrator-authored copy step and no hand-checked folder reconciliation.

**Why this matters now:** A canary re-ran its design system to a fresh, gate-passing type stack; verify-before-dispatch found the fresh tokens had landed in a design folder the downstream consumers do not read, while the canonical consumer path still held the superseded stack. Running image-bootstrap or build unreconciled would have generated every branding asset and the whole site against the wrong, gate-failing typography.

**Constraints and exclusions:** Framework-contract fix only. The single-site token promotion that unblocked the canary is explicitly out of scope. The separate, already-seeded image-bootstrap input-*shape* mismatch (token object-shape, persona field paths, anatomy container/enum) is a different contract and is not folded in. The persona/deliverables two-tree path-resolution concern is a separate queued issue and is not folded in.

## Observed Symptom

A satellite site's design-system phase was re-run and produced a fresh, contract-passing `tokens.yaml` (and `design-system.md`). The producer wrote them to a design folder the site already used for design scratch and the layout plan. But every consuming phase reads the design tokens from a *different*, fixed folder, which still held the previous, superseded token file. Nothing in the pipeline flagged the mismatch: the produced tokens passed their own schema gate at the folder they were written to, and the consumer path resolved to a real (stale) file, so no phase halted. The fresh design system was effectively stranded one folder away from where the pipeline reads it.

## Expected Behavior

The design-system phase's output location and the location every downstream consumer reads design tokens from are one and the same canonical path, guaranteed by contract. Either the producer is pinned to that canonical path, or a deterministic step reconciles the produced artifact to it, or a blocking check fails when the design-system output does not reside at the path the consumers read. Re-running the design system updates what image-bootstrap and build actually consume, without a manual copy.

## Violated Intent

A blueprint is a deterministic pipeline whose phases compose: a producing phase's declared output *is* the consuming phase's input at an agreed location. Here the design-system producer has no canonical satellite output location and writes wherever its handoff points, while the consumers hardcode a fixed path — with no contract, reconciliation, or verification tying the two together. The producer-output-path and the consumer-input-path can silently disagree, and the "output composes into input" invariant does not hold at this seam.

## Why This Is Systemic

- The framework blesses **two** design folders for a satellite site: one that carries the layout plan and early design scratch, and one that carries the design-system tokens the build and image phases consume. "Where does the design-system output go" therefore has two plausible framework-established answers.
- The design-system producer skill declares a **generic, shared, project-directory** output convention and takes its actual output path from the handoff. It has no satellite-specific canonical output pin, so it cannot itself guarantee the tokens land at the consumer path.
- The consumers (the phase-input map and the runtime input-composition resolver) **hardcode** the canonical token path, but nothing verifies the producer actually wrote there.
- The existing design-token gate validates the produced token file's **schema** at wherever it was written; it does not check that the write **path** equals the canonical consumer path — so it cannot catch this class of divergence.
- Any satellite site whose design system is generated or regenerated to an output path that does not exactly hit the canonical consumer folder reaches image-bootstrap and build against stale or absent tokens. It recurs across sites and spans two distinct consumers (image-bootstrap and build), independent of the one site that exposed it.

## Broken Systemic Contract

The coupling between the design-system producer and its downstream token consumers is expressed only as a hardcoded consumer path with no producer-side guarantee: there is no canonical output-path pin on the producer, no deterministic reconciliation of the produced artifact to the consumer path, and no path-level verification. The producer's output location and the consumers' input location are free to diverge, and the pipeline neither prevents nor detects the divergence.

## Scope Of The Problem

- The design-system producer's output-path contract for satellite sites (does it pin the canonical folder, or does the blueprint reconcile its output?).
- The consumer-side declarations that fix the canonical token path (the phase-input map and the runtime input-composition resolver) and their agreement with the producer.
- The design-token verification gate, to the extent the chosen fix should make it (or a sibling check) catch an output-path/consumer-path mismatch rather than only a schema mismatch.
- The dual design-folder convention for a satellite site, to the extent the fix needs to disambiguate which folder is the design-system token home.

Explicitly out of scope: the single-site token promotion used to unblock the canary; the separate image-bootstrap input-*shape* contract; the separate persona/deliverables path-resolution issue.

## Recommended Direction

Resolve at the framework level via one of these directions (decide in planning; do not pre-commit):

- **A — Pin the producer to the canonical path.** Give the satellite design-system phase a canonical output location equal to the consumer token path, so the producer always writes where the consumers read. Most direct; must reconcile with the producer skill's generic shared-scope output convention.
- **B — Add a deterministic reconciliation step.** Have the blueprint promote/link the produced design-system artifact into the canonical consumer folder as a first-class phase step, making the copy that unblocked the canary a supported, non-manual part of the pipeline.
- **C — Add a blocking path check.** Extend the design-system phase gate (or a sibling verifier) to fail when the produced `tokens.yaml` does not reside at, or is not reconciled to, the canonical consumer path — turning a silent stale-read into a hard halt.

Whichever direction is chosen must also disambiguate the two design folders so there is a single, documented design-system token home.

## Acceptance Criteria

- Re-running a satellite site's design-system phase updates the tokens that image-bootstrap and per-site-build actually consume, with no orchestrator-authored copy step.
- When the design-system output does not reach the canonical consumer path, a blocking check halts the pipeline rather than letting a stale or absent token file be read.
- The design-system producer's output location and the consumers' token-input location are provably the same canonical path (or reconciled to it) for every supported site type.
- The two design folders are disambiguated: exactly one is the documented design-system token home.
- Existing sites already built against the canonical path continue to build unchanged (regression-guarded).

## Constraints And Exclusions

- Framework-contract change only; no per-site data patching and no hand-authored folder promotion left as the standing mechanism.
- Do not fold in the image-bootstrap input-shape contract (separate seed).
- Do not fold in the persona/deliverables two-tree path-resolution concern (separate seed).
- Preserve the design-token schema gate's existing behavior; extend, do not weaken it.
- Preserve deterministic, replay-testable image-bootstrap and build behavior.

## Sanitized Evidence Summary

- A satellite design-system re-run wrote a fresh, gate-passing `tokens.yaml`/`design-system.md` to the site's design-scratch/layout folder, while the fixed folder that image-bootstrap and build both read still held the superseded token stack.
- The phase-input map and the runtime input-composition resolver both hardcode the canonical token path at the design-system-tokens folder; the design-system producer takes its output path from the handoff and declares a generic shared project-directory output convention with no satellite canonical pin.
- The satellite design-token gate validates the produced token file's schema at its written location; it does not assert that location equals the canonical consumer path.
- The divergence produced no halt: the produced tokens passed schema at their folder, and the consumer path resolved to a real (stale) file. It was caught only by manual verify-before-dispatch on the canary.
- The failure spans two consumers (image-bootstrap and per-site-build) and recurs for any site whose design system is regenerated to a non-canonical output path.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-create-design-system/verification-gates.json`
- `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs`
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The phase-input map (`per-site-image-bootstrap` → `05-design-system/tokens.yaml`) and the runtime input-composition resolver (`orchestrator-wrapper.ts`, `design_system_path` and `design_tokens_path` both → `05-design-system/tokens.yaml`) and the README canonical folder table (`05-design-system/` is the design-system folder; there is **no** `04-design/` row) all fix the consumer path at `05-design-system/`. But `design-create-design-system/SKILL.md` declares `output_scope: shared` with a generic project-directory output convention (`deliverables/design/systems/[project]/`) and takes its actual output path from the handoff, with no satellite canonical output pin — so the producer cannot guarantee it writes to the consumer path. Meanwhile `04-design/` is itself a framework-established satellite folder (it carries `layout-plan.json` across sites), so the design-system output has two framework-blessed candidate homes. This divergence is the systemic defect, not incidental.
- The satellite design-token gate (`verify-satellite-tokens.mjs`, registered by `verification-gates.json`, backed by `lib/satellite-tokens.mjs`) is a schema/projection validator over the produced `tokens.yaml`; it validates the token *shape* at the produced location and does not assert that the produced location equals the canonical consumer path. A design-system output written to a non-canonical folder passes this gate while leaving the consumers reading a different (stale) file.

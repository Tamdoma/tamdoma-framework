# Seeded Framework Issue

## User Intent Snapshot

The operator runs the issue-lifecycle skill suite (`seed-issue`, `consult-issue`, `check-issue`, `implement-issue`, `explain-issue`, `merge-issue`) expecting its "framework grounding" system to do what the published `grill-with-docs` pattern it is derived from does: anchor every position in the **live codebase being worked on**, not just in prose docs, and surface where the docs or an inherited report diverge from what the code actually does. The operator's expectation is that when a skill says it "grounded" itself, the cited framework contracts were checked against live surfaces — and that the system can tell a verified pass from an unverified one.

## Observed Symptom

Across the issue-lifecycle suite, the only *measured and surfaced* grounding signal is documentation consultation. Live-code verification — the part the source pattern treats as ground truth — is mandated in prose, produces no required visible artifact, and is invisible to the one observable signal. Concretely, in a recent seed-import-then-plan pass:

1. **A non-existent framework contract from a seed propagated into the canonical planning brief.** The seed asserted that an approved-design selection lived in a deliverable `manifest.yaml` field treated as a verification contract. That field exists nowhere in the live framework (no schema, no skill, no manifest). The canonical brief inherited the seed's `## Framework Context Anchors` as its grounding starting point. The false premise was caught **only** by ad-hoc live-code grepping the consultant chose to run — not by any required grounding step.
2. **A partial index read produced a clean, confident grounding footer.** The same pass read under half of the configured `grounding.index` (≈140 of 355 lines) and still emitted a `Grounding:` footer that read as a complete grounding pass. Nothing recorded the read as partial.
3. **A thorough pass and a doc-only / seed-trusting pass are indistinguishable from their artifacts.** Both produce a populated `## Framework Anchors` block and a clean `Grounding:` footer. The work product that proves "I verified this against live code" does not exist as a required output.

## Expected Behavior

- A grounding pass that **did not** verify a cited framework contract against the live surface should be **distinguishable** from one that did, by a required, visible artifact — not by luck or operator over-delivery.
- Importing a seed report should **re-verify** each inherited framework anchor against live code at import time, so a seed asserting a contract that does not exist is caught by a required step, not by an ad-hoc grep.
- The configured grounding surface should be able to name **live-code entrypoints to verify against**, not only documentation paths.
- An incomplete read of the configured index should be **recorded as incomplete**, not presented as a full grounding pass.
- The forcing function that surfaces doc/code divergence (the grill) should have a **consistent, intentional posture** across the suite — not default-on in one skill and default-off in the skill that builds the canonical brief.

## Violated Framework Intent

The grounding methodology is explicitly derived from `grill-with-docs` (cited verbatim in the skill headers, sourced at aihero.dev and the mattpocock/skills repo). The source pattern's load-bearing move is **active live-codebase cross-reference**: "If a question can be answered by exploring the codebase, explore the codebase instead," and user claims about behavior are checked against what the code *actually does*, with contradictions surfaced immediately. In the source, **code is behavioral ground truth** and the doc (a glossary) only catches terminology drift.

The implementation inverts that hierarchy. The required, surfaced grounding signal (`Grounding:` footer) is **documentation-only by explicit rule** — it forbids listing live code, schemas, and skill source. Live-code grounding survives only as un-instrumented prose ("first read enough of the host codebase to understand how it actually works"). So the system measures the surface the source treats as secondary and renders invisible the surface the source treats as primary.

It also conflicts with the framework's own verification promise: the framework's stated premise is that each phase's output is verified before the next phase relies on it. Here the "grounding" phase's output (the footer and anchor capture) can read as verified while the underlying live-code check never happened — so a downstream planning brief relies on an unverified, possibly false, inherited contract.

## Why This Is Framework-Owned

The defect is entirely in framework-of-record surfaces; no consumer-app internals are needed to fix it:

- The grounding contract is identical across all seven issue-lifecycle skills and is the same text in both the `~/.claude/skills/` and `~/.codex/skills/` copies (the only cross-runtime difference is the intentional consultant-identity role swap). It is a single shared contract, owned by the skill suite.
- The footer-exclusion rule, the host-codebase mandate, the seed anchor-capture format, and the grill-gate posture are all framework-authored skill text.
- The grounding **config schema** and its parser live in framework infrastructure (`issues/config.yaml` and `issues/.scripts/lifecycle.ts` `parseIssuesConfig`), which can be extended without touching any consuming app.

This is **framework-owned, not mixed**: there is no app-local cleanup the operator must perform. The consuming repo here (the Tamdoma framework checkout) is acting only as the runtime that *exposed* the defect; the defect is in the issue-lifecycle grounding contract itself.

## Broken Systemic Contract

**The grounding system enforces and surfaces documentation consultation while leaving live-code verification to prose mandate plus self-attestation, so "looks grounded" can silently diverge from "is grounded," and inherited (seed) contracts enter the canonical brief without a required live-code recheck.**

The single contract breaks down into six concrete, evidence-backed gaps:

1. **Doc-only measurement; code-grounding is invisible.** The required `Grounding:` footer is emitted every turn and *explicitly excludes* live code, schemas, and skill source. The thing the source pattern values most cannot appear in the only observable grounding signal. There is no required artifact recording *which live surfaces were checked and what was confirmed or refuted*.

2. **Inverted truth hierarchy.** `grill-with-docs`: code = behavioral ground truth, docs = drift detector. The implementation: docs = the tracked surface, code = below the visibility line. Worse, the configured `grounding.index` is itself overwhelmingly a **code/skills navigation map**, so following it as intended leads to code reads that then "do not count" toward grounding.

3. **Inconsistent forcing-function posture.** The grill (the adversarial divergence-surfacing engine) fires **default-on under Auto Mode in `seed-issue`** ("mutual understanding ... is the skill's core deliverable"), but is **default-off, operator-invoked, self-attested-termination in `consult-issue`'s Planning Grill Gate** — i.e., it is weakest precisely in the phase that authors the canonical decision brief. The default consult path runs none of the terminology/fuzzy/scenario/code-cross-reference sharpening.

4. **Seed-anchor propagation with no import-time recheck.** `seed-issue` emits `## Framework Context Anchors` + `## Doc/Code Tensions`. `consult-issue`'s import flow adopts those anchors as the grounding starting point. No step requires re-resolving each inherited anchor against live code at import. A stale or wrong seed assertion flows straight into `plan.md` unless a consultant independently catches it.

5. **No index-completeness assertion.** "Use `grounding.index` as the first lookup surface" does not require reading it fully or recording how much was read. A long, paginated index is read once and treated as confirmation; the partial pass is indistinguishable from a complete one.

6. **The config cannot express code grounding.** `parseIssuesConfig` accepts `grounding: none` or `{ index?, docs? }` — both documentation surfaces. There is no `grounding.surfaces` / `grounding.code` to declare live-code entrypoints that every pass must verify against. The configuration vocabulary is structurally docs-only, so the system cannot even be *told* to ground in code.

Cross-cutting terminology defect: **"grounding" is overloaded.** In the footer and config it means *doc consultation*; in the Standard Review Sequence it means *live-code verification*. The same word naming two different referents is what lets the gap stay invisible — a clean "grounding" footer reads as full grounding to operator and agent alike.

## Scope Of The Framework Problem

In scope (framework / issue-lifecycle skill suite + grounding infrastructure):

- Making live-code verification a first-class, required, **visible** output alongside the existing doc footer.
- A required **import-time re-verification** of inherited seed anchors against live code, captured in `## Doc/Code Tensions`.
- A **config-schema extension** so live-code verification surfaces are declarable and parsed.
- An **index-completeness** record (full read, or an explicit note of what was not read and why).
- **Normalizing the grill posture** across `seed-issue` and `consult-issue` (or documenting why they intentionally differ).
- **Disambiguating the vocabulary** of "grounding" (docs) vs "verification" (code) so the footer name stops implying full grounding.
- Landing every change in **both** `~/.claude/skills/` and `~/.codex/skills/` in lockstep, preserving role-swap symmetry.

Out of scope:

- The non-grounding logic of the issue-lifecycle skills (state machine, worktree mechanics, synthesis walkthrough format, series materialization).
- Any consuming-app file edits; this is a skill-contract and config-schema change only.
- Re-introducing the source pattern's forced sequential single-question interview (locked out by the existing forbidden-pattern guard).
- The specific downstream issues that *exposed* this (e.g., the image-provenance seed); they are evidence, not scope.

## Recommended Direction

Ordered workstreams. These are **not** an independently-parallelizable series — they concentrate in the same shared grounding-contract text (one footer rule, repeated across seven skills × two runtimes) and the single config schema, so they are file-overlapping and acceptance-coupled and should be planned as one issue.

1. **Make code-grounding visible and required (primary).** Add a required verification signal symmetric to `Grounding:` — e.g., a `Verified-against:` footer line listing the live surfaces checked this turn, and/or a per-pass status in `## Doc/Code Tensions` that records each cited contract as `confirmed` or `diverged` against a named live path. The point is that an unverified pass becomes *visibly* unverified.

2. **Re-verify seed anchors at import (primary).** Add a step to `consult-issue`'s import flow: for each entry in the seed's `## Framework Context Anchors`, re-resolve it against live code and record confirm/diverge in the canonical brief's `## Doc/Code Tensions`. A seed-asserted contract that resolves to nothing must be flagged before it enters `plan.md`.

3. **Extend the grounding config to name code surfaces (enabler).** Add `grounding.surfaces` (or `grounding.code`) to the config schema, `parseIssuesConfig`, and the `IssuesGroundingPaths` type, so a repo can declare always-verify live entrypoints. Populate it for this repo (the issue-lifecycle scripts and the skills' own contract surfaces).

4. **Normalize the grill posture (consistency).** Decide and document whether `consult-issue`'s Planning Grill Gate should default-on like `seed-issue`'s, or whether the default consult path should gain a lighter always-on divergence scan. Today the canonical-brief phase has the weakest forcing function.

5. **Assert index completeness (hardening).** Require either a full read of `grounding.index` or an explicit recorded note of what was not read and why, so a partial pass cannot present as complete.

6. **Disambiguate the vocabulary (clarity).** Define "grounding" (doc consultation) and "verification" (live-code check) as distinct named concepts in the issue-lifecycle vocabulary doc, so the footer name and the Standard Review Sequence stop using one word for two referents.

## Acceptance Criteria

- A consult or seed pass that did **not** verify a cited framework contract against live code is distinguishable from one that did, by a required visible artifact (not by operator inspection of the prose).
- Importing a seed re-checks each inherited anchor against live code; a seed asserting a contract that exists nowhere is caught by a required step and recorded in `## Doc/Code Tensions`.
- The grounding config can declare live-code verification surfaces, and `parseIssuesConfig` round-trips them (with `grounding: none` and docs-only configs still valid).
- The grill-gate posture across `seed-issue` and `consult-issue` is consistent, or its difference is explicitly documented as intentional.
- An incomplete index read is recorded as incomplete rather than presented as a full grounding pass.
- Every change is present in both `~/.claude/skills/` and `~/.codex/skills/`, differing only by consultant identity.

## Constraints And Exclusions

- Changes live in the **global** skill copies (`~/.claude/skills/`, `~/.codex/skills/`) plus the repo `issues/` config/scripts; they must land in both runtime copies in lockstep, and the only legitimate `.claude`/`.codex` divergence remains the Claude↔Codex consultant-identity role swap.
- **Additive, not redefining:** keep the existing `Grounding:` (docs) footer meaning intact; add a code-verification signal beside it rather than overloading it further.
- Preserve the `grounding: none` ungrounded fallback and the present-but-malformed-config hard-error behavior.
- Do not reintroduce the forbidden sequential single-question interview / per-question gating / design-tree walking (the existing forbidden-pattern guard stays locked).
- Do not implement enforcement as a `framework:verify` validator that reads live issue artifacts — that lane is explicitly forbidden from sourcing live `issues/` data; enforcement must be in-skill and self-recorded.

## Sanitized Evidence Summary

- **Workflow pattern that revealed the bug:** a seed report was imported into a canonical planning brief; the seed asserted a framework "manifest field" contract that exists nowhere in the live framework. The false premise was caught only by ad-hoc live-code grepping the consultant happened to run, not by any required grounding step. The same pass read under half of the configured grounding index and still emitted a clean, confident `Grounding:` footer. A thorough pass and a seed-trusting pass would have produced identical-looking `Grounding:` footers and `## Framework Anchors` blocks — the artifacts cannot tell them apart.
- **Contract evidence (line-anchored, sanitized):** the `Grounding:` footer rule excludes live code, schemas, and skill source (the same exclusion sentence is repeated across all six substantive issue skills); live-code grounding is mandated only in prose ("first read enough of the host codebase to understand how it actually works"; "inspect the live repo surfaces the work will touch"); the Planning Grill Gate is default-off with self-attested termination, while the Seed Grill Gate fires under Auto Mode; the grounding config type is `none | { index?, docs? }` with no code-surface field; `framework:verify` is forbidden from reading live issue data.

## Framework Context Anchors

### Skills

- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` — grounding contract, Standard Review Sequence (host-codebase mandate), Planning Grill Gate (default-off, self-attested termination), footer-exclusion rule. (Framework-of-record for this issue; lives outside the repo `.claude/` tree and outside the configured grounding docs — itself an instance of the gap.)
- `~/.claude/skills/seed-issue/SKILL.md` and `~/.codex/skills/seed-issue/SKILL.md` — Seed Grill Gate (Auto-Mode, default-on), anchor-capture format, forbidden-pattern guard.
- `~/.claude/skills/{check,implement,explain,merge,init}-issue/SKILL.md` (and `~/.codex` mirrors) — shared footer-exclusion sentence; implement/check host-codebase-drift findings.

### Documentation

- `.claude/docs/llm-context.md` — "Issue Lifecycle Vocabulary" / "Config-grounded issue skills": grounding defined as configured `index` + `docs` surfaces (the doc-centric definition this issue challenges).
- `.claude/docs/framework-overview.md` — the verification promise; the rule that `framework:verify` must not source live `issues/` data (constrains the enforcement design).

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — the docs-only grounding config (`index` + `docs`) that cannot express code surfaces.
- `issues/.scripts/lifecycle.ts` — `parseIssuesConfig` / `IssuesGroundingPaths { index?, docs? }`, the parser to extend.

## Doc/Code Tensions

- **Grounding definition vs operative requirement.** `.claude/docs/llm-context.md` defines grounding as "configured `index` and `docs` paths supply grounding surfaces" (documentation-centric), while `consult-issue`'s Standard Review Sequence mandates host-codebase grounding that the config cannot express and the `Grounding:` footer is explicitly forbidden from showing. The doc's definition of "grounding" and the skill's operative requirement diverge — the same word names two referents.
- **Source pattern vs implementation hierarchy.** The cited `grill-with-docs` source treats live code as behavioral ground truth and docs as a drift detector; the implementation's only measured grounding signal is documentation-only, inverting that hierarchy. This is a contract-vs-source-intent tension, captured here because the skills cite that source as their methodology of record.
- No contradiction was found *within* the configured Tamdoma docs themselves beyond the grounding-definition-vs-skill-requirement divergence above.

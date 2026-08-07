# Implementation Brief

Imported seed: `issues/open/lens-closure-verification.md`
Planning brief: `issues/open/lens-closure-verification/planning/plan.md`

## Inherited Intent Snapshot

- `Requested change`: Make the Lens closure path refuse to resolve an annotation unless the claimed edit is verifiably present in the deliverable.
- `Execution outcome sought`: Pending planning synthesis.
- `Why this implementation matters now`: Pending planning synthesis.
- `Constraints and exclusions`: Verification-only, no quality judgement; systemic contract only, no project content remediation; existing manifest well-formedness and command surface preserved.
- `Complexity posture`: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- `Execution trigger`: Pending planning approval.

## Scope

Pending planning synthesis.

## Deliverables

Pending planning synthesis.

## Inputs Reviewed

Pending implementation phase.

## Findings

Pending implementation phase.

## Decision

Pending implementation synthesis.

## Detailed Checklist

Pending implementation synthesis.

## Acceptance Criteria

Pending planning synthesis.

## Done Means

Pending planning synthesis.

## Grounding Anchors

Pending implementation grounding pass.

## Doc/Code Tensions

Pending implementation grounding pass.

## Frozen Fork Brief - F1-absent-escaping

Temporary section. Both implementation slots owe a `### Rebuttal Round 2` response to this brief before implementation synthesis. Each slot reads this brief and its own consultant file only, and does not read the peer's round-2 response. Synthesis replaces this section with a structured entry in `## Addendum Log`.

### The unresolved choice

D2 gives `edit_evidence` two matching rules with different quantifiers: `present` literals must occur in **at least one** listed path, `absent` literals must occur in **none** of the listed paths. D3 requires, for `applied_content`, that `present` contain `applied_text` verbatim and that `absent` carry the replaced original.

The producer writes one shared replacement string into two surfaces of different types. `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Step 7 instructs: "Write that same string into the HTML working copy and into the writer deliverable's content region ... in the same step," and prohibits "any pass that rewrites either surface afterward without re-syncing both from the shared string." One surface is HTML (`final.html`), where `&`, `<`, and typographic characters appear entity-escaped; the other is the writer deliverable (markdown), where they appear raw.

The choice: whether a producer must derive `absent` per surface — the escaped form for an HTML path, the raw form for a markdown path — or whether requiring the writer deliverable to appear in `edit_evidence.paths` for `applied_content` is sufficient on its own.

### Consequence

Whether a content edit that landed on the writer deliverable but not in `final.html` authorizes a resolve.

Under the single-form rule, with `applied_text` = a replacement containing no escapable character and the replaced original containing `&`:

- `present` = the replacement. It occurs in the writer deliverable. At-least-one is satisfied, so the missing HTML edit does not fail it.
- `absent` = the raw original, e.g. `Fish & Chips`. It is gone from the writer deliverable. In `final.html` the untouched original reads `Fish &amp; Chips`, so the raw literal does not occur there either. None-of-the-paths is satisfied.
- Both assertions pass; the resolve is authorized; `final.html` never changed.

Under the per-surface rule the HTML path carries `Fish &amp; Chips` as its `absent` literal, that literal is found in the unchanged `final.html`, and the entry fails with `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`.

The two rules also differ in the opposite direction. Per-surface derivation adds a producer obligation that no code can machine-check, and creates a new failure mode: an escaped literal emitted for a path that needs the raw form, or the reverse, refusing a correct edit.

### Evidence on record

- Quantifiers are as quoted from `## Decision` D2 in `issues/open/lens-closure-verification/planning/plan.md`; no live-surface reading changes them.
- `whole-skill-mockup-refine.md` Step 7 dual write-back and Step 8's `"touched_files": ["final.html", "[writer deliverable relative path when content was applied]"]` template (`:188`) are live and confirmed. Membership of the writer deliverable in `touched_files` is therefore already satisfiable with no producer change, under either rule.
- D3's `applied_design` anchors are class names, attribute values, tokens, and asset URLs. Attribute values and asset URLs carrying a query string are entity-escaped in HTML (`&` renders as `&amp;`); class names and token names are not. Neither slot addressed the query-string case.
- No live surface currently emits, validates, or consumes `edit_evidence`; the field does not exist yet in `integrations/lens/closure-proof.ts`. Both rules are prospective producer contracts.

### The round-1 claims classified unresolved

Slot B, `# Risks` R-B1: "D2 matches `absent` against *all* listed paths ... any original text containing `&`, `<`, or a typographic quote appears escaped in the HTML and raw in the markdown. A raw `absent` literal is therefore trivially not-present in `final.html` — the assertion passes without evidence — exactly where D3's cross-check is meant to bite. The `present` side is immune because D2 matches it in at-least-one path." Its remedy: "producers derive `absent` per surface, emitting the escaped form for the HTML path and the raw form for the writer deliverable"; its stated fallback: "`edit_evidence.paths` must include the writer deliverable."

Slot A, `## Rebuttal Addendum` R-A4: "`absent` must hold across **all** listed paths, so a surface that still carries the raw original fails the entry; vacuity on the HTML surface can only ever be redundant, never rescuing. And `present` is matched in at-least-one path while D3 requires it to contain `applied_text` verbatim — so if a producer lists only `final.html` for a string carrying `&`, the HTML holds `&amp;`, `present` matches nowhere, and the entry throws `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT`. The failure mode is a correct edit spuriously refused, not a false edit accepted." Its disposition: "reject B's primary remedy ... Adopt B's own fallback as the sole rule: for `applied_content`, `edit_evidence.paths` must include the writer deliverable."

The two claims reason about different literals. Slot B's scenario places the escapable character in the replaced original (the `absent` literal); slot A's scenario places it in the replacement (the `present` literal). Round 2 must state, for each side, whether the other's scenario is reachable under the producer contract, and whether the chosen rule accepts or refuses it.

### What round 2 must answer

1. Under the writer-deliverable-membership rule alone, does a content edit that landed only on the writer deliverable authorize a resolve? Answer against the D2 quantifiers as written.
2. If it does, is the per-surface `absent` derivation the smallest fix, or is there a cheaper one — for example changing a quantifier, requiring `present` to match in every path for `applied_content`, or normalizing entity-decoded content before matching.
3. What machine-checkable residue, if any, can hold the producer to whichever rule is chosen, given that both producers are unexecutable prose.
4. Does the chosen rule need a corresponding statement for `applied_design` asset-URL anchors carrying a query string.

## Addendum Log

- 2026-08-07 - Implementation scaffold created during portable seed import; awaiting planning synthesis and approval.
- 2026-08-07 - Round-2 classification: `required`. One real fork survives round 1 — fork `F1-absent-escaping`, on whether `absent` literals must be derived per surface. It changes whether a partially-landed content edit authorizes a resolve, so it is observable behavior, not wording. Every other round-1 disagreement resolved by concession or convergence and is carried into synthesis without a round: the ungated `integrations/` suite and its command form, the widened fingerprint-literal sweep, the pre-existing `lens-closure-proof.test.ts:290` failure, the tsconfig destination and its chaining requirement, `docs:audit-drift`'s self-test-only form, `grounding.indexed_scopes` missing `shared/`, the narrowed D9 schema work, the `verify-closures` enforcement asymmetry, and D13's unusable reuse target.

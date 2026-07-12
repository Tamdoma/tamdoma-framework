# Implementation Brief — quality-advisory-standards

## Inherited Intent Snapshot

- **Requested change:** Add the objective, non-blocking advisory quality lens to `implement-issue` and `check-issue` in both global skill mirrors.
- **Execution outcome sought:** Four skill files updated in lockstep; every implementation and contract review emits a standardized, source-cited, non-blocking advisory quality report.
- **Why this implementation matters now:** Two live reviews (motion-driver-coverage, payments-stripe-billing) shipped merge-ready code with measurable quality regressions the contracts could not surface.
- **Constraints and exclusions:** Advisory never affects phase composition or `D-merge`; no mandatory tooling; blocking review contract untouched; other lifecycle skills out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This implementation adds no generator, shared package, schema, registry, or analyzer dependency — it is eight narrow file edits plus verification.
- **Execution trigger:** Implementation synthesis complete; awaiting operator approval (`I-synth → I-ready`).

## Implementation Scope

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` — three insertion sites each.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` — three insertion sites each.
- New `advisory-quality-standards.md` in each of the four skill folders, byte-identical, generated from one payload.
- Verification evidence persisted in this file — the eight targets are outside the repo and outside any git worktree, so the issue worktree diff cannot represent them.

## Non-Goals

- No advisory lens for other lifecycle skills; no change to blocking review priorities; no quality-results schema, new phase, shared folder, analyzer dependency, or cross-issue registry (inherited from `planning/plan.md`).
- No motion-driver-coverage cleanup; its calibration run belongs to this issue's check phase, not to execution.
- No re-fetch of published threshold sources (operator-settled); transcription is checked against the planning decision's locked precision and the traced seed sources only.

## Deliverables

- One authored sidecar payload fanned out to four byte-identical `advisory-quality-standards.md` copies (content contract per planning Workstream A).
- Both check-issue mirrors: `## Advisory Quality Pass` section, additive advisory blocks in the fenced two-reviewer template, narrow `## Output Standard` extension (summary table + single Next-step exception).
- Both implement-issue mirrors: step-7 delegation bullet, `## Quality Self-Check` section, proportional QA evidence-validation extension.
- One-sentence lockstep clause beside the sidecar reference in all four SKILL.md files.
- A recorded verification bundle in this file: hashes, frozen-section results, additive-preservation results, parity results, checkbox-grep results.

## Judge Synthesis

Both consultants independently arrived at the same execution architecture: snapshot the unversioned targets first, author the sidecar once and fan out on hash identity, patch each pair at the three approved heading anchors, verify contracts (not just files) against the pre-edit baseline, and persist evidence in this brief. Both independently established that neither global skill home is a git repository, and both rejected blanket Claude↔Codex token substitution because the fenced two-reviewer template is order-invariant across mirrors. The rebuttal round resolved every remaining delta:

- **Hash proof (Codex's narrowing, adopted):** SHA-256 only; scratch snapshots retained through the implementation QA pass; original-file and frozen-section hashes plus exact extraction/comparison commands recorded here.
- **Mirror edit mechanics (Codex's refinement, adopted; Claude's ban preserved):** author each new insertion once as a role-neutral payload and apply the same payload at the named heading anchors in both mirrors; patch genuinely role-specific sentences deliberately; never blanket-swap tokens. Two independently hand-authored copies (Claude's original wording) would add transcription-drift risk without improving the proof.
- **Parity proof (merged from both):** two-part mechanical check — the normalized Claude/Codex→XX pair diff proves structure (including template order), and a targeted per-home grep of role-carrying lines (e.g. check-issue's "record the checking agent and addendum author explicitly as" line) proves correct role identity, which normalization erases.
- **Sidecar length (Codex's correction, adopted):** contract-driven, not band-driven — table of contents required, under the 500-line skill-body budget, sized by the deletion test after every required rule, band, caveat, and example is present; Claude's 250–350 band demoted to a heuristic.
- **Nested-fence constraint (Claude's hazard, adopted by Codex):** advisory blocks inserted inside the `## Review Addendum Format` fenced template are plain prose lines only; a fenced sub-example would terminate the outer fence early.
- **Footer ordering (Claude's hazard, adopted by Codex):** the advisory summary table is response-body content above the `Grounding:` footer block; the fixed footer contract stays intact.
- **Threshold transcription gate (Claude's gate, Codex's wording):** before fan-out, compare every sidecar threshold against the locked precision and caveats in the synthesized planning decision and its traced seed sources; no re-fetch.
- **Encoding/line-endings (Codex's risk, adopted by Claude):** preserve each SKILL.md's existing encoding and line endings; generate all four sidecars from the same byte payload.
- **Post-write path checks (Codex, adopted):** verify all eight absolute paths exist after writing and every sidecar reference resolves folder-locally.

No unresolved fork remains.

## Decision

Execute the six-step gated structure below exactly. Finalized; awaiting operator approval to advance `I-synth → I-ready`.

## Risks

1. **High — external-file durability is not supplied by the issue worktree.** A successful lifecycle checkpoint can coexist with missing or reverted global-skill edits. Mitigation: post-write verification of all eight absolute paths; hashes and section-preservation results persisted here.
2. **High — advisory checkboxes would silently change lifecycle composition.** check-issue derives `C-fix` from open required-fix items; even an example checkbox in advisory text is unsafe. Mitigation: prose-only rule everywhere plus the checkbox grep gate.
3. **High — four unversioned sidecar copies can drift.** Mitigation: 4-way SHA-256 identity at execution time; written lockstep clause as the durable on-disk guard.
4. **Medium — skipped snapshot makes freezes unprovable.** No VCS baseline exists; pairwise parity alone cannot detect a symmetric accidental edit to a frozen section. Mitigation: snapshot is step 0 and gates all edits.
5. **Medium — fabricated threshold precision.** Mitigation: pre-fan-out transcription check against the planning decision's locked values; `not measured` honesty rules in the sidecar itself.
6. **Medium — instruction/example contradiction.** The dedicated advisory section and the normative template update must land in the same patch on each mirror.
7. **Medium — nested-fence corruption** in the template edit. Mitigation: plain-prose insertion rule; the only fenced advisory example lives in the `## Advisory Quality Pass` section body.
8. **Low — line-ending/encoding drift defeats byte comparisons.** Mitigation: preserve existing encodings; single byte payload for all sidecars.

## Ordered Execution Structure

### Step 0 — Snapshot baseline (gates all edits)

- [ ] Copy all four SKILL.md files to scratch; retain the copies through the implementation QA pass.
- [ ] Record each original file's SHA-256, plus per-section SHA-256 for the freeze targets: check-issue `## Review Contract`, `## Review Standard`, and `D-merge` gating sentences; implement-issue Execution Workflow steps 10–11 and `## Issue Root State` transition text.
- [ ] Capture pre-edit text of the additive targets line-for-line: check-issue `## Review Addendum Format` and `## Output Standard`.
- [ ] Record the baseline parity proof: normalized Claude/Codex→XX diff clean for both pairs.
- [ ] Record scratch paths, hashes, and exact commands in this file's Addendum Log or an evidence block.

### Step 1 — Author the sidecar payload (gates fan-out)

- [ ] Write one `# Advisory Quality Standards` payload in scratch per planning Workstream A: short table of contents; purpose/precedence; applicability (Tier-2 band selection first; new/modified surfaces only); Tier-1 table (11 dimensions × measure × threshold × source); Tier-2 bands (Python, CSS, HTML/accessibility, web performance, agent markdown from `.claude/docs/quality-standards.md` Part II); severity calibration; exact per-metric measurement rules; severity-independent evidence rules; `not measured` honesty rules; `AQ-<DIMENSION>-<NN>` ID definition with persistence across in-place refreshes; three-state distinction; prose-only report format with examples; explicit checkbox-syntax prohibition; optional analyzers; sources with misuse caveats.
- [ ] Length is contract-driven: include everything required, then apply the deletion test; keep under the 500-line skill-body budget with a table of contents.
- [ ] Transcription gate: compare every threshold against the locked precision and caveats in `planning/plan.md` (Workstream A bullet list) and the traced seed sources; no re-fetch.
- [ ] Self-review the payload against the agent-markdown band it prescribes (heading discipline, no cross-file duplication, examples agree with instructions).

### Step 2 — Fan out the sidecar

- [ ] Write the identical byte payload to all four skill folders as `advisory-quality-standards.md`.
- [ ] Gate: 4-way SHA-256 identity.

### Step 3 — Patch both check-issue mirrors

- [ ] Author each insertion once as a role-neutral payload; apply at the same heading anchors in both mirrors; patch role-specific sentences deliberately; never blanket-swap tokens.
- [ ] Insert `## Advisory Quality Pass` between `## Review Standard` and `## Review Addendum Format`: folder-local sidecar reference + lockstep clause; four-step ordering (blocking findings → measure → persist advisory in own subsection → compose state exactly as before); `#### Advisory (non-blocking)` capture format with the fixed lead sentence ("These items have no bearing on merge readiness unless the operator explicitly promotes a named item.") and a small fenced prose-only example; no-exceedance rule; checkbox prohibition; Addendum Log one-liner rule; review-phase promotion sentence (operator names an `AQ-` ID → copy into the same reviewer's `#### Fix Checklist`, record provenance, leave the advisory bullet as evidence).
- [ ] Additive template update: insert the advisory block (heading + lead sentence + one example prose bullet, plain prose, no nested fence) after each reviewer's `#### Fix Checklist` inside the fenced template; the section's prose paragraph stays byte-identical.
- [ ] `## Output Standard` extension: advisory summary table rule (columns: `AQ-` ID, severity, dimension, measured vs threshold, smallest remedy) as response-body content above the `Grounding:` footer block; no-items prose line; single Next-step exception for merge-ready verdicts with open advisory items (fixed shape, no `AQ-` IDs in the sentence; blocked verdicts unchanged).
- [ ] Gates: normalized-XX pair diff clean; frozen sections byte-identical to step-0 snapshot; additive sections contain every snapshot line; role-identity grep correct per home.

### Step 4 — Patch both implement-issue mirrors

- [ ] Same single-payload mechanics as step 3.
- [ ] Add one bullet to Execution Workflow step 7 delegating to `## Quality Self-Check`; steps 8–11 keep their numbers.
- [ ] Insert `## Quality Self-Check` immediately before `## Mandatory QA Reviewer Pass`: folder-local sidecar reference + lockstep clause; scope rule (changed-file inventory, band selection first, "not applicable to this diff" one-liners permitted); recording rule (exactly one active prose `### Quality Self-Check` block in the issue's `implementation/plan.md`, refreshed in place, plus one Addendum Log line per pass); report fields (same `AQ-` IDs and fields as check-issue plus inventory and method/command); honest outcomes; no-auto-fix rule; implementation-phase promotion into the main implementation checklist.
- [ ] Extend `## Mandatory QA Reviewer Pass` with the proportional evidence-validation rule: confirm inventory coverage; reproduce every reported exceedance; inspect every `not measured`/non-applicable basis; sample below-threshold calculations; missing or unsupported self-check evidence is a workflow-compliance defect while reproduced exceedances remain advisory.
- [ ] Gates: normalized-XX pair diff clean; transition/finalization text byte-identical to snapshot; role-identity grep correct per home.

### Step 5 — Full verification and evidence persistence

- [ ] 4-way sidecar SHA-256 identity (re-run).
- [ ] Both pairs: normalized-XX diff clean + per-home role-identity grep.
- [ ] Frozen-section hashes match step-0 baseline: `## Review Contract`, `## Review Standard`, implement-issue transition/finalization, `D-merge` gating text in both skills.
- [ ] Additive checks: every pre-change line of `## Review Addendum Format` and check-issue `## Output Standard` still present.
- [ ] Checkbox grep across all new advisory definitions, examples, and sidecar text: zero `- [ ]`/`- [x]` matches outside pre-existing template Fix Checklists.
- [ ] Lockstep clause present beside all four sidecar references; every reference resolves to its folder-local file.
- [ ] All eight absolute paths exist post-write; encodings and line endings preserved.
- [ ] Confirm no `.claude/docs/reference-index.md` rows added (targets outside `grounding.indexed_scopes`); repo diff carries only issue artifacts.
- [ ] Persist the full evidence bundle (commands, hashes, results, any gaps) in this file before finalize/transition.

## Regression Checklist

- [ ] check-issue phase composition still keys exclusively off unchecked items in reviewer `#### Fix Checklist` blocks; advisory prose is structurally inert.
- [ ] A blocked verdict's terminal output wording is unchanged; only merge-ready-with-open-advisory runs gain the table and Next-step suggestion.
- [ ] implement-issue steps 8–11 numbering, finalize command, and `I-ready → C-ready` transition semantics unchanged.
- [ ] `D-merge` approval flow in check-issue unchanged.
- [ ] The invariant two-reviewer fenced template renders correctly (outer fence intact) in both mirrors.
- [ ] Existing operation labels and footer contracts in both skills unchanged apart from the defined advisory additions.

## Rollout Notes

- The eight targets are live global skills: edits take effect for the next skill invocation in any session. There is no staged rollout; the verification suite in Step 5 is the release gate.
- Scratch snapshots are the only rollback path — retain them until this issue reaches `D-merge`.
- The calibration run over motion-driver-coverage happens during this issue's check phase and is the first real exercise of the new advisory procedure; mismatches are recorded as calibration evidence, not silently fixed.

## Review Addendum

Reserved for check-issue reviewer subsections.

## Done Means

All eight files carry the merged advisory lens (role swaps aside), every Step 5 gate passed with evidence recorded in this file, and phase composition plus merge gating behave byte-identically to before the change.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` - live target; insertion anchors, freeze targets, template invariance, and Output Standard contract confirmed this phase.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` - live target; step-7 anchor, QA-pass anchor, and transition text confirmed this phase.
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` - mirror; role-swap parity re-verified by normalized diff this phase.
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` - mirror; role-swap parity re-verified by normalized diff this phase.
- `issues/config.yaml` - `grounding.indexed_scopes` confirms targets are outside indexed scopes (no reference-index rows).
- `issues/.scripts/lifecycle.ts` - `phase`/`transition` verbs used for lifecycle state.
- `.claude/docs/quality-standards.md` - Part II budgets (TOC beyond ~100 lines, skill bodies under 500), duplication guidance, and the agent-markdown band source.

## Doc/Code Tensions

- **No VCS on the global skill homes.** Both homes verified as non-git this phase; the framework's checkpoint mechanics cannot prove or restore the targets. Resolved by the step-0 scratch snapshot baseline retained through QA, with hashes and commands persisted here.
- **Mirror parity is role-swap-based but the two-reviewer template is invariant.** Confirmed live: blanket token substitution would reverse the template's subsection order. Resolved by single-authored role-neutral payloads plus the two-part parity proof (normalized-XX diff + per-home role-identity grep).
- **Four duplicated sidecars vs. single-source guidance** (`.claude/docs/quality-standards.md` Part II). Operator-locked; compensating controls are the 4-way hash gate and the written lockstep clause. Carried forward from planning.
- Inherited from planning and still governing: canonical template is normative (additive-only edit); advisory complements, never shadows, the blocking complexity-growth priority.

## Addendum Log

- 2026-07-12: Scaffold created at issue import.
- 2026-07-12: Implementation synthesis — merged both consultant positions and rebuttals into this execution brief; adopted SHA-256-only scratch baseline retained through QA, single-authored role-neutral insertion payloads, the two-part mirror-parity proof, contract-driven sidecar length, nested-fence and footer-ordering constraints, the threshold transcription gate, encoding preservation, and post-write path checks; no unresolved forks; awaiting operator approval.

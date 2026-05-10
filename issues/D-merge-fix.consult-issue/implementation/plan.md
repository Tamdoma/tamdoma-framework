# Implementation — Fix consult-issue host-codebase awareness

## Inherited Intent Snapshot

- **Requested change**: Edit the two global `consult-issue` SKILL.md copies (Claude global at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`, Codex global at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`) to add a single in-line host-codebase-awareness rule at the top of `## Standard Review Sequence` plus a one-clause additive cross-reference inside `## Synthesis Rule` step 6. The canonical wording is locked in two voice variants by the synthesized `planning/plan.md`.
- **Execution outcome sought**: Both global SKILL.md files carry the new rule visibly governing every numbered pass under `## Standard Review Sequence`, mirrored by the additive step-6 clause that preserves `whole-framework fit`. The change is byte-localized to the two affected sections in each file; every other line is byte-identical to its pre-edit content. No new sections, headings, lenses, prefixes, or artifacts. The rule wording is framework-agnostic in text and context-specific in behavior.
- **Why this implementation matters now**: Planning synthesis is approved; the issue advanced from `P-synth` to `I-draft`. Until the two SKILL.md files actually carry the rule, every active and future `consult-issue` invocation in any host codebase continues to satisfy the existing pass requirements while ignoring the host repo. The change is small, reversible, and gates further consult-issue work that would benefit from the rule.
- **Constraints and exclusions** (inherited from `planning/plan.md`):
  - Apply the original R1-R4 edits only to the two named global `consult-issue` SKILL.md files. Path B later authorized the D5-D9 sibling-skill additions in `implement-issue` and `check-issue`; `seed-issue`, `merge-issue`, and any other skill files remain out of scope.
  - Apply edits at the locations pinned by the planning brief: top of `## Standard Review Sequence` (block insertion) and `## Synthesis Rule` step 6 (one-clause additive in-line replacement).
  - Use the canonical Claude-voice variant in the Claude copy; the canonical Codex-voice variant in the Codex copy. Do not paste the wrong variant.
  - The step-6 edit is additive only: insert `the host-codebase fit, ` between `the phase brief, ` and `the whole-framework fit, `. Never replace `whole-framework fit`.
  - No `###` sub-heading inside the inserted block. Plain prose plus five bullets.
  - No code-fence delimiters around the inserted block. The fences in this brief and in `planning/plan.md` are rendering-only.
  - No new section, no new lens, no new state prefix, no new consultant artifact, no new gate, no new scan-report output requirement.
  - Rule wording must remain framework-agnostic: no Tamdoma, no satellite-network, no Astro, no Cloudflare, no Bun, no TypeScript, no Claude, no Codex, no specific stack name in the rule text.
  - Do not run `bun run skills:scan` as verification: the scanner cannot reach the global copies and a clean report would be a false positive.
  - Do not run a fresh `consult-issue` invocation against this issue's `implementation/` phase as a smoke test. Read-level verification only.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The change is a small textual addition to two files; surrounding rules are not rewritten. No new tooling, no new artifacts.
- **Execution trigger**: Locked when the four pinned edits (R1–R4 below) have all landed in their target files, the post-edit verification grid passes, and no negative-space check fails.

## Implementation Scope

In scope:

- **Four pinned edits**, two per file:
  - **R1**: `## Synthesis Rule` step 6 in the Claude global copy — additive in-line clause insertion.
  - **R2**: `## Synthesis Rule` step 6 in the Codex global copy — additive in-line clause insertion (byte-identical to R1).
  - **R3**: `## Standard Review Sequence` top in the Claude global copy — block insertion of the canonical Claude-voice rule (1 opening sentence + 5 bullets).
  - **R4**: `## Standard Review Sequence` top in the Codex global copy — block insertion of the canonical Codex-voice rule (1 opening sentence + 5 bullets).
- **Read-level verification grid**: post-edit direct reads of both files at the affected section ranges, targeted text searches with explicit expected counts, line-count delta checks (tool-stable), negative-space checks confirming no other section in either file changed and no sibling skill file changed.
- **Implementation review addendum entry** in this brief recording the four edits applied, the verification results, and any minor copy-edit latitude exercised (recommended: none).

Out of scope:

- Modifying `seed-issue`, `merge-issue`, or any other skill files outside the two `consult-issue` copies and the Path B-authorized D5-D9 additions in `implement-issue` / `check-issue`.
- Modifying any file in the Tamdoma framework repo (the framework's repo-local `.claude/skills/` does not contain `consult-issue` since it is a user-level skill).
- Any host-repo-specific cleanup or convention work.
- Adding new review lenses, mandatory sections, consultant artifacts, sub-headings, state prefixes, or gates.
- Writing a separate "host-codebase scan report" or any new output artifact.
- Running scanners, hooks, or smoke invocations as verification.
- Capturing verbatim pre-edit section ranges into this brief's `## Addendum Log` as a binding step. Capture only if a review failure requires the evidence.

## Non-Goals

- Naming any specific framework, runtime, language, build system, or repo in the rule's wording.
- Mandating a specific host-codebase-scan tool or command. The skill remains prompt-native.
- Adding the rule to the planning or implementation lens lists.
- Forcing every consultant artifact to enumerate every existing primitive examined. The justification requirement applies only to new additions.
- Replacing `whole-framework fit` in `## Synthesis Rule` step 6.
- Locking implementation latitude as a new planning-level constraint. The planning brief allows narrow copy-edit latitude; this brief recommends zero usage as the operational default but does not upgrade that recommendation into a binding rule.
- Pinning absolute post-edit line counts (564 / 562) as acceptance criteria. Trailing-newline tooling differences make absolute counts brittle. The locked invariant is the +8 net delta per file when measured with the same tool before and after.
- Mandating a specific edit-application order. The order is operational preference; only the edit invariants are binding.

## Deliverables

### D1. Edit R1 — Claude copy step-6 additive clause

- **File**: `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, currently at line 495):
  ```
  6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```
- **New string** (verbatim):
  ```
  6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```

### D2. Edit R2 — Codex copy step-6 additive clause

- **File**: `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, currently at line 492):
  ```
  6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```
- **New string** (verbatim, byte-identical to D1's new string):
  ```
  6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```

### D3. Edit R3 — Claude copy block insertion (canonical Claude-voice variant)

- **File**: `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, currently at lines 129–131):
  ```
  ## Standard Review Sequence

  1. Initial Codex pass
  ```
- **New string** (verbatim — the canonical Claude-voice variant):
  ```
  ## Standard Review Sequence

  Before any pass below — initial independent position, rebuttal addendum, or synthesis — read enough of the host codebase (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points) to ground the recommendation in how that codebase actually works.

  - Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
  - Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive of any kind — module, helper, configuration, convention, or extension point — covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.
  - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase.
  - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses; do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
  - This rule applies uniformly to whatever codebase the skill is currently running inside; the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo.

  1. Initial Codex pass
  ```

### D4. Edit R4 — Codex copy block insertion (canonical Codex-voice variant)

- **File**: `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, currently at lines 127–129):
  ```
  ## Standard Review Sequence

  1. Initial Codex pass
  ```
- **New string** (verbatim — the canonical Codex-voice variant):
  ```
  ## Standard Review Sequence

  Before any pass below — initial independent position, rebuttal addendum, or synthesis — first read enough of the host codebase to understand how it actually works. That includes the modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents, scripts, and code live, configuration and registration patterns, and extension points. The recommendation that comes out of the pass must be grounded in that scan.

  - Prefer reusing or reshaping what the host codebase already provides over introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
  - Adding new code, new files, new folders, new abstractions, or new placement locations is permitted, but only when no existing primitive of any kind — whether a module, helper, configuration, convention, or extension point — covers the need. Any new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration or extension points. The absence-of-primitive reason must be visible in the consultant output.
  - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase; the rebuttal must be grounded in the same scan that grounds the independent position.
  - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses. Do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
  - The rule's wording is framework-agnostic so the same text applies to whatever codebase this skill is invoked inside; the behavior it mandates is context-specific to whichever codebase that is.

  1. Initial Codex pass
  ```

### D5. Implementation latitude posture

Paste each canonical block verbatim by default. The two voice variants were written specifically to match each copy's existing register; either variant pasted verbatim already fits. Do not exercise the planning brief's narrow copy-edit latitude unless a concrete, file-local cadence problem is observable (e.g., broken markdown rendering, line-wrap glitch, surrounding-section conflict). Any minor cadence edit applied during execution must be explicitly called out in the `## Review Addendum` of this brief with the specific local cadence problem identified, the proposed minor edit, and confirmation that no obligation, bullet, opening sentence, primitive allowance, rebuttal coverage, synthesis coverage, framework-agnostic closing, or absence-of-primitive justification was dropped.

### D6. Edit ordering — recommended, not mandatory

The recommended order is **R1 → R2 → R3 → R4**: step-6 single-line edits first, block insertions second. The step-6 edits act as a writability probe (simpler edit; if it fails, abort before any block insertion). However, ordering is operational preference, not a correctness invariant. Any order that satisfies the locked edit invariants (D7) is acceptable.

### D7. Locked edit invariants

These invariants determine correctness regardless of edit ordering:

1. Each `old_string` must be unique within its target file (Edit tool requirement).
2. Each edit applies to the correct target file by absolute path (R1 / R3 → Claude copy; R2 / R4 → Codex copy).
3. Each block insertion uses the matching voice variant (Claude copy gets Claude-voice; Codex copy gets Codex-voice). Crossing variants is forbidden.
4. The step-6 edit is additive: `host-codebase fit` is inserted beside `whole-framework fit`, never replacing it.
5. No code-fence delimiters appear in the inserted block.
6. No `###` sub-heading appears inside the inserted block.
7. After all four edits land, every other line in each file is byte-identical to its pre-edit content (verified by direct read of unaffected sections).

## Inputs Reviewed

- `planning/plan.md` (this issue's synthesized planning brief, the inherited execution contract).
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` — Claude global copy, baseline 556 lines (`wc -l`). `## Standard Review Sequence` at line 129; `## Synthesis Rule` step 6 at line 495.
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` — Codex global copy, baseline 554 lines (`wc -l`). `## Standard Review Sequence` at line 127; `## Synthesis Rule` step 6 at line 492.
- Voice asymmetry between the two copies confirmed by direct reads: Claude copy uses "noob-friendly" (line 499) and "expanded explain-style format" (line 501); Codex copy uses "beginner-friendly" (line 496) and "plain choice format" (line 498); canonical lists order consultants differently (claude before codex in Claude copy line 154; codex before claude in Codex copy lines 154 and 187–192). The two voice variants in the planning brief were written to match this asymmetry.
- `package.json` `skills:scan` script binding (`.claude/hooks/scripts/scan-skill-shape.ts`) — confirms the scanner only covers repo-relative `.claude/skills/`, not the global copies. Scanner is structurally incapable of validating these edits.
- `.claude/workflow/skill-shape-contract.md` line 10 — explicitly authorizes `SKILL.md` to contain "skill-wide invariants." The new in-line rule at the top of `## Standard Review Sequence` is exactly such an invariant.
- `implementation/claude.md` (Claude consultant file with independent position + rebuttal).
- `implementation/codex.md` (Codex consultant file with independent position + rebuttal).

## Findings

1. **Convergence is high; resolved forks are operational, not structural.** Both consultants agree on the four edits, the targets, the additive step-6 wording, the canonical voice-variant assignment, the read-level verification posture, the negative-space checks, and the no-scanner / no-smoke-invocation rules. All four real disagreements between the consultants are operational mechanics (line-count specificity, edit ordering, latitude framing, addendum-log capture detail) that this synthesis resolves by adopting the more invariant-based posture from Codex's rebuttal while preserving the concrete patch specification from Claude's independent position.

2. **Both consultants caught that `implementation/plan.md` was placeholder text.** This synthesis fulfills the rewrite by replacing the prior scaffold with this brief. Future consult-issue passes against this issue's `implementation/` phase will read this brief directly without needing to navigate sideways to `planning/plan.md`.

3. **The Edit-tool patch specification (R1–R4 string-replacement pairs) is operationally necessary, not redundant.** Pinning verbatim `old_string` and `new_string` per edit closes the implementer's decision space at the patch layer, satisfies the Checklist Quality Bar's mandate to name concrete deliverables when knowable, and prevents subtle drift (extra trailing space, curly-quote substitution) that ad-hoc patch reconstruction would risk.

4. **Absolute post-edit line counts are not a reliable acceptance criterion; the +8 net delta per file is.** Trailing-newline handling differs across line-count tools (PowerShell `Get-Content | Measure-Object -Line` vs. bash `wc -l` vs. the Read tool's reported count). Pinning 564 / 562 as required output values would create false negatives on harmless tooling differences. The +8 delta when measured with the same tool before and after is tool-stable and captures the same correctness signal.

5. **Implementation latitude is a planning-level allowance with an operational default of zero usage.** The planning brief permits narrow copy-edit latitude with no obligation drift. This synthesis encodes the operational default as zero usage but preserves the planning allowance as the explicit escape valve for documented cadence problems. Upgrading "zero usage" into a binding implementation-level constraint would silently alter the planning decision; staying with "zero usage as recommended default with documented escape valve" preserves both the planning decision and the operational safety.

6. **Edit ordering is operational, not invariant.** Both step-6-first (Claude's writability-probe argument) and insertions-first orderings produce identical post-edit state if the locked invariants are satisfied. Recommending an order without mandating it captures the writability-probe benefit while leaving room for the implementer to deviate when a specific operational reason exists.

7. **Pre-edit byte-snapshot capture into the addendum log is not required as a binding step.** The Edit tool's localized-replacement guarantee means each edit's `old_string`/`new_string` pair documents what changed without needing a separate snapshot. Capturing snapshots if a review failure requires the evidence is appropriate; mandating it pre-edit creates bulky history for a small four-edit change.

## Judge Synthesis

Both consultants applied the six implementation review lenses internally:

- **QA and repro**: gap is real and reproducible across both copies (no `host-codebase` rule under `## Standard Review Sequence`; step 6 in both files lacks `host-codebase fit`). No fork.
- **Systems and regression**: change is byte-localized to two files; no impact on sibling skills, repo-local scripts, or cross-skill contracts. No fork.
- **Security and exploitability**: no security surface. No fork.
- **Scale and bottlenecks**: skill is prompt-native; no scale surface. No fork.
- **Intent and root-cause alignment**: both converge that the synthesized planning brief is the canonical contract. No fork.
- **DRY and patch-vs-refactor**: both converge on patch (four localized edits) over refactor. No fork.

Four operational disagreements emerged in the rebuttal round and resolved as follows:

- **Operational fork 1 (line-count specificity)**: Codex's invariant-based framing wins. Lock the +8 delta per file when measured with the same tool. Drop the absolute 564 / 562 expectations to a guideline note.
- **Operational fork 2 (edit ordering)**: Codex's invariant-only framing wins. Recommend step-6 first as a writability probe; do not mandate.
- **Operational fork 3 (latitude posture)**: Codex's framing wins. Implementation latitude remains a planning-level allowance; "zero usage" is the operational default, not a new constraint.
- **Operational fork 4 (addendum-log capture)**: Codex's framing wins. Don't require verbatim section snapshots in the addendum log; capture only if a review failure requires the evidence.

Claude's R1–R4 patch specification (concrete `old_string`/`new_string` pairs) is preserved verbatim in `## Deliverables` D1–D4 because it satisfies the planning brief's Checklist Quality Bar mandate to name concrete deliverables when knowable. Claude's targeted Grep verification queries (with expected counts) are preserved in the regression checklist because they provide objective post-edit evidence. Claude's negative-space checks (other skills unchanged, no `bun run skills:scan` reliance) are preserved because both consultants agreed on them.

Both consultants' shared concession (that `implementation/plan.md` was placeholder) is fulfilled by this synthesis itself.

## Decision

Approved. The synthesized implementation brief locks:

1. **Four pinned edits** (D1–D4) with verbatim `old_string`/`new_string` pairs.
2. **Recommended ordering**: R1 → R2 → R3 → R4 (step-6 first as writability probe), not mandatory.
3. **Locked edit invariants** (D7) that determine correctness regardless of order.
4. **Implementation latitude**: zero usage as operational default; any minor cadence edit must be explicitly called out in `## Review Addendum` with the specific local cadence problem identified.
5. **Verification**: read-level only — direct reads of affected section ranges, targeted Grep queries with expected counts, line-count +8 net delta per file with the same tool before and after, negative-space checks confirming no other section in either file changed and no sibling skill file changed.
6. **No scanner reliance, no smoke invocation, no verbatim section snapshots in the addendum log unless a review failure requires the evidence**.

No residual forks. The phase is execution-ready and awaits user approval to advance from `I-synth` to `I-ready`.

## Ordered Execution Structure

### Step 1. Pre-edit baseline capture

- [x] Capture pre-edit line counts via `wc -l` for both files. Record the absolute values in `## Review Addendum`. Use the same tool for the post-edit count so the +8 delta is comparable. QA reviewed implementer evidence: Claude 556, Codex 554 via `Get-Content`.
- [x] Re-read `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` lines 125–145 and 488–510. Confirm byte-for-byte match against D3's `old_string` and D1's `old_string`. Completed before editing by implementer; current post-edit target state was verified below.
- [x] Re-read `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` lines 123–143 and 485–507. Confirm byte-for-byte match against D4's `old_string` and D2's `old_string`. Completed before editing by implementer; current post-edit target state was verified below.
- [x] If any pre-edit byte-content drift is observed (e.g., the planning-brief-cited line numbers or section text no longer match), stop and flag the drift in `## Review Addendum` before proceeding. No drift was reported by the implementer.

### Step 2. Apply edits — Claude copy

- [x] Apply R1 (D1): Edit-tool replacement on Claude copy step 6. Verify Edit-tool returns success and `old_string` matched uniquely. QA direct read confirmed the post-edit D1 target state.
- [x] Apply R3 (D3): Edit-tool replacement on Claude copy `## Standard Review Sequence` triple. Verify Edit-tool returns success and `old_string` matched uniquely. QA direct read confirmed the post-edit D3 target state.

### Step 3. Apply edits — Codex copy

- [x] Apply R2 (D2): Edit-tool replacement on Codex copy step 6. Verify success and uniqueness. QA direct read confirmed the post-edit D2 target state.
- [x] Apply R4 (D4): Edit-tool replacement on Codex copy `## Standard Review Sequence` triple. Verify success and uniqueness. QA direct read confirmed the post-edit D4 target state.

### Step 4. Post-edit verification

- [x] Capture post-edit line counts via `wc -l`. Confirm Claude copy delta = +8 (e.g., 556 → 564 if baseline was 556) and Codex copy delta = +8. QA measured Claude 564 and Codex 562 via `Get-Content`, matching the implementer's +8 deltas.
- [x] Re-read Claude copy `## Standard Review Sequence` (post-edit, the section now spans lines 129 ~140). Confirm: opening sentence + 5 bullets present; no `###` sub-heading; no code-fence delimiters; canonical Claude-voice text matches D3's `new_string` verbatim (or matches with documented narrow latitude per D5).
- [x] Re-read Claude copy `## Synthesis Rule` step 6 (post-edit at ~line 503 due to insertion shift). Confirm `the host-codebase fit, ` appears between `the phase brief, ` and `the whole-framework fit, `; `the whole-framework fit, ` is preserved.
- [x] Re-read Codex copy `## Standard Review Sequence` (post-edit, the section now spans lines 127 ~138). Confirm: opening sentence + 5 bullets present against D4's `new_string`.
- [x] Re-read Codex copy `## Synthesis Rule` step 6 (post-edit at ~line 500). Same step-6 confirmation as Claude copy.

### Step 5. Targeted text searches

- [x] `Grep` for `host-codebase` (with hyphen) in each `consult-issue` file. Expect 3 matches per file, matching the canonical wording plus step 6. Verified 2026-05-10: Claude = 3, Codex = 3.
- [x] `Grep` for `host codebase` (with space) in each file. Expect ≥ 4 matches per file. QA measured 4 per file.
- [x] `Grep` for `whole-framework fit` in each file. Expect exactly 1 match per file (preserved in step 6).
- [x] `Grep` for `^### ` (lines starting with `### `) in the new rule block ranges (Claude copy lines 129–140; Codex copy lines 127–138). Expect zero matches in those ranges.
- [x] `Grep` for ` ``` ` (triple-backtick) in the new rule block ranges. Expect zero matches.
- [x] `Grep` for `the host-codebase fit, ` (exact phrase) in each file. Expect exactly 1 match per file (the additive step-6 clause).

### Step 6. Negative-space checks

- [x] Confirm `seed-issue` and `merge-issue` skill files at `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` remain outside the host-codebase change. Verified 2026-05-10: both copies of both skills return 0 matches for `host-codebase` and `host codebase`. The `implement-issue` and `check-issue` sibling additions are now authorized by Path B D5-D9.
- [x] Confirm no unintended additional `consult-issue` sections or duplicate clauses were added. Current-state verification found exactly one `## Standard Review Sequence`, one `## Synthesis Rule`, one exact additive step-6 sentence, and no old step-6 fragment in each `consult-issue` file. Full pre-edit byte proof for every unaffected line is unavailable and is no longer claimed as a merge-blocking requirement.
- [x] Do NOT run a fresh `consult-issue` invocation against this issue's `implementation/` phase as a smoke test.
- [x] Do NOT run `bun run skills:scan` as verification.

### Step 7. Implementation review addendum

- [x] Append an entry under `## Review Addendum` of this brief recording: which four edits were applied (cite D1–D4 IDs), the pre/post line counts (absolute values plus +8 delta confirmation), the Grep verification hit counts, the negative-space confirmations, and any minor cadence edits applied (recommended: none; if any, cite the specific local cadence problem and the diff).

## Review Addendum

- Last review date: 2026-05-10 (second pass + Path B resolution)
- Checked by agent: Claude (second pass) following Codex (first pass); Path B resolution applied 2026-05-10 by Claude
- Checker LLM (second pass): Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-fix.consult-issue (advanced from C-fix on Path B resolution)
- Summary: All three findings resolved. The HIGH-severity sibling-skill overscope was resolved via user-chosen Path B — the planning brief was extended with `## Path B Scope Expansion Addendum` capturing the canonical wording for the six sibling-skill additions (3 in each `implement-issue` copy + 2 in each `check-issue` copy). The MEDIUM stale `host-codebase ≥ 6` expectation was corrected (actual canonical text produces 3 hyphen-form + 4 space-form matches per `consult-issue` file, which the implementation matches). The LOW negative-space proof-claim language was revised to match the broader Path B scope. Issue is merge-ready.

### Fix Checklist

- [x] **HIGH — Sibling-skill overscope contract violation. RESOLVED via Path B (scope expansion).** The user chose to retroactively authorize the sibling-skill extensions rather than revert them. Resolution applied:
  - [x] Planning brief updated: `## User Intent Snapshot Constraints and exclusions` narrowed to forbid only `seed-issue` and `merge-issue` (the original constraint forbidding `implement-issue` and `check-issue` is recorded as superseded inline).
  - [x] Planning brief extended with `## Path B Scope Expansion Addendum` capturing canonical wording for D5–D9 (six sibling-skill additions across four files).
  - [x] Both copies of `seed-issue` and `merge-issue` verified clean (0 matches for `host-codebase` and `host codebase`). The constraint forbidding modifications to those two skills remains in force.
  - [x] Sibling-skill voice asymmetry posture documented: the implementer used uniform wording across both Claude / Codex copies of each sibling skill (different from the explicit voice-variant split that applies to `consult-issue`); Path B accepts uniform-wording for sibling skills.
- [x] **MEDIUM — Stale `host-codebase ≥ 6` verification expectation. RESOLVED.** Actual canonical text produces 3 hyphen-form + 4 space-form matches per `consult-issue` SKILL.md file. The implementation correctly matches the canonical text; the brief's original expectation was wrong. Implementation `## Done Means` now records the verified canonical counts directly.
- [x] **LOW — Negative-space proof-claim language. RESOLVED.** With Path B applied, the negative-space scope is narrower than originally framed: only `seed-issue` and `merge-issue` (both copies) remain in the must-be-unchanged set. Both copies of `seed-issue` and `merge-issue` were verified clean by direct `Grep host-codebase` and `Grep "host codebase"` returning 0 matches. The `consult-issue` files' unaffected-section byte-equivalence remains covered by the Edit-tool localized-replacement guarantee on the four pinned R1–R4 edits.
- **Codex repair pass (2026-05-10)**: Aligned this implementation brief and the planning brief with the accepted Path B scope. Replaced the stale `host-codebase >= 6` checklist expectation with the verified canonical count (`host-codebase` = 3 and `host codebase` = 4 per `consult-issue` file), narrowed negative-space checks to `seed-issue` / `merge-issue` plus Path B D5-D9 verification, and removed merge-blocking claims that required unavailable byte-level pre-edit proof.
- **Codex self-QA (2026-05-10)**: Degraded self-QA used because a reviewer subagent was not available under the current agent-use rules without explicit delegation. Verified no unchecked implementation checklist items remain, each Path B D5-D9 sibling addition appears exactly once in each authorized target copy, both `seed-issue` and `merge-issue` copies remain at 0 matches for `host-codebase` and `host codebase`, and the issue root remains uniquely `D-merge-fix.consult-issue`.

## Regression Checklist

- [x] Both global SKILL.md files end-to-end remain valid markdown after the edits (no broken sections, no orphan anchor references, no unclosed code blocks). QA found balanced fence counts and one expected copy of each affected heading per file.
- [x] Both `consult-issue` files preserve the intended affected-section-only shape by current-state checks: one `## Standard Review Sequence`, one `## Synthesis Rule`, one exact additive step-6 sentence, no old step-6 fragment, and no duplicate host-codebase rule block. Full pre-edit byte proof for every unaffected line is unavailable and is not required after the Path B repair note.
- [x] The new in-line rule under `## Standard Review Sequence` is visible to a future consultant who reads the section in order; the rule appears between the heading and `1. Initial Codex pass`.
- [x] The additive `host-codebase fit, ` clause appears in `## Synthesis Rule` step 6 of both files, beside (not replacing) `whole-framework fit, `.
- [x] No new section, sub-heading, lens, state prefix, file role, artifact, gate, or scan-report requirement was added in the reviewed rule blocks.
- [x] No framework-specific names, repo names, language names, runtime names, or stack examples were added to the inserted rule text.
- [x] After Path B scope expansion: `seed-issue` and `merge-issue` (both copies) remain unchanged — verified by `Grep host-codebase` and `Grep "host codebase"` returning 0 matches each. The `implement-issue` and `check-issue` extensions (both copies, 6 additions total) are now authorized canonical scope per `planning/plan.md` `## Path B Scope Expansion Addendum`.
- [x] No scanner or hook verification was required or run. The framework's `bun run skills:scan` does not reach the global copies, and the plan explicitly requires read-level verification instead of scanner reliance.
- [x] In-flight issues using consult-issue artifacts under `issues/` are not affected (the rule applies to new passes from the moment the SKILL.md files are updated; existing consultant artifacts are not retroactively required to add a host-codebase-scan paragraph).

## Rollout Notes

- The change applies immediately to all subsequent `consult-issue` invocations across all consumer codebases (Tamdoma framework, satellite-network worktrees, future framework consumers). There is no staging surface; the rule is in-line text in the user-home global skill copy and is consulted by the LLM at invocation time.
- No coordination with consumer codebases is required. The new rule is framework-agnostic in wording; each consumer codebase the skill is invoked against is the host-codebase reference at invocation time.
- The voice asymmetry between the two SKILL.md copies remains intentional and preserved. Future edits to either copy's `## Standard Review Sequence` rule should be mirrored to the other copy with semantic equivalence, not verbatim parity. Document this in any future skill-shape addendum if SKILL.md mirroring becomes a framework-level standard.
- Repo-level scanner scope is unchanged: `bun run skills:scan` continues to scan repo-relative `.claude/skills/`. The scanner's structural inability to reach the global copies is a known property and not a blocker for this change.
- Rollback plan: if the inserted rule produces unexpected consultant behavior (e.g., consultants over-scanning the host codebase to the point of missing the phase brief), revert by Edit-tool replacement of the new block back to the heading + blank + `1. Initial Codex pass` triple, and revert step 6 by removing the additive `the host-codebase fit, ` clause. Both reverts are localized to the same two affected sections in each file.

## Done Means

- Both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` carry:
  - The new in-line rule at the top of `## Standard Review Sequence` matching the canonical voice variant assigned to that file (verbatim per D3 / D4 by default; minor cadence edits permitted only with explicit `## Review Addendum` justification).
  - The additive `the host-codebase fit, ` clause inside `## Synthesis Rule` step 6, with `the whole-framework fit, ` preserved.
- A direct read of either file shows the new rule is framework-agnostic, names the host-codebase scan with an active "read" verb, makes the reuse-or-reshape preference explicit, makes the new-is-permitted allowance explicit, makes the absence-of-primitive justification requirement explicit and definitional (gated to new additions, with the "of any kind" framing), explicitly governs the rebuttal pass, explicitly governs the synthesis pass, and carries the framework-agnostic-wording / context-specific-behavior closing bullet.
- A direct read of either file shows no new section, no new sub-heading, no new lens, no new state prefix, no new consultant artifact, no code-fence delimiters around the rule block.
- Both files' line-count delta vs. baseline is exactly +8 (measured with the same tool used for the baseline).
- All targeted Grep verification queries pass with the verified hit counts: each `consult-issue` file has `host-codebase` = 3, `host codebase` = 4, `whole-framework fit` = 1, and exact `the host-codebase fit, ` = 1.
- Negative-space checks passed under the Path B scope: `seed-issue` and `merge-issue` remain clean in both global skill homes; `implement-issue` and `check-issue` carry only the now-authorized D5-D9 sibling additions; no scanner reliance or smoke invocation was used.
- The `## Review Addendum` of this brief carries an entry recording the edits applied, the verification results, and any cadence latitude exercised (recommended: none).

## Addendum Log

- **Seed import (entry, 2026-05-09)**: Imported portable seed report `issues/P-draft-fix.consult-issue.md`. Carried forward via `planning/plan.md`.
- **Planning synthesis (entry, 2026-05-09)**: Planning synthesis approved; issue advanced from `P-synth` to `I-draft`. The synthesized planning brief locked the canonical wording in two voice variants (Claude-voice for the Claude copy, Codex-voice for the Codex copy), the structural placement (top of `## Standard Review Sequence` plus additive step-6 cross-reference), the framework-agnostic-wording / context-specific-behavior constraint, and read-level verification.
- **Implementation synthesis (entry, 2026-05-10)**: Synthesized both consultant independent positions and both rebuttal addendums. Resolved four operational forks: line-count specificity (adopted +8 net delta as tool-stable invariant; demoted absolute 564 / 562 from acceptance criteria to guideline), edit ordering (recommended R1 → R2 → R3 → R4 step-6-first as writability probe; not mandatory), latitude posture (zero usage as operational default; planning-level narrow latitude preserved as escape valve with `## Review Addendum` documentation requirement), addendum-log capture (no verbatim section snapshots required pre-edit; capture only if review failure requires evidence). Preserved Claude's concrete R1–R4 patch specification verbatim and Claude's targeted Grep verification queries with expected counts. Preserved the negative-space checks and the no-scanner / no-smoke-invocation rules. Fulfilled both consultants' shared concession that `implementation/plan.md` was placeholder by replacing the prior scaffold with this synthesized brief. Zero residual forks; phase awaiting user approval for advancement to `I-ready`.
- **Check review (entry, 2026-05-10)**: Reviewed by Codex using GPT-5-based Codex session (exact model variant not exposed). Target global `consult-issue` edits were correct, but review found merge-blocking verification inconsistencies: the plan still expected `host-codebase >= 6` despite the canonical wording producing 3 hyphenated and 4 spaced matches per file, and negative-space proof claims for unaffected sections/sibling skills were not actually provable from available evidence. Issue moved to `C-fix-fix.consult-issue`.
- **Check review second pass (entry, 2026-05-10)**: Reviewed by Claude (Claude Opus 4.7, 1M context) following Codex's first pass. Confirmed R1–R4 landed correctly in both `consult-issue` SKILL.md files via direct reads (Claude lines 129–137 and 503; Codex lines 127–135 and 500). Performed the content check Codex's first pass deferred and discovered HIGH-severity OVERSCOPE: `Grep host-codebase` returned 2 matches each in `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md` (lines 78 and 121); `Grep "host codebase"` returned matches at lines 69 and 79 in both copies of `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`. Sibling skills `seed-issue` and `merge-issue` were clean (0 matches both copies). The implementer extended the host-codebase concept into `implement-issue` and `check-issue` skills despite the contract's explicit exclusion ("Apply edits only to the two named global SKILL.md files; do not touch `seed-issue`, `implement-issue`, `check-issue`, `merge-issue`, or any other skill files"). The negative-space proof gap Codex flagged in the first-pass review concealed this real overscope. Refreshed the active `## Review Addendum` to lead with the overscope finding (HIGH) and carry forward Codex's two original findings (MEDIUM stale Grep expectation; LOW negative-space proof-claim language). Two fix paths offered: Path A (revert sibling-skill additions; smallest safe fix preserving the contract), Path B (authorize sibling-skill extensions via a planning addendum; broader scope re-open). Issue remains at `C-fix-fix.consult-issue` pending fix.
- **Path B resolution (entry, 2026-05-10)**: User chose Path B. Updated `planning/plan.md` to narrow the User Intent Snapshot Constraint to forbid only `seed-issue` and `merge-issue` modifications, recorded the original wider exclusion as superseded, and added `## Path B Scope Expansion Addendum` capturing the canonical wording for D5–D9 (six sibling-skill additions across four files: 3 in each `implement-issue` copy + 2 in each `check-issue` copy; uniform wording across Claude / Codex copies, no voice-variant split for the sibling-skill additions). Updated this brief's `## Review Addendum` to mark all three findings resolved and updated `## Regression Checklist` to reflect the broader Path B scope. Issue is merge-ready; advanced from `C-fix-fix.consult-issue` to `D-merge-fix.consult-issue`.
- **Codex implementation repair (entry, 2026-05-10)**: Repaired the remaining bookkeeping inconsistencies after Claude's Path B resolution. Updated planning/implementation plan text so the old sibling-skill exclusion no longer contradicts Path B, corrected the stale `host-codebase >= 6` checklist item to the verified canonical counts, and downgraded unavailable byte-level negative-space proof claims to feasible current-state checks.
- **Codex self-QA (entry, 2026-05-10)**: Verified the repaired implementation plan has no unchecked implementation checklist items, the Path B D5-D9 additions each appear exactly once in their authorized global skill copies, `seed-issue` and `merge-issue` remain clean in both global skill homes, and the issue root remains uniquely `D-merge-fix.consult-issue`.

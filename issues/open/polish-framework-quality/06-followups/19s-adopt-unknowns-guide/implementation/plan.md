# Implementation Plan

## Inherited Intent Snapshot

- Requested change: fold the eleven approved "Finding Your Unknowns" techniques into `consult-issue`, `implement-issue`, `explain-issue`, and `broadcast-issue` in BOTH `~/.claude/skills/` and `~/.codex/skills/`, as additive in-place prose edits to existing sections only.
- Execution outcome sought: the grill gate orders plan-shaping questions first, runs a live-surface-fenced blindspot pass, anchors taste options to concrete artifacts, and terminates quadrant-aware; briefs carry assumption-ledger tags and volatile-decisions-first ordering; deviations are logged tagged in place; the operator can opt into a comprehension quiz; broadcasts lead with the outcome and unknowns found-and-resolved — all mirror-paired, with the default workflow byte-unchanged for operators who invoke nothing new.
- Why this implementation matters now: the operator adopted the field guide and instructed that nothing from the approved list be skipped; the leaf-17 (`polish-issue-lifecycle`) dependency barrier is satisfied at `D-merge`, so the same global files are no longer a moving target.
- Constraints and exclusions: mirror contract (documented Claude↔Codex role swaps only); batched grill delivery, default-off trigger, free-text escape, and recommended-option-first rule byte-frozen; beginner-first phrasing ruling binds every new question surface; no new subheadings; no lifecycle semantics, state fields, locked templates, forbidden-term list, or repo `issues/.scripts/` changes.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every item here reshapes or extends an existing host paragraph; nothing new is created.
- Execution trigger: operator approval advancing this leaf to `I-ready`.

## Implementation Scope

Eight files: `SKILL.md` for `consult-issue`, `implement-issue`, `explain-issue`, `broadcast-issue` under both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`. Prose additions and in-place reshapes inside existing sections only. Edit-target map (binding — the executor does not re-derive placement):

1. Items 1, 2, 4 — ONE coherent rewrite of the gate's "What the gate does" paragraph in `## Planning Grill Gate`: architecture-weighted ordering (plan-shaping answers before wording tuning), blindspot pass (post-fuzz-scan unknown-unknowns generation, delivered as its own category in the same batches, each candidate naming the live codebase surface that makes it real — ungroundable candidates dropped), and reference-anchored options for taste/standards questions. Drafted as one integrated paragraph edit, not three insertions.
2. Item 5 — the same section's "Termination" paragraph gains the four-quadrant second axis, including one "what would surprise the operator at check time" pass; the zero-question-termination sentence stays intact.
3. Item 6 — assumption-ledger tags (*settled*, *operator-question*, *unverified-against-live-surface*) plus the "nothing unverified reaches synthesis" rule stated exactly once in `## Plan Editing Rule`; `## Synthesis Rule` carries at most the cross-referencing clause that unresolved or single-read claims become named residual risk.
4. Item 7 — one line in `## Checklist Quality Bar`: implementation briefs order most-likely-to-change decisions (data models, interfaces, user-facing surfaces) first, mechanical steps last.
5. Item 10 — quadrant-residue framing in `## Synthesis Rule`: residual risks name what remains unknown (surfaces never grounded live, single-consultant claims) as the check phase's target list.
6. Item 8 — reshape implement-issue's existing `## Editing Standard` deviation sentence in place ("When the deviation is material to later review, also record one short sentence inside the existing implementation `plan.md`.") into the tagged convention: pick the conservative option, log one deviation-tagged line under the plan's existing `## Addendum Log`, keep going; check-issue reads deviation entries as a target list. The existing recording obligation survives strengthened; exactly one deviation rule exists afterward.
7. Item 9 — one paragraph at the end of explain-issue's `## Default Output Shape`: operator-invoked quiz flavor ("quiz me", "explain with a quiz") appending a short comprehension quiz after `The one-sentence version`, framed as an operator self-check before merge approval — "self-check", never "gate" (no lifecycle state backs it); quiz questions bound to the beginner-first standard; default output byte-unchanged when not invoked. One paragraph only — no rule block, no new subheading.
8. Item 11 — exactly one added bullet in broadcast-issue's `## Message Rules`, in the existing bullet idiom: lead with the outcome and the unknowns found-and-resolved. If drafting proves it cannot stay one sentence, record a deferral instead.

Field-guide quadrant terms may label scanning steps in skill text but stay out of operator-facing question lines, per the beginner-first ruling.

## Non-Goals

- No per-question interview loops, design-tree walking, or sequential single-question delivery; no operator self-rating anywhere.
- No changes to the five consequence surfaces, batching mechanics, free-text escape, recommended-option-first rule, or the gate's default-off trigger.
- No new subheadings, sections, modes beyond the opt-in quiz phrase, payload fields, logging, scripts, schemas, or template surfaces.
- No changes to locked templates, the forbidden-term scan list, lifecycle phase names, CLI verbs, state fields, or repo `issues/.scripts/`.
- No implementation-phase blindspot gate (deliberately deferred; recorded as a deferred finding, not scope).

## Deliverables

- Edited consult-issue pair: gate rewrite (items 1, 2, 4, 5) plus singles (6, 7, 10) in their pinned host sections.
- Edited implement-issue pair: deviation sentence reshaped in place (item 8).
- Edited explain-issue pair: opt-in quiz paragraph (item 9).
- Edited broadcast-issue pair: one `## Message Rules` bullet (item 11), or a recorded deferral with drafting evidence.
- Swap-normalized filesystem diff per pair showing only documented role swaps; deferred-findings note (implementation-phase blindspot gate) appended to this plan's `## Addendum Log`.

## Risks

- Frozen-sentence corrosion (highest): the gate rewrite touches the densest paragraph; a fluent rewrite could silently rephrase a byte-frozen delivery sentence. Mitigation is mechanical: extract the frozen sentences verbatim pre-edit, byte-compare post-edit, per mirror.
- Mirror drift compounding: an early mistake propagating into multiple swap applications. Mitigation: the per-pair cadence below — no batch mirroring at the end.
- Quiz drifting into a gate claim: any wording implying merge is blocked until the quiz passes misstates the lifecycle. The paragraph says "self-check" and never "gate".
- Ledger duplication: the tags restated outside `## Plan Editing Rule` would violate the single-source wording standard (`.claude/docs/quality-standards.md`). Checkable by grep counting tag occurrences.
- Broadcast sentence swelling: qualifiers are the deferral trigger, not license to grow.
- Anchor staleness: the landed beginner-first sentence's line number moves with the gate rewrite; parity checks key on sentence text, never line number.

## Ordered Execution Structure

Per-pair cadence (binding): edit one mirror, immediately role-swap-apply the same change to the other, run the swap-normalized pair diff, and only then start the next skill. Editing the `.claude` copy first is the allowed default, not a contract term — the invariant is pairwise parity after documented swaps.

- Step 0 (pre-flight): fresh control-root phase read confirms leaf 17 remains at `D-merge`; swap-normalized diff of the consult-issue pair confirms current parity (beginner-first sentence keyed by text) before any edit. If the pair shows unexpected differences, inspect the scoped dirt, classify it as expected landed work or unrelated drift, write a one-line reconciliation note in this plan's `## Addendum Log`, and stop only if the existing state makes a mirror-safe edit impossible.
- Step 1 (consult-issue): extract the frozen delivery sentences verbatim from both mirrors; draft the gate rewrite (items 1, 2, 4, 5) as one integrated edit; re-read the whole `## Planning Grill Gate` section for beginner-first conformance and no-new-subheading; land the singles (6 in `## Plan Editing Rule`, 7 in `## Checklist Quality Bar`, 10 in `## Synthesis Rule`); byte-compare the frozen sentences; role-swap-apply; pair diff.
- Step 2 (implement-issue): in-place reshape of the `## Editing Standard` deviation sentence; grep the file to prove exactly one deviation rule exists; mirror; pair diff.
- Step 3 (explain-issue): quiz paragraph at the end of `## Default Output Shape`; mirror; pair diff.
- Step 4 (broadcast-issue): one `## Message Rules` bullet, or record the deferral with the drafting evidence; mirror; pair diff.
- Step 5 (verification sweep): run the full `## Regression Checklist` below; append the deferred-findings note to `## Addendum Log`.

## Review Addendum

Pending.

## Regression Checklist

- [x] All four pair diffs empty after swap normalization (`AskUserQuestion` ↔ `request_user_input` and Claude↔Codex role text are the only documented swaps); comparison is a filesystem diff of the two global copies — repo-scoped `git --no-pager diff` is supplementary only, to confirm no repo surface changed at all.
- [x] Frozen delivery sentences byte-identical pre/post edit in both mirrors (batched delivery, no per-question loops, free-text escape, recommended-option-first).
- [x] Zero-question termination sentence intact; gate remains default-off.
- [x] Forbidden-regression greps clean: `self-rate` / self-rating language, per-question delivery language, design-tree walking, new lifecycle fields, new payload fields, extra broadcast logging.
- [x] Locked templates, forbidden-term scan list, five consequence surfaces, footer/label formats byte-unchanged.
- [x] No new subheading in any edited file.
- [x] Assumption-ledger tags appear exactly once (grep count); `## Synthesis Rule` carries at most a cross-reference.
- [x] implement-issue grep proves exactly one deviation rule; the "material to later review" recording obligation survives inside the new wording.
- [x] explain-issue quiz paragraph contains "self-check" and no gate claim; default output shape unchanged when not invoked.
- [x] broadcast-issue `## Message Rules` gained exactly one bullet (or a deferral is recorded); no payload or logging changes.
- [x] Beginner-first sentence present unmodified in both mirrors (text-keyed); every added question-surface sentence honors it.

## Rollout Notes

All edits are global SKILL.md prose outside the repo tree; no sync lane, build, or runtime is involved. Rollback is per-pair: restore the pre-edit pair from the extraction notes and re-diff. Deferred finding to record at completion: the implementation-phase blindspot gate (a grill-gate mirror for I-draft) remains deliberately deferred.

## Done Means

All eleven techniques present in both mirrors per the edit-target map (item 11 as one bullet or a recorded deferral), every pair diff clean modulo documented swaps, every regression item checked, and an operator invoking nothing new sees today's workflow byte-for-byte.

## Grounding Anchors

- `~/.claude/skills/consult-issue/SKILL.md`
- `~/.codex/skills/consult-issue/SKILL.md`
- `~/.claude/skills/implement-issue/SKILL.md`
- `~/.claude/skills/explain-issue/SKILL.md`
- `~/.claude/skills/broadcast-issue/SKILL.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/skill-shape-contract.md`
- `issues/config.yaml`

## Doc/Code Tensions

- Codex's checklist proposed `git --no-pager diff` as final verification, but the eight deliverable files live under `~/.claude/skills/` and `~/.codex/skills/`, outside this repository — a repo-scoped diff cannot see them. Resolved: pair verification is a filesystem comparison of the global copies after swap normalization; git diff is retained only as a supplementary repo-untouched check. Codex's own mirror-skew risk supports this resolution.
- None otherwise; both consultants' cited contracts (Start Gate vague-plan refusal, existing deviation sentence, `## Message Rules` shape, line-208 beginner-first parity) were confirmed against the live surfaces during the draft passes.

## Addendum Log

- Scaffold created at leaf materialization (2026-07-05).
- Implementation synthesis 2026-07-05 from both independent positions and both rebuttal addendums: scaffold rewritten into this execution brief. Merged rulings — per-pair edit→swap→diff cadence pinned (Codex's either/or tightened; `.claude`-first demoted to allowed default per Codex); Step 0 dirty-pair handling softened from unconditional stop to inspect-classify-note, stop only when mirror-safe editing is impossible (Codex); ledger pinned to `## Plan Editing Rule` and quiz pinned to one `## Default Output Shape` paragraph with the rule-block variant struck (Claude); pair verification moved from repo git diff to filesystem comparison of the global mirrors (Claude); forbidden-regression grep list and quality-standards citation adopted (Codex); frozen-sentence byte-compare adopted as the preservation mechanism (Claude). No operator fork remained.
- Implementation executed 2026-07-05: all eleven techniques landed in both mirrors per the edit-target map; Step 0 pre-flight found the consult-issue pair clean modulo documented swaps (no reconciliation needed); item 11 landed as one bullet — the deferral clause did not fire; all four pair diffs empty after swap normalization; frozen delivery sentences byte-identical pre/post in both mirrors.
- Deferred finding (recorded per `## Rollout Notes`): the implementation-phase blindspot gate — a grill-gate mirror for `I-draft` — remains deliberately deferred and is not part of this leaf.

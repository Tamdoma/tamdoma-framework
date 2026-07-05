# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `06-followups`
Issue root: `issues/open/polish-framework-quality/06-followups/19s-adopt-unknowns-guide/`

## User Intent Snapshot

Integrate the "Finding Your Unknowns" field-guide principles (Thariq Shihipar, Anthropic, 2026-07-03) into the 8 global issue-series skills so the interactive parts — above all the planning grill — steer the operator into the right direction and all unknowns get discovered on time, either during grilling or by the way the skills are set up.

- Requested change: fold the approved unknowns-discovery techniques into `consult-issue`, `implement-issue`, `explain-issue`, and optionally `broadcast-issue` in BOTH `~/.claude/skills/` and `~/.codex/skills/`, without changing the workflow drastically — every addition is additive, default-off where it introduces new interaction, and preserves the existing pass structure.
- Outcome sought: unknowns migrate from the implicit quadrants (unknown knowns — unarticulated taste; unknown unknowns — factors nobody mentioned) into explicit operator decisions before they become expensive; the operator can make impactful choices without understanding the technicals behind them.
- Why this matters now: the operator adopted the field-guide framework during the `polish-issue-lifecycle` planning round (2026-07-05) and issued binding phrasing rulings; one ruling (beginner-first grill questions) was applied live to both mirrors the same day and this leaf inherits, polices, and extends it.
- Constraints and exclusions: mirror contract binds (every edit lands in both mirrors, differing only by documented Claude↔Codex role swaps); the grill gate's batched `AskUserQuestion`/`request_user_input` delivery is frozen — per-question gating loops and design-tree walking stay excluded; locked templates and the forbidden-term scan list stay byte-frozen; no lifecycle semantics, state fields, or repo `issues/.scripts/` changes.
- Decision trigger: operator approval of the idea set and explicit instruction to create this follow-up leaf (2026-07-05).

## Observed Symptom

The skills discover known unknowns well (the grill's material-fuzz scan) but have no explicit machinery for the two implicit quadrants. Concretely, in the `polish-issue-lifecycle` planning round the "report mode" fiction — a destructive baseline instruction resting on a sync-script mode that does not exist — survived the brief, the grill window, and both independent consultant positions, and was only caught in the rebuttal round. The field guide names this class: unknown unknowns that no ambiguity scan of the written brief can find, because the gap is in what the brief never mentions. Likewise, grill questions carry no priority rule (plan-shaping questions mix with wording tuning), taste questions offer abstract options instead of concrete codebase references, execution deviations are not systematically logged for the next planning round, and nothing gates the operator's own understanding before a merge approval.

## Expected Behavior

The grill gate surfaces unknown unknowns as an explicit scanning step, orders questions so plan-shaping answers come first, anchors taste options to concrete codebase artifacts, and terminates only after all four knowledge quadrants have been attempted. Implementation plans lead with the decisions most likely to change. Execution deviations are logged in place and feed check-issue. The operator can opt into a comprehension quiz before approving a merge. All of it lands in both mirrors, role-swap-identical, with the default workflow byte-for-byte unchanged for operators who invoke nothing new.

## Scope Of The Leaf

`~/.claude/skills/{consult,implement,explain,broadcast}-issue/SKILL.md` and the `~/.codex` mirrors — prose additions to existing sections only.

Named surfaces per technique:

1. **Architecture-weighted question ordering** (consult-issue, `## Planning Grill Gate`, "What the gate does"): within and across batches, questions whose answer would reshape the plan (data model, ownership, ordering, direction) come before questions that only tune wording or thresholds. Steals the field guide's one load-bearing interview clause: "prioritize questions where my answer would change the architecture."
2. **Blindspot pass** (consult-issue, `## Planning Grill Gate`): after the material-fuzz scan of the brief, a second scanning prompt generates candidate factors the brief never mentions at all — grounded in the codebase scan performed at trigger position, not speculation. Findings enter the same category-batched tool calls as their own category. The literal framing "blindspot pass" / "unknown unknowns" is used in the gate text.
3. **Beginner-first question phrasing** (consult-issue, `## Planning Grill Gate` — ALREADY LANDED 2026-07-05, both mirrors): the gate always assumes minimal operator familiarity and never asks the operator to self-rate it; each question leads with the plain-language gist and consequence; jargon stays out of the question line (at most one short parenthetical); options are phrased as outcomes, not mechanisms. This leaf polices mirror parity of the landed sentence and extends the same discipline to every question surface this leaf adds (blindspot questions, implementation-phase questions, quiz questions).
4. **Reference-anchored options** (consult-issue, `## Planning Grill Gate`): where a question is about taste, standards, or conventions (unknown knowns), options are anchored to concrete existing artifacts in the host codebase ("like leaf 04's shared-utils extraction") rather than abstract descriptions.
5. **Quadrant-aware termination** (consult-issue, `## Planning Grill Gate`, "Termination"): the self-attested termination test gains a second axis — the consultant confirms it has explicitly attempted all four quadrants, including one pass asking "what would surprise the operator at check time," before declaring the grill complete. Zero-question termination on a clean brief remains valid.
6. **Assumption ledger convention** (consult-issue, `## Decision Framing` guidance): open assumptions in planning briefs are tagged *settled*, *operator-question*, or *unverified-against-live-surface*; nothing reaches synthesis with an unverified tag still on it.
7. **Volatile-decisions-first plan ordering** (consult-issue, `## Checklist Quality Bar`): order the implementation execution brief so most-likely-to-change decisions (data models, interfaces, user-facing surfaces) appear first and mechanical steps last.
8. **Deviation log** (implement-issue): when execution hits an edge case forcing a plan deviation, pick the conservative option, log one line tagged as a deviation under the existing `## Addendum Log` / review-addendum machinery, and keep going; check-issue reads the deviation entries as a target list.
9. **Quiz mode** (explain-issue, opt-in): an operator-invoked flavor that ends the explanation with a short comprehension quiz; intended use is gating the operator's own understanding before a D-merge approval. Default explain behavior unchanged.
10. **Synthesis residue as quadrant report** (consult-issue, synthesis rules): the residual-risks output names what remains unknown — surfaces never grounded live, claims resting on a single consultant's read — as the check phase's target list.
11. **Buy-in enrichment** (broadcast-issue, optional/deferred): lead broadcast content with the outcome and the unknowns found-and-resolved. Lowest priority; may be recorded as deferred if it bloats the leaf.

## Non-Goals

- No per-question interview loops, no design-tree walking, no sequential one-question-at-a-time delivery — the skill's existing exclusion of the grill-with-docs source's forced-interview behavior is deliberate and stays. The field guide's "one question at a time" pattern is explicitly NOT adopted; only its prioritization principle is.
- No brainstorm/prototype stage: the dual-consultant + rebuttal structure already is the divergent-approaches pattern; no parallel stage is added.
- No HTML-artifact requirements: the workflow stays terminal-and-markdown; the existing ASCII-sketch rules already cover visualization.
- No changes to the five consequence surfaces list, the batching mechanics, the free-text escape, the recommended-option-first rule, or the gate's default-off trigger.
- No new subheadings introduced by grill-mode edits (the gate's own constraint 3 binds all new gate text).
- No changes to locked templates, the forbidden-term scan list, lifecycle phase names, CLI verbs, state fields, or repo `issues/.scripts/` (not touched at all — every surface in this leaf is global SKILL.md prose; the sync lane is not involved).
- No operator knowledge self-rating anywhere, ever — knowledge posture is pinned to minimal by operator ruling (2026-07-05); the earlier "ask the operator how familiar they are" idea is rejected and must not reappear.
- Implementation-phase blindspot gating (a grill-gate mirror for I-draft) was discussed and deliberately deferred: it is the largest change on the idea list, and this leaf lands the low-disruption set first. Record as a deferred finding, not scope.

## Deliverables

- Edited `consult-issue/SKILL.md` in both mirrors: gate ordering rule, blindspot pass, reference-anchored options, quadrant-aware termination, assumption-ledger convention, volatile-decisions-first quality-bar line, synthesis quadrant-residue line.
- Edited `implement-issue/SKILL.md` in both mirrors: deviation-log rule.
- Edited `explain-issue/SKILL.md` in both mirrors: opt-in quiz mode.
- Optionally edited `broadcast-issue/SKILL.md` in both mirrors, or a recorded deferral.
- Role-swap-normalized mirror diff per edited skill showing only documented swaps; parity notes; deferred findings (including the implementation-phase blindspot gate).

## Inputs Reviewed

The field-guide article text (operator-pasted, 2026-07-05); the operator's phrasing rulings; the landed beginner-first sentence in both mirrors' `## Planning Grill Gate`; `consult-issue/SKILL.md` structure (gate contract, termination test, quality bar, synthesis rules); the `polish-issue-lifecycle` planning round as the motivating case study (report-mode fiction caught only at rebuttal).

## Findings

- The grill gate's existing five-surface scan is a known-unknowns instrument: it finds ambiguity in what the brief says. The blindspot pass is the complementary unknown-unknowns instrument: it hunts what the brief omits, and is only as good as the codebase grounding that precedes it — which the gate's trigger position already mandates, so no new grounding machinery is needed.
- The gate text already forbids new subheadings and per-question loops; every addition in this leaf fits inside existing bold-led paragraphs of the gate section, which keeps the mirror diff small and the role-swap normalization trivial (the additions contain no role-specific vocabulary except where the tool name already appears).
- The beginner-first sentence landed 2026-07-05 is the binding phrasing standard for all new question surfaces this leaf adds; it was applied byte-identically to both mirrors and verified with a normalized diff.
- These SKILL.md files are the same files leaf 17 (`polish-issue-lifecycle`) audits and polishes; running both leaves concurrently would make leaf 17's mirror-parity audit a moving target. Hence sequential mode and the dependency barrier on leaf 17's merge.
- No payload or repo-script surface is involved: the grill gate, quality bar, synthesis rules, deviation log, and quiz mode are all global SKILL.md prose. This leaf needs no sync lane, no self-tests, and cannot regress lifecycle behavior.

## Recommended Direction

Land the techniques as small in-place prose additions, mirror-paired, in dependency order: consult-issue first (items 1, 2, 4, 5 in the gate; 6, 7, 10 in their host sections), then implement-issue (8), then explain-issue (9), then broadcast-issue (11) or its deferral. Edit the `.claude` copy, apply the role-swapped edit to `.codex`, diff-verify per skill. Every new question surface conforms to the beginner-first ruling. Nothing changes for an operator who invokes no new mode: the gate stays default-off, the quiz is opt-in, the deviation log fires only on actual deviations.

## Decision Framing

- Whether broadcast-issue enrichment (11) lands or defers — recommend deciding by size after items 1–10 are in; it is the only optional item.
- Whether the assumption-ledger tags (6) live as a convention sentence in consult-issue's plan-editing guidance or as part of the `## Decision Framing` seeding text — recommend the smallest wording that makes the three tags and the "nothing unverified reaches synthesis" rule explicit.
- Inherited operator-locked rulings (beginner-first phrasing, no self-rating, no per-question loops, additive-only) are settled and not re-opened.

## Detailed Checklist

Workstream A — consult-issue (both mirrors):
- [ ] Verify the landed beginner-first sentence is still mirror-parity-clean (normalized diff) before adding anything.
- [ ] Gate, "What the gate does": add the architecture-weighted ordering rule (plan-shaping answers first, wording-tuning last).
- [ ] Gate, "What the gate does": add the blindspot pass — post-fuzz-scan unknown-unknowns generation grounded in the codebase scan, delivered as its own category in the same batches, phrased beginner-first.
- [ ] Gate, "What the gate does": add reference-anchored options for taste/standards questions.
- [ ] Gate, "Termination": add the four-quadrant attempt test including the "what would surprise the operator at check time" pass; keep zero-question termination valid.
- [ ] Plan-editing/decision-framing guidance: add the three assumption tags and the "nothing unverified reaches synthesis" rule.
- [ ] `## Checklist Quality Bar`: add the volatile-decisions-first ordering line for implementation briefs.
- [ ] Synthesis rules: add the quadrant-residue framing for residual risks.
- [ ] Role-swap-normalized diff of the pair shows only documented swaps.

Workstream B — implement-issue (both mirrors):
- [ ] Add the deviation-log rule: conservative option, one tagged `## Addendum Log` line, keep going; note check-issue consumes the deviation entries.
- [ ] Normalized pair diff clean.

Workstream C — explain-issue (both mirrors):
- [ ] Add the opt-in quiz mode with its trigger phrasing, beginner-first question standard, and the merge-gating intended use; default behavior untouched.
- [ ] Normalized pair diff clean.

Workstream D — broadcast-issue decision plus verification:
- [ ] Land item 11 or record its deferral with the reason.
- [ ] Full normalized mirror diff across all four edited skill pairs shows only documented role swaps.
- [ ] Confirm no locked template, forbidden-term list, footer/label format, or consequence-surfaces list was touched.
- [ ] Confirm the gate remains default-off and batched; confirm no new subheading was introduced by gate edits.
- [ ] Record deferred findings: implementation-phase blindspot gate; any technique consciously thinned.

## Acceptance Criteria

All approved techniques (1–10) present in both mirrors with only documented role swaps; item 11 landed or explicitly deferred; default workflow unchanged when no new mode is invoked; every new question surface conforms to the beginner-first ruling.

Individually checkable: (1) normalized mirror diff empty for consult/implement/explain/broadcast pairs (documented swaps excepted); (2) the gate text contains the ordering rule, blindspot pass, reference-anchoring, and quadrant termination inside existing paragraphs with no new subheadings; (3) the beginner-first sentence appears unmodified and every added question-surface sentence honors it; (4) no per-question-loop or self-rating language anywhere; (5) locked templates, forbidden-term list, and consequence surfaces byte-unchanged; (6) implement-issue carries the deviation-log rule and explain-issue the opt-in quiz; (7) deferred findings recorded.

## Constraints And Exclusions

Mirror contract binds (documented role swaps only); grill delivery mechanics frozen (batched, default-off, free-text escape, recommended-option-first); beginner-first phrasing ruling binds all new question surfaces; additive-only — no existing pass, phase, or file structure changes; no lifecycle semantics or repo script involvement; runs sequentially after leaf 17 (`polish-issue-lifecycle`) reaches D-merge, since both leaves edit the same global SKILL.md files.

## Done Means

An operator running the grill gets plan-shaping questions first, sees blindspot findings they never thought to ask about, picks between concrete codebase-anchored options in plain language, and can quiz themselves before approving a merge — while an operator invoking nothing new sees exactly the workflow that exists today, in both mirrors identically.

## Grounding Anchors

- `~/.claude/skills/consult-issue/SKILL.md`
- `~/.codex/skills/consult-issue/SKILL.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The field guide's "interview me one question at a time" pattern directly conflicts with the skill's deliberate exclusion of per-question gating (inherited from the grill-with-docs derivation note). Resolved at leaf creation: adopt the prioritization principle, reject the delivery pattern; recorded here so no implementer "fixes" the batching toward the source article.
- The beginner-first sentence was applied to both mirrors on 2026-07-05, outside any leaf, by direct operator instruction — it predates this leaf's materialization commit. Leaf 17's mirror audit will see it as shared prose (byte-identical in both mirrors); this leaf treats it as an inherited landed edit to police, not to re-land.

## Addendum Log

- Materialized 2026-07-05 as an operator-instructed follow-up leaf (19s, phase 06-followups) from the Fable field-guide review ("A Field Guide to Fable: Finding Your Unknowns", Thariq Shihipar); not part of the parent seed's original breakdown. Binding operator rulings captured: minimal-knowledge assumption always (no self-rating), beginner-first phrasing for all question surfaces, additive-only integration, batched delivery frozen. The beginner-first grill sentence was already applied live to both mirrors the same day and is inherited as landed.

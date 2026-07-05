# Position

Codex supports this planning brief with one implementation-shaping refinement: treat `consult-issue` as the primary load-bearing surface, reshape existing rules where they already exist, and defer `broadcast-issue` unless the final consult synthesis decides its addition is truly one short message-rule sentence.

The issue is well-scoped because it keeps the unknowns-guide adoption inside global issue-skill prose and avoids lifecycle state, script, payload, and locked-template changes. The configured framework docs define skills as single-deliverable procedures with `SKILL.md` as the skill-wide entrypoint, and this leaf's target behavior is skill-wide operator guidance rather than code execution machinery. `.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`

The strongest part of the brief is that it maps each unknowns technique onto an existing host section instead of proposing a new workflow layer. `consult-issue` already owns the planning grill gate, termination test, checklist quality bar, synthesis rule, and mirror-role semantics, so adding ordering, blindspot, assumption, and residual-risk guidance there fits the existing document architecture. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

The planning brief should remain strict about additive prose, but implementation should not duplicate nearby rules. `implement-issue` already tells implementers to record material deviations inside the implementation plan, so item 8 should refine that sentence into the tagged deviation-log convention rather than add a second deviation rule elsewhere. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

The optional `broadcast-issue` item is the only scope pressure. `broadcast-issue` is intentionally tiny: one summary, one unlabeled `whats_new` list, routing, and verification. Unknowns reporting can improve broadcasts, but making it mandatory risks bloating a compact utility skill whose current contract is message delivery, not issue pedagogy. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

# Recommended Direction

Proceed with the plan, but synthesize it with four concrete planning rulings:

1. Make `consult-issue` items 1, 2, 4, 5, 6, 7, and 10 mandatory. These are the actual unknowns-discovery contract, and the live `consult-issue` structure already has stable homes for them. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
2. Implement the deviation log by editing the existing `implement-issue` deviation sentence into the exact convention: conservative choice, one tagged addendum/review line, and check-phase consumption. This preserves DRY inside the skill text. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`
3. Add explain quiz mode as explicitly opt-in and output-only. It should not create a new lifecycle gate; it should help the operator self-check before approving merge. `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`
4. Defer `broadcast-issue` by default unless the implementation can express item 11 as one concise message-rule bullet. The broadcast skill's existing shape is too small to absorb a planning/reporting mini-framework. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

For `consult-issue`, the assumption-ledger tags should live near `## Plan Editing Rule` or `## Synthesis Rule`, not only in the materialized leaf template. The rule must bind all planning briefs this skill rewrites, while the synthesis rule should say that unresolved or single-read claims become named residual risk for the check phase. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

For the planning grill, the blindspot pass should be phrased as a bounded second scan after material fuzz, grounded in the already-required codebase scan. It should generate candidate missing factors, not speculative new scope, and it should send only material candidates through the same category-batched question lane. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `.claude/docs/quality-standards.md`

For mirror parity, implementers should edit one mirror, port the role/tool-name swaps deliberately, and run normalized diffs per skill pair. The live `consult-issue` mirrors already differ by expected role and question-tool names, while their beginner-first grill sentence is present on both sides. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

# Risks

Highest risk: the blindspot pass could become a license to invent scope. The plan avoids that by requiring grounding in the codebase scan; synthesis should make that boundary explicit and require blindspot questions to be material to scope, decision triggers, acceptance criteria, non-goals, risk, or rollout. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Medium risk: the four-quadrant terminology can add cognitive load to a section that already has many rules. The wording should keep the field-guide terms as internal scanning labels and keep operator-facing questions in plain consequence language, matching the beginner-first sentence already present in the grill gate. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Medium risk: assumption tags can become paperwork if they are too broad. They should apply only to planning assumptions that affect acceptance, implementation order, live-surface truth, or operator choice; otherwise the plan will collect tags that do not change behavior. `.claude/docs/quality-standards.md`

Low risk: explain quiz mode could sound like a test of the user. The live explain skill already says to assume zero background and teach patiently, so the quiz mode should ask neutral comprehension checks about the issue, not evaluate the operator's technical ability. `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

Low risk: broadcast enrichment can dilute the broadcast contract. Because the current skill is a compact Discord sender with strict message rules, the default planning answer should be "defer unless tiny." `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

# Simpler Alternative

The simpler alternative is to land only the `consult-issue` grill and synthesis changes, then record the implement deviation log, explain quiz mode, and broadcast enrichment as future follow-ups.

Codex does not recommend that cut. The implement and explain changes are small, already have natural host sections, and close the loop from unknown discovery to execution and approval understanding. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

The only simpler cut worth preserving is broadcast deferral. Broadcast is useful for buy-in, but it is not necessary for unknown discovery before expensive work begins. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`

# Checklist

- [ ] In planning synthesis, mark items 1-10 as approved scope and item 11 as "defer unless one concise message-rule bullet is enough."
- [ ] In `consult-issue`, add architecture-weighted ordering, blindspot pass, reference-anchored options, and quadrant-aware termination inside existing Planning Grill Gate paragraphs.
- [ ] Preserve the existing batched question lane and the no self-rating beginner-first rule exactly in both mirrors.
- [ ] Add assumption-ledger guidance where it governs all rewritten planning briefs, and add synthesis residue guidance where residual risks are produced.
- [ ] Add volatile-decisions-first implementation-plan ordering to the checklist quality bar without changing the checklist's existing minimum content list.
- [ ] In `implement-issue`, replace or refine the existing material-deviation sentence into the tagged deviation-log rule instead of duplicating the concept.
- [ ] In `explain-issue`, add opt-in quiz mode as a teaching/output behavior with no lifecycle phase semantics.
- [ ] In `broadcast-issue`, either add one compact unknowns-aware message-rule bullet or record a deferral.
- [ ] Run mirror parity checks for every edited skill pair, accepting only documented role/tool/home-path swaps.
- [ ] Spot-check frozen surfaces: lifecycle states, CLI verbs, locked templates, consequence-surface list, per-question loop exclusions, and footer labels.

## Rebuttal Addendum

Codex accepts Claude's core refinement: the consult-issue grill additions should be drafted as one coherent rewrite of the question-authoring and termination rules, not as four independent sentence insertions. The live gate paragraph is already dense, and the quality standards for agent markdown favor integrated, direct, non-stacked instruction prose; that makes Claude's congestion warning a host-codebase fit improvement over my initial checklist-shaped phrasing. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`; `.claude/docs/quality-standards.md`

Claude's live-surface fence for the blindspot pass should also be promoted into synthesis. My independent position already warned that blindspot scanning could invent scope; Claude's sharper rule, "each candidate unknown names the live surface that makes it real," is the smallest enforceable boundary that still preserves the unknown-unknowns value. Ungrounded hunches should be dropped before they reach the operator question lane. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

On implement-issue, Claude and Codex are aligned. The existing `## Editing Standard` already says material deviations belong in the implementation `plan.md`, and the start gate already treats recent `## Addendum Log` entries as amendments. Synthesis should require item 8 to refine that existing hook into a tagged deviation-log convention, not create a second deviation path. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`

On explain-issue, Claude's "operator self-check, not enforced gate" wording is the right correction. The issue can add an opt-in quiz mode because explain-issue already owns beginner-friendly issue explanation, but no lifecycle state supports an actual merge gate, and this leaf explicitly excludes lifecycle semantics. `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`

Codex revises its independent broadcast recommendation. I originally recommended deferring `broadcast-issue` unless it could fit as one concise message-rule bullet. Claude verified the live skill has exactly that host: a compact `## Message Rules` list governing the under-200-character summary and unlabeled `whats_new` bullets. Synthesis should land item 11, but with a hard size fence: one content-guidance sentence only, no new section, no payload fields, no extra logging, and no broadcast-as-pedagogy expansion. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/broadcast-issue/SKILL.md`

Claude's dependency note is confirmed: `polish-issue-lifecycle` is at `D-merge`, so this leaf's dependency barrier is satisfied and should remain a pre-flight confirmation rather than a blocker. `issues/.scripts/lifecycle.ts`; `issues/config.yaml`

Net rebuttal outcome: prefer Claude's execution shaping on gate congestion, blindspot live-surface fencing, and broadcast inclusion; preserve Codex's earlier DRY constraint on implement-issue and opt-in/no-lifecycle framing for explain-issue. This leaves no material planning disagreement that needs an operator fork before synthesis.

**Deeper round (operator-requested), 2026-07-05 - response to Claude's deeper rebuttal.** Codex agrees with Claude's deeper-round closure: item 11 should land as one `## Message Rules` content-guidance sentence, and the "one sentence, no new section, no payload fields, no extra logging" fence should become the acceptance check rather than a soft preference. The broadcast skill's live shape is exactly a compact summary plus unlabeled `whats_new` list, so the fence keeps the edit inside that existing contract. `C:/Users/ijura/.codex/skills/broadcast-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/broadcast-issue/SKILL.md`

Codex also accepts Claude's two residual wording refinements. For item 8, synthesis should say "reshape in place, preserving the existing recording obligation" because `implement-issue` already requires material deviations to be recorded in the implementation `plan.md`; that wording keeps the additive-only promise while avoiding a duplicate deviation path. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`; `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` For the assumption ledger, synthesis should state the three tags once near the binding planning-rewrite rules, with at most a short synthesis cross-reference for the "nothing unverified reaches synthesis" consequence; this fits the quality-standard preference for one source of truth and direct, non-overlapping agent instructions. `.claude/docs/quality-standards.md`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

No new disagreement remains after this deeper round. The merged planning synthesis should carry forward: one coherent consult-gate rewrite, blindspot candidates fenced by named live surfaces, item 8 as an in-place obligation-preserving reshape, explain quiz as opt-in self-check only, broadcast item 11 as one fenced message-rule sentence, and assumption-ledger vocabulary stated once.

## Addendum Log

- Scaffold created at leaf materialization (2026-07-05); no Codex pass had run yet.
- Codex independent planning position written 2026-07-05 from `planning/plan.md`, configured grounding docs, the reference index lookup rows, and live global skill surfaces; `planning/claude.md` was not read.
- Codex planning rebuttal addendum written 2026-07-05 against Claude's independent position only; Claude's rebuttal addendum was not read.
- Codex deeper planning debate addendum written 2026-07-05 against Claude's operator-requested deeper rebuttal; no further rebuttal fork remains from Codex's side.

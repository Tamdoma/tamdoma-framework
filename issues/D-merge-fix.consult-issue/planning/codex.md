# Position

The planning brief is directionally correct and should proceed as a small textual contract change to the two global `consult-issue` skill copies, not as a new phase, artifact, review lens, or framework mechanism.

I read the phase brief first and did not read `planning/claude.md`. I then checked the live host codebase surfaces that matter to this issue: the two global skill copies at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`, the framework skill layout under `.claude\skills\`, the hook and workflow roots under `.claude\hooks\` and `.claude\workflow\`, the naming convention document at `.claude\docs\naming-convention.md`, the skill shape contract at `.claude\workflow\skill-shape-contract.md`, and the repo verification scripts in `package.json`.

That scan supports the issue's root claim. `## Standard Review Sequence` in both global skill copies tells each pass which issue artifacts to read, but it does not require reading enough of the host codebase to understand modules, scripts, naming, folder layout, existing abstractions, placement patterns, configuration, registration, or extension points. `## Synthesis Rule` step 6 tells synthesis to evaluate "whole-framework fit," but that phrase is too ambiguous to reliably mean "fit with this host codebase's actual infrastructure." The repo itself is explicitly skill-first: `.claude\README.md` points operators to architecture, semantic routing, validation, input manifests, and naming conventions; `.claude\workflow\skill-shape-contract.md` treats `SKILL.md` as the skill entrypoint and existing subroutine/catalog shape as contract-bearing infrastructure. A consultant workflow that can ignore those surfaces before recommending files or abstractions is under-specified.

The right planning decision is to keep the change inline and behavioral: every independent position, rebuttal, and synthesis must scan the host codebase enough to ground the recommendation; it must prefer reuse or reshape of existing infrastructure; and it may add new code, folders, files, names, placement locations, or abstractions only when no existing primitive covers the need, with that absence-of-primitive reason visible in the consultant output. This preserves the user's clarification: the rule is not a ban on new things, it is a ban on ungrounded parallel things.

# Recommended Direction

Approve the brief's core design with three planning refinements for implementation:

1. Insert one compact rule block directly under `## Standard Review Sequence` in both global skill copies, before the numbered passes. Use no new heading, because the user explicitly excluded new sections/headings and because the existing section is already the correct governing surface.
2. Use tight bullets rather than one dense paragraph. The rule has several separate obligations: scan first, inspect host-codebase primitives, prefer existing infrastructure, permit justified additions, apply the same standard to rebuttals, and include synthesis in the same rule. Bullets make those obligations harder to miss without creating a new artifact or output section.
3. Extend `## Synthesis Rule` step 6 by adding `host-codebase fit` alongside the existing phase brief, whole-framework fit, and six review lenses. This is the smallest reliable cross-reference for synthesis-only attach flows.

I would avoid requiring verbatim parity between the Claude and Codex copies. Semantic parity is the real invariant. The two files already differ in voice and consultant ordering, so implementation should preserve each file's existing author-facing wording while making the new rule equivalent in effect.

The rule should not mandate a specific command, tool, file list, or scan report. The host-codebase scan is a required behavior, not a new mechanical pass. A future consultant can use whatever read/search tools exist in the host environment, and the visible output only needs to show the primitive check when recommending a new addition.

# Risks

High: If the rule does not explicitly say new additions are allowed when no existing primitive fits, future consultants may treat the rule as a freeze on new files or abstractions. That would violate the user's clarification and make the skill too conservative.

High: If the rule is inserted only in `## Standard Review Sequence`, a synthesis-only attach path may still miss it when the operator follows `## Attach Flow` and `## Synthesis Rule` directly. The one-clause change to synthesis step 6 is necessary, not decorative.

Medium: If implementation adds a new heading such as `### Host-codebase scan`, it may technically violate the "Do not add a new section, new heading" constraint. The safer shape is plain prose plus bullets under the existing section.

Medium: "Whole-framework fit" should not be replaced outright. It still has value for the consult workflow's own rules. The implementation should add host-codebase fit beside it, not collapse the two concepts into one phrase.

Medium: The two target files live outside the repo, so repo-level scanners such as `bun run skills:scan` will not prove the global-copy edit. Verification must rely on direct reads, targeted text searches, and before/after diffs of the two global files.

Low: A full fresh consult-issue smoke test could create unrelated workflow artifacts. A read-level smoke check against a disposable or already-existing issue is acceptable only if it does not broaden the implementation beyond the two global SKILL.md edits.

# Simpler Alternative

The simplest viable alternative is to change only `## Synthesis Rule` step 6 to say `host-codebase fit`. I do not recommend it because it would leave independent positions and rebuttals free to stay abstract. The failure mode named by the user starts before synthesis: the consultants can produce attractive but codebase-mismatched positions, and synthesis then has weak inputs.

A second simpler alternative is to add one sentence to `## Standard Review Sequence` only. That is closer, but still weaker than the brief because synthesis-only attach flows can reasonably rely on the synthesis-specific rule list. The current plan's two touchpoints are the minimum I would trust.

# Checklist

- [ ] Keep the issue scoped to `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`.
- [ ] Preserve all unrelated lines in both global skill copies.
- [ ] Insert the new rule directly below `## Standard Review Sequence` and above `1. Initial ... pass` in both copies.
- [ ] Do not add a new section, heading, review lens, state prefix, artifact, or consultant-file output requirement.
- [ ] Make the rule explicitly cover independent positions, rebuttal addendums, and synthesis.
- [ ] Name the host-codebase surfaces generically: modules, scripts, conventions, folder layout, naming conventions, abstraction types, placement patterns, configuration and registration patterns, and extension points.
- [ ] Require recommendations to prefer reusing or reshaping existing infrastructure when an existing primitive covers the need.
- [ ] Explicitly permit new code, files, folders, names, placement locations, and abstractions when no existing primitive covers the need.
- [ ] Require any new addition to follow the host codebase's existing conventions.
- [ ] Require the absence-of-primitive justification to be visible in the consultant output when a new addition is recommended.
- [ ] Require rebuttals to evaluate the peer's position against the same host-codebase reality.
- [ ] Extend `## Synthesis Rule` step 6 in both copies to include `host-codebase fit` without removing `whole-framework fit`.
- [ ] Keep the rule text framework-agnostic; do not name Tamdoma, satellite-network, Bun, TypeScript, Claude Code, Codex, Astro, or any other specific stack in the inserted rule text unless the surrounding file already needs that name for unrelated reasons.
- [ ] Verify both files by targeted reads of `## Standard Review Sequence` and `## Synthesis Rule`.
- [ ] Verify the global-copy edits with a diff or equivalent line comparison because repo scanners do not own `C:\Users\ijura\.claude\skills\...` or `C:\Users\ijura\.codex\skills\...`.
- [ ] Confirm `seed-issue`, `implement-issue`, `check-issue`, and `merge-issue` skill files remain untouched.

## Rebuttal Addendum

I agree with Claude's core judgment. The peer position correctly strengthens the planning brief on the three places most likely to fail in implementation: the rule must use an active verb like "read" rather than softer posture language; the user's "new things are allowed when no existing primitive fits" clarification must live inside the inserted rule itself; and rebuttals need explicit coverage because they are the easiest pass to write from the peer file alone instead of from the host codebase.

I would merge Claude's C1, C2, C3, M1, M2, and M4 into the synthesized planning brief. Those refinements are not scope expansion; they are the exact guardrails that keep the small textual edit from being misread. In particular, I agree that the insertion should be plain prose plus bullets with no `###` sub-heading, and that `## Synthesis Rule` step 6 should receive only a one-clause addition: `the host-codebase fit,`.

My main pushback is on how tightly synthesis should lock the exact final wording. Claude's two voice variants are useful implementation candidates, but the planning plan should not require those paragraphs verbatim. The durable decision should be semantic: both global skill copies must carry equivalent obligations, and each copy may preserve its existing voice. Locking exact prose during planning risks turning implementation into a copy exercise even if a slightly cleaner sentence fits the surrounding file better.

I also think F6 is less open than Claude frames it. Existing file evidence already supports "semantic equivalence with preserved voice": the Claude and Codex skill copies differ today in consultant ordering and walkthrough voice while carrying the same workflow contract. The synthesis can still record that choice explicitly, but it does not need a user decision. Evidence favors preserving voice unless implementation discovers that verbatim parity is simpler and equally natural in both files.

One smaller caution: Claude's primitive enumeration is valuable, but the final rule should avoid sounding like a mandatory exhaustive audit checklist. The issue's non-goals say not to force every consultant artifact to enumerate every primitive examined. The rule should require visible absence-of-primitive justification only when recommending a new addition, not a full inventory for every recommendation.

On verification, I would keep direct reads and targeted text searches as required, and treat a fresh consult-issue smoke invocation as conditional. A smoke test is useful only if it can be run without creating unrelated issue artifacts or broadening the edit. The implementation plan should not require generating a new consultant pass just to prove a two-file skill text change when direct inspection can verify the contract.

Net: Claude's rebuttal-worthy additions improve the plan, and I would synthesize toward a 5-bullet plain-prose insertion plus the one-clause synthesis-rule edit. The final decision should preserve the issue's minimality: no new heading, no new artifact, no new lens, no consultant file structure change, no exact-prose lock beyond semantic parity and the required obligations.

Second-round response: Claude's rebuttal usefully narrows the field, and I accept two of its corrections without reservation. The synthesized plan should make the step-6 edit additive-only, not merely "do not replace whole-framework fit" as a risk. It should also keep the primitive-kind enumeration distinct from the general scan-surface enumeration, because "what the consultant reads" and "what counts as an existing primitive before adding a new thing" are related but not identical.

I still disagree with turning the proposed Claude/Codex wording variants into mandatory paste text. The planning brief should absolutely include candidate wording concrete enough for implementation to move fast, but the contract should be the obligations, insertion points, and exclusions. The reason is practical: the target files are live skill instructions with slightly different voices, and a final edit may need small grammar, line-flow, or local-voice adjustments after reading the exact surrounding paragraphs. Requiring exact prose would create a false failure if implementation preserves every semantic obligation but slightly improves fit with the local file.

The clean synthesis path is: include one canonical obligation block in `planning/plan.md`, allow the implementation pass to apply semantically equivalent wording in each global copy, and require direct verification that the final text still contains every obligation. That gives the implementer paste-ready scaffolding without making the planning plan brittle about exact sentences.

I also partially accept Claude's framework-agnostic closing-bullet defense. The live rule should say that the wording is framework-agnostic and the behavior is host-repo-specific, because that sentence protects future edits. My caution is only length: if synthesis needs to trim, it should trim examples and commentary before trimming any binding behavior. A concise closing bullet is fine.

On verification, Claude's rebuttal fully resolves the smoke-test question in Codex's direction: no fresh consultant pass should be required. Direct reads, targeted text search, and before/after comparison of the two global files are sufficient and better aligned with the narrow two-file change.

Net after the second round: no user decision remains. Synthesis can finalize a plan that uses Claude's tighter wording constraints, Codex's minimality cautions, semantic parity with preserved voice, no exact-prose lock, additive-only synthesis step 6, distinct scan-surface and primitive-kind concepts, and read-level verification only.

## Addendum Log

- 2026-05-09: Wrote Codex's initial independent planning position from `planning/plan.md` plus a focused host-codebase scan. Did not read `planning/claude.md`.
- 2026-05-09: Wrote Codex's planning rebuttal addendum after reading `planning/plan.md`, Codex's existing position, and Claude's independent planning position only. Did not read Claude's rebuttal addendum.
- 2026-05-09: Wrote Codex's second-round rebuttal after the user explicitly requested a rebuttal of Claude's rebuttal.

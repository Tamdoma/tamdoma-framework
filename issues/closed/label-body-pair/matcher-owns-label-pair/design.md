# Design: matcher-owns-label-pair

## Binding decisions, verbatim

### Taken: label-body-pair.md

A's pick under full autopilot, not operator words: 1a with the pair derived from `sentence.normalized` (B,C; A changed from `text` on R2), 2a. (A,B,C)

Reason: the rule moves to the one function both gates call, so both behave the same and the field and its producer go (signposts 1a). The change only turns MISSING into MATCHED, so no passed work is re-judged (4a). Rejected 1b: duplicates the rule in a second producer. Rejected 2b: loosens every mockup sentence and is not needed for split items (B,C). Standing dissent: none.

Binding avoidance mechanisms:
- The body side must still render: a mockup with the body removed reports MISSING.
- Fixture labels are strings that appear nowhere else on the fixture page, so a pass cannot come from a short label matching inside other words (B R3).
- The render census fixture suite passes unchanged, proving the field deletion changed nothing there.
- `mockup-paragraph-coverage/INDEX.md` algorithm text states the split rule.

### Signposts (session, A's picks under full autopilot), verbatim excerpt of issues/chart/local-landing-services/forks/signposts.md `## Taken`

- 1a: the operator's words this session ("lean towards reducing complexity and reducing the lines of code instead of adding on top of them") restate the carried values.
- 4a: carried value; the operator handed framework reports.
- 5a: carried value; Cloudflare and Google states are not ours to change in a proof.
- 7a: function over form, and the standing 3b answer removes the cost reason that parked #682 earlier.
- 8a: the decision #936 says "charting adds nothing of its own", so its text is the spec; client files are evidence only (carried 2026-11-24 N1).

Hard limits (A's, as proposed): no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.

The chart's other forks (motion-frontmatter.md, workspace-target-line.md, factory-update-streams.md, git-failure-reason.md, maps-one-tab.md) do not bind this leaf.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Bug fix shown red on the base (criterion 1). Proof runs the existing `run-coverage.ts` CLI over committed fixtures, the real boundary. The render suite passing unchanged is the regression proof for the deletion. No count or score stands in for a judgment: the match is a literal substring rule.

## Leaf architecture

Owned surfaces: `mockup-paragraph-coverage/scripts/lib/matcher.ts`, `types.ts` (`WriterSentence.pair` removed), `mockup-paragraph-coverage/INDEX.md` algorithm text, new mockup fixtures under `mockup-paragraph-coverage/kit/fixtures/`, and `render-paragraph-coverage/scripts/lib/data-extractor.ts` (`toTypedResult`, `toRenderedParagraph`, `labelBodyPair` deletion).

State changed: `WriterSentence` loses `pair`. Consumers: `matchSentence` (the only reader of `pair`, checked by B and C); render `coverage-core.ts` calls `matchSentence` and keeps its own word-stream fallback unchanged.

The census derived the pair from raw paragraph text; the matcher derives it from `normalized`, which also catches `**Label:** body`. Open for the plan: any census fixture whose verdict changes under the normalized split (criterion 3 requires none to change; a change is a finding for the reviewer, not a fixture edit).

Exclusions: the render word-stream fallback stays in render `coverage-core.ts` (fork Q2).

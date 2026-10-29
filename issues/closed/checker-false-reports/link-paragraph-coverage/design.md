# Design: link-paragraph-coverage

## Binding decisions, verbatim

### checker-rules (issues/chart/checker-false-reports/forks/checker-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. No standing consultant dissent; B and C final positions match each pick.

- Q2: inventory untouched. check-extracted-entries.js coverage certifies a paragraph when it holds at least one markdown link, every link pair parsed from its own text has a certified link unit (label and href), and the text outside the links is separators and whitespace only (B,C; A's rule shape). Placement within synthesize or auditCoverage is the plan's. Order and multiplicity of the extracted records are not claimed (B F4). Reason: fixes the false report with no change to claim semantics. Rejected: stopping the `assignContainers` overwrite (C's T1 probe: new unbound-unit reports on heading refs unless claim expansion also changes in the shared library); a join-pass variant comparing label sequences (guesses value order).
- Q7: four parallel leaves by checker file, one issue holding all six sources, no blocked-by (A,B,C): binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458). Reason: candidate-binding.js is touched by one leaf only, and two fewer lifecycle cycles than one leaf per issue. Rejected: six leaves (B's map, withdrawn).

Ownership here: Q2; Q7 for the split. Excluded: Q1 (binding-checks), Q3 (architecture-gate), Q4 (architecture-gate), Q5 (binding-checks), Q6 (analytics-sink-skip).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F8-F14 and leaf-review-C.md)

- Q2 pair association (B F10; record identity B F15, C): a parsed link pair certifies only when its label and href sit together in one extracted record, identified by the record prefix of each leaf's collected `path` (e.g. `items[3].links[1]`), not by `group`, which repeats across nested arrays; or in one embedded markdown pair. Crossed records stay uncovered, including across nested records (`slides[0].links[0] = {Alpha, /b/}`, `slides[1].links[0] = {Beta, /a/}`). The path exists in `synthesize`, so the rule sits there. The existing link pass is unchanged.
- Q2 separators (B F11; scope B F16): for this link-record route, text outside the links may hold only whitespace and `·` `•` `|` `/` `,` `;` `-` `–` `—`; any other symbol keeps the route from certifying. Direct and joint coverage are unchanged, so a paragraph whose full text is in a value still passes.
- Red-first scope (B F8, C): only repaired false reports are shown red on the base; preserved negatives and already-passing forms stay green.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after; criteria 2-4 are the consequential negatives written at charting and fail on the base too (they stay red).
- Proof home: the check-extracted-entries fixture runner (`test:check-extracted-entries`, in `framework:verify`), with pass and fail fixtures beside the existing ones. No new runner.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`synthesize` link pass and/or `auditCoverage`); fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/`.

State relied on:

- Link units are built by `deriveRelations` in candidate-binding.js with `container` set to the paragraph, then `assignContainers` overwrites it with the enclosing heading (B and C probes). The inventory is not changed: heading-ref claims in binding-resolution `resolveRefTargets` and the unbound-unit skip in `checkBinding` rely on the heading container (C's probe shows new false reports otherwise). The paragraph's links are found by parsing the paragraph's own text (`unit.text` keeps the markdown), not through `container`.
- The existing link pass certifies a link unit from label and href found anywhere in the values (`labelHit && hrefHit`), which a crossed record set satisfies (B F10). The paragraph rule therefore needs each parsed pair's label and href together in one record, identified by the record prefix of the collected leaf `path` (`collectValues` resets `group` per array level, so `group` cannot identify a record; B F15, C), or in one embedded markdown pair; the link pass itself is unchanged. The rule sits in `synthesize`, where paths are at hand; `auditCoverage` consumes the result.
- Separators: for this route, the text left after removing the paragraph's link markdown holds only whitespace and the characters `·`, `•`, `|`, `/`, `,`, `;`, `-`, `–`, `—` (B F11); direct and joint coverage are unchanged (B F16). Order and multiplicity of the extracted records are not claimed.

Exclusions: inventory construction and claim semantics in candidate-binding.js and binding-resolution (unchanged); the scheme rule and shape gating (binding-checks).

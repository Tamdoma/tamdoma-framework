# Design: motion-frontmatter-out

## Binding decisions, verbatim

### Taken: motion-frontmatter.md

A's pick under full autopilot, not operator words: 1a. (A,B,C)

Reason: frontmatter cannot change a motion verdict, so parsing it only creates false failures (signposts 1a). Removing it fixes both reported failures and every later "frontmatter is not plain JS" case with fewer lines. Rejected 1b: keeps a parser and adds a per-record option for code that cannot affect the result. Standing dissent: none.

Binding avoidance mechanisms:
- Template line and column numbers stay exact: template records are built from the original record's offsets (`embeddedRecord`), never from a re-based slice.
- Empty frontmatter (`---` followed directly by `---`) is recognized as frontmatter and skipped (C).
- The `frontmatter` parse-error offset row in `scripts/verify-fixtures.ts` tests the removed behavior and is deleted with its reason; a frontmatter syntax error is left to `astro build` (B).
- Not charted: a `---` line inside a frontmatter template string ending the frontmatter early (pre-existing, unreported, B P2).

### Signposts (session, A's picks under full autopilot), verbatim excerpt of issues/chart/local-landing-services/forks/signposts.md `## Taken`

- 1a: the operator's words this session ("lean towards reducing complexity and reducing the lines of code instead of adding on top of them") restate the carried values.
- 4a: carried value; the operator handed framework reports.
- 5a: carried value; Cloudflare and Google states are not ours to change in a proof.
- 7a: function over form, and the standing 3b answer removes the cost reason that parked #682 earlier.
- 8a: the decision #936 says "charting adds nothing of its own", so its text is the spec; client files are evidence only (carried 2026-11-24 N1).

Hard limits (A's, as proposed): no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.

The chart's other forks (label-body-pair.md, workspace-target-line.md, factory-update-streams.md, git-failure-reason.md, maps-one-tab.md) do not bind this leaf.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The bug fix shows its case failing on the base and passing after (criterion 1). Criteria 2 and 3 are consequential edge cases with one right answer written at charting. Proof is the library's own fixture test or the gate CLI over a fixture project: the cheapest test at the real boundary. No machinery is built. The deleted offset row is a false expectation after the change and goes with its reason.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`extractMarkupSourceRecords`), `motion-vocabulary/scripts/verify-fixtures.ts` (delete the `frontmatter` offset row), motion fixtures as the proof needs.

State changed: the list of source records for `.astro`/`.html` inputs loses the frontmatter `js` record. Consumers: `analyze` (via `normalizeSourceRecords` and `collectAstroSourceRecords`) in the same file, used by `dev-build-astro/scripts/verify-motion-coverage.js`, `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` and `motion-vocabulary/scripts/run-mockup-coverage.js` (called from `design-create-mockup/subroutines/finalize/variant-assembler.md`) (B); none needs frontmatter evidence because `extractJsRecordEvidence` collects browser drivers only.

Offsets: template records are built with `embeddedRecord` from the original record so `locationAt` counts from the file start. `parseJsRecord` is unchanged (no `allowReturnOutsideFunction`): browser `<script>` blocks with a top-level `return` still fail as before.

Open for the plan: whether `.html` inputs should skip the frontmatter match (HTML has no frontmatter; the current regex runs for both kinds).

Exclusions: a `---` line inside a frontmatter template string ending the frontmatter early (pre-existing, unreported, not charted).

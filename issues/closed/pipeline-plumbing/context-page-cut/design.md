# Design: context-page-cut

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q3 (#457): how do context pages stop failing when a page body starts with `\n`?
- Q3 3a: pageBodies cuts only at a newline not followed by another newline, so no body after page 1 starts with `\n`; when no such cut fits, the existing line-over-page fit refusal applies; checker stays byte-exact, fingerprint format unchanged. Reason: removes the byte the host drops at its source, no format change. Cost accepted: a line within the length of its following newline run of the page budget is refused at fit time before dispatch. Rejected 3b start frame (B): format change on writer and decoder for trimming not observed. B dissent stands.

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q3. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 red on the base and green after through the existing context-pages and context-delivery tests, using the real `paginate`/`pageBodies` and `classifyDelivery`; the host transform is the reported one (`p.replace(/^\n+/, '')`), a hand-written edge input, stated as intake-tier.
- Committed host-delivery recordings exist under `.claude/hooks/tests/fixtures/context-delivery/recordings/` and are replayed through the unchanged delivery checker; keep those artifacts unchanged. Other coverage generates pages through the real `paginate`; use that coverage for the new cutter behavior. Changing the cutter does not require rewriting historical delivered transcripts. (A,B)

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/scripts/context-pages.ts` (`pageBodies`, the fit result that reports `line-over-page`) and its tests; the criterion-1 delivery check asserts through `classifyDelivery` imported read-only, with no edit to context-delivery.ts or its test file. (A,C)

When no allowed cut fits, the reported over-page size is the distance from the page start to the end of the following newline run. Contracting a cut can increase the page count of a build and can turn a build at the page limit into a `context-over-limit` refusal; that is accepted on the same terms as the line-over-page cost. A build whose full text starts with `\n` is out of scope; page 1 keeps starting at the first byte of the build. (A,C)

State relied on: `context-delivery.ts` `joinBodies` assumes one host separator before each body and one page newline after it (unchanged); `inject-context.ts --page` prints `paginate` pages verbatim; `batch-size-fit.ts` and the slot render fit read the `line-over-page` result. Open for the plan: whether the fit refusal for criterion 3 reuses `line-over-page` with the run included in the line length or needs no new reason (B/C/A agree no new reason).

Exclusions: no change to context-delivery.ts, the fingerprint line, PAGE_SIZE/PAGE_COUNT or the slot skills; no tolerant comparison. B's dissent (start frame) stays recorded in the fork.

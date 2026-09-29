# Owner and fix side of the live-replay cabq false positive

## Question
Who owns content-verify reporting URL fragments as cross-site sentence repeats, and where is it fixed?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #8: owner content-batch, locked criterion 3 requires exactly one repair.

## Findings
- `aboutSentences` (`write-satellite-content/scripts/verify-network.ts:710`) splits raw markdown on sentence punctuation, so URL dots produce fragments such as "cabq".
- Two sites citing cabq.gov then share a "sentence", a false positive by construction.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Sentences come from prose only, with links reduced to their text and URLs removed before splitting. Foreclosed: changing the exactly-one criterion, a live-replay driver workaround.

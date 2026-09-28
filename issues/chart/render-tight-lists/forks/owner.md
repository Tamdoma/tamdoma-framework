# Owner of the live-replay tight-list renderer blocker

## Question
Who owns the unclosed `<p>` in tight lists that live-replay hit at the network-build audit?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #4: "Owner: satellite-build (one-line fix: return `''` when `tokens[idx].hidden`). Out of live-replay scope."

## Findings
- `render-page.ts:81` custom `paragraph_open` ignores `tokens[idx].hidden`. The other custom open rules at lines 83-88 need the same audit.
- Recorded-dist measurement is clean (20 records, 0 unresolved), so only live list content triggers it. No fixture covers a tight list.
- satellite-build is merged.

## Taken
Operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: the satellite-render side owns the fix as a new leaf. Foreclosed: loosening the audit, changing writer output, reopening satellite-build.

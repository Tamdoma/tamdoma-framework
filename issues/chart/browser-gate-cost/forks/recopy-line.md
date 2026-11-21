# Re-copy line for stale motion observers (signpost 6a)

## Question

Q3 How does a site with a stale `src/scripts/motion-observer.js` learn to re-copy after #776?

### Carries

Signpost 6a ("a kit-file change's finding line names the re-copy"); lock #776 Not in scope (older sites fail until re-copied); lock #793 ("Exit codes and finding lines are unchanged").

## Findings

- No conflict with #793, whose sentence describes reuse (D F10, B).
- `verify-motion-coverage.js` `verifyProject` checks the contract only, so a stale copy passes it (B,D).
- Precedent: `SITEMAP_FINALIZER_STALE` in `scripts/lib/architecture/sitemap-finalizer-check.js` compares a site file with its kit source (D).
- B's hint keyed on a motion-armed element prints on a site whose copy already equals the kit (D rebuttal X3).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 3a. Every finding line stays as is; when a run reports at least one `FIRST_PAINT_HIDDEN` and `<project>/src/scripts/motion-observer.js` exists and differs in bytes from `kit/pattern-motion-observer.js`, `verify-first-paint.js` prints one extra line naming the re-copy and `libraries/motion-mount-guide.md`; `post-build-gate.md` gains the remedy row. No new failing condition. Reason: the line is true every time it prints (a byte compare has one right answer). Rejected 3b (B): guesses the cause and edits the finding detail. Rejected a byte-parity failure in motion-coverage (new gate condition, forced migration, 4a and 6a). Standing dissent: B prefers 3b.

Correction 2026-11-20 (slots/final-check-B.md F7): a byte difference proves drift, not cause, and a site may carry intended local changes. The extra line states that `src/scripts/motion-observer.js` differs from `kit/pattern-motion-observer.js` and says to re-copy it when the site copy is an unmodified older kit copy, per `libraries/motion-mount-guide.md`; it never says the difference caused the hidden finding.

# Handoff review: dist-checker-truth

Registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework), origin/main at 0e9fd10216 (charted at 2321ad03bc; no owned file differs, `git diff --stat` 2026-11-21). Destination checked 2026-11-21T00:35:40Z with `akrogon pull` (56 open issues); the only matching seeds are #755, #756, #764, the handed work. Leaf review: slots/leaf-review-B.md and slots/leaf-review-D.md, all corrections applied with slot tags; no pick reopened.

## Tree

```text
issues/open/
  leak-literal-markers/            #755
    ISSUE.md
    bracket-asterisk-markers/
  consent-reject-pin/              #756
    ISSUE.md
    reject-literal-removal/
  kit-image-notes/                 #764
    ISSUE.md
    image-notes-astro-comment/
    leak-raw-comment-skip/
```

No blocked-by. Each GitHub report has one completion owner (its issue).

## Scope

- bracket-asterisk-markers: `(*)`, `[*]`, `(**)` are literal to the leak walker; real leaks still report by rule name.
- reject-literal-removal: the source-literal reject pin and its false stderr line are deleted; browser reject cases stay; the 2026-11-18 lesson retires.
- image-notes-astro-comment: kit notes become `{/* */}`; `test:remote-image` proves #764's Done when with the real gate CLI.
- leak-raw-comment-skip: real comments and excluded elements are skipped whole by HTML boundaries, with line breaks kept.

## Choices

- forks/contracts.md: A's picks 1a 2a 3a 4a 5a 6a and the 2026-11-21 correction. Standing dissent: B prefers flanking for trailing footnotes (1b) and a stale-copy hint (4b).
- Seed-decision forks: none (no seed carries a counting `## Operator decision` section). #764's lead-agent decision is kept under signpost 3a.
- Grants: none on any leaf. No paid model launch, no live or outside call.
- Needs rows: none consumed.

## Seats

No slots block. Effective seats come from machine config: a pi devin/swe-2-max high, b codex gpt-6.2-sol high. No model-sensitive work named, so the seat question is not asked.

## Route

Direct not offered: the door runs under autopilot. Route: lifecycle.

## Usage (chart-usage.ts, outcome done)

chart dist-checker-truth - operator wait 28.7 min, operator turns 1; A=51272, B=21034, D=122586 output

## Live runs

- bracket-asterisk-markers, reject-literal-removal, image-notes-astro-comment, leak-raw-comment-skip: no done-criterion needs a live run. `test:consent-ad-signals` and the emdash test run a local browser on local pages; `test:remote-image` runs a local Astro build behind its recording proxy, live step off.

## Pre-existing key parts

- bracket-asterisk-markers: the gate self-tests' current verdicts (proofs `test:sb-markdown-leak`, `test:sb-pitch-markdown-leak`). Nothing cut.
- reject-literal-removal: the browser reject cases and adsoff-pass (proof `test:consent-ad-signals`), the stub flow (`test:script-execution-gate`), the emdash banner (`simple-banner.test.ts`). Nothing cut.
- image-notes-astro-comment: the kit build (`test:remote-image`), the CLI accepting a build wired to the kit build-origin integration (slot D temp build, slots/final-check-D.md). Nothing cut.
- leak-raw-comment-skip: gate self-test verdicts (as above). Nothing cut.

## Answer

A's answer under autopilot, 2026-11-21: approve this tree and these contracts, as corrected by the leaf review, for lifecycle handoff.

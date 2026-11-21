# Brief: review-pin-test

## What

The write-review-copy pin is re-chosen by the operator's Q2-2a planted-error test on the new review process: a planted packet per lane (website, landing, pitch, satellite) with an unsupported claim, a source-context error, a within-page repeated passage and an approved-text conflict beside clean passages, reviewed at claude-opus-5-5 medium, claude-opus-5-5 high, claude-sonnet-5-5 medium and claude-sonnet-5-5 high (`capture-review.ts --case pin-test`, with a Sonnet high row added). The pin becomes the cheapest that catches the planted defects without damaging clean or approved text, with actual tokens and wall time recorded in the leaf's pin record. The packet is discarded. If the pick is not Opus medium: SKILL.md frontmatter moves and the oracle row moves to basis `paired_check` with the pin record. Every recording holding a write-review-copy session, with each consumer of its output, is re-recorded at the new pin (review lanes, verify/website, the website/rewrite chain, local/recording; the plan lists any other).

## Why

The consumer's live run reviewed on Sonnet high for about $16 against about $33 at Opus prices, but on pages Opus had already cleaned and on one lane (Tamdoma/tamdoma-framework#729). The operator's rule for this pin is the planted-error test (writer-model Q2-2a).

Blocked-by repeats-move-to-verify (the test runs on the process it lands) and recorded-pin-tests (recordings stay valid at their own pin when the live pin moves).

## Done-criteria

1. The leaf's pin record lists each candidate's result per lane (planted defects caught, clean and approved text damaged or not), tokens and wall time, and names the chosen pin and why. Function checks on the record; the reviewing seat reads the choice.
2. The live write-review-copy pin equals the recorded choice and `bun run contracts:verify` passes; when the choice is not Opus medium, the oracle row's basis is `paired_check` naming the pin record.
3. When the pin moves, every recording holding a write-review-copy session and each consumer of its output is recorded at the new pin, and the replayed spine's existing checks pass on them.

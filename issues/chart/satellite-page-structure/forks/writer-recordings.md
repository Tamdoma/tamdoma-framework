# Writer recordings

## Question

Q1. The page-structure-rules picks change writer templates (home, about, contact, article and others lose section ids and H1 asks) and add an assembly body-h1 finding. The client-voice spine (`.claude/hooks/tests/client-voice-spine.test.ts`, run by `hooks:selftest` inside `framework:verify:core`) replays a real `write-satellite-batch` recording (`.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`, claude-sonnet-5-5 high, recorded 2026-10-08 by `.claude/workflow/scripts/record-satellite-write-stage.ts`, bodies start with `# `) through the real `assemble-page.ts`, and a satellite review lane (`review/satellite/`, recorded 2026-10-09 by `scripts/capture-review.ts --case record`) built on that stage-4 output. Standing design: a changed model-facing input (templates) requires a fresh, smallest real interaction that re-records; recordings are never hand-patched. How does the work keep the spine honest? Options seen so far: (a) the leaf that changes the templates re-records the satellite-write stage and the dependent satellite review lane with the existing capture commands on its head, under one operator grant covering those paid launches, and commits the recordings; (b) a different split or scope that avoids changing those templates (state what it would give up); (c) other.

Q2. What charting proof establishes the paid launch before handoff (the Take operation-proof rule: one real call with the identity the leaf will use), and what are the grant's bounds (sessions, models, repeat and recovery bounds, cost visibility, stop line)?

### Carries

- [page-structure-rules](page-structure-rules.md) Taken: 1a 2a 3a 4a (A's pick under autopilot).
- Prior grant on the recording: "2026-10-07 operator grant, client-voice-writing" (recording meta.json); review lane meta records `total_cost_usd` 0.67 for its review session.
- Autopilot: grant approval is operator-only; a chart needing it waits while the door moves on.

## Findings

Blind notes [B](../slots/writer-recordings-B.md), [C](../slots/writer-recordings-C.md); [merge](../slots/writer-recordings-merged.md); rebuttals [B](../slots/writer-recordings-rebuttal-B.md), [C](../slots/writer-recordings-rebuttal-C.md).

- F1. The template change and the assembly body-h1 finding make the replayed writer bodies fail stage 4 and the review lane built on them (A,B,C). Renderer-only and rank-only changes touch no recorded model input for the four Summit units (B,C).
- F2. Capture commands exist: `bun .claude/workflow/scripts/record-satellite-write-stage.ts` and `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes satellite`. Both archive a clean committed HEAD (B,C).
- F3. Order inside the leaf: commit final model-facing inputs, capture writer, re-author `review-plants.ts` against the new article (six defect meanings and the contact control kept), commit, capture review, run the spine, commit (B,C). A change to a model-facing input after a capture needs a new capture; a deterministic consumer change reruns the consumers on the kept recording (B rebuttal, accepted).
- F4. The recorder hardcodes `GRANT = '2026-10-07 operator grant, client-voice-writing'` (`record-satellite-write-stage.ts:63`) and keeps no cost (B,C). `capture-review.ts` copies a failed lane into the fixture, so check `result.json` and git-restore before a retry (C).
- F5. The old article unit got `page-kind-blog_post` injected, not `page-kind-article` (B). The new capture shows the injected page-kind subroutines match its units.
- F6. Free local checks, run by A 2026-10-21 at `042d4644d`: spine baseline 181 pass, 0 fail; writer pin `claude-sonnet-5-5/high` (`record-satellite-write-stage.ts:62`); review child first pin `claude-opus-5-5/medium` (`capture-review.ts:116`); allowed models sonnet-5-5 and opus-5-5 (`capture-shared.ts:52`).
- F7. The unit-outcome satellite-update recording replays without assembly or templates: no recapture (B,C).

## Taken

A's pick under autopilot, 2026-10-21: 1a 2a.

- Q1 (a). The writer-headings leaf owns the template change, the assembly body-h1 finding and both recaptures, in the F3 order, with the recorder's `GRANT` set to the new grant and the injected-template match from F5 checked. The renderer and ranked-list leaves carry no recapture. Rejected (b): it keeps the H1 asks and the planning ids that caused #343. Rejected (c): hand-patching fabricates model output (standing design).
- Q2. Proof before handoff: two one-line `claude -p --output-format json --model <pin> --effort <effort>` calls, `claude-sonnet-5-5/high` and `claude-opus-5-5/medium`, in a scratch dir with `ANTHROPIC_API_KEY` unset, recording CLI version, session id, `total_cost_usd` and scratch absence. It proves login and model access only, not slot dispatch or child tier; the capture's own tier checks prove those. Rejected B's charting captures: they would run on pre-change inputs and need repeating.
- Grant bounds: the operator's Claude Code login on this host, no API key; models only those two pins; operations the two proof calls plus the two capture commands with their child launches and cleanup; at most 2 attempts per capture (one recovery, absorbing session variance per C); ceiling 6 top-level sessions; a narrow recorder change keeps the writer session's `total_cost_usd` in the recording meta (B rebuttal, accepted: attempt counts bound launches, not dollars); the operator may add a dollar ceiling at approval; stop on attempts used up, pin or tier mismatch, no honest plant passage, any wish to hand-patch or weaken a spine assertion, or cleanup residue; lifetime ends when the leaf merges.
- Standing dissent: B wanted zero automatic repeats; C wanted 3 attempts per capture. 2 is the smallest bound that absorbs one variance failure without a new grant round.

## Proofs

Run by A 2026-10-21T20:56Z under the approved grant (operator 2026-10-21T20:41:06Z, wA:pMT, "1 granted, 2 granted, you should be able to access those variables through bun, not directly, 3 granted | go"), Claude Code 2.1.306, the operator's Claude Code login on this host, `ANTHROPIC_API_KEY` unset, cwd a scratch dir.

- P1. `env -u ANTHROPIC_API_KEY claude -p --output-format json --model claude-sonnet-5-5 --effort high "Reply with the single word ok."`: exit 0, `is_error` false, result `ok`, session `deedc0b5-4ff4-4258-89dd-a3cd5925221d`, modelUsage `claude-sonnet-5-5` only, `total_cost_usd` 0.0657.
- P2. Same with `--model claude-opus-5-5 --effort medium`: exit 0, `is_error` false, result `ok`, session `1ca12030-6c10-4d56-a9da-40b897541569`, modelUsage `claude-opus-5-5` only, `total_cost_usd` 0.1238.
- Cleanup: scratch dir removed, absence read back. No remote resource created.
- Limits: proves login and access to both pins with the leaf's identity; does not prove slot dispatch, child tier, the capture scripts or their cost. The captures' own tier checks prove those.

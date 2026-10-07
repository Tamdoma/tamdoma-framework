# Writer model: merged view (A merge of A view, writer-model-B.md, writer-model-C.md), 2026-10-07

A view built from: skill frontmatter pins (all six writers claude-sonnet-5-5/high), skill-effort-pins.test.ts:9-25, issues/closed/sonnet-writing (operator call 2026-09-29), Anthropic models overview (Opus 5.5 $4/$20 per MTok, Sonnet 5.5 $2/$10, read 2026-10-07, platform.claude.com/docs/en/about-claude/models/overview) and effort docs (platform.claude.com/docs/en/build-with-claude/effort).

## Agreed
1. Writers keep claude-sonnet-5-5/high in all six skills (write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch). Rule removal shrinks the task, it does not argue for a stronger model. The #187/#189 failures trace to inputs and rules, not the writer model (B F1, C F1, C F3). A drops its lean toward Opus medium writers: Opus costs twice Sonnet per token with no evidence the writer model is the fault.
2. No prep/batch split. Pins are per skill, so a split means a new skill for one prep run (B F8, C F1).
3. The reviewer is one direct skill, not a batch worker, so no slot group changes for any reviewer pin (B F6, C F4). Plumbing: frontmatter pin, a contracts-verify oracle row with a new basis (operator-2026-10-07, checks Q3) rather than reusing 2026-09-29 (B F10, C F4), pin-test counts aligned once for research and review skills together, minus deleted content-quality (B F5, C F4). Prove the real model and effort from runtime receipts (B F10).
4. Writer Opus medium would reuse slots 1-5, writer Sonnet medium would need a new slot group (B F7, F9, C F6-F7). Both foreclosed by item 1.
5. The reviewer's cost is mostly input (every page plus voice, approved copy, research, facts). Effort mainly changes thinking and output (C F2, B F17).
6. One review pass. No escalation loop, no style bans, no edits to approved copy whatever the model (B F17, C F12).

## Differences for the operator
- Q1 reviewer pin:
  - 1a claude-opus-5-5/medium. Opus 5.5's default and the pin of test-verify and the nine Opus batch workers. A different model family from the writer catches what the writer's family misses. Medium vs high changes little because cost is input-bound (C F2, A).
  - 1b claude-opus-5-5/high, provisional, with Sonnet medium as a cost comparator (B F2, F4).
  - Operator named Opus high or Sonnet medium. Sonnet medium reviewing Sonnet high re-reads with the same blind spots (C F2).
- Q2 how the pick is checked:
  - 2a Use the rewrite run that happens anyway. The review log already records each edit with passage, source and reason. Count edits per page by kind (sense, record, voice, brief miss). Near zero means the writer pin is fine. Many sense edits means raise writer effort, not model. No extra run (C F8, A).
  - 2b A small frozen test packet (two website pages and one each of landing, pitch, satellite) with planted errors and clean passages. Opus high and Sonnet medium each review identical copies. The operator judges blind. Writer compared only if it still fails (B F11-F13).

## Pitfalls carried
- Reviewer input grows with site size. A large site is reviewed in page batches inside one skill run, never subagents (C F11).
- Pin-test counts are hardcoded (skill-effort-pins.test.ts:141,146) and break on every skill change (C F10).
- Count reviewer damage as cost, not only its fixes (B F17).

## Rebuttals applied
- Agreed 2: B's line is narrower. Website prep and batch could split by repinning write-content and write-batch separately. Landing and pitch cannot split inside one skill. B still rejects a split without evidence prep is the problem (B R1).
- Agreed 5: B removed. "Cost is mostly input" and "medium vs high changes little" are unmeasured (B R2). C adds: re-read pages hit the prompt cache at 5% of input price on Opus 5.5 vs 10% on Sonnet, so the Opus premium on re-reads is smaller than 2x (C R3, models overview read 2026-10-07).
- Agreed 6: C's tag covers only "reviewer family differs from writer family" (C F12). Approved-copy and style-ban lines are B F17 and checks Q3-3a (C R4).
- Q1: B: different-family review is a hypothesis, not proof (B R4). C holds Opus medium as the starting pin and lets a test decide high vs medium (C R2).
- Q2: C moved. A planted-error packet is the only ground truth for the reviewer, so run it once as a one-off judged by the operator, not kept as a repo test, then read the rewrite run's review log for the writer (C R1). B: edit counts alone cannot judge either pin (B R3). Now (B,C) on running the packet.
- New: the research skill (voice-voc) has no pin yet. Pin-test arithmetic is stated once in the leaf brief after both pins are set (C R5).

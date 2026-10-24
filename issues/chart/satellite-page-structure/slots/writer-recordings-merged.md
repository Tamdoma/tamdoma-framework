# Merged notes: writer-recordings

2026-10-21. Blind notes: [B](writer-recordings-B.md), [C](writer-recordings-C.md).

## Q1 keep the spine honest

- (a) the leaf that changes writer templates and adds the assembly body-h1 finding re-records satellite-write and the satellite review lane on its final committed head under one operator grant, and commits them (A,B,C). Commands: `bun .claude/workflow/scripts/record-satellite-write-stage.ts`, `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes satellite` (B,C). The renderer leaf and the ranked-list leaf need no recapture (B,C); the ranked-list leaf must not carry the body-h1 assembly check (C).
- (b) rejected (A,B,C): avoiding recapture means leaving home, about, contact, article templates and the assembly finding unchanged, failing the destination on the kinds in evidence (C).
- (c) hand-patching or synthetic replacement rejected (A,B,C).
- Evidence: standing-design recorded-output rule (A,B,C); spine stage 4 runs real assemble/finalize/verify on recorded bodies, stage 5 builds on stage-4 output (B,C); all recorded bodies start with `# ` (C); satellite-write README Recapture: re-record after any writer prompt surface change, clean committed tree, operator Claude login, once per final commit (C); `content-weaver-contract.test.ts` consumes the same recording (C); recorded run covers home, about, contact, article only (B,C).
- Pitfalls: capture drivers `git archive` a clean HEAD -> commit all inputs first, capture last, post-capture code change is a new attempt (B,C). Hardcoded `GRANT` string in the recorder and README -> update to the new grant before capture (B,C). Review plants are exact finds in the old article -> re-author hand-written plants on the new copy between writer and review capture, keeping their six defect meanings and the contact control; a kind with no honest passage is a stop (B,C). `capture-review.ts` copies a failed lane into the fixture -> check `result.json` pass and run the spine before committing, git-restore before retry (C). `--case record` defaults to all lanes -> `--lanes satellite` (B,C). The old recording's article unit received `page-kind-blog_post` in its injected context, not `page-kind-article` (B) -> the new capture shows injected subroutines match its unit kinds.
- Unit-outcome satellite-update recording: replay never runs assembly or templates; no recapture (B,C).

## Q2 proof and grant

- Proof: C: two one-line `claude -p --output-format json --model <pin> --effort <effort>` calls (sonnet-5-5/high, opus-5-5/medium) in a scratch dir with `ANTHROPIC_API_KEY` and forced subagent env stripped, recording version, session id, `total_cost_usd`, cleanup absence. B: run the real capture routes in a throwaway worktree at charting (four sessions total with the final pair). A: C's shape, the smallest call proving login and model access; limits state it does not prove slot dispatch or child tier.
- Grant: operator's Claude Code login on this host; only those two pins; the two proof calls plus the two capture commands with their child launches (A,B,C). Repeats: B zero automatic repeats; C up to 3 attempts per capture; A proposes 1 planned + 1 recovery per capture. Cost: review meta records cost (recorded 0.67 USD per review attempt); writer recording records none (B,C); B adds a narrow recorder change to keep writer cost; A declines (bound by attempts, proof calls show live cost). Stop line: attempts exhausted, pin drift, missing honest plant passage, any wish to hand-patch or weaken a spine assertion (B,C). Transcripts under `~/.claude/projects` stay local (C).
- Who runs captures: the leaf seat runs the commands through its shell; the identity is the operator's Claude login the `claude` CLI uses on this host (C asked; A answers).

## Where slots differ

- Charting proof size (B full captures vs C one-line calls).
- Repeat bound (B 0, C 3, A 1).
- Writer cost recording change (B yes, A no).

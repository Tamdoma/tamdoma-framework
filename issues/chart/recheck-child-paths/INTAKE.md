# Intake: recheck-child-paths

## Scope

Pending map by fresh A. The shared opening map (`issues/chart/satellite-slugs/slots/map-merged.md`) found no fork for #394 (B: derive the sibling path from the worker transcript, no directory search fallback), and A's split pick makes it one lifecycle leaf in framework.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#394

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#394

# recheck-completion pruned-child replay (#378 fix) reports every child "transcript missing or unreadable" because it derives child paths from the worker transcript, doubling <session>/subagents

Source: Tamdoma/tamdoma-framework#394
URL: https://github.com/Tamdoma/tamdoma-framework/issues/394

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After updating to release 063376a0f4b71a27e5ec33648416397ef512886e (which delivers #378 as "pruned-child-replay"), `bun .claude/hooks/scripts/recheck-completion.ts --step content-review` still refuses. Every pruned child of worker `aacdfe91ed949830e` is now reported as:

```
recheck-completion: unresolved: child a3b02dd010c6d6c9b transcript missing or unreadable: /home/rudi/.claude/projects/-home-rudi-Work-Erica-Dr-V-Wellness/aa7efdbf-9d6e-4531-9293-c83b0893c9c5/subagents/aa7efdbf-9d6e-4531-9293-c83b0893c9c5/subagents/agent-a3b02dd010c6d6c9b.jsonl; child a60f54c3300844ae4 transcript missing or unreadable: ...
```

(same for all 8 pruned children: a3b02dd010c6d6c9b, a60f54c3300844ae4, ade49d78f69343285, a39747cae8597c77e, a8e5022c7b582ec61, aff12f256f4b879cf, ad830d1a276e31bec, a37ca20365a680ab2)

The probed path repeats `<session_id>/subagents`. The child transcripts exist at the non-doubled path, e.g. `/home/rudi/.claude/projects/-home-rudi-Work-Erica-Dr-V-Wellness/aa7efdbf-9d6e-4531-9293-c83b0893c9c5/subagents/agent-a3b02dd010c6d6c9b.jsonl`, next to the worker's own `agent-aacdfe91ed949830e.jsonl`.

## Location

`.claude/hooks/scripts/recheck-completion.ts` (`proveAbsentChildTerminal`, `workerTranscript`), `.claude/hooks/infrastructure/hook-state-tracking.ts` (`deriveAgentTranscriptPath`). Network dr-v-wellness-2026-q4, step content-review. Linux.

## Reproduction

1. Have a worker whose latest stop is suspended and whose launched children were pruned from `agent_lifecycle` (the #378 case).
2. Update to 063376a0f.
3. Run `bun .claude/hooks/scripts/recheck-completion.ts --step content-review`.

Seen on every run.

## Expected behavior

The replay reads each pruned child's transcript at `<session>/subagents/agent-<child>.jsonl` and judges it, as #378 describes.

## Urgency

Content-review cannot close. The #378 recovery path cannot succeed for any subagent worker. No legitimate workaround (hand-editing `.hook-state.json` would forge lifecycle evidence).

## Suspected cause

`recheck-completion.ts:318` sets `parentTranscript = workerTranscript(state, dispatch).transcriptPath`, which returns `suspended_stop.agent_transcript_path` (line 218-219), i.e. the worker's own transcript `.../<session>/subagents/agent-<worker>.jsonl`. `proveAbsentChildTerminal` (line 243-244) passes it to `deriveAgentTranscriptPath` (`hook-state-tracking.ts:59-61`), which expects the main session transcript and returns `join(dirname(path), sessionId, 'subagents', 'agent-<id>.jsonl')`. Applied to a worker transcript, `dirname` is already `.../<session>/subagents`, so the session and `subagents` segments are added twice. Children of a subagent worker are siblings of the worker transcript.

Whose view: agent.

Files read: `.claude/hooks/scripts/recheck-completion.ts:210-330`, `.claude/hooks/infrastructure/hook-state-tracking.ts:56-62` (vendored consumer copies installed by framework:update at 063376a0f, not the destination source). Directory listing of the session `subagents` folder confirms the child files exist at the sibling path.

Not inspected: the fallback branch of `workerTranscript` (`latestEvidenceRecord(...).transcript_path`, line 222-223) and which path kind it holds; tests for pruned-child replay. Would disprove: a test where `parentTranscript` is the main session transcript and the replay passes.

Related reports: Tamdoma/tamdoma-framework#378 (closed, introduced this replay), #361 (closed, forward-only pruning fix). Searched Tamdoma/tamdoma-framework, state all: `--author @me created:>=2026-10-24` limit 20 (#390-#393, unrelated mechanisms), "deriveAgentTranscriptPath" limit 5 (none), "proveAbsentChildTerminal" limit 5 (none), "transcript missing or unreadable" limit 5 (none).

## Agent findings

- Opening map for all six seeds: `issues/chart/satellite-slugs/slots/map-A.md`, `map-B.md`, `map-merged.md`, rebuttal `map-rebuttal-B.md`.

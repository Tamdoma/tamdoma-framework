# Plan: host-reminder-delivery

Debate: off (`debate: "no"`); synthesized directly from brief and design.

## Scope

`checkContextDelivery` in `.claude/hooks/infrastructure/context-delivery.ts` treats a
sidechain user entry whose whole text is exactly one `<system-reminder>…</system-reminder>`
block as host noise: it neither counts as a prompt candidate nor participates in
first-entry ordering. Every other refusal (two real prompts, malformed lines, corrupt
fingerprints, missing pages) stays. `isMeta` alone never disqualifies; a reminder plus
any other text, or more than one block, stays a candidate. Criterion 6 proves the fix
at the SubagentStop completion boundary: a checkpoint-phase forked dispatch whose
transcript holds the reminder arms its checkpoint gate with no delivery failure evidence.

## Decisions

- D1: Recognized host reminder = `promptText(entry)` non-null whose trimmed text starts
  with `<system-reminder>`, ends with `</system-reminder>`, and contains exactly one
  closing tag. `isMeta` is never consulted (brief: real prompt is `isMeta` too);
  wording is never matched (foreclosed in design).
- D2: One predicate `isHostReminder(entry): boolean` next to `promptText` in
  `context-delivery.ts`. In `firstPrompt`'s loop it is checked after the
  type/isSidechain/agentId/tool_result filters and before `firstIdentityLine` is set,
  so the reminder is invisible to both candidate counting and first-entry ordering in
  a single branch. `isPromptCandidate` is unchanged for all other entries.
- D3: Criteria 1–5 are classifier tests appended to the existing
  `.claude/hooks/tests/context-delivery.test.ts`. The prompt comes verbatim from the
  first line of committed recording
  `fixtures/context-delivery/recordings/batch-slot/transcript.jsonl` (expected_verdict
  `ok`, `isMeta: true`, real host shape); the reminder is the recorded entry loaded
  from the new fixture, with only `agentId`/`sessionId` rebound to the recorded
  prompt's so the walk sees one agent. These are hand-written edge inputs carrying a
  recorded host shape, not recordings under the replay spine (design).
- D4: The recorded reminder entry is committed once at
  `.claude/hooks/tests/fixtures/context-delivery/host-reminder-entry.jsonl`, copied
  byte-identical from the handoff source
  `issues/chart/phase-lifecycle/slots/host-reminder-entry.jsonl`, provenance copied to
  `host-reminder-entry.md` beside it. Tests read only the committed fixture; nothing
  under `issues/` is read at test time or edited.
- D5: Criterion 6 is one test appended to the existing
  `.claude/hooks/tests/subagent-stop-completion.test.ts`, driving the real
  `subagentstop-skill.ts` hook end to end: pretool opens a blueprint-mode handoff whose
  phase is `checkpoint: true`, forked receipt binds the agent, fork transcript is
  `forkPromptEntry` + recorded reminder entry + assistant `end_turn` (existing
  `writeVerifiedForkTranscript` shape, reminder inserted before the assistant entry),
  SubagentStop completes it. Assert `checkpoint_gate` armed for the phase, dispatch
  `failure_evidence` does not match `/^context-delivery/`. Blueprint fixtures needed
  (existing pattern, none reused verbatim):
  `TEMP_ROOT/.claude/workspaces/global/manifest.yaml` (`name: global`, `scope:
  global`, `default_planning_root: .spec/workspaces/global/`, `default_artifact_root`
  non-empty per `validatePlacement`),
  `TEMP_ROOT/.claude/workspaces/global/blueprints/test-checkpoint-bp.md` (frontmatter
  `workspace_package: global`, `workspace_scope: global`, `artifact_root:
  host-reminder-test/`, two phases; `phase-a checkpoint: true`, `skill: test-stop-worker`),
  and spec-root `orchestrator/state.md` (`mode: blueprint`, `blueprint:
  test-checkpoint-bp`, `phase: phase-a`, `current_phase_index: 0`, `phase_entered_at:
  1000` so pretool's `opened_at` is strictly after, `blueprint_bindings: {}`,
  `selected_extension_ids: []`).
- D6: Criterion 6's delivery check fires only for `effortEvidence.kind === 'fork'`
  handoff-skill dispatches (`skill-completion.ts:179-191`), which is exactly the
  runSubagentStop path used; no new machinery. `buildForkEvidence` ignores the user
  reminder entry, so `waitForForkComplete` does not stall.
- D7: Verdict strings unchanged; no change to `isPromptCandidate` semantics for any
  other entry shape, to fingerprint rules, the recordings replay spine, the
  context-acceptance runner, or completion ownership (`skill-fork-lifecycle`:
  SubagentStop stays the completer).

## Read-first paths

- `issues/open/phase-lifecycle/fork-context-reminder/host-reminder-delivery/brief.md`,
  `design.md`
- `.claude/hooks/infrastructure/context-delivery.ts` (`isPromptCandidate` :75-82,
  `firstPrompt` :87-122)
- `.claude/hooks/posttool/skill-completion.ts` (delivery check call site :179-191)
- `.claude/hooks/posttool/subagentstop-skill.ts` (fork evidence input :85-91)
- `.claude/hooks/tests/context-delivery.test.ts` (transcript/verdict helpers)
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (hook-spawn helpers,
  `writeVerifiedForkTranscript`, dispatch/gate assertions)
- `.claude/hooks/tests/harness/paged-prompt.ts` (`forkPromptEntry`)
- `.claude/hooks/tests/deliverable-notice.test.ts` (blueprint state/gate pattern)
- `.claude/hooks/infrastructure/effort-evidence.ts` (`buildForkEvidence`,
  `waitForForkComplete`)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (`validatePlacement`)
- `issues/chart/phase-lifecycle/slots/host-reminder-entry.{jsonl,md}` (copy source only)

## Interfaces used (all exist)

`checkContextDelivery({ transcriptPath, agentId })`, `paginate`/`forkPromptEntry`,
`runSubagentStop`/`runPretool`/`runPosttoolReceipt` test spawns,
`readHookState().checkpoint_gate` and `skill_dispatches[windowKey].failure_evidence`.

## Checklist (file / criterion → wave)

| Unit | Owned paths | Criteria | Wave |
|---|---|---|---|
| U1 fixture+classifier tests | `.claude/hooks/tests/fixtures/context-delivery/host-reminder-entry.{jsonl,md}`, `.claude/hooks/tests/context-delivery.test.ts` (append) | 1,2,3,4,5 | W1 |
| U2 completion-boundary test | `.claude/hooks/tests/subagent-stop-completion.test.ts` (append) | 6 | W2 (needs U1's fixture) |
| U3 classifier change | `.claude/hooks/infrastructure/context-delivery.ts` | turns U1/U2 red→green | W3 (needs U1+U2 tests landed) |

All test work for criteria 1–6 is written and committed in this plan.synthesis pass
before product code, per pass contract; the wave table names ownership for check.fix
or review phases.

## Criterion → proof map

| # | Proof (runner: `bun test` in worktree root) | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/context-delivery.test.ts -t "host reminder after"` — reminder after recorded prompt ⇒ same verdict as without (`ok`); base gives `prompt-ambiguous` | candidate-count regression | seconds | context-delivery.ts or fixture changes |
| 2 | same file `-t "host reminder before"` — reminder before recorded prompt ⇒ `ok` | first-entry ordering regression | seconds | same |
| 3 | same file `-t "two real prompts"` — two real prompts (+reminder between) ⇒ `prompt-ambiguous` | over-skipping | seconds | same |
| 4 | same file `-t "reminder plus text"` and `-t "two reminder blocks"` ⇒ `prompt-ambiguous` | over-broad predicate | seconds | same |
| 5 | same file `-t "corrupt fingerprints"` / `-t "missing pages"` with reminder ⇒ same refusal as without | refusal shadowing | seconds | same |
| 6 | `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "checkpoint"` — blueprint checkpoint forked completion with reminder arms `checkpoint_gate`, no `context-delivery` evidence | completion-boundary regression | seconds | completion/delivery changes |

Blocking check per design: `selftest`
(`akrogon run-check --name selftest -- … bun run hooks:selftest`), which runs the whole
`.claude/hooks/tests` suite including both files. `test_changed` covers the same files
incrementally.

Docs touched: `.claude/hooks/tests/context-delivery.test.ts` header comment (one line),
`fixtures/context-delivery/host-reminder-entry.md` (new provenance doc). No agent or
human doc claims describe candidate counting; `.claude/hooks/AREA.md:16` and
`residue-triage.md:27` stay accurate.

## New tests written this pass

Appended to `context-delivery.test.ts` (one test per criterion, fixture-based):

```ts
const RECORDED_PROMPT_PATH = path.join(
  import.meta.dir, 'fixtures', 'context-delivery', 'recordings', 'batch-slot', 'transcript.jsonl');
const HOST_REMINDER_PATH = path.join(
  import.meta.dir, 'fixtures', 'context-delivery', 'host-reminder-entry.jsonl');

function recordedPrompt(): { entry: Record<string, unknown>; agentId: string } {
  const first = fs.readFileSync(RECORDED_PROMPT_PATH, 'utf8').split('\n')[0];
  const entry = JSON.parse(first) as Record<string, unknown>;
  return { entry, agentId: entry.agentId as string };
}

function hostReminderEntry(agentId: string): Record<string, unknown> {
  const entry = JSON.parse(fs.readFileSync(HOST_REMINDER_PATH, 'utf8').trim()) as Record<string, unknown>;
  entry.agentId = agentId; // only identity rebound; text byte-identical to the recording
  return entry;
}
```

- C1: `[recordedPrompt, hostReminderEntry(agentId), assistantEntry(agentId)]` with
  `agentId = recordedPrompt's` → equals verdict of same transcript minus reminder (`ok`).
- C2: `[hostReminderEntry, recordedPrompt, assistantEntry]` → `ok`.
- C3: `[recordedPrompt, hostReminderEntry, promptEntry('real second prompt', agentId), assistantEntry]`
  → `prompt-ambiguous`; also without the reminder.
- C4: `[{...hostReminderEntry, content: reminder + '\nMore text'}, recordedPrompt, assistantEntry]`
  and a two-block variant → `prompt-ambiguous`.
- C5: prompt = recorded prompt with one fingerprint-line sha flipped (or one page line
  dropped); `[prompt, hostReminderEntry, assistantEntry]` → same refusal as without
  (`pages-differ`/`incomplete`), asserted via comparing the two evidence strings.

Appended to `subagent-stop-completion.test.ts` (C6), existing helpers:

- write global manifest + `test-checkpoint-bp.md` + spec `orchestrator/state.md`
  (`phase_entered_at: 1000`); `writeLiveHandoff`-style blueprint handoff for
  `phase-a`; `runPretool` → `runPosttoolReceipt` (forked, `agentId: 'a1'`) →
  `writeVerifiedForkTranscript`-style file as
  `[forkPromptEntry('a1', sessionId), reminderEntry rebound to a1+sessionId,
  assistant end_turn]` → `runSubagentStop({ session_id, agent_id: 'a1',
  last_assistant_message: 'DONE', agent_transcript_path })` → expect
  `checkpoint_gate.phase === 'phase-a'`, `status === 'awaiting_user'`, dispatch
  `failure_evidence` not matching `/^context-delivery/`.

Intended-red on base: C1, C2, C5, C6 (`prompt-ambiguous` today). C3, C4 are
guard-green on base.

Observed red this pass (2026-10-12): `bun test context-delivery.test.ts` fails
exactly the C1, C2 and both C5 tests with `context-delivery prompt-ambiguous
(more than one candidate prompt)`; `subagent-stop-completion.test.ts
-t delivery-checkpoint` fails at `checkpoint_gate` undefined (delivery refused
`prompt-ambiguous` before gating). `hooks:selftest` (3696 tests): 3691 pass,
only these 5 new tests fail.

## Product diff (U3, preview)

In `context-delivery.ts` after `hasToolResultBlock`:

```ts
const SYSTEM_REMINDER_CLOSE = '</system-reminder>';
// A sidechain user entry whose whole text is one <system-reminder> block is a
// host-injected notice (#225), not a fork prompt: excluded from candidate
// counting and first-entry ordering. Any other text or a second block keeps it
// a candidate.
function isHostReminder(entry: TranscriptEntry): boolean {
  const text = promptText(entry);
  if (text === null) return false;
  const trimmed = text.trim();
  return trimmed.startsWith('<system-reminder>')
    && trimmed.endsWith(SYSTEM_REMINDER_CLOSE)
    && trimmed.indexOf(SYSTEM_REMINDER_CLOSE) === trimmed.length - SYSTEM_REMINDER_CLOSE.length;
}
```

In `firstPrompt`'s loop, after `if (hasToolResultBlock(entry)) continue;` add
`if (isHostReminder(entry)) continue;` before `firstIdentityLine` is set.

## Verification this pass

1. `bun test ./.claude/hooks/tests/context-delivery.test.ts` → C1/C2/C5 red as
   `prompt-ambiguous`, C3/C4 green, all pre-existing tests green.
2. `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts` → C6 red
   (`checkpoint_gate` absent, `context-delivery prompt-ambiguous` evidence).
3. Commit tests + fixture on the leaf branch (`test(host-reminder-delivery): …`
   with `Test-Change:` trailers for the two extended files).

## Implementation notes

2026-10-12: blueprint-mode handoffs require a non-empty `objective` field
(pretool `handoff-schema-invalid` refusal), discovered while writing the C6
test; the committed test fixture carries it. No locked decision touched.

## Open limitation

None beyond design: no live-run proof (recorded entry already carries the host
shape), and the plan claims nothing about `seo-review` (off route, cause unresolved,
per manual-checkpoint-residual).

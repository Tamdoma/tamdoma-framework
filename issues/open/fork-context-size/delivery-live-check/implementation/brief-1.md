# Brief 1 (U1): context-delivery checker module and unit tests

Leaf `delivery-live-check`, plan decisions D1-D3. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/delivery-live-check-u1` (detached at f9fab1274).

## 1. Goal

Create the transcript checker that decides whether a forked handoff run's delivered context arrived whole, plus its unit-test file. Later units wire it into `skill-completion.ts`; this unit ships only the module and tests. Plan: `delivery-live-check/plan.md` (D1-D3 binding).

## 2. Acceptance criteria

1. `checkContextDelivery` returns `ok` for a prompt holding ten fingerprint lines in order 1..10, all with the same sha256 and length, whose joined page bodies hash-match — including short builds whose trailing pages are fingerprint-only.
2. `persisted` when the prompt contains `<persisted-output>`; `shell-disabled` for `[shell command execution disabled by policy]` or a literal unexpanded ``!`bun … inject-context.ts … --page N`` line; `pages-differ` when collected fingerprints disagree on sha256 or length; `incomplete` for missing pages, wrong order, or a joined-body mismatch under equal fingerprints; `transcript-unreadable` for missing/unparseable file or null path; `prompt-ambiguous` for no usable first prompt, more than one candidate before the first assistant entry, or null agentId.
3. Every failure evidence string starts `context-delivery <reason>` and `persisted` names `bashOutputMaxChars`, `shell-disabled` names `disableSkillShellExecution`; the others carry a parenthetical detail.
4. The function never throws (all internal errors → `check-error`) and never reads more than needed for the first prompt (stop scanning at the first assistant entry).
5. Tests feed transcript files to the real reader — no mocked reader (standing design).

## 3. Read-first list

- `plan.md` D1-D3, Interfaces section (module shape and reason words are binding).
- `.claude/skills/_shared/scripts/context-pages.ts` — `PAGE_COUNT`, `FINGERPRINT_PATTERN`, `paginate`, `fingerprintLine` (import the format, never re-derive it).
- `.claude/hooks/validation/validate-handoff-schema.ts:56-61` — the `require` precedent for importing `_shared/scripts` (outside the hooks tsconfig checked set).
- `.claude/hooks/infrastructure/effort-evidence.ts:119-135` (`readTranscriptEntries`) and :177 (`isOperatorPrompt`) — strict JSONL parsing and prompt-entry precedents.
- `issues/chart/fork-context-size/slots/proof-C.md` — proven first-prompt shape: first line `type: user`, `isSidechain: true`, string `message.content`.
- `issues/chart/fork-context-size/INTAKE.md` — real `<persisted-output>` shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/infrastructure/context-delivery.ts` (new), `.claude/hooks/tests/context-delivery.test.ts` (new). Must land first: none. Consumes: `context-pages.ts` exports only. Shared test resource: none.

Module contract (consumed verbatim by the next unit):

```ts
export const DELIVERY_REASONS = ['shell-disabled', 'persisted', 'pages-differ', 'incomplete', 'transcript-unreadable', 'prompt-ambiguous', 'check-error'] as const;
export type DeliveryReason = (typeof DELIVERY_REASONS)[number];
export type DeliveryVerdict = { status: 'ok' } | { status: 'fail'; evidence: string };
export function checkContextDelivery(input: { transcriptPath: string | null; agentId: string | null }): DeliveryVerdict;
```

Prompt extraction: first transcript entry with `type: 'user'`, `isSidechain: true`, `agentId === input.agentId`, `isMeta !== true`, `isCompactSummary !== true`, no `tool_result` content block, non-empty `message.content` (string or concatenated `text` blocks). Malformed non-empty lines before that entry, zero candidates, or a second candidate before the first `type: 'assistant'` entry → `prompt-ambiguous`. `input.agentId` null → `prompt-ambiguous`. `transcriptPath` null or unreadable file → `transcript-unreadable`.

`classifyDelivery(prompt)` (export for tests): order is (1) `prompt.includes('<persisted-output>')` → `persisted`; (2) disabled-shell replacement or literal unexpanded page line → `shell-disabled`; (3) collect `FINGERPRINT_PATTERN` lines, parse page number, declared length, sha256; all present fingerprints must share one `(sha256, length)` pair else `pages-differ`; (4) count ≠ `PAGE_COUNT`, page numbers not ascending `1..PAGE_COUNT`, an `of` count ≠ `PAGE_COUNT`, or joined-body failure → `incomplete`.

Joined-body rule: fingerprint lines divide the prompt; between consecutive fingerprints, `body_i` is the region minus exactly one leading `\n` (after the previous fingerprint's line end) and minus the `\n` immediately preceding fingerprint `i`; `body_1` is the last `declaredLength − Σ|body_2..10|` characters before fingerprint 1's preceding `\n`. `joined.length !== declaredLength` or `sha256(joined) !== declared` → `incomplete`. Empty bodies (fingerprint-only pages) count normally.

## 5. Do-not, reasons and exceptions

- Do not edit `skill-completion.ts`, `posttool-failure-skill.ts`, `subagentstop-skill.ts`, or any existing test — those belong to later units; the checker must be callable before the wiring exists.
- Do not re-implement or copy the fingerprint format or page constants — import them; a second copy silently diverges from the writer.
- Do not add a rebuild-at-completion path, retries, or a new hook event — locked out by design.
- Do not accept fingerprint-shape lines beyond `FINGERPRINT_PATTERN` (permissive matching misreads corrupt lines as real evidence).
- Return a mismatch with evidence instead of changing the contract above; the exception is a revised brief from A.

These exclusions exist because peer leaves import the same constants and the completion path must not grow behavior the design excluded; the exceptions are named per item.

## 6. Ordered steps

Advisory size: 2 files, under 12 turns.

1. Write `context-delivery.test.ts` first with real `paginate`-built fixtures: build a text, `paginate` it, assemble a prompt as `<prefix>\n` + `pages.join('\n')` + `\n<suffix>`, then write transcript JSONL files (first line the user entry with `isSidechain: true`, `agentId`, `message.content: prompt`; append an assistant entry where a stray-candidate case needs one). Cases: good full-size build; good padded build (fewer than 10 real pages); `persisted`; policy replacement; literal `!` line; missing page; swapped pages; fingerprints with differing hashes; joined-body corruption under equal fingerprints (flip one char in a body region without touching fingerprints); a prompt with zero fingerprint lines; missing file; corrupt JSONL; prompt without matching agentId; two candidate prompts before first assistant. Deliberate-break check: confirm the swapped-pages case only passes when order is verified (assert its evidence names order).
2. Implement `context-delivery.ts` to the contract.
3. Run the changed-test command below.

## 7. Commands

```sh
export AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
bun test ./.claude/hooks/tests/context-delivery.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All acceptance criteria pass; both commands green from the unit worktree; commit on the detached HEAD with message `feat(delivery-live-check): context delivery checker (U1)` (new test file needs no `Test-Change:` trailer). Report back with the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Review A: host-reminder-delivery

Base: `1b8d3a437` (AKROGON_BASE). Reviewed head: `c4d58d025`.
Diff: 5 files, +211 — `context-delivery.ts` (+15), two test files appended,
fixture `.jsonl` + provenance `.md`.

## Verdict: nits

## Evidence reviewed

- `plan.md` D1–D7, checklist, criterion→proof map, implementation note
  (blueprint `objective` field).
- `design.md` binding decisions and exclusions; `brief.md` done-criteria 1–6.
- `implementation/report.md` and `implementation/check-*.log`.
- Live `context-delivery.ts` (`firstPrompt`, `isHostReminder`, `promptText`,
  `isPromptCandidate`, `hasToolResultBlock`); call site
  `skill-completion.ts:179-191`; `subagentstop-skill.ts` fork path.
- No `AREA.md` in the diff; `.claude/hooks/AREA.md:16`'s one-line description
  remains accurate (verdict strings and purpose unchanged). Documented
  behavior check: no doc page describes candidate counting; nothing stale.
- Test-Change trailers in range: `fe6c46fdc` carries one per extended test
  file, naming what was added; new fixture files are adds, no trailer needed.
  `c4d58d025` touches product only.

## Checks against criteria and exclusions

- D1/D2 implemented as planned: single predicate, called after the
  agent/type/tool_result filters and before `firstIdentityLine` is set, so the
  entry is invisible to counting and ordering in one branch. `indexOf(close) ===
  len - close.length` enforces exactly one closing tag (two blocks → candidate,
  criterion 4).
- `isMeta` never consulted; wording never matched; verdict strings unchanged —
  all foreclosed/excluded forms absent. ✓
- No `system-reminder` handling existed elsewhere in `.claude/hooks/`
  (grep), so no DRY violation; `promptText` reused, no duplication.
- Criterion 6's proof drives the real `subagentstop-skill.ts` → `completeDispatch`
  → `processVerifiedSkillCompletion` path with a real global blueprint package
  fixture; gate asserted armed, `failure_evidence` asserted not `context-delivery`.
- Every done-criterion has a named test that would catch its failure (1–5
  classifier, 6 completion boundary); planned tests ran after the last code
  change (`selftest` green on `c4d58d025`, 3696 pass / 0 fail).
- All `checks` commands green on the reviewed head (parity, contracts,
  test, test_changed, selftest, cheap — logs under `implementation/check-*.log`).
- Fixture byte-identical to the handoff source; nothing under `issues/` read
  at test time or on the branch.

## Findings

No Fixes.

## Nits

- N1: `firstPrompt`'s doc comment still says the prompt is usable when it "is
  the first non-tool_result sidechain user entry" without naming the new
  reminder exclusion; the inline skip line carries its own comment. Deferred:
  the evidence contract and every doc surface stay accurate, and the comment is
  structurally true (a reminder is skipped before ever counting as a user
  entry). Would promote if the doc comment is ever read as the walk's spec.
- N2: The reminder predicate's text-block path (host writing the reminder as
  `[{type:'text',text:'<system-reminder>…'}]` blocks rather than a string) is
  code-covered by `promptText` but has no dedicated test; every recorded shape
  (2.1.274 fixture, #225 `99989318`) is a string. Deferred per the design's
  interpretation ("whether `message.content` is a string or text blocks" —
  the predicate handles both; unrecorded shape). Would promote if a real
  transcript shows the block form.
- N3: `isPromptCandidate` alone still returns true for a reminder (the skip
  lives only in `firstPrompt`'s walk). There is no second caller today;
  deferred because exporting/widening the predicate for a hypothetical caller
  is YAGNI, and a future caller reusing it would need its own review.

## Operator actions

None.

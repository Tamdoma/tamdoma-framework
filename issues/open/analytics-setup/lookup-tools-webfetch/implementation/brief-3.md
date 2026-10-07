# Brief 3 — Worker turn shape + subject_identity rendering (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lookup-tools-webfetch-u3`

## 1. Goal

Batch worker turns become one shape (one parallel read stage → the lookup rounds the question needs → one write stage, no verification reread, no fixed lookup cap), and `context-build.ts` renders the `subject_identity` handoff field for workers. Plan decisions D5 (render half), D6. Proves done-criteria 4 (render) and 5.

## 2. Acceptance criteria

- AC1: `dev-assemble-batch/SKILL.md` :55-61 rewritten to: one parallel read stage (all `work.items[].spec_path`/`path` in one message), then lookup rounds — zero or more, only as many as the question needs — using the declared lookup tools (WebSearch/WebFetch; `connectors/context7` remains available), then one write stage with no verification reread. Research ends at sufficient accepted evidence or a reported failure.
- AC2: `dev-assemble-batch/SKILL.md` :84 rewritten: `Turns:` records 2 plus the number of lookup rounds; the lookup-metadata wording is kept for whatever lookup mechanism ran. No "at most one" cap remains anywhere in the file.
- AC3: `.claude/workflow/orchestrator/parallel.md` :82 and :306-308 rewritten to the same shape: read stage → needed lookup rounds → write stage; the allowed-tools rule gains the lookup-tools clause (workers doing lookups declare WebSearch/WebFetch).
- AC4: `context-build.ts` renders a `## Subject identity` section after the `Docs declarations` block when `handoff.subject_identity` is a non-empty array; each entry renders `name`, `resolution`, `version` or `api_revision`, `links`, `unavailable` in readable form. `HandoffData` gains the field (typed, optional).
- AC5: `.claude/workflow/orchestrator/handoff-schema.md` gains one row documenting the `subject_identity` field (top-level, optional, per-lookup-subject).
- AC6: Tests: extend `inject-context.test.ts` or `batch-scripts.test.ts` (whichever has the smallest existing render test to extend — `inject-context.test.ts` builds real contexts) with a batch handoff carrying `subject_identity` asserting the rendered section appears; absent field renders nothing. Existing expectations unchanged.

## 3. Read-first

- `.claude/skills/dev-assemble-batch/SKILL.md` :50-90 (Work block + log format)
- `.claude/workflow/orchestrator/parallel.md` :75-90, :300-315
- `.claude/skills/_shared/scripts/context-build.ts` (whole file; `HandoffData` :59, docs block :239-250, `buildSlotRender` :306)
- `.claude/hooks/tests/inject-context.test.ts` (render test pattern to extend)
- `.claude/workflow/orchestrator/handoff-schema.md` :55-90 (field table format)
- `learnings/LESSONS.md`; this skill folder's `ponytail.md`

## 4. Change list and interfaces

Owned paths (no other worker touches these):

- `.claude/skills/dev-assemble-batch/SKILL.md` — body only (:55-61, :84); frontmatter line 9 belongs to another worker, do not touch lines 1-14.
- `.claude/workflow/orchestrator/parallel.md` — :82, :306-308.
- `.claude/skills/_shared/scripts/context-build.ts` — `HandoffData` type + a render block after the `docs` declarations block (:239-250 area).
- `.claude/workflow/orchestrator/handoff-schema.md` — one row in the field table.
- `.claude/hooks/tests/inject-context.test.ts` — extended case for subject_identity rendering (extend existing, don't add files).

Interface (fixed by plan D5 — emit side is another unit's brief, but your render code reads this exact shape):

```yaml
# handoff top level, optional
subject_identity:
  - name: <package or publisher+product>
    resolution: installed | planned
    version: <exact version>          # or api_revision: <revision>
    links: [<urls>]
    unavailable: [<unresolvable fact keys>]
```

Render judgment: `subject_identity` present-but-not-an-array renders nothing and adds no failure — upstream validation owns shape.

## 5. Do-not

- Do not touch `batch-size-fit.ts`, `batch-lane.ts`, `repairs-envelope.ts` — emit side belongs to wave 2.
- Do not touch `dev-assemble-batch/SKILL.md` frontmatter (lines 1-14) — wave-1 sibling owns line 9.
- Do not remove the "no verification re-read" or "never read the manifest" rules — only the lookup-turn cap and Context7-only wording change.
- Do not add a per-round cap — the design removes the fixed cap; log records `2 + lookup rounds`.
- Conflicting requirement → return a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. Write the new render test in `inject-context.test.ts` first (red): a batch handoff fixture with `subject_identity` asserts the section; run, see red.
2. Implement the `HandoffData` field + render block in `context-build.ts`; rerun test green (AC4/AC6).
3. Rewrite `dev-assemble-batch/SKILL.md` :55-61 and :84 (AC1/AC2).
4. Rewrite `parallel.md` :82 and :306-308 (AC3).
5. Add the `handoff-schema.md` row (AC5).
6. Run `bun test ./.claude/hooks/tests/inject-context.test.ts` plus the changed-test command.

Advisory size: ~5 files, under ~25 turns.

## 7. Commands

Changed-test command (run inside your worktree):

```bash
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify
```

Plus: `bun test ./.claude/hooks/tests/inject-context.test.ts`.

## 8. Done-when / report

All ACs green, diff confined to owned paths, one commit. Report commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailer rule: this diff changes an existing file under `tests/` — end the commit message with `Test-Change: .claude/hooks/tests/inject-context.test.ts <added subject_identity render case; no existing expectation changed>` (brief outcome = criterion 4).

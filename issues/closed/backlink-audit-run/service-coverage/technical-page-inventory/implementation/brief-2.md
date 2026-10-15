# Brief U3 — record the real ingest stage and commit the recording

## 1. Goal

Plan D10 for leaf `technical-page-inventory`: write `scripts/capture-page-inventory-ingest.ts`, run it once against a replay consumer of this worktree's committed HEAD, and commit the script plus the recording. Property proved: a real `claude -p` session invoking `test-audit-technical-seo` produces `findings.json` carrying `page_inventory` built by `scripts/build-page-inventory.ts`.

## 2. Numbered acceptance criteria

1. `kit/fixtures/recordings/technical-page-inventory/` contains `meta.json`, `log.md`, `01-ingest/session.json`, `01-ingest/transcript-child.jsonl`, `01-ingest/handoff.json`, `01-ingest/output/findings.json` (and `output/remediation-plan.md` when produced).
2. `meta.json` holds `capture_command: "bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts"`, `source_revision` (the HEAD the consumer was archived from), `recorded_at`, `claude_version`, and the parent launch pin.
3. `session.json` shows exactly one dispatch with `skill === "test-audit-technical-seo"`.
4. `output/findings.json` parses, has a `findings` array and `page_inventory` with `manifest_status === "complete"`, `source_file === "internal_all.csv"`, and `pages.length === 425` whose addresses start `https://page-inventory.ref.test/`.
5. `bun test ./.claude/skills/test-audit-technical-seo/test/` now passes all tests (3 replay assertions green; the 6 mapper tests stay green).
6. Recorded artifacts contain no absolute consumer or operator path: replace the consumer root string with `<consumer>` in every copied artifact.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` — copy its shape: `createAcceptanceConsumer`-style consumer build (yours uses `createReplayConsumer`, see below), `skillPin` from SKILL.md frontmatter, `verifyDispatches` with `checkChildTier`, `saveCaptureSnapshot`, env stripping, meta.json fields.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer(evidenceDir)` signature and `ReplayConsumer` interface; it self-accepts trust, refuses a dirty worktree, and archives committed HEAD into `<evidenceDir>/consumer`.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession({consumer, prompt, model, effort, skipPermissions})` returns `SessionRecord`; `checkChildTier`.
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/` — artifact layout to mirror.
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — the replay assertions you must satisfy.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the stage (read it; the route runs ingest then triage).
- `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` — the crawl fixture the consumer already contains.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts`, `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-page-inventory/**`. Nothing else. Also add `scripts/capture-page-inventory-ingest.ts` to `skills:typecheck` in `package.json` (U2 left it out deliberately).

Capture design:

- `createReplayConsumer(path.join(ROOT, ".temp", "technical-page-inventory", "evidence"))`; `ROOT` = worktree root (`path.resolve(import.meta.dir, "../../../../..")` from the script — verify by matching `satellite-replay-consumer.ts`'s `FRAMEWORK_ROOT` derivation: its `..`×4 from `.claude/workflow/scripts/lib/`).
- Seed nothing else: the consumer's committed tree already holds the fixture crawl.
- Handoff written into the consumer at `.temp/technical-page-inventory/handoff.json`:
  ```
  { $schema: "handoff-v1", id: "technical-page-inventory-ingest", skill: "test-audit-technical-seo",
    mode: "direct", route: "analysis",
    objective: "Run the analysis route for the scrubbed crawl export: ingest the Screaming Frog bundle into findings.json and triage it into remediation-plan.md.",
    inputs: { scope: "analysis", manifest_path: ".claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json", site_slug: "page-inventory-ref-test", deliverable_dir: ".temp/technical-page-inventory/deliverable/" },
    verified_inputs: [...],
    outputs: { deliverable_dir: ".temp/technical-page-inventory/deliverable/", log_path: ".temp/technical-page-inventory/logs/ingest.md" },
    user_confirmation: { proceed: true } }
  ```
  Adjust `inputs`/`verified_inputs` only if `bun .claude/hooks/scripts/validate-handoff.ts test-audit-technical-seo <handoff>` inside the consumer refuses the shape (run it like csp-spine's `validateHandoff`; a refusal is evidence — fix the handoff, never the validator).
- Prompt: `Invoke the Skill tool with skill "test-audit-technical-seo" and args ".temp/technical-page-inventory/handoff.json". Then stop.`
- Launch: `{ consumer: consumer.root, prompt, model: "claude-sonnet-5-5", effort: "medium" }` — strip `ANTHROPIC_API_KEY`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL` from `process.env` for the duration (csp pattern), restore after.
- Tee the claude child's stdout for cost (`captureClaudeStdout` pattern in `capture-shared.ts` / csp-spine `capture.ts`).
- After the session: `session.dispatches.length === 1` and `skill === "test-audit-technical-seo"`; `checkChildTier` against the skill pin (`claude-opus-5-5`/`high` read from the consumer's SKILL.md) must pass. Then copy `session.json` (relativized), `transcript-child.jsonl`, hook captures from `<consumer>/.temp/hook-capture` (pretool/posttool/subagentstop for the dispatch), `handoff.json`, `deliverable/findings.json` (and `remediation-plan.md` if present) into `recordings/technical-page-inventory/01-ingest/`; write `meta.json`, `log.md` at the case root.
- Relativize every copied artifact: `content.split(consumer.root).join("<consumer>")`.
- `findings.json` may resolve relative to the consumer root or the worktree root; check the consumer path first, then ROOT (csp pattern).
- Session output must prove the ingest stage ran the mapper: `page_inventory` present in the produced findings.json; the child transcript should show a `build-page-inventory.ts` invocation — check it at record time and record a MISS in `log.md` rather than editing the recording.

Ordering constraint: `createReplayConsumer` refuses a dirty tree. Commit `capture-page-inventory-ingest.ts` (plus `package.json` typecheck addition) BEFORE running it, so the consumer build sees a clean status; then run, then commit the recording.

## 5. Do-not, reasons and exceptions

- Do not modify tests, `build-page-inventory.ts`, `parse-csv.ts`, ingest doc, or any contract file. Red planned test ⇒ mismatch.
- Do not hand-edit the recorded artifacts (except the `<consumer>` path tokenization inside the capture script).
- Do not call `createAcceptanceConsumer` or record real client paths; the scrubbed fixture is the only input.
- Reasons/exceptions: scope changes return a mismatch with evidence; A revises the brief.

## 6. Ordered steps

1. Write `scripts/capture-page-inventory-ingest.ts` (csp-spine shape; `createReplayConsumer`; session + record helpers). Add the script to `skills:typecheck`. Commit script + package.json.
2. Run `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts`. Expect minutes (consumer bun install + one opus session). If `claude` or trust fails, surface the error in your report — do not fake a recording.
3. Verify acceptance criteria 2–4 on the produced artifacts.
4. Run `bun test ./.claude/skills/test-audit-technical-seo/test/` — all green.
5. Commit the recording.

Advisory: ~2 new files + artifacts, ~30 turns, one long command.

## 7. Commands

`bun install --frozen-lockfile --backend=copyfile` once, then `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` and `bun test ./.claude/skills/test-audit-technical-seo/test/`. `AKROGON_BASE` is `92b9f313162b73f26b369313bebe09d8449ab2c9`.

## 8. Done-when, evidence and report

All acceptance criteria met; two commits (script, recording) on the worktree HEAD; report below with wall time of the capture run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

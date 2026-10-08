# Brief 3 — U3: live identity-lookup proof driver

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-source-identity-u3

## 1. Goal

Write `.claude/workflow/scripts/run-docs-identity-proof.ts`: a live-run driver that rebuilds the trusted consumer, seeds a minimal Astro project, dispatches `Skill(dev-build-astro, <handoff>)` inside a real skill session (`launchSkillSession`, `skipPermissions: false`, `claude-sonnet-5-5`/`high`), and verifies the identity-driven docs lookup end to end. Plan decision D8; serves done-criteria 1, 2, 3, 4, 7, 8, 9.

## 2. Numbered acceptance criteria

The script exits 0 only when all hold; failures exit 1 with the report written anyway.

1. **Session (crit 9):** a `dev-build-astro` dispatch is captured via `launchSkillSession({skipPermissions:false, model:'claude-sonnet-5-5', effort:'high'})` against the consumer at `.temp/proof-34b/consumer`; `checkChildTier` passes for that dispatch.
2. **Installed-astro resolution (crit 1):** the consumer project declares+installs astro `5.13.x` (real `bun add astro@5.13.0` inside the seeded project dir — real install, not a stub). The emitted evidence row for the astro lookup carries `requested_version` equal to the installed version read from `node_modules/astro/package.json` — proving `whole-skill-default.md` resolved installed astro, not `ASTRO_BASELINE`.
3. **Picked library + label honesty (crit 1, 2, 8):** the child transcript shows a Bash `MODE=search` call to `context7.com/api/v2/libs/search` (non-error result) AND a Bash `MODE=fetch` call to `/api/v2/context` (non-error). The worker log's evidence row for astro has `source_identity` equal to a fetched `LIBRARY_ID`, `served_version` present, `fetched_at` present, `reason` present, and `proof` field present. If `served_version` ≠ `requested_version` (expected: `/withastro/astro` lists `astro_6.3.1` while installed is 5.13.x) the row keeps the served label and is marked `proof: no` — assert the label is NOT the requested string.
4. **Unestablished version + rejected candidates (crit 3, 4):** the seeded project also declares `tailwindcss` `^3.4.0` in `package.json` WITHOUT installing it (spec only → version not established). The child's tailwind lookup must either (a) run the web-search step (≥1 WebSearch or WebFetch tool_use with non-error result, and the row records `final_url` + `served_version`), or (b) record `DOCS_UNAVAILABLE` with a cause — and any rejected Context7 candidates must appear in the log as diagnostics rows `{ subject, candidate, reason_rejected }`. Assert at least one diagnostics row OR a `final_url` recorded for tailwind; assert no tailwind third-party Context7 id (e.g. `jamiebuilds`, `rails/tailwindcss-rails`, `nguyenviet02`, `deepwiki`, `hyoban`) appears as `source_identity` in an evidence row.
5. **Command + result recorded (crit 7):** the report names the exact invocation (`bun .claude/workflow/scripts/run-docs-identity-proof.ts`), the consumer revision, both transcript paths, the evidence rows found, and pass/fail per check.
6. **Consumer build errors surface verbatim:** `createAcceptanceConsumer`/`DirtyWorktreeError`/`ConsumerTrustError` failures write the report with the error and exit 1 (same shape as run-lookup-tools-proof.ts).
7. No credential reads; Context7 anonymous only; `checkConsumerTrust` runs before the rebuild (inherited from the lib — do not bypass).

## 3. Read-first

- `.claude/workflow/scripts/run-lookup-tools-proof.ts` — copy its skeleton (consumer build, `seedSpec`, `assertSeedsIntact`, `seedHookState`, `runSession`, `scanTranscript`, `copyEvidence`, `renderReport`, `main`).
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `checkChildTier`, `SessionRecord`, `SkillDispatchRecord`.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — input requirements (`output_path`, `project_name`, `site_url`) and the Documentation Lookup block.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` Step 0/Step 1 (output_path sentinel requirements).
- `.claude/skills/_shared/subroutines/connectors/context7.md` — the NEW contract (MODE=search/MODE=fetch, evidence block fields, diagnostics). NOTE: your worktree HEAD (a80738ac2) already has the new contract — read the rewritten file, not the old shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns:
- `.claude/workflow/scripts/run-docs-identity-proof.ts` (new file only)

Interface notes:
- Handoff shape: mirror `archHalf`'s JSON (`$schema: handoff-v1`, `mode: direct`, `skill: dev-build-astro`, `route: default`, `session_run: {model,effort}`, `objective`, `inputs: {output_path, project_name, site_url}`, `verified_inputs`, `outputs: {deliverable_dir, log_path}`, `user_confirmation:{proceed:true}`). Check `environment-check.md` for what `output_path` must look like (workspace artifact root, `.spec`/`.claude` sentinels are at consumer root already).
- Objective must bound the session: instruct the child to run the Documentation Lookup step for astro (query e.g. `content collections`) and the tailwindcss `docs:` entry (plugin registration) per the `connectors/context7` contract, write evidence + diagnostics rows to `outputs.log_path`, then stop — do NOT run the build phases.
- Seed: after `seedSpec`, create project dir under `.spec/workspaces/website/…` (see what environment-check expects as workspace artifact root — e.g. `deliverables/…`), `bun init -y`-equivalent package.json `{name, dependencies:{astro:"5.13.0", tailwindcss:"^3.4.0"}}`, then `bun install` there (real install; astro resolves to 5.13.x node_modules, tailwindcss stays spec-only — delete any tailwindcss dir bun may have installed, or add it after `bun install`).
- Transcript scan: extend `scanTranscript`-style parsing — for Bash tool_use blocks inspect `input.command` for `context7.com/api/v2/`; match tool_results for error/content. Reuse the existing `ToolCall` shape or a parallel `LookupCall` shape.
- The script must NOT swallow child errors: denial results recorded verbatim in report.

## 5. Do-not

- Do NOT run the proof yourself — the consumer builds from `git archive HEAD` and requires a clean, committed lane; A runs it after this unit lands. Writing and typechecking the script is your scope.
- Do NOT stub Context7 — live anonymous calls only.
- Do NOT write `.env` files, read env secrets, or pass `CONTEXT7_API_KEY`.
- Do NOT touch `run-lookup-tools-proof.ts`, the libs, or any skill doc.
- Do NOT weaken an assertion to make it pass — unknown live values (which library the agent picks, what label is served) are asserted structurally: `source_identity` must equal a fetched LIBRARY_ID, `served_version` ≠ requested keeps its real label, third-party tailwind ids never enter evidence.
- Conflicts with these boundaries → return a mismatch with evidence, don't improvise.

## 6. Ordered steps

1. Read all read-first files fully.
2. Write `run-docs-identity-proof.ts` (single file, ~450 lines max, reuse lib APIs; no new deps).
3. Typecheck: `bun run hooks:typecheck` — the file lives under `.claude/workflow/scripts/`; check which tsconfig covers it (`tsconfig.hooks.json` includes scripts? verify by running it and also `tsc --noEmit` on the file if needed). Fix all type errors.
4. Self-review the pass conditions against criterion list; write report lines.
5. Commit `docs-identity: live docs-lookup proof driver` (no test-file changes expected; if a fixture/test file is touched, add `Test-Change:` trailer).

Advisory: ~1 file, under 40 turns.

## 7. Commands

```bash
bun run hooks:typecheck
AKROGON_BASE=09f8b8047 bun run hooks:parity && bun run contracts:verify
```

(Run `bun install --frozen-lockfile` first if node_modules missing. Do NOT run the proof script itself.)

## 8. Done-when, evidence and report

Script written and typechecks clean; commands pass with pasted output; report states what the driver asserts and what it deliberately leaves to live data.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

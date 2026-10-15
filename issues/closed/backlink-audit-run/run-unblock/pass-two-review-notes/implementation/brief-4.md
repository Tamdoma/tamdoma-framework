# Brief 4: record the changed validator stage in one real claude -p session

## 1. Goal

Implement plan D6 + standing-design real-call rule for leaf
`pass-two-review-notes`: a capture script runs ONE real `claude -p` session
that executes the rewritten `validation/anti-ai-smell` and
`validation/source-citation-check` subroutine instructions against a seeded
run folder, and the session's produced artifacts land as committed
recordings the completion-check verifier replays. Wave 2 unit — the wave-1
doc rewrite (brief-2) is already committed on the lane you were detached
from, so the subroutine contracts you must execute exist at your HEAD.

## 2. Numbered acceptance criteria

1. New `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`
   builds a consumer via `createAcceptanceConsumer` at
   `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review`
   (call `acceptConsumerTrust` first — fresh path, satellite pattern), seeds
   `<consumer>/pass-two.lane/run/` with the two reports copied from the
   committed `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`,
   and runs `launchSkillSession` `{consumer, prompt, model: "claude-sonnet-5-5", effort: "medium", skipPermissions: false, allowedTools: ["Read", "Write", "Bash"]}`.
2. The prompt instructs the session to read both subroutine docs verbatim and
   execute them for `report_team_path=<run>/report-team.md`,
   `report_client_path=<run>/report-client.md`, `run_root=<run>` — writing
   every artifact their contracts name.
3. The script asserts all six artifacts exist under the run dir, the four
   result JSONs parse with `status`, `findings` (array) and a `report_sha256`
   matching the seeded report's sha256, and both notes carry frontmatter
   `report_sha256` matching — fail loudly otherwise.
4. Produced artifacts are copied verbatim to
   `kit/fixtures/recordings/pass-two-review-notes/run-artifacts/` (notes at
   top level, result JSONs under `run-artifacts/analysis/`) plus
   `session.json`, `meta.json` (source, revision, date, command,
   claude_version, launch) and a `README.md` naming the capture and
   re-capture command — composition-spine README shape.
5. Commit order: capture script committed first, then the script is run
   (its consumer build refuses a dirty worktree), then recordings committed.
   Two commits on your branch.
6. After recordings land,
   `bun .claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts`
   still fails ONLY on banned tokens if sibling docs are missing — but on
   your lane they exist, so the run must print zero `missing recording seed`
   and zero clean-case failures; allowed remaining reds: none for artifacts
   (surface scan is green once docs are committed). Paste its tail.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — copy
  its shape (buildConsumer, runSession, writeJson, meta.json fields,
  STRIPPED_ENV juggling).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` —
  `createAcceptanceConsumer({root, consumerRoot})` (dirty-tree refusal,
  `issues/` excluded archive, trust check) and import
  `acceptConsumerTrust` from `satellite-replay-consumer.ts` for the fresh
  path.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`,
  `SkillLaunch.allowedTools`.
- `.claude/hooks/tests/fixtures/composition-spine/recordings/README.md` —
  recording README shape.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md`
  and `source-citation-check.md` — the contracts the session executes
  (already rewritten on your HEAD; verify the artifact names).
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` —
  the replay contract your run-artifacts must satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`
- NEW `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pass-two-review-notes/{README.md,meta.json,session.json,run-artifacts/...}`

Suggested session prompt (adjust only for accuracy against the committed
docs):
```
Read .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md
and .claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md.
Execute both subroutines with report_team_path = pass-two.lane/run/report-team.md,
report_client_path = pass-two.lane/run/report-client.md,
run_root = pass-two.lane/run . Write every file their contracts require,
exactly where their contracts name it. Then stop.
```

## 5. Do-not, reasons and exceptions

- Do NOT hand-author, patch or regenerate any run-artifact: every byte under
  `run-artifacts/` is copied from the consumer's real session output.
  Anything else breaks the recording contract.
- Do NOT touch subroutine docs, fixtures, verifier scripts, smoke-promotion,
  check-analysis-completion.ts, or package.json — landed units own them. If
  the recorded session cannot produce the contract because the docs are
  wrong, return a mismatch naming the doc defect.
- Do NOT use `createReplayConsumer`/API keys, do NOT run a Skill dispatch —
  one prompt stage only, per plan implementation notes.
- Do NOT edit `.claude.json` except through `acceptConsumerTrust`.
- Exception to every exclusion: a revised brief from A; otherwise return a
  mismatch naming the conflict and evidence.

## 6. Ordered steps

1. Read the two committed subroutine docs; write the capture script.
2. Commit `feat(pass-two-review-notes): analysis validation capture script`.
3. Run `bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`
   (first run accepts trust, builds the consumer, launches the session —
   minutes are normal).
4. Verify `run-artifacts/` contents against criterion 3.
5. Write `meta.json` (the script writes it; verify source/revision/date/
   command fields) and `README.md`; run the section-7 verifier tail and
   `AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun run test:changed`.
6. Commit `test(pass-two-review-notes): recorded validator session artifacts`
   and report.

Size: ~2 scripts/files + recordings, under 30 turns (session runtime
excluded from turn count).

## 7. Commands

`AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun run test:changed`

`test:backlink-analysis-completion` is the script whose seeds you supply —
its clean case must go green with your recordings; any residual red naming a
run-artifact is yours to fix. `test:changed` selects everything under the
skill folder; every selected script must pass.

## 8. Done-when, evidence and report

Criteria 1-6 with pasted evidence: session id + produced artifact list from
the capture run, the verifier tail showing no `missing recording seed` and a
green clean case, test:changed tail. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

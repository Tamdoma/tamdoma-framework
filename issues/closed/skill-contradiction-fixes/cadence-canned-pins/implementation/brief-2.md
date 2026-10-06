# Brief 2: canned staleness verifier + suite gate

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u2`

## 1. Goal

Plan decisions D2 + D3: a canned file pinned to a template hash must fail a check instead of being regenerated over. `run-fixture.ts:105` currently calls `regenerate()` before any check, so stale tracked canned files are silently replaced. Add a verifier script and run it before the first `regenerate()`.

## 2. Acceptance criteria

1. New script `.claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts`: for each of the five prompt templates (`new-article`, `refresh-without-rewrite`, `internal-linking`, `outbound-authority-linking`, `dilutor-refresh`) and each tracked canned dir —
   - `.claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/canned-llm-output`
   - `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output`
   — it fails when the dir's file set is not exactly `<sha256(template bytes)>.json` for the five templates (missing, extra, or stale-named files all fail), and when an existing expected file's `prompt_template`, `prompt_hash` mismatch, `model_used` is not a string, or `suggestions` is missing or empty.
2. Every failure message names the template AND the canned dir; on exit 1 the script prints that `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` regenerates the sets. On pass it prints a JSON `{ status: "pass" }` like the sibling style.
3. `run-fixture.ts` runs the verifier (via its existing `run([...])` spawn helper) immediately before the first `regenerate()` call, so stale canned files fail the suite red instead of being rewritten.
4. Proof: `bun <script>` exits 0 at base; a one-byte append to any `kit/prompt-templates/*.md` makes it exit 1 naming that template; `git checkout` the template and it passes again. Record all three outputs.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u2/.claude/skills/write-satellite-publish-cadence/scripts/verify-prompts.ts` — sibling verifier; copy its failure-list / `JSON.stringify({status:"fail",failures})` / exit-1 style.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u2/.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — the file you edit. `regenerate()` at ~line 105; `run()` spawns `bun <args>`; `hashFile` and `cannedPath` already hash templates — your verifier does the same hashing itself (it's standalone).
- `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` lines 40-60 — the existing C1 contract your verifier mirrors for BOTH dirs.
- The implement-issue skill's `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `verify-canned-prompts.ts` (new), `run-fixture.ts` (one added line).

Verifier shape: shebang `#!/usr/bin/env bun`, imports from `crypto`/`fs`/`path`, a `templates` readonly tuple, a `cannedDirs` readonly tuple of the two paths, `createHash("sha256").update(readFileSync(templatePath)).digest("hex")` for expected names, `readdirSync` per dir, collect all failures, `process.exit(1)` with JSON failure output naming template + dir + reason. No deps beyond stdlib.

`run-fixture.ts`: one line `run([".claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"]);` placed before the first `regenerate()` call (currently line ~105).

No unit ordering: shares a wave with the regen and package.json units; disjoint paths. The run-fixture change does not depend on the other units' files.

## 5. Do-not

- Do not touch `regenerate-fixture.ts`, package.json, the canned JSON files, or templates — other units own those or they are pinned data. Return a mismatch instead.
- Do not remove or weaken any later `regenerate()` call in run-fixture.ts — they restore mutated fixture state and must stay.
- Do not make the verifier regenerate anything — check only.
- Do not add extra template names beyond the five.
- Exceptions: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Write `verify-canned-prompts.ts`.
2. Prove red: `printf 'x' >> .claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md` → run verifier → expect exit 1 naming `new-article`. Then `git checkout -- <that file>` → run verifier → exit 0. Paste both outputs in your report.
3. Add the one-line gate in `run-fixture.ts` before the first `regenerate()`.
4. Prove the suite still ends clean: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` exits 0 and `git status --short` shows nothing under the drip fixture (the suite takes ~1 minute).
5. Commit both files, message like `test(cadence-canned): canned pin verifier + gate before fixture regenerate`. `run-fixture.ts` is a test file — check `git log -1 --format=%B` conventions; if `src/test-files.ts` path rules match it, end the message with a `Test-Change:` trailer (`Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts plan D3: gate stale canned pins before regenerate`). Check whether run-fixture.ts matches the rule by reading `.claude/workflow/scripts/src/test-files.ts` or wherever it lives — grep for `test-files.ts` first.

Advisory: 2 files, under 15 turns.

## 7. Commands

Changed-test command (run in the worktree):
`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify`

Plus your own evidence runs from steps 2 and 4.

## 8. Done-when, evidence and report

Done when: verifier red/green proof pasted, suite run clean, commit made, report filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

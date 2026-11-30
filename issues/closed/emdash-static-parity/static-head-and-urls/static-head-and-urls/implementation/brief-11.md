# Brief W3U11 — repair F8 remainder: positive-only static-output classifier

## 1. Goal

Repair the F8 remainder: a static build whose public assets include `server/wrangler.json` (a real shape — Astro's own docs ship a downloadable sample Worker config) must still stage as the approved tree. The reproduction is committed and red; your code turns it green. Plan decisions in leaf plan.md `## Implementation notes — check.fix round 3`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — "a write-profile rerun with a public worker config download in the static dist still stages the approved tree" passes. Currently red: the `dist/server/wrangler.json` negative test suppresses staging.
2. The round-1 test "a write-profile rerun with the emdash build in dist preserves the approved static tree" STILL passes — its emdash shape (`dist/server/wrangler.json` + `dist/client/`, no root `.build-origin.json`) must remain unstaged.
3. The round-2 test "public server asset in the static dist still stages" still passes.
4. All other tests unchanged. You write and edit no test file.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the staging block (`distIsStaticOutput`, around line 655-668).
- The three rerun tests in write-profile.test.ts — read only.
- Leaf plan.md `## Implementation notes — check.fix round 3` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` — it records why existence of the root record is sufficient.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`

Chunks that must land first: none. Creation commit: 3547e602c6adba0f0539d86b74b6b95d8eedab99

Required change — one precise edit:

Delete the negative filename test. The classifier becomes positive-only: `dist/.build-origin.json` exists → the dist is the approved static build and stages. Reasoning you must encode in the comment (replacing the current one): the emdash SSR build never emits a root record — the cloudflare adapter layout puts client assets in `dist/client/` (the build-origin integration's record lands there) and the worker in `dist/server/`; public assets copy into `dist/client/` in SSR mode, never to the dist root; in the static build the integration writes the root record at `astro:build:done` after the public copy, so its presence is build-owned evidence no copied asset can forge. Any filename test loses to a copied public asset — the real Astro docs example ships exactly this shape.

Verify by reading the three tests: the emdash-shape repro creates `dist/server/wrangler.json` and `dist/client/` but NO root `.build-origin.json` — confirm it stays unstaged under the positive-only test. If you find the emdash repro DOES create a root record, that is a mismatch returned to A, not a test edit.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT add content parsing of `.build-origin.json` (built_root comparison, routes inspection) — the fixture's copied records carry foreign built_root paths, and existence is already build-owned. Exception: evidence during implementation that existence is insufficient; then return a mismatch with the evidence.
- Do NOT keep a secondary negative test "just in case" — belt-and-braces filename heuristics are exactly the bug class being removed. Exception: none.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface; the positive-only classifier removes the whole collision class rather than playing filename whack-a-mole; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.

1. Read the plan notes and the three tests.
2. Make the edit. Run the three rerun tests by pattern (`preserves the approved static tree` matches two of them — check the pattern output carefully, and `public worker config download`): all green.
3. Run the full write-profile lane in section 7. Commit exactly one commit.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>:` lines:

```
akrogon run-check --name u11-write-profile-lane -- bash -c 'cd <worktree> && timeout 600 bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts'
```

## 8. Done-when, evidence and report

The lane green, all three rerun tests passing. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

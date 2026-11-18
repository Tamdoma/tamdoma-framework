# U2: propose-map treats an absent authoring file as zero decisions

## 1. Goal

Brief criterion 3 (#661). Plan decision D3. `materializeMappingDecisions` in `.claude/skills/dev-build-redirects/scripts/propose-map.ts` exits ENOENT today when the authoring YAML is absent; it must read an absent file as zero decisions so a first run's proposal marks static-route sources `live-route` and every other source `unresolved`. `phases/propose-map.md` states the first-run case.

## 2. Numbered acceptance criteria

1. `propose-map.ts --decisions-authoring <absent path>` exits 0, writes the canonical JSON `{version: "1.0.0", decisions: []}`, and the proposal marks each inventory source matching a static route `live-route`, every other `unresolved`.
2. A present, valid authoring file materializes exactly as today (decisions kept, normalized, sorted).
3. A present-but-invalid authoring file still throws — only absence reads as empty.

Planned test (already committed on the lane as `926334d2b6`, file `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`, case `propose-map materializes an absent authoring file as zero decisions and keeps an existing file's decisions`) must pass after your change. You write and edit no test: a planned test that is wrong or red once your code is correct is a mismatch, return it.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `materializeMappingDecisions` (~line 32), `buildProposedMap`, CLI block.
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `parseDocument` (reads the file, throws ENOENT), `readSchemaValidated`, `validateValue`, `writeJsonAtomic`, `RULE_EMITTING`, `MappingDecisions`.
- `.claude/skills/dev-build-redirects/schemas/mapping-decisions.schema.json` — `version` is `"1.0.0"` const, `decisions` required.
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` — the prose paragraph after the `Run:` block; add the first-run sentence there.
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` — calls `materializeMappingDecisions` identically; absent authoring at freeze reads as zero decisions, no change needed, do not edit.
- Skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns (no other unit touches them):

- `.claude/skills/dev-build-redirects/scripts/propose-map.ts`: in `materializeMappingDecisions`, guard the read so an absent authoring file yields `{ version: "1.0.0", decisions: [] }` and a present file parses and validates exactly as today. The smallest honest diff: gate the two reads on `fs.existsSync(authoringPath)` (import `fs` from `node:fs`) and skip the `reasonless`/`readSchemaValidated` path when absent, then let the existing normalize → `validateValue` → `writeJsonAtomic` pipeline write the canonical zero-decisions JSON. Do not swallow errors from `parseDocument`/`readSchemaValidated` on a present file — malformed authoring keeps throwing (the test and an existing case assert it).
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`: one sentence stating that on a first run with no authored file the script materializes an empty decisions JSON, and that the authoring YAML is the durable decisions record a rerun keeps and extends — the canonical JSON is regenerated on every materialize call.

Wave: 1 of 1 (shares with U1, U3). Owned paths: the two files above. Shared test resource: none. Worktree creation commit: 926334d2b6.

## 5. Do-not, reasons and exceptions

- Do not skip writing the canonical JSON on the absent path: `buildProposedMap` reads it and criterion 3 needs it durable. No exception.
- Do not treat a present-but-invalid file as absent (no broad try/catch around the reads); the committed test asserts a refusal. No exception.
- Do not edit `review-and-freeze.ts`, `redirect-contract.ts`, schemas, or the committed test file. Return a mismatch with evidence; the exception is a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work. Creation commit: 926334d2b6.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep|xargs kill`); stop a run with `akrogon stop-run <run-id>` only, or report it stuck.

Restated: every exclusion exists because the change is one absent-file branch plus one doc sentence; widening it into error-policy or contract edits is out of scope except by a revised brief.

## 6. Ordered steps

1. Read `propose-map.ts`, `redirect-contract.ts`, the schema, and the committed test case (criteria 1–3).
2. Add the absent-file branch in `materializeMappingDecisions` and the `fs` import.
3. Add the first-run sentence in `propose-map.md`.
4. Run the targeted test command below; all tests pass including the new case.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
cd <worktree> && bun install --frozen-lockfile --backend=copyfile
bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

The fixture suite passes (63 tests, including the new case), and only the two owned files changed. Commit once on the detached head with a message like `feat(#661): materialize absent redirect authoring as zero decisions` and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

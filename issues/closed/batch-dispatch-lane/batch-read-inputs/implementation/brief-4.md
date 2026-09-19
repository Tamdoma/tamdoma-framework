# Brief 4: generators validate declared reads in preflight + repo-rooted `path`

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-read-inputs

## 1. Goal

Both handoff generators validate each item's declared `batch.reads` keys inside the preflight stage (before any handoff is published), emit `path` repo-rooted in every mode, and `make-repair-handoffs.sh` preserves all repair-entry fields. Plan decisions D1–D5. Briefs 1–3 landed the `batch.reads` declarations and registry parsing.

## 2. Acceptance criteria

For both `make-batch-handoffs.sh` and `make-repair-handoffs.sh`, covered by `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts`:

1. A writing manifest whose rows carry `spec_path` emits it on every item.
2. A create unit missing a required declared key fails in preflight: exit 1, stderr names unit_id, mode, key; no handoff file written.
3. A review unit (`review_only: true`) missing its existing artifact fails the same way.
4. A repair unit missing `spec_path` or `path` fails the same way.
5. A declared path absent on disk fails the same way.
6. `path` is repo-rooted (`/<relpath>`) on every emitted item in every mode.
7. A skill with no `batch.reads` block emits handoffs unchanged (existing `test-batch-skill` fixtures cover this — they must stay green except the `path` repo-rooting assertions, which are updated).
8. `make-repair-handoffs.sh` preserves `spec_path` and other declared fields it drops today at lines 75–82.

## 3. Read-first

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — item build at the `jq -c … del(.status)` line (~105), staged write loop, `abs_path`/`rel_path`/`lane_check` helpers
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — field-dropping projection at lines 75–82
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError`
- `.claude/hooks/tests/batch-scripts.test.ts` — fixture layout (`fixtureRoot` under `.temp/batch-scripts-test`), `run`, `writeFixture`, `emittedIn`
- `.claude/skills/write-batch/SKILL.md` — real `batch.reads` for positive validation tests
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**New file `.claude/skills/_shared/scripts/check-batch-reads.ts`** — one shared validator (DRY; needs `extractFrontmatter` + `fs.existsSync`, cleaner than inlined `bun -e`):

```
bun check-batch-reads.ts <skill> <items-json-file>
```

- Resolves `<repo>/.claude/skills/<skill>/SKILL.md` (repo root = four levels up from the script, same as `inject-context.ts`). Missing SKILL.md, missing `batch`, or missing `batch.reads` → exit 0 (passthrough).
- Reads items JSON array. Per item: mode = `repair` field present → `repair`; `review_only === true` → `review`; else `create`. For each key in `reads[mode]`: field absent → fail; `null` → skip; string → must exist under repo root; list → every string entry must exist. Paths are repo-rooted (`/x/y` → `<repo>/x/y`); also accept absolute paths under repo.
- Failure: `console.error` naming `unit_id`, mode, key (and the offending path when absent on disk); exit 1.

**`make-batch-handoffs.sh`:**

- Item jq becomes `del(.status) + (if .path then {path: $op, output_path: $op} else {} end)` — `path` repo-rooted for every mode.
- After `items` is built per batch and before the staged write: write items to a temp file, run `bun "$repo/.claude/skills/_shared/scripts/check-batch-reads.ts" "$SKILL" <file>`; non-zero → propagate (stderr already names unit/mode/key; `set -e` exits, trap cleans the stage).

**`make-repair-handoffs.sh`:**

- Replace the projection `({unit_id, path, unit_type} | with_entries(select(.value != null))) + {repair: {kind, items}}` with `del(.status, .kind, .items) + {repair: {kind: .kind, items: .items}}` — all other fields pass through.
- Same `path` repo-rooting (`if .path then . + {path: $outdir_rel + "/" + .path, output_path: ...}` — keep `output_path` semantics, add `path` rewrite) and same `check-batch-reads.ts` call per batch chunk.

**`batch-scripts.test.ts`:**

- Update existing assertions that expect relative `path` (e.g. `u2.path === 'services.md'` → repo-rooted).
- New fixtures: a manifest with `spec_path` per unit + real spec files on disk; run with `SKILL='write-batch'` for validation cases (its `batch.reads` is real). Keep `test-batch-skill` fixtures for passthrough coverage.
- New tests per criteria 1–8: spec_path pass-through; create unit missing `spec_path` fails naming unit/mode/key with zero handoffs; `review_only` unit whose `path` doesn't exist fails; repair unit missing `spec_path` fails, missing `path` fails; declared path absent on disk fails; `path` repo-rooted in emitted items (create, review, repair); repair entry carrying `spec_path` + extra field preserves both.

## 5. Do-not, reasons and exceptions

- Do not change log naming, lane checks, collision checks, or the staged-write control flow — batch-log-contract owns them and they are merged.
- Do not validate `output_path` existence — it is the future output for create units.
- Do not add `batch.reads` to other skills or change `inject-context.ts` — out of scope.
- Do not weaken the existing tests' assertions beyond the `path` repo-rooting updates — the rest must stay green.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. Write the new test cases + fixture updates in `batch-scripts.test.ts`; run — new cases red. → criteria 1–8
2. `check-batch-reads.ts`. → criteria 2–5
3. `make-batch-handoffs.sh`: `path` rewrite + validator call. → criteria 1–3, 5, 6
4. `make-repair-handoffs.sh`: projection fix + `path` rewrite + validator call. → criteria 4–6, 8
5. Re-run tests green; then the full commands.

Advisory: 4 files, under 30 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts
AKROGON_BASE=47d573dcaac224b4b25253973df43212c836afae bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

All criterion tests pass for both generators; failure cases exit 1 naming unit/mode/key with no handoff written; `path` repo-rooted everywhere; repair fields preserved. Paste command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

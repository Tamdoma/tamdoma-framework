# Brief 3 (unit U3): context-acceptance checker + evidence schema

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/context-acceptance-u3`

## 1. Goal

Implement `check-context-acceptance.ts` (plan D5/D2): re-verifies recorded case
evidence without rerunning, and `--record` copies transcripts into the committed
replay fixtures dir for the spine recordings test (unit 4 consumes the output
shape you define here).

## 2. Acceptance criteria

1. `bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir <dir>`
   loads every `cases/*/evidence.json`, validates the schema fields below, and
   re-derives the verdict from the recorded transcript/failure artifact by calling
   the REAL classifier: `checkContextDelivery({transcriptPath, agentId})` from
   `.claude/hooks/infrastructure/context-delivery.ts` for transcript evidence, or
   the recorded Skill failure text for `skill-failure` evidence. Exit 1 with a named
   case and diff when re-derived verdict ≠ recorded `observed.verdict`; exit 0 and a
   per-case pass table otherwise.
2. Schema validation: every case record has `case`, `claude_version`, `argv`,
   `cwd`, `started_at`, `finished_at`, `wall_seconds`, `session_id`, `tokens`
   (object with input/output/cache_read/cache_creation, null allowed),
   `transcript_path`, `failure_path`, `observed` (`kind`, `verdict`, `detail`),
   `passed`, `notes`. Missing field = named error. `argv` must NOT contain
   `--dangerously-skip-permissions` and MUST contain `--allowedTools Skill` —
   that is a fail, not a warning.
3. `page-failure` extra check: the recorded hook log shows the authority record
   opened BEFORE the fixture growth timestamp, and the recorded slot claim is
   absent post-run (checker reads the fields the run driver wrote;
   `evidence.json` extension field `slot_released: boolean` and
   `hook_log_path` are required for this case only).
4. `--record` mode: copies each case's transcript artifact to
   `.claude/hooks/tests/fixtures/context-delivery/recordings/<case>/transcript.jsonl`
   (or `failure.json` for no-fork cases), writes `meta.json` (capture command argv,
   claude version, UTC date, expected verdict) and updates `recordings.json` index
   listing every recording. `--record` runs only when all recorded cases pass.
5. `near-limit` extra check: evidence shows build length in [270000, 279900] and
   the worker's final output contains the recorded fact string (both stored by the
   run driver in `evidence.json` extension fields `build_length`, `fact_found`).
6. Readable standalone: `--help` prints usage; exits 2 on bad args; missing
   evidence dir is a clean named error, not a stack trace.

## 3. Read-first

- `issues/open/fork-context-size/context-acceptance/plan.md` (D1, D2, D5, D7) and `design.md`.
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — checker conventions (receipt load, per-section fail(), path rebasing).
- `.claude/workflow/scripts/check-slot-scratch-run.ts` — small checker shape and usage text.
- `.claude/hooks/infrastructure/context-delivery.ts` — the classifier API you call.
- `.claude/hooks/tests/context-delivery.test.ts` — classifier behavior and reason words.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- New: `.claude/workflow/scripts/check-context-acceptance.ts` only. The recordings
  dir `.claude/hooks/tests/fixtures/context-delivery/recordings/` is created by
  `--record` (gitignored `.temp` is the source, committed destination).
- Consumed contract (owned by brief 2, fixed here as the stable schema):
  `.temp/context-acceptance/<sha>/cases/<name>/evidence.json` fields exactly as
  criterion 2 lists, plus per-case extension fields: `build_length` + `fact_found`
  (near-limit), `slot_released` + `hook_log_path` (page-failure). Treat absent
  extension fields on the cases that require them as a named schema error.
- Owned paths: `.claude/workflow/scripts/check-context-acceptance.ts`.
- The import of `context-delivery.ts` crosses the hooks tsconfig boundary; check how
  other workflow scripts import hook modules (see `check-slot-scratch-run.ts`
  imports and `context-delivery.ts`'s own untyped-require comment for precedent) and
  use the same mechanism (`require` if typecheck complains).

## 5. Do-not

- Do not touch the run driver, fixtures under `context-acceptance/` (that's brief
  2), or `context-delivery.ts` itself.
- Do not invent tolerance: verdicts are exact reason strings or `ok`.
- Never read or require `.env*`; none is needed.
- Return a mismatch with evidence rather than changing the evidence schema (it is
  the shared contract with brief 2 — if it is unworkable, say so).

## 6. Ordered steps

1. Read the read-first files; pin the classifier call signature.
2. Write the checker: schema validation → per-case verdict re-derivation →
   case-specific extra checks → `--record`.
3. Self-verify with a hand-built minimal evidence dir under `$TMPDIR` (one passing
   `ok` case is enough to prove the shape; craft it from the documented classifier
   shapes — a valid transcript needs ten ordered fingerprint lines, see
   `context-delivery.test.ts` for the proven constructor).
4. Run the changed-test command; paste results.

Advisory size: 1 file, under ~30 turns.

## 7. Commands

```
AKROGON_BASE=63829b3293997a97649cc8df207fde97d30265df bun run hooks:parity && bun run contracts:verify
```
plus your `$TMPDIR` smoke run, pasted.

## 8. Done-when, evidence and report

Commit with `feat(context-acceptance): evidence checker and recordings export`.
Changed files and reasons / Tests run / Known limitations / Unverified criteria per the template lines.

# Brief 2 — U2: gate-close operator-disposition print in advance-phase.ts

## 1. Goal

When `checkGateRule` accepts a `--gate-handoff` close (the gate rule passes), `.claude/workflow/scripts/advance-phase.ts` prints one stdout line per `operator_dispositions` entry of the bound repairs envelope, naming `unit_id`, `judgment` and the bound receipt path. Plan decision D6; brief criterion 2; correction Q4.

## 2. Numbered acceptance criteria

1. Both gate-rule accept sites (the normal `repairs: []` accept and the retired-scope accept where every live repair is retired) print `OPERATOR_DISPOSITION:<unit_id>:<judgment>:<absolute path of the bound repairs.json>` once per `found.envelope.operator_dispositions` entry, in order, through one shared mechanism.
2. Nothing else changes: refusal paths print nothing, no write or refusal is added, the close result (`advanced`/`refused`/`cohort-waiting`) is unchanged.
3. The committed tests in `.claude/hooks/tests/failure-path-close.test.ts` (the four `OPERATOR_DISPOSITION`/`dispositions`/`passing envelope`/`cohort` cases added by `d0226974`) turn green. A worker writes and edits no test; a test that stays red once the code is correct is a mismatch to A.
4. `bun run hooks:typecheck` stays clean (the worker's own target run is below; typecheck is run by A at leaf level — do not run the full suite).

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (~L730–830): `found: { path, envelope }` is established after the `found === null` refusal; the two `return null` sites are the accepts.
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — `RepairsEnvelope.operator_dispositions: { unit_id: string; judgment: string }[]` (normalized to `[]` when absent).
- `.claude/skills/_shared/scripts/batch-lane.ts` (~L480) — the existing print the format mirrors: `process.stdout.write('OPERATOR_DISPOSITION:' + disposition.unit_id + ':' + disposition.judgment + '\n')`.
- `.claude/hooks/tests/failure-path-close.test.ts` — the four cases around `runDecideCaptured` (~L395–465); read, never edit.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/workflow/scripts/advance-phase.ts` only.
- Minimal shape (D6): after `found === null` check, `const receipt = found;` then one local `accept()` that prints `OPERATOR_DISPOSITION:` + `d.unit_id` + ':' + `d.judgment` + ':' + `receipt.path` + '\n' for each `receipt.envelope.operator_dispositions` and returns `null`; replace both `return null` pass sites with `return accept()`. Any equally small shape satisfying criteria 1–2 is acceptable.
- `RepairsEnvelope` is already imported as a type; `found` is already typed `{ path: string; envelope: RepairsEnvelope }`.
- Shared test resource: none. Must land first: nothing. Worker worktree creation commit: `d022697433` (leaf HEAD at wave start).

## 5. Do-not, reasons and exceptions

- Do not change `checkGateRule`'s signature, `decide`, `main`, or any refusal — the print must live inside the gate rule so cohort-waiting and later triage refusals still print (criterion 2's tests assert exactly that).
- Do not print to stderr or add logging frameworks; stdout via `process.stdout.write` only.
- Do not touch `gate-repairs.ts`, `batch-lane.ts`, `repairs-envelope.ts` or any test — owned elsewhere or forbidden; a worker writes and edits no test.
- Do not add the print to `main()` — refusals after the gate pass would lose it.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand (one shared stash across worktrees); to check base behavior use a second worktree of the base. To set work aside: commit as WIP, then before returning `git reset --soft d022697433` and make the unit's one returned commit.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (dependencies are not installed in a fresh worktree).
2. Read `checkGateRule`; locate both `return null` accept sites.
3. Apply the D6 edit per section 4.
4. Run the targeted test: `akrogon run-check --name u2-gate-print -- bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts` — all tests green (the file also holds older gate cases).
5. `git --no-pager diff` self-review against criteria 1–2, then commit `advance-phase.ts` alone.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u2-gate-print -- bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts`

## 8. Done-when, evidence and report

- Criterion 1–3 hold; the four new cases pass with the whole file green; one commit on the detached HEAD; return the commit ID and the cited `check <label>: <exit> <path>` line(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

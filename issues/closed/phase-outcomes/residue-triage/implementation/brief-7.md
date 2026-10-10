# Brief 7: recording driver + replay + spine stages (U7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u7`
Wave record: lands first: U1 (triage code), U2 (instructions), U5 (CLI). Owns the paths in section 4. Shared test resource: none for this worker — the live consumer run is done by A in the lane after landing.

## 1. Goal

Plan D9 proof half and brief criteria 9–10: the recording driver, the standalone replay runner, and spine stages 5–6. The worker ships code validated via `--dry-run` and synthetic fixtures; A runs the one live recording in the lane (worker worktrees lack `.env`, and the driver header restricts live runs to the operator lane).

## 2. Numbered acceptance criteria

1. `run-residue-triage-proof.ts --dry-run` prints the criterion-1 fixture handoff (two worker leftovers + one checker complaint) and the launch argv, then exits 0 without building a consumer or launching anything. Without `--dry-run` it follows `run-unit-outcome-proof.ts`: `createAcceptanceConsumer`, seed the fixture step, `launchSkillSession` with `skipPermissions: false` and a Sonnet 5.5 child, then writes evidence `{model, date, source_revision, capture_command, session_id, handoff, triage_report, child transcript copy}` under `.claude/hooks/tests/fixtures/residue-triage-proof/`.
2. `check-residue-triage-proof.test.ts` replays the fixture dir: asserts the recorded report lists all three problems with location, effect, recommendation, evidence and uncertainty, asserts `fix` for the unproven one, then feeds a hand-written operator answer to the real `record-residue-acceptance.ts` CLI and asserts the recorded/routed outcome. Fixture root comes from `RESIDUE_TRIAGE_FIXTURES` env or defaults to the committed dir; absent fixtures fail helpfully naming the driver command.
3. The spine test gains stage 5 (replay of the committed recording via the same assertions as criterion 2) and stage 6 (real `recordAnswer` + `residueDisposition` over the replayed problems); the two `test.todo` stand-ins are deleted; other stages untouched.
4. Criteria 2–3 validated with synthetic fixtures under `$TMPDIR` through the env override (synthetic files never committed); `--dry-run` output pasted as evidence.
5. The worker commits no fixture files under `.claude/hooks/tests/fixtures/residue-triage-proof/` and runs no live session.
6. The spine edit carries a `Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts brief criterion 10: added stages 5-6, deleted stand-ins` trailer.

## 3. Read-first list

- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (driver pattern to copy: consumer, launch, evidence).
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (replay pattern to copy).
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `LAUNCH_PIN`-style pins) and `lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`).
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 5–6 stand-ins, replay-via-fixtures style).
- `.claude/workflow/scripts/record-residue-acceptance.ts` (landed U5 CLI).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/workflow/scripts/run-residue-triage-proof.ts` (new), `.claude/workflow/scripts/check-residue-triage-proof.test.ts` (new), `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 5–6 only).

Driver specifics: `CONSUMER_ROOT` default (absolute path shared by the sibling driver); seed workspace sentinel + `deliverable_dir` per the seed contract; one fixture step whose log carries two leftover obligations and one checker complaint through the real triage instructions; child pin Sonnet 5.5; evidence `capture_command` = the exact driver invocation, `source_revision` = current HEAD sha at record time. Spine stage 5 reuses the check test's assertion helper (import it, do not duplicate); stage 6 imports landed U1 functions. Consumed outputs: U1 triage functions, U2 instruction wording (quoted in the seeded prompt), U5 CLI exit/JSON contract.

## 5. Do-not, reasons and exceptions

- Do not run a live session, build the consumer, commit fixtures, or hand-patch any recording. Reason: A records live in the lane; `.env` is absent here. Exception: none — a live run from this worktree is out of scope, report it as not attempted.
- Do not touch other spine stages, the runner, rules, state or instructions. Reason: other units own them. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not duplicate replay assertions between the check test and the spine. Reason: one helper, shared. Exception: same mismatch rule.
- Restated: code plus dry-run proof only because A runs the live session in the lane; no fixture commits because only the real recording lands; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write the check test first against a synthetic fixture in `$TMPDIR` (criterion 2 shape); run red, then green with a synthetic passing report.
2. Write the driver with `--dry-run` (criterion 1); paste dry-run output; verify the non-dry path code-reads against the sibling driver without executing it.
3. Add spine stages 5–6 importing the check helper and U1 functions; delete the two stand-ins (criteria 3, 6).
4. Validate check test + spine stages against synthetic fixtures via `RESIDUE_TRIAGE_FIXTURES=$TMPDIR/...`; confirm helpful failure with the env pointed at an empty dir.
5. Run section 7. Checksums: workflow scripts are outside the hook checksum tree, but the spine test edit needs its one `checksums.json` entry updated via this snippet (repo root): `bun -e "import {createHash} from 'node:crypto'; import * as fs from 'fs'; const p='.claude/hooks/checksums.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); for (const f of process.argv.slice(2)) { d.files[f]=createHash('sha256').update(fs.readFileSync('.claude/hooks/'+f)).digest('hex'); } d._generated=new Date().toISOString(); fs.writeFileSync(p, JSON.stringify(d,null,2));" tests/unit-outcome-spine.test.ts`.

Advisory size: about 3 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/workflow/scripts/check-residue-triage-proof.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1–6 hold with dry-run output and synthetic-validation results pasted. Report links each criterion to its test or evidence and states the live recording as not attempted by the worker. The spine commit carries the criterion-6 trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

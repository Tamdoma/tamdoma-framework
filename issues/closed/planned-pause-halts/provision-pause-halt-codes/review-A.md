# Review A: provision-pause-halt-codes

Base: `327272b92` (AKROGON_BASE). Reviewed head: `9658d20b9`. Commits: `8d93ca658` (test), `9658d20b9` (product).

## Verification

- `implementation/check-c-pause-1795105699713-920613.log`: P1 7 pass, 0 fail on `9658d20b9`.
- `implementation/check-c-lens-1795105704823-920821.log`: `bun run test:lens-connector` exit 0, `PASS halt-code-inventory`, 65/65 fixture cases, 56 pass in `test/`.
- `akrogon verify` on `9658d20b9`: green (report).
- No rerun: no code change since those runs, no specific concern.

## Criteria

1. Library and SKILL.md table both list `LENS_PROJECT_ID_PASTE_REQUIRED`, `MOCKUP_HOST_CNAME_REQUIRED`, `MOCKUP_HOST_PROPAGATION_PENDING` with matching names; each row has a meaning and next action; inventory check passes; Step 5's code is not `MOCKUP_HOST_UNREACHABLE`. Met; test cases plus condition reds (C-a, C-c) recorded in plan.md.
2. Steps 2, 4, 5 each name their code, `result: PARTIAL`, `coverage: { residue: [...] }` naming every later step, and a reply starting `HALT: <code>`. Final Step states DONE/complete vs the pause shape. Return keeps `DONE` / `Log:` and adds `HALT: <CODE>` / `Log:`. Met; C-b, C-d reds recorded.

Design exclusions held: doctor.md unchanged, no route split, no log-facts or hook change, no live Lens call. Step 5 keeps `LENS_RUNNER_COMMAND_FAILED` for real refresh failures.

Residue shape fits `.claude/skills/_shared/log-facts-contract.md:17` (residue requires PARTIAL; list non-empty). `HALT:` at column 0 of the reply matches `halt-signal.ts`.

Test reads only literal tokens (`HALT: X`, `result: PARTIAL`, the `residue` key, `Step N` references, the Return code blocks) and holds no expected code name. No test mocks the unit; no existing test changed, so no `Test-Change:` trailer needed.

## Docs

Changed behavior is described in SKILL.md and provision.md, both updated. `integrations/lens/README.md:122` (`promoted: false` is a success return) stays true. `local-business-website.md:1034` (provision is idempotent on re-entry) stays true. No `AREA.md` in the diff.

## Findings

Fixes: none.

- **N1 (Nit).** `SKILL.md` Handoff Requirements (`:137-142`) still says "Return only: DONE / Log:", while provision.md's Return now also gives a `HALT: <CODE>` reply. The same gap already existed for every halt in this skill (doctor's `MOCKUP_HOST_UNREACHABLE`, publish's halts), and the design owns only the Halt Codes table in SKILL.md. Deferred because it is pre-existing and out of the owned surface. A consumer provision run that replies `DONE` at a pause because of this line would promote it to a Fix.

## Verdict

nits

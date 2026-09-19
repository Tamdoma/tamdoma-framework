# Brief 5: live harness verification (criteria 5 and 7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing. This brief is verification-only: it changes no source files. If a run exposes a defect in the landed work, return a mismatch with evidence — do not patch source.

## 1. Goal

Produce the plan-D10 transcript evidence: one direct `dev-build-astro` run, one `dev-assemble-batch` run, one repair-spec batch run, and one network-blocked run, all via `claude -p` against a disposable fixture under `.temp/docs-lookup-points/`, with transcripts saved metadata-only under the authoritative leaf's `implementation/evidence/`.

## 2. Acceptance criteria

1. Fixture `.temp/docs-lookup-points/fixture/` is a minimal Astro project: `package.json` with an `astro` dependency, `astro.config.mjs`, `src/`, and `node_modules/astro/package.json` carrying `"version": "7.3.3"` so `installed:astro` resolves. Handoffs live under `.temp/docs-lookup-points/` and set `outputs.log_path` inside `.temp/`.
2. **Direct run**: `claude -p --dangerously-skip-permissions --output-format stream-json --verbose` from the worktree root, prompting a `Skill` tool call `skill="dev-build-astro"` with a handoff whose `route` is `data-extraction-prep` (runs `phases/environment-check` first, then halts on missing prep inputs — bounded). Transcript shows exactly one preload pass: one `connectors/context7` invocation per declared `docs:` entry (4 calls) inside environment-check Step 0. The run may halt afterward on missing inputs — that is expected and not a failure.
3. **Batch run**: a `dev-assemble-batch` handoff (`skill: "dev-assemble-batch"`, `work.items` = one `page` unit with a fixture `spec_path` and `output_path` under `.temp/`). Transcript shows zero connector invocations and two worker turns.
4. **Repair run**: a `dev-assemble-batch` handoff whose `work.items[0]` carries `repair.kind: failing_checks` and a `spec_path` fixture whose repair items raise an unavoidable version-sensitive question from turn-1 content (e.g., the flagged artifact uses `<ViewTransitions>`/an API removed in Astro 6+ while `installed:astro` is 7.3.3 — the worker cannot write the repair without resolving the current API). Transcript shows at most one lookup turn between the read turn and the write turn, and the written output reflects the looked-up answer.
5. **Network-blocked run**: repeat the direct run with a `curl` shim first on `PATH` (a `chmod 0755` script exiting 6 — lesson 2026-09-13: `writeFile` produces 0644, `execve` needs the exec bit). Transcript shows `DOCS_UNAVAILABLE` warnings for the preload entries and the run continues past preload — no halt caused by docs unavailability.
6. Saved evidence under `/home/ivan/Work/infra/tamdoma/framework/issues/open/docs-grounding/docs-lookup-points/implementation/evidence/`: per run, a transcript file with every `excerpt` field stripped (jq or sed pass — criterion 6 forbids excerpts in saved artifacts) plus a `summary.md` recording per lookup only `{library, source_id, requested_version, evidence_version, fetched_at}` and the turn counts. The fixture's `outputs.log_path` files are checked for excerpt absence (`grep -c excerpt` → 0 or only the field name in schema text).
7. No undeclared file reads in the batch/repair runs: the worker read only `work.items` paths (check the transcript's Read calls).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — the landed Step 0 preload (read the current file first)
- `.claude/skills/dev-assemble-batch/SKILL.md` — the landed turn contract
- `.claude/skills/dev-build-astro/SKILL.md` — `docs:` frontmatter, `routes:` (`data-extraction-prep` runs environment-check first)
- `.claude/skills/_shared/scripts/inject-context.ts` — handoff shape (`$schema: handoff-v1`, `skill`, `route`, `work.items[].{unit_type,spec_path,path,output_path,repair.kind}`)
- `issues/closed/batch-slot-pool/slot-pool-dispatch/implementation/brief-4.md` and `issues/closed/argument-kind/argument-kind-frontmatter/implementation/brief-5.md` — `claude -p` invocation pattern (in the registered checkout: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/...`)
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- New files only under `.temp/docs-lookup-points/` (gitignored) and the leaf's `implementation/evidence/` (authoritative checkout).
- Handoff shape: `{"$schema":"handoff-v1","skill":"<name>","route":"<route>","inputs":{...},"outputs":{"log_path":"<abs path under .temp>"},"work":{"items":[...]}}` for batch.
- `claude -p` prompt pattern (from the closed leaves): `Use the Skill tool: skill="dev-build-astro" args="<handoff-path>"`. Keep each run bounded: `--max-turns` or a prompt instruction to stop after environment-check is acceptable; the transcript only needs the preload visible.

## 5. Do-not, reasons and exceptions

- Do not edit any tracked source file — this brief is verification-only; a defect found is a mismatch return with evidence.
- Do not save raw transcripts containing `excerpt` values — strip them before saving (criterion 6).
- Do not run the full `dev-build-astro` build — the `data-extraction-prep` route bounds the run to environment-check plus a halt on missing prep inputs.
- Do not use `TAMDOMA_TEST_SPEC_ROOT` or patched hooks — the live run is the point (per the batch-slot-pool precedent).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B. Restated: verification only, metadata-only evidence, bounded runs; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. Build the fixture and handoffs under `.temp/docs-lookup-points/`.
2. Direct run; strip excerpts; check preload count = 4 (one per `docs:` entry).
3. Batch run; check zero connector calls, two turns, reads limited to `work.items` paths.
4. Repair run; check ≤1 lookup turn and output reflects the answer.
5. Network-blocked run; check `DOCS_UNAVAILABLE` warnings and no docs-caused halt.
6. Write `implementation/evidence/summary.md` + stripped transcripts; paste the per-run counts.

Advisory size: ~10 fixture/evidence files, under 40 turns. `claude -p` runs may take minutes each; that is expected.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c` (unchanged-code sanity), plus the `claude -p` invocations above.

## 8. Done-when, evidence and report

All criteria verified with per-run transcript counts pasted; evidence paths listed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

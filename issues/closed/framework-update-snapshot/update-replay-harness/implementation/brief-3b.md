# Brief-3b: adoption five-path revision (I8/N4)

## 1. Goal

Revise the adoption case in `.claude/skills/admin-factory-update/test/replay-consumer.ts` to the measured I8/N4 form (plan D14 as refined). Outcome: the full harness run on the acceptance consumer exits 0 with the adoption stage green.

Binding facts: worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-replay-harness`; plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/update-replay-harness/plan.md`; consumer `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`, pre-commit `22c894bc9`. The five owned paths: `.claude/settings.json`, `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. The consumer-owned sixth: `wrangler.jsonc` (edited 2026-07-28, absent from the release tree).

## 2. Numbered acceptance criteria

1. Adoption discovery asserts the five owned paths above are inside the exit-2 stop list (quoted verbatim in the report); the L1 stop triggers only if one of the five is missing, recording the actual list.
2. `--overwrite` completes with exit 0 and all five paths appear in the commit body (quoted verbatim in the report).
3. `wrangler.jsonc` is asserted absent from the stop list and byte-identical before and after `--overwrite` (hash comparison); the report states in one line that the consumer-owned sixth path was correctly excluded and untouched.
4. The full harness run on the acceptance consumer exits 0, writes `report.md` plus the three scenario JSONs, and prints the report plus its path. The report records the N4 correction (five owned plus one consumer-owned, not six in the list) with the discovery method.
5. Discovery uses range `git log --since/--until --name-only` with no path filter (plus owned-top filtering), never per-path `git log` without `--full-history`, which silently drops commits on this history (I8).

## 3. Read-first list

- Plan D14, I8, N4, L1 (path above).
- The landed `runAdoption` and `writeReport` in `test/replay-consumer.ts`: revise, do not rebuild.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Edit `.claude/skills/admin-factory-update/test/replay-consumer.ts` only: adoption discovery list (five pinned paths plus `wrangler.jsonc` exclusion check), `--overwrite` body assertion, report writer adoption section (containment quotes, exclusion line, N4 note). Reuse the existing stop-list parsing, `git log` range discovery, and report scaffolding from brief-3.
- No other files.

## 5. Do-not, reasons and exceptions

- Do not reintroduce a six-path containment assertion; reason: measured false, the sixth path is consumer-owned by design; exception: none.
- Do not weaken the five-path assertion (e.g. subset matching); reason: all five were verified present in the stop list; exception: none (L1 stop-and-record still applies if one is missing).
- Do not paste file contents into the report; reason: plan V5 allows paths and hashes only; exception: none.
- Do not change plan scope or an interface; return a mismatch with evidence instead; exception: a revised brief from B authorizing that change.
- Restated: five asserted, sixth excluded by check, paths not contents, mismatch over scope change unless B revises the brief.

## 6. Ordered steps

1. Read the section-3 files and landed adoption code (all criteria).
2. Revise discovery plus assertions (criteria 1-3, 5).
3. Run the full harness on the acceptance consumer; prove exit 0 with the adoption section green (criterion 4).
4. Run the section-7 command.

Advisory size: 1 file, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree. Changed-test command only:

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Acceptance invocation for evidence: `bun run replay:factory-update -- "/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning" 22c894bc9`.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. Report the exit code, the adoption verbatim quotes, the `wrangler.jsonc` exclusion evidence, the report path, and the changed-test result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 1 — prior-disavow-lookup U1: lib, scripts, builder, docs

Worktree: /home/ivan/.akrogon/worktrees/framework/prior-disavow-lookup-u1 (detached at 81addd4ae; the planned red-test commit is already on this HEAD — do not re-create it).

## 1. Goal

Implement plan.md decisions D1–D6 (leaf prior-disavow-lookup): the builder reads the prior disavow list only from the derived fixed place `seo/<site_slug>/disavow/`; `--prior-file` is deleted; three thin scripts cover resolve/record; subroutine and blueprint docs pin the ask-once and upload-confirmation contract.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <mp>` reads `seo/<site>/disavow/prior.txt` + `prior.yaml` derived from the manifest path (sibling of `backlink-pulls/`); carries prior lines verbatim into `disavow-cumulative.txt`; header gains `# prior status: <status>` and `# prior source: <source>`; `disavow_summary` gains `prior_status` and `prior_source`. No `readdir` of run folders, no `--prior-file` flag (unknown args must exit non-zero naming the flag).
2. `prior.yaml` schema `{status: uploaded|draft-not-submitted|none, source, date}`; inconsistencies halt `prior-meta-malformed`: unparseable yaml, unknown status, `none` with prior.txt present, non-none with prior.txt absent, missing keys. Recorded `none` and an absent place both render an explicit baseline (`# prior status: none` / `absent`, `prior count: 0`).
3. `resolve-prior-disavow.ts --manifest <mp>` prints JSON `{state: absent|present|none, place, prior_file?, status?, source?, date?}`; malformed meta halts non-zero.
4. `record-prior-list.ts --manifest <mp> --status uploaded|draft-not-submitted|none [--file <path>] --source <s> --date <iso>` writes the place atomically; `none` writes prior.yaml only and removes a stale prior.txt; non-none without a readable `--file` exits non-zero and writes nothing.
5. `record-prior-upload.ts --manifest <mp>` copies `<run_root>/disavow-cumulative.txt` → `prior.txt` and writes `prior.yaml` `{status: uploaded, source: "backlink-pulls/<run_id>", date: <today ISO>}`; missing cumulative exits non-zero writing nothing.
6. Docs updated per criterion list in section 6.

## 3. Read-first list

- `plan.md` D1–D6 at the leaf folder (authoritative shapes).
- `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` — prior block ~:640-670, `headerOf`, cumulative assembly, `disavow_summary`.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — `readJsonFile`, `writeJsonAtomic`, `writeTextAtomic` to reuse.
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` — RunnerHalt pattern and the `seo/<slug>/backlink-pulls/<run>/manifest.json` tail-segment check to repeat in the lib.
- `subroutines/analysis/disavow-tail-build.md`, `subroutines/phases/whole-skill-analysis.md` (:57 step 12), `subroutines/phases/whole-skill-review.md`, `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (disavow-tail-build table row), `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (:133-199).
- `js-yaml` is already a dependency (imported by build-disavow.ts).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

New files:
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/prior-disavow.ts`: export `priorDisavowDir(manifestPath)` (walk up three levels from `<run>/manifest.json`, require the `seo/<slug>/backlink-pulls/<run>` segment shape — reuse resolve-run-identity's check logic), `readPriorPlace(dir)`, `writePriorList(dir, {status, source, date, file?})`, `recordPriorUpload(manifestPath)`; error type with a code field callers map to HALT lines.
- `scripts/resolve-prior-disavow.ts`, `scripts/record-prior-list.ts`, `scripts/record-prior-upload.ts` — thin CLI wrappers (flag parse, call lib, print JSON result or `HALT: <code>`).

Edited:
- `scripts/build-disavow.ts` — delete `--prior-file`; strict argv (unknown flag → non-zero naming it); derive place via lib; read + validate prior.txt/prior.yaml; header + summary fields; keep `prior_file`/`prior_lines` (`prior_file` = `prior.txt` or null).
- `subroutines/analysis/disavow-tail-build.md` — drop the `prior_disavow` optional input (frontmatter + table); procedure gains: run `resolve-prior-disavow.ts`; on `absent` ask the operator ONCE — last uploaded list, last reviewed draft, or "none" — then run `record-prior-list.ts` with the answer; on `present`/`none` no question; invoke builder with `--manifest` only; HALT list gains `prior-meta-malformed`; verification checklist gains status/source header lines.
- `subroutines/phases/whole-skill-analysis.md` step 12 — one clause: resolve the fixed prior place via `resolve-prior-disavow.ts` before the builder invocation.
- `subroutines/phases/whole-skill-review.md` — after approval confirmation, before `finalize/promote-deliverable`: ask the operator whether they uploaded this run's `disavow-cumulative.txt`; on confirmation run `bun …/scripts/record-prior-upload.ts --manifest <manifest_path>`; absent confirmation the place is untouched. Add `seo/[site_slug]/disavow/` to `outputs_written` and the verification list.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — disavow-tail-build row: drop `prior_disavow?` input.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — one line under the review section: on operator-confirmed upload the cumulative list is recorded at `seo/<site_slug>/disavow/`.

Interface note: `--prior-file` deletion supersedes disavow-evidence-scope's produced interface; plan.md D2 already records this.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test, fixture.json, or recording file — planned tests live in the leaf commit and are A's surface; a red planned test with your code correct is a mismatch, never a test fix.
- Do NOT add config, fallbacks, env reads, or features beyond D1–D6.
- Do NOT change locked design decisions (exact host, two-detector gate, protected rules).
- Do NOT touch `.env` files.
- A conflicting requirement → return a mismatch with evidence; the exception is a revised brief from A.

Restated: mismatch over scope creep, no test edits, no unlisted features.

## 6. Ordered steps

1. `lib/prior-disavow.ts` (criteria 1–5 plumbing).
2. Three scripts (criteria 3–5).
3. `build-disavow.ts` (criteria 1–2).
4. Five doc edits (criterion 6).
5. Run the targeted commands below; fix within scope.

Advisory size: ~9 files, under 50 turns.

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` in the worktree first if node_modules is missing.

- `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/prior-disavow.test.ts` — all green.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts -t "fixed prior place"` — all green.
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` — new cases 09/10 green and docs assertions green; cases 03/04/05 may still be red (they use `--prior-file`; a later unit migrates them — not your scope).
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` full file: prior-using tests (`F6` and the protected-prior case) are expected red — another unit migrates them. Everything else must stay green.

## 8. Done-when, evidence and report

Commit your chunk on top of 81addd4ae in this worktree with a message like `feat(prior-disavow-lookup): fixed-place prior list plumbing and docs`. None of your changed files is test-matched, so no `Test-Change:` trailer is needed (blueprint/subroutine docs are not test paths).

Return with these four lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

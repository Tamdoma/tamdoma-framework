# Plan: reference-apply-port

Slot A synthesis, 2026-11-22. Leaf = port the Buffalo reference range of the website analytics apply onto framework HEAD.

## Constants

- `BUFFALO` = `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` (local clone, read only; do not write into it)
- `R0` = `f772a0b07028ace3cb50eb28ce0682e71f7f77f3` (`f772a0b07` in the diff range start sense)
- `R1` = `12d61837f6e77a9597b144a3f5ca0b974e924cae` — verified present in the clone
- `BASE` = `1533d719d7e2254d2cd61caca4cbff29057b46ae` (framework drift base)
- Worktree = `/home/ivan/.akrogon/worktrees/framework/reference-apply-port`, HEAD = `01569d27e7c` = `AKROGON_BASE`
- `SK` = `.claude/skills/arch-create-analytics-config`
- R1 diff derived live: `git -C "$BUFFALO" diff --name-status $R0..$R1` → 182 paths: 31 added, 142 modified, 9 deleted. Confirmed identical to the design's count.

## Decisions

- **D1 — Path classification.** The copy/merge/delete list is derived at run time, never hand-maintained: per path, `DELETE` when status `D`; `MERGE` when `git -C <worktree> log --oneline 1533d719d7..HEAD -- <path>` is non-empty or the path is one of the four R0-local-edit paths (three website blueprints + `.claude/hooks/tests/context-loading-coverage.md`); else `COPY`. Derived live this pass: **157 COPY, 16 MERGE, 9 DELETE** — matches the design's expected drifted set exactly.
- **D2 — Merge mechanics.** Each merge path gets `git merge-file -L framework -L base -L buffalo <worktree-path> <R0 blob> <R1 blob>` with `current` = the worktree file at HEAD. Trial run this pass: 14 clean, 2 conflicts (`SK/SKILL.md` catalog region only, and `context-loading-coverage.md`, which is regenerated anyway). A merged file may not contain `<<<<<<<`/`=======`/`>>>>>>>` markers.
- **D3 — `SK/SKILL.md` catalog resolution.** Keep e52c065536's four columns (`id | purpose | use when | multi-fit`); drop the rows `api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`; take R1's purpose and use-when text for the reworded rows (`api/check-credentials`, `api/gsc-site-check`, `apply/declined-import`, `apply/execute-run`, `decisions/container-type`, `output/security-hints`, `output/write-deliverables`, `prep/load-handoff`, `targeted/apply-change` among others); drop R1's `key inputs`/`key outputs` columns. No other SKILL.md region conflicts (verified: single conflict block, lines ~203-248).
- **D4 — Coverage file.** `context-loading-coverage.md` is never hand-merged: after all file writes and merges land, run `bun .claude/hooks/tests/scan-context-loading.ts` (no flag) to regenerate, then `--check` must exit 0. Ordering is mandatory: the scanner reads SKILL.md frontmatter targets (the file already reports `library-target-uncovered` for the three dropped subroutines at base).
- **D5 — package.json / bun.lock.** `zod` goes to `dependencies` as `"zod": "^4.6.5"` (matches the version the lockfile already resolves top-level `zod` to; the import lives in production script `apply-gtm-api.ts`). One new script `"test:analytics-config": "bun test --isolate ./.claude/skills/arch-create-analytics-config/test/"` added to `framework:verify:cheap`. `bun.lock` updated via `bun install` (not hand-edited); then `bun install --frozen-lockfile` must succeed. `bun test` on the directory picks up `*.test.ts` only; `run-fixtures.ts` is not a test file and stays driven by `test:consent-jurisdiction`. R1 touches neither `package.json` nor `bun.lock`, so both edits are leaf-local.
- **D6 — Merge preservation checker.** Per merged file the merged result must satisfy three marker assertions: every framework-added line since BASE that the merge must keep is present; every R1-added line is present; no framework-deleted line reappears. Realization: per-file marker lists in `implementation/report.md`, asserted with `grep -qF`; a `+`/`-` marker diff against framework HEAD per file is retained for the reviewer's `git merge-file` read. Deletion-only-drift files (`analytics-config-contracts.test.ts`, `implementation-guide.md.j2`) are proven by the no-reappear clause, not by added markers.
- **D7 — `.env.example` is a merge path.** The seat edits it only through `git merge-file` output; it holds placeholder names with no values (confirmed: `GOOGLE_OAUTH_*=` names already present at HEAD from the BASE..HEAD drift, blank). No `.env` file is opened.
- **D8 — No new committed tests.** Standing-design interpretation for this leaf: proof is the reference's own tests and self-tests plus existing framework scripts; the only new "test" surface is the `test:analytics-config` script itself (criterion 4, a product change). Criterion checkers are run-time commands recorded in the report, not committed test files.
- **D9 — No credentials needed.** `akrogon status` reports no `Missing:` env names; all proofs are local reads, `git` comparisons and self-tests.
- **D10 — Degraded-checker red evidence.** Checked-condition cases (below) were demonstrated at plan time by temporary violation inputs, all discarded; nothing temporary is committed.

## Checked conditions → cases (shown red at plan time)

Each plan decision was checked against every done-criterion condition it can break. Cases ran through `akrogon run-check`; logs are kept under `implementation/`.

- **D1/D2 → C1 (byte identity / absence).** The C1 checker (`/tmp/c1-check.sh` form; implementation inlines it) compares `git hash-object <worktree path>` to `git -C "$BUFFALO" rev-parse $R1:<path>` for every COPY path and asserts absence for every DELETE path. Red at plan time by true state: `check c1-byte-identity: 1` (166 failures: 157 MISSING/DIFFER + 9 PRESENT). A misclassified or missed path lands in exactly one bucket and is caught by that bucket's assertion; a path that should merge but was copied fails byte identity. Cannot-reachably-break: none — derivation is mechanical from the two git queries.
- **D2/D3/D6 → C2 (every R0..R1 hunk + every framework change kept).** Degradation case demonstrated: merged `.env.example` with framework-only line `EMDASH_ADMIN_PASSKEY=` deleted fails the marker checker — `check c2-merge-degraded: 1` ("LOST framework line: EMDASH_ADMIN_PASSKEY="); the intact merge passes — `check c2-merge-good: 0`. The SKILL.md catalog resolution is reviewer-read (criterion text: "catalog matches the resolution in What"); the assertable part is columns = 4 and the three dropped ids absent.
- **D4 → C2 (`scan-context-loading.ts --check` exit 0).** Degradation case: appended garbage line to the coverage file → `check c2-coverage-check-degraded: 1` reporting `coverage-drift` plus the three `library-target-uncovered` entries for the dropped subroutines. Restored byte-identical; worktree clean. This also confirms the gate cannot pass while SKILL.md still names removed subroutines.
- **D5 → C4 (script runs, exits 0, listed in cheap; zod declared; frozen install succeeds).** Command form proven at base: `bun test ./.claude/skills/arch-create-analytics-config/test/` → `check c4-sk-test-form-2: 0` (22 pass at base; more after `apply-gtm-api.test.ts` lands). First attempt failed `Cannot find package 'js-yaml'` — worktree had no `node_modules`; resolved by `bun install --frozen-lockfile`, not a proof problem. Cheap-listing is a grep assertion on `package.json`.
- **C5 (no file names a removed path).** Degradation case by true state: the bound grep reports exactly the 4 base files that still name removed paths → `check c5-removed-names: 1`. Post-port all four are COPY paths whose R1 blobs carry none of the names (verified: zero matches in R1's whole `.claude/` tree), so the check goes green without extra edits.
- **C3 (named checks exit 0).** Conditions are exit codes of named commands only; no decision can break them silently — a red command is its own report. No dedicated violation case; any red is investigated against framework drift per the standing line, never fixed by regenerating fixtures.

## Read-first paths

- `docs/reference-index.md` (grounding index); `.claude/skills/AREA.md`, `.claude/hooks/AREA.md` only if an interface question appears.
- `learnings/LESSONS.md` — no lesson changes this plan; 2026-11-21 async-expect lesson is irrelevant (no `.rejects` test written).
- Buffalo blobs (read-only): `git -C "$BUFFALO" show $R0:<path>` / `$R1:<path>` per merge path; `git -C "$BUFFALO" diff $R0..$R1 -- <path>` per merged file for the R1-hunk marker list.
- Framework drift markers: `git diff 1533d719d7..HEAD -- <path>` per merged file (surviving lines to assert).
- `.claude/hooks/tests/scan-context-loading.ts` — `--check` semantics verified (line ~241: writes only without flag).
- `.claude/skills/_shared/libraries/secret-env/index.ts` — exports `resolveSecret`, `readSecret`, `registerSecret`, `redact`; the copied `_shared/libraries/google-api/index.ts` imports exactly these as `../secret-env`. API matches; no edit needed.
- `package.json` — scripts list verified; all criterion-3 names exist at base (`contracts:verify`, `validators:verify-secret-env-index`, `skills:typecheck`, `hooks:typecheck`, `test:open-event-items`, `test:wiring-checks`, `test:consent-jurisdiction`, `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:offer-import-gate`); `prepare-offer-import.js --self-test` has no script and runs directly; no `zod` entry at base.
- `tsconfig.skills.json` covers `.claude/skills/**/*.ts` → new `scripts/*.ts`, `google-api/index.ts`, `test/*.ts`; `tsconfig.hooks.json` covers `.claude/workflow/**/*.ts` → `run-execute-branch-live.ts`.

## Interfaces needed

- `createGoogleClient`, `GoogleApiHalt`, `GoogleClient`, `JsonObject`, `JsonValue` — self-contained inside the copied `_shared/libraries/google-api/index.ts`.
- `resolveSecret`, `registerSecret`, `redact` from `../secret-env` — confirmed present at HEAD.
- `gtm-import-rules.js` (default import) — already in `SK/scripts/` at HEAD.
- `node:test` conventions inside copied `*.test.ts` — bun:test compatible; proven by the green base run of the same directory.

## Units and waves

Serial ordering exists between waves only. Units in one wave own disjoint paths and share no test resource.

### Wave 1

- **U1 — Copy paths.** Owns: the 157 COPY-listed paths (all `A` paths and all `M` paths with no framework drift), including the 128 `SK/scripts/fixtures/` files (copied, never regenerated). Write each from `git -C "$BUFFALO" show $R1:<path> > <worktree path>` creating parent dirs. Dependencies: none.
- **U2 — Deletions.** Owns: the 9 DELETE paths — `git rm` each. Dependencies: none.
- **U3 — Merge paths.** Owns: the 16 MERGE paths minus `context-loading-coverage.md` (i.e., 15 files: 12 clean merges + `SK/SKILL.md` conflict resolution per D3 + `context-loading-coverage.md` excluded to U4). Wait — final: 15 files, SKILL.md included. Dependencies: none.
- **U5 — package.json / bun.lock.** Owns: `package.json`, `bun.lock`. Edits per D5; `bun install` runs after the file write, producing `bun.lock`. Dependencies: none (disjoint paths; `bun install` must not run concurrently with U1's writes in the same worktree — if slotted in wave 1 it runs last).

### Wave 2

- **U4 — Coverage regen.** Owns: `.claude/hooks/tests/context-loading-coverage.md`. Run `bun .claude/hooks/tests/scan-context-loading.ts`. Prerequisite: U2+U3 landed (dropped subroutine names gone from frontmatter/catalog) — the scanner verified to fail while they remain.
- **U6 — Verification.** Owns: nothing new; runs the criterion proofs and records `implementation/report.md`. Prerequisite: U1-U5 all landed. Commands:
  1. C1 checker (below) → `akrogon run-check --name c1-byte-identity`.
  2. Per-file merge marker assertions + `git merge-file` results saved for review → `akrogon run-check --name c2-merge-markers`; `bun .claude/hooks/tests/scan-context-loading.ts --check` → `akrogon run-check --name c2-coverage-check`.
  3. The ten criterion-3 commands, each its own `akrogon run-check --name c3-<name>`.
  4. `bun run test:analytics-config`, `grep -n 'test:analytics-config' package.json` inside the `framework:verify:cheap` line, `grep '"zod"' package.json`, `bun install --frozen-lockfile` → `akrogon run-check --name c4-*`.
  5. C5 grep → `akrogon run-check --name c5-removed-names` must report zero hits.
  6. Hash-comparison path list and per-file merge diffs written into `implementation/report.md` (criterion-1 "recorded in the report", criterion-2 reviewer material).

## Criterion → proof map

- **C1 (byte identity / absence):** `bash` over `/tmp/rap-copy-list.txt`-derived list (derivation repeated live at implementation, not hardcoded): `git -C "$BUFFALO" rev-parse $R1:<p>` vs `git hash-object <worktree>/<p>`; `test ! -e` for deletes. Boundary: the real worktree files vs R1 blobs. Before: 166 failures (kept: `check-c1-byte-identity-*.log`). After: 0. Size: seconds. Rerun trigger: any file write under the path list. Catches: wrong classification, truncated copy, missed delete.
- **C2 (merges keep both sides; catalog; coverage check):** per-file marker assertions (D6) + saved `git merge-file` outputs for reviewer read; `bun .claude/hooks/tests/scan-context-loading.ts --check` exit 0. Boundary: merged worktree file vs its two ancestors' marker sets. Size: seconds each. Rerun: any merge re-run or SKILL.md edit. A dropped framework line or dropped R1 hunk fails its marker (`c2-merge-degraded` demo).
- **C3 (named gates exit 0):** `bun run contracts:verify`, `bun run validators:verify-secret-env-index`, `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run test:open-event-items`, `bun run test:wiring-checks`, `bun run test:consent-jurisdiction`, `bun run test:gtm-import-gate`, `bun run test:analytics-apply-gate`, `bun run test:offer-import-gate`, `node SK/scripts/prepare-offer-import.js --self-test` printing `[PASS]`. Size: seconds to a couple minutes total. Rerun: any product file write. All runners exist at base.
- **C4 (script + zod + frozen install):** `bun run test:analytics-config` exit 0 (runs the new script against the landed test dir); assertion that the script name appears in the `framework:verify:cheap` line of `package.json`; `grep '"zod"' package.json`; `bun install --frozen-lockfile` exit 0. Size: seconds. Rerun: package.json/bun.lock/test-dir change.
- **C5 (no removed-path references):** `grep -rlnE '<9 names>' .claude/ | grep -vE '^\.claude/workflow/scripts/fixtures/|\.jsonl$'` — zero output. Exclusions per criterion text (fixtures dir + `*.jsonl` recordings, which intentionally name removed paths). Size: seconds. Rerun: any `.claude/` write.

## Implementation notes

- 2026-11-22: Waves regrouped to the 3-per-wave cap — U5 (package.json/bun.lock) moved to wave 2 with U4; disjoint paths, no shared resource. Wave 1 = U1, U2, U3; wave 2 = U4, U5; A then runs U6 verification serially in the lane.
- 2026-11-22: `Test-Change:` citations for the modified test-matched paths (the four `.claude/hooks/tests/*` files, `SK/test/{click-selector,declined-import}.test.ts`, and any M/D `fixtures/` paths that land modified rather than new) are carried in one trailer-only commit on the leaf branch, the sanctioned no-empty-commit exception; no branch commit touches them at plan time.
- 2026-11-22: Refresh at implement start found the branch already at `origin/main` (`01569d27e7c` = `AKROGON_BASE`); classification re-derived on that head: 157 copy / 16 merge / 9 delete, unchanged.
- 2026-11-23: Amended brief C1 and design D10 O1 require the unpublished-draft guard and its regression. Compare the resource collections in the live and latest GTM snapshots, including custom templates, then prove a template-only draft does not publish with the existing apply test runner and compare the two excepted paths to R1.

## Checklist — affected docs

- `SK/SKILL.md` — catalog resolution (D3).
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated (D4).
- `.claude/docs/analytics-tracking.md` — merged.
- `SK/kit/{config-schema.yaml,contracts.md,quickref.md}`, `SK/kit/templates/implementation-guide.md.j2`, `SK/kit/templates/README.md`, `SK/libraries/goal-event-mapping.md`, `SK/subroutines/output/write-deliverables.md`, `SK/subroutines/apply/execute-run.md`, `SK/subroutines/prep/*.md`, `SK/subroutines/{api,apply,decisions,planning}/*` — ported content (copy or merge).
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — merged; framework's deferred `gtm.js` must survive.
- `.claude/skills/_shared/subroutines/{README.md,connectors/_principles.md,connectors/setup/google-oauth.md,mapping/goal-to-gtm.md}` — whole-copied from R1.
- `.claude/workspaces/website/blueprints/{ecommerce,local-business,national-brand}-website.md` — merged.
- `docs/reference-index.md` — unchanged (index lines unaffected).
- `.claude/agents/` — no agent doc affected (none names the removed paths; C5 grep covers).
- `package.json` — scripts + dependency; `bun.lock` — regenerated entry.
- `.env.example` — merged (placeholder names only, D7).

## Blockers

None. No `Missing:` env names; no grants exercised; Buffalo clone read-only as required; all proof commands run against machinery that exists at `AKROGON_BASE`.

## Open limitation (kept)

- The reference publish itself and the live readback belong to leaf `buffalo-live-readback` (excluded per design). This leaf ships byte-identical scripts only; criterion checks never call Google.
- `Link Click - Call Now` under deferred `gtm.js` is unmeasured (design 2a, record only).
- Whether Tag Manager refuses a second same-named resource is unobserved (design correction); recorded in chart off-route, not a leaf criterion.

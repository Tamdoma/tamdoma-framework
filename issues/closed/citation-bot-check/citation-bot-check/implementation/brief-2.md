# Brief 2: rewrite discovery step 7 to defer to the build's rejection rule

## 1. Goal

Implement plan decision D2: Procedure step 7 of `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` stops listing bot-check/error-page tokens and stops asking the worker to classify fetched titles. `build-pools.ts` becomes the only copy of the title rule.

## 2. Acceptance criteria

1. Step 7 keeps the probe instruction (run `bun scripts/probe-source.ts --url <https-url>` once per candidate, paste `http_status`, `final_url`, `fetched_title`, `probed_at` into `probe`) and the `PROBE_TRANSPORT_FAILED` drop.
2. Step 7 contains no bot-check or error-page token strings: none of `attention required`, `just a moment`, `verify you are human`, `checking your browser`, `access denied`, `forbidden`, `not found`, `page not found`, `403`, `404` appear in the numbered step-7 text (bounded by `7. ` and `8. ` lines). It also no longer instructs the worker to classify fetched titles itself.
3. Step 7 names `POOLS_SOURCE_REJECTED` and instructs the worker to run the build, drop or replace every citation the halt names in the observations, then rebuild — matching finalize `build-pools-file.md` step 4's remedy wording.
4. The committed doc test `discovery step 7 names the POOLS_SOURCE_REJECTED halt and drops the copied token lists` in `test/build-pools.test.ts` turns green.
5. No other numbered step or section changes; steps outside 7 keep every token reference they already have (the tokens are only banned inside step 7's bounds, but steps 3/9 don't contain them anyway — verify nothing else moves).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — step 7 is the owned text.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — step 2's build command block and step 4's `POOLS_SOURCE_REJECTED` halt/recovery wording to mirror (drop or replace named candidates in the observations, never edit `citations.json`, then rerun).
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` describe `discovery step 7 worker instructions (plan D5)` — the committed test you satisfy, never edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` only.
- Change: rewrite numbered item 7 only. Keep it one numbered item matching the file's style. Suggested shape (adjust wording, keep function): probe every candidate via `bun scripts/probe-source.ts --url <https-url>`, paste the printed JSON fields into `probe`; a citation without probe output fails the build schema; a transport failure (`PROBE_TRANSPORT_FAILED`, no HTTP response) drops the candidate and records nothing; any candidate the build rejects halts it as `POOLS_SOURCE_REJECTED` naming `url -> reason`, and the remedy is dropping or replacing the named candidates in `pool-observations.json` then rerunning the build.
- No prerequisite chunks; no shared test resource. Sibling unit U1 edits `build-pools.ts` in its own worktree.

## 5. Do-not, reasons and exceptions

- Do not list the token strings anywhere in step 7 — the doc copy is the drift source this leaf deletes; the committed test fails on any token presence, including quoting the rule. Exception: none.
- Do not keep a "drop if the title looks like a bot check" instruction — the build owns that verdict now; worker-side classification is the defect. Exception: none.
- Do not remove the probe instruction or transport-failure handling — criterion 4 keeps them. Exception: none.
- Do not edit steps 1–6 or 8–9, `build-pools-file.md`, `build-pools.ts`, or any test — out of scope; tests are committed and owned by A. A red or wrong test after correct doc text is a mismatch return. Exception: a revised brief authorizing it.

Restated: scope is step 7's prose only; return a mismatch with evidence instead of changing scope or tests.

## 6. Ordered steps

1. Read the current step 7 and finalize `build-pools-file.md` steps 2 and 4.
2. Rewrite step 7 per criteria 1–3. (Criteria 1–3.)
3. Run the targeted command in section 7; it must be green. (Criterion 4.)
4. Re-read the full file once: no other step moved, the token strings appear nowhere in step 7's bounds. (Criterion 5.)
5. Commit only `search-pools-citations.md` with message `docs(discover-providers): step 7 defers citation rejection to the build's POOLS_SOURCE_REJECTED` (or equivalent). Return the commit id.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run through `akrogon run-check`, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'step7-doc' -- bun test -t 'step 7' ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`

No dependencies are needed beyond the checkout (the test reads a markdown file); if a module resolution error appears, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold, the doc test passes, the commit exists, and the report below is filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

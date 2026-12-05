# Sub-brief 3 (U3): subroutine docs and the csp security guide follow the discovery shape

## 1. Goal

Implement plan decision D5: the five docs stop teaching `--embed` and the hand-run freshness pre-check, and teach the note-writing rule — each provider-embed note is written as `<project>/csp-embed-<provider>.json` and the compile discovers it. A parallel gate-registration unit registers `csp-freshness` in the same wave; your edits are the doc half of that registration.

## 2. Numbered acceptance criteria

1. `subroutines/phases/setup.md` (~line 88, the `**Pre-build CSP policy:**` paragraph):
   - Drops `[--embed <note path>]...` from the inline invocation text and drops `and one `--embed <note path>` per provider-embed note` from the prose.
   - Replaces it with the note rule: each provider-embed note is written as `<project>/csp-embed-<provider>.json` and the compile discovers it by name (same discovery class as the font notes the paragraph already describes). The paragraph must contain the string `csp-embed-`.
   - Repoints the freshness sentence at the end: instead of `the `csp-freshness` check in `phases/post-build-gate` (`verify-csp-freshness.ts`)`, it states the gate registry runs `csp-freshness` on the build-verify route. Keep the CSP_STALE/HEADERS_STALE return-to-build-owner meaning.
   - The string `--embed` must not appear anywhere in the file afterward.
2. `subroutines/phases/build-verify.md`: drops the `[--embed <note.json>]... \` line from the Step 1 command block and drops the `one `--embed` per provider-embed note as in the setup contract` clause (the sentence at ~line 164-165 — reword it so `--analytics`/`--forms` guidance survives, e.g. notes are discovered as in the setup contract). The string `--embed` must not appear in the file afterward. Everything else in the command block (`--writer-content`, `--compositions`, other flags) stays byte-identical — `page-data-build-entry-docs.test.ts` pins them.
3. `subroutines/phases/post-build-gate.md`:
   - Deletes the whole `**CSP evidence pre-check:**` paragraph (~line 205) and its ```bash command block (~line 208).
   - The build-entry sample block (~line 190-200) loses the `[--embed <note.json>]... \` line and the `repeat --embed once per provider-embed note` clause loses its embed half (keep the `--bundle-root/--map-path/--design-system` guidance).
   - The descriptive gate bullet `- `csp-freshness` proves the built CSP evidence ...` (~line 130) STAYS — it documents the gate and names no `scripts/` path. Verify: no line in the file may contain both `scripts/` and `verify-csp-freshness.ts` (the one-gate-path scan asserts this).
   - The report-checklist line `- [ ] `csp-freshness` found the `csp` block ...` (~line 238) gains build-verify scoping: reword it to make clear this check applies on the build-verify route, where the gate registry runs it (e.g. prefix `On the build-verify route, `csp-freshness` ...`). Keep its PASS/FAIL shape.
   - `HEADERS_STALE` must still appear in the file (`csp-build-materialization.test.ts` pins it — the descriptive bullet already carries it).
4. `subroutines/phases/whole-skill-default.md`: drops the `[--embed <note.json>]... \` line from its build-entry block (~line 1147), drops the `and one `--embed` per provider-embed note as in the setup contract` clause (~line 1158 — reword as in build-verify so analytics/forms guidance survives), and deletes the `csp-freshness` checklist line (~line 1224) entirely — the default route never runs the gate. The string `--embed` must not appear in the file afterward.
5. `libraries/csp-security-guide.md`:
   - The contribution-model bullet `provider-embed notes contribute iframe/script/fetch origins` gains the note rule: each provider-embed note is written as `<project>/csp-embed-<provider>.json` and discovered by name (the file must contain `csp-embed-`).
   - The sample invocation drops the `--embed <embed-note.json>` line.
   - The freshness description drops `[--embed <note>]...` from its inline command and corrects the now-stale `same input flags as the pre-build run` claim: the gate registry passes the bound analytics/forms inputs and the script discovers notes by name. Also correct any sentence still framing freshness as a hand-run post-build step — it runs through the gate registry on build-verify (sibling-claims lesson: grep the file for `csp-freshness` and `verify-csp-freshness` after editing and fix every stale sibling sentence).
   - The string `--embed` must not appear in the file afterward.

Proofs: the planned tests under section 7. A worker writes and edits no test: a planned test that is wrong or red returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (~line 88)
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` (~lines 140-180)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (~lines 125-145, 185-240)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (~lines 1135-1230)
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (~lines 50-75)
- `.claude/hooks/tests/csp-build-materialization.test.ts` and `.claude/hooks/tests/one-gate-path.test.ts` — the doc-pinning contracts (do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (exactly these five):
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md`
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`

Interfaces consumed by other units: none (docs). Your edits pair with the parallel gate-registration unit: after both land, `one-gate-path.test.ts`'s registry scan passes because the freshness script is a registry gate and no prose line runs it.

Chunks that must land first: U1 (already in the lane commit your worktree is created at — verify `write-policy.ts` treats `--embed` as removed). Shared test resources: none. Creation commit: 6bb5438483996889f89d5a36dd5719198eccab1c

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked proofs; a red or wrong planned test is a mismatch back to A with evidence.
- Do not edit `verification-gates.json`, any script, or any file outside the five owned paths; the exception is a revised brief from A.
- Do not delete the descriptive `csp-freshness` gate bullet in post-build-gate.md or the whole-file HEADERS_STALE documentation: pre-existing pinned claims. Do not touch the variant parity step or any other gate prose.
- Do not reword beyond what the criteria require: every uninvolved sentence stays byte-identical (doc-pinning tests assert content presence; gratuitous rewrites risk breaking them).
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because tests are the leaf's contract, scope boundaries keep the wave cherry-pickable, and no human answers a seat's command; the only exceptions are the mismatch-return path and the reset-before-return rule above.

## 6. Ordered steps

1. Read the five docs at the regions in section 3.
2. Edit setup.md (criterion 1), build-verify.md (criterion 2), post-build-gate.md (criterion 3), whole-skill-default.md (criterion 4), csp-security-guide.md (criterion 5).
3. Self-check: `rg --hidden -l -- '--embed' .claude/skills/dev-build-astro/subroutines .claude/skills/dev-build-astro/libraries` prints nothing (in your worktree the parallel unit's registry entry is absent, so `one-gate-path`'s scan passes too).
4. Install dependencies and run section 7's commands; all green.
5. Commit once and return.

Advisory size: 5 files, under 25 turns.

## 7. Commands

Run inside your worktree after installing dependencies (once):
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Targeted tests:
- `akrogon run-check --name u3-materialization -- bun test --isolate ./.claude/hooks/tests/csp-build-materialization.test.ts`
- `akrogon run-check --name u3-compiler-scan -- bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`
- `akrogon run-check --name u3-one-gate-path -- bun test --isolate ./.claude/hooks/tests/one-gate-path.test.ts`
- `akrogon run-check --name u3-entry-docs -- bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts`
- `akrogon run-check --name u3-page-plan-docs -- bun test --isolate ./.claude/hooks/tests/page-plan-flag-docs.test.ts`

All five must be fully green in your worktree (U1 is already landed at your creation commit, so the scan test passes once the docs are clean).

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Done when: criteria 1-5 implemented; all five section-7 suites green. Report: paste the `check <label>:` lines and a one-line result per criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

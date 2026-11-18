# Brief 1 — redirect-region U1: emit-map region emission

## 1. Goal

`emit-map.ts` writes the approved map's rules inside a marked region of `public/_redirects` — between the lines `# tamdoma:redirects:begin` and `# tamdoma:redirects:end` — keeping every other line byte-exact, refusing marker violations and same-source conflicts before writing, and writing atomically. Plan decisions D1, D2, D2a, D2b, D2c. Leaf issue #675.

## 2. Acceptance criteria

1. Emitting into a file holding comments, blank lines, a `200` rewrite, a splat, a `302` and a 4-field conditional rule leaves every one of those lines byte-identical; the region sits immediately before the first non-blank non-`#`-comment line.
2. Re-emitting the same map changes no byte.
3. Missing file or empty file: output is exactly `begin + rules + end` (LF newlines).
4. A foreign line identical to a region rule stands (no refusal).
5. A foreign 3-field line whose first field literally equals a region source but whose full trimmed line differs refuses: non-zero exit before any write, stderr names both lines and `redirect-map-review`, file unchanged.
6. Unclosed `begin`, repeated `begin`, or a stray `end` refuses with the same no-write guarantee and stderr naming `line <N>` (1-based line of the violating marker).
7. `emit-map.ts` exports `REGION_BEGIN` and `REGION_END` bound to the exact marker strings above.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` (the file you change)
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `writeJsonAtomic` pattern, `readSchemaValidated`, `collectAstroRoutes`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — the committed criterion tests (section "redirect-region criterion tests", helpers `regionBlock`, `emitTo`, `REGION_BEGIN/END`, `REGION_LINES`, `FOREIGN`)
- `ponytail.md` in the implement-issue skill folder style: minimum code, reuse what exists

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-redirects/scripts/emit-map.ts`, `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md`. No shared test resource. Depends on: none. Worker worktree created at commit `cfe6d34e18` on branch `redirect-region` — this HEAD already contains the committed tests; do not touch them.

`emitRedirects(approvedPath, outputPath, pagesRoot)` keeps its signature and its `RenderedRedirects` return; `renderRedirects` is unchanged (it returns bare rule lines used elsewhere). The emitted file format:

```
# tamdoma:redirects:begin
<rendered lines>
# tamdoma:redirects:end
```

Region lines are `rendered.content` verbatim (LF, may be empty → block is still emitted). Merge algorithm: read file (missing = empty string); scan marker lines by trimmed whole-line equality; throw on unclosed/repeated/stray markers naming `line <N>` and the marker text; conflict-check foreign lines (exactly-3-field lines only, literal first field, literal full trimmed line); splice in the new region replacing an existing one in place, or insert before the first non-blank non-comment line, or append at end (prepend `\n` first if a non-empty file lacks a trailing newline). Write via `<outputPath>.tmp` + `fs.renameSync` after `fs.mkdirSync(dirname, {recursive:true})`. Emit refuses (throws) before the tmp write on every violation, so the original file is untouched.

Conflict rule detail: compare field one literally (no normalization); identical full trimmed line is allowed. Only outside-region lines with exactly 3 whitespace-separated fields participate.

## 5. Do-not, reasons and exceptions

- Write or edit no test file: tests are A's and already committed; a planned test that stays red once your code is correct is a mismatch you return, never a fix. Exception: none.
- Do not change `renderRedirects` behavior or its return shape (other scripts import it). Exception: none.
- Do not read or write `.env*`. Do not run `git stash` in any form — worktrees share one stash; to set work aside, commit it and `git reset --soft cfe6d34e18` then make your one returned commit. Exception: none.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>` if ever needed.
- `emit-map.md` documents the new contract; do not update other docs.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read `emit-map.ts` and the new test section in the fixtures file.
3. Implement the region merge in `emit-map.ts` with the marker exports.
4. Update `emit-map.md` to state the region, placement, identical-foreign allowance, same-source refusal with `redirect-map-review`, and atomic write.
5. Run the fixture suite (section 7); emit-side assertions in the new tests must pass. Verifier-side assertions in shared tests stay red in your worktree (U2 lands separately) — that is expected, not your failure.
6. Commit your changes as ONE commit on the detached HEAD (WIP + `git reset --soft cfe6d34e18` + single commit is fine).

Advisory size: about 2 files and under 12 turns.

## 7. Commands

Run from your worktree; cite `check <label>: <exit> <path>` lines:

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-region/redirect-region --name u1-fixtures -- bun run test:redirect-continuity:fixtures`

Also acceptable for probing: `bun .claude/skills/dev-build-redirects/scripts/emit-map.ts --approved <f> --output <f> --pages-root <d>` on scratch files. No `akrogon verify`, no other `checks` commands — those are A's.

## 8. Done-when, evidence and report

Done when: emit-side asserts pass (`region emission keeps foreign lines byte-exact above the first rule`, `a second emission of the same map changes no byte`, `a missing or empty _redirects ends up holding the region only`, plus the emit halves of `a foreign line identical…`, `a same-source foreign rule…`, `unclosed and repeated region markers…`), `emitMapModule` exports the marker constants, `emit-map.md` updated, one commit on `cfe6d34e18`. Report: commit id, the cited `check` lines, pasted summary `Redirect continuity fixtures: N passed, N failed`, which asserts pass and which remain red pending U2, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

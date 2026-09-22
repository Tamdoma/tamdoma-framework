# Plan: release-producer (synthesis, direct)

Direct synthesis from `brief.md` + `design.md` + live checkout at base `5234db466`. `debate: no`, so no positions or rebuttals to integrate. No brief/design conflict found.

Count note: design cites 6,276 `i/lf` including `issues/`; the scoped check excluding `issues/` shows 4,418 `i/lf` + 19 `i/none`. Same tree, different scope, no conflict.

## Decisions

- D1: Delete `muse-audit.md` with `git rm muse-audit.md`. Nothing else moves.
- D2: Reword one parenthetical in `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md:5` from `(muse-audit-fixes)` to `(muse audit fixes)`. This is the only `muse-audit` substring match outside the deleted file, and criterion C2 is a literal substring grep. Evidence section untouched, LESSONS.md link intact, no test references the slug.
- D3: The EOL verdict is the exact criterion command `git ls-files --eol -z -- . ':(exclude)issues'`. Synthesis-time result is clean (zero `i/crlf`, zero `i/mixed`), so the expected outcome is an evidenced no-op recorded in the report.
- D4: Renormalization runs only if the worker's before-check finds `i/crlf` or `i/mixed`, only on exactly those paths via `git add --renormalize -- <paths>`, and stays staged apart from the deletion so the merge slot can commit it first; criterion C3 is then verified on that commit. If the check is clean, no renormalization step exists and C3 passes vacuously.
- D5: Touch nothing else. `.github/workflows/release-branch.yml` is read-only (publishes main minus `issues/`). No change to `.gitattributes`, `architecture.md` (owned by snapshot-updater), the updater skill or its tests, any consumer repo, anything under `issues/` or the spec tree.
- D6: Credentials: none named by brief or design. No env check to run.

## Read-first

1. `brief.md`, `design.md` in this leaf folder (authoritative).
2. `docs/reference-index.md` (grounding index).
3. `.gitattributes` (`* text=auto eol=lf`).
4. `.github/workflows/release-branch.yml` (release = main minus `issues/`, read-only).
5. `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md` (the one referencing line).
6. `package.json` scripts `hooks:verify`, `contracts:verify`.

## Interfaces needed

None. Commands used: `git ls-files --eol`, `git grep`, `git rm`, conditional `git add --renormalize`, `bun run hooks:verify`, `bun run contracts:verify`.

## Acceptance criteria (from brief; implementation derives checks from these)

- C1: `git ls-files --eol -z -- . ':(exclude)issues'` shows no entry whose index column is `i/crlf` or `i/mixed`. Output recorded in the report before and after any renormalization, no-op stated when nothing changed.
- C2: `muse-audit.md` absent from the tracked tree; `git grep -n muse-audit -- . ':(exclude)issues'` returns nothing.
- C3: If a renormalization commit exists, `git diff -w --stat <parent> <that commit>` is empty; the deletion is verified separately by C2.
- C4: `bun run hooks:verify` and `bun run contracts:verify` pass; the leaf diff contains no path under the spec tree or `issues/`.

## Ordered checklist

- A1 (C1, before): Run `git ls-files --eol -z -- . ':(exclude)issues'`, render with `tr '\0' '\n'`, capture full output. Assert no `i/crlf` or `i/mixed` in the index column. The 19 `i/none` entries (empty `.gitkeep` files plus two empty `attended` fixtures) are accepted per brief. Record output verbatim in the report.
- A2 (C2): `git rm muse-audit.md`.
- A3 (C2): In `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md`, change only `(muse-audit-fixes)` to `(muse audit fixes)` on line 5.
- A4 (C2): `git grep -n muse-audit -- . ':(exclude)issues'` must exit 1 with no output. `git ls-files -- . ':(exclude)issues' | grep -x muse-audit.md` must be empty, which proves the release tree (main minus `issues/`) cannot carry the file.
- A5 (C1, C3, conditional): If A1 found hits, run `git add --renormalize -- <exactly those paths>`, verify `git diff --cached -w --stat -- <paths>` is empty, re-run A1 clean, and record the path list plus the instruction that the merge slot commits the staged renormalization first and the deletion second. If A1 is clean, record "no renormalization; EOL no-op" and note C3 has no renormalization commit to verify.
- A6 (C4): `bun run hooks:verify` and `bun run contracts:verify` pass. `git status --short` shows no path under `issues/` or the spec tree.
- A7 (C1): Report contains the before/after EOL output verbatim with the no-op stated when nothing changed.

Fuzzy terms resolved against live evidence: "tracked index that names it" — no index file names `muse-audit.md`; the only match outside the file itself is the history provenance line handled by D2. `.temp/muse-audit-infra.md` (mentioned inside the deleted file) is untracked; no action. `PROTECTED_ROOT_ARTIFACTS` has no `muse-audit` entry, so no root-artifact fixture breaks.

## Verification (concrete)

```sh
git ls-files --eol -z -- . ':(exclude)issues' | tr '\0' '\n' | grep -E 'i/(crlf|mixed)' ; test $? -eq 1
git grep -n muse-audit -- . ':(exclude)issues' ; test $? -eq 1
git ls-files -- . ':(exclude)issues' | grep -x muse-audit.md ; test $? -eq 1
bun run hooks:verify && bun run contracts:verify
git status --short | grep -E '^(.. )?(issues/|\.spec/)' ; test $? -eq 1
```

Only if a renormalization commit exists: `git diff -w --stat <parent> <that commit>` must print nothing.

## Docs affected

- Human doc: `learnings/history/2026-09-14-bun-spyon-fs-cross-module.md` — one parenthetical reworded, evidence untouched.
- Agent docs: none affected.
- `muse-audit.md` is the deleted target itself, covered by A2/A4, not a doc update.

## Open limitation

No ongoing gate is added: `.gitattributes` normalizes line endings on commit, but nothing fails a future CRLF blob, so this check is one-time evidenced and can regress silently.

## Dependencies

None. Runs parallel with snapshot-updater; file sets do not overlap (sibling owns `.claude/skills/admin-factory-update/*`, `.claude/docs/{commands,getting-started,architecture}.md`, and `package.json` script fields; this leaf touches none of those).

## Implementation notes (2026-09-21)

- Commit ownership (refines D4/A5): the implement seat commits on the leaf branch before handoff; the worker leaves all changes uncommitted and the merge slot only rebases the committed head. In the conditional renormalization branch, B makes two commits — the staged renormalization first, the deletion plus history edit second — so C3 still verifies on the first commit. The locked part (two separate commits, C3 verifiable) is unchanged; only the actor moves from merge slot to B per the lifecycle.
- Unit split: one worker unit covers A1–A5; A6 (full `hooks:verify` + `contracts:verify`) runs as B after the worker returns.

# Brief 1: satellite --units, scope and body hashes in check-review-edit.ts

Worktree: `/home/ivan/.akrogon/worktrees/framework/copy-review-record-u1` (created at commit `0447cca344` — implement everything there, commit there).

## 1. Goal

Implement plan decisions D5 and D6 of the copy-review-record leaf: satellite `--units` resolution, the before-record `scope`, per-body hashes, out-of-scope reporting, and check-time scope validation in `.claude/skills/write-review-copy/scripts/check-review-edit.ts`. Nothing else.

## 2. Numbered acceptance criteria

The planned tests already committed in `.claude/hooks/tests/check-review-edit-selection.test.ts` must pass (they are the proof; you write and edit NO test — a wrong or red planned test is a mismatch returned to me):

1. `satellite record --units stores the scope and every body hash; check reports an out-of-scope edit and passes an in-scope edit`: `record satellite <net> <out> --units site-1/a,site-1/b` writes a record whose top-level `scope` is `['site-1/a','site-1/b']` and whose every `pages['site-1/bodies/<slug>']` entry carries a `body_sha256` matching `/^[0-9a-f]{64}$/`. After a prose-only edit to out-of-scope body `c`, `check satellite <net> <before> --units site-1/a,site-1/b` exits 1 printing `REVIEW_EDIT_FINDING body_changed_outside_scope site-1/bodies/c`. After the same prose edit to in-scope body `a`, check exits 0 with no finding.
2. `satellite record --units with an unknown unit refuses before scanning`: `record satellite --units site-1/zzz` (slug absent from the manifest) and `--units site-9/a` (site without a weave-manifest) both exit non-zero and write no record file.
3. `satellite check --units differing from the record scope refuses`: a scoped record checked with a narrower `--units` list exits non-zero printing no finding lines.
4. Every pre-existing test in that file still passes unchanged, and the satellite cases in `.claude/hooks/tests/review-copy-edit.test.ts` that do not involve the new seal keep passing (the whole-lane ones).

## 3. Read-first list

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — the whole file (526 lines): `recordLane` satellite scan (~L200), `compareLane`/`comparePage` satellite branch, `resolveSelection` (~L330), CLI arg handling (~L494-525).
- `.claude/hooks/tests/check-review-edit-selection.test.ts` — the committed proof, satellite fixture at bottom.
- `.claude/hooks/tests/review-copy-edit.test.ts` — existing satellite cases use keys `site-1/bodies/home` and `site-1/pages/home`.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` only. No other file.

Binding facts from the plan (verbatim contract, do not redesign):

- Unit ids are `<site>/<slug>`, splitting the site at the FIRST slash so nested slugs resolve (slug = remainder). Resolution requires `<target>/<site>/04-content/bodies/<slug>.body.md` to exist AND `<target>/<site>/04-content/weave-manifest.json` to exist with `pages[]` containing a row whose `slug` equals the id's slug. Any gap throws (fail closed, same posture as the website lane's `resolveSelection`). An id without a slash is invalid. `weave-manifest.json` is read ONLY when `--units` is given — existing fixtures without one stay valid. Resolution does not read any ledger.
- `record` with satellite `--units` stores `scope` — the sorted deduplicated unit ids — at the record top level (same level as `lane`/`pages`); without `--units` there is no `scope` key. This applies to satellite; the website lane already has its own `--units` semantics and is unchanged.
- `satelliteBody` gains `body_sha256`: `sha256` of the RAW body-file bytes (import `sha256` from `../../write-satellite-content/scripts/content-weaver-contract.ts` — already imported from that module) computed over the file text. Do NOT use `pageBodySha256` — it throws on frontmatter-less files.
- The satellite scan is NOT filtered by `--units`: every body and page entry is recorded as today, in scope or not.
- `check` compares `body_sha256` only for bodies OUTSIDE the record's `scope` (scan key `<site>/bodies/<slug>` maps to unit id `<site>/<slug>`): a changed one yields `{ kind: 'body_changed_outside_scope', page: '<site>/bodies/<slug>', detail: 'before=<hash> after=<hash>' }` printed through the existing `REVIEW_EDIT_FINDING` line format. Entries lacking `body_sha256` (legacy records) are skipped. In-scope bodies are never hash-compared; their sentinel/link-target structural invariants compare in every case exactly as today. Records with no `scope` (every pre-change record) compare exactly as today.
- `check --units` for satellite is accepted and must equal the before record's `scope` as a set — a mismatch throws an error (exit non-zero). `--units` on lanes other than website and satellite still throws as today.
- Where the current CLI throws `new Error('--units is only defined for the website lane...')`, the satellite lane now passes through with its own resolution.

No preceding worker output is consumed: the record shape above IS the interface (the seal, a later unit, reads `scope` from the record file).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — tests are locked after planning; a wrong or red planned test is a mismatch, return it with evidence. Exception: none.
- Do not change the website/landing/pitch lanes or their scan/compare behavior — they have separate semantics; exception: none.
- Do not use `pageBodySha256` for body files — it parses frontmatter and throws on body files; the plan fixes raw `sha256` bytes. Exception: none.
- Do not filter the satellite scan by `--units` — out-of-scope detection needs every body's hash; exception: none.
- Do not change interfaces or add features beyond the contract above — return a mismatch instead. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 0447cca344` and make the unit's single returned commit.

## 6. Ordered steps

1. Read the files in section 3.
2. Edit `check-review-edit.ts`: `SatelliteBody` gains `body_sha256`; `satelliteBody()` hashes the raw file text; `recordLane` unchanged in shape otherwise.
3. Add satellite unit resolution (validation only, per section 4) and wire `--units` for satellite in the CLI arg handling; store `scope` in the record when given.
4. Extend `compareLane`/compare for the out-of-scope hash finding and the check-time scope equality validation.
5. Install deps in your worktree (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), then run the section-7 command and iterate until green.
6. Commit one commit in your worktree, message starting `feat(copy-review-record): satellite units scope and body hashes`.

Advisory size: 1 file, under 20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` (run from your worktree root; must end 6 pass 0 fail — the 3 pre-existing website tests plus the 3 satellite tests).
- Then `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts`: the 13 pre-existing tests must still pass; the new copy-review seal/reader describes WILL still fail (the seal script does not exist yet — a later unit). Confirm the failures are ONLY inside `copy review seal`, `copy review seal refusals` and `copy review reader` describes, and that within them the `--units`-refusal failures are gone (failures should now be `Module not found` for the seal or copy-review reader). If a pre-existing test regressed, repair your change.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The file compiles, both commands above show the stated outcomes, one commit exists in your worktree, and you return the commit id plus this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

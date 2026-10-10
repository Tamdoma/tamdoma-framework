# Brief U3 — typed rendered coverage

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u3` (all paths below are relative to it).

## 1. Goal

Extend render-paragraph-coverage to typed payloads (plan D9). Proves brief criteria 10 (lib half) and 11 (lib half; spine wiring is U6).

## 2. Numbered acceptance criteria

- AC1: `data-extractor.ts` collects typed payloads alongside `blocks[].content`: price-list items, feature-row fields, table cells, gallery captions, scalar props (strings/numbers rendered as text).
- AC2: typed strings normalize like prose but are exempt from the `BELOW_MIN_PROSE_CHARS` skip; numbers match as rendered.
- AC3: new fixtures under `kit/fixtures/`: typed-pass (all five payload kinds present in HTML), typed-drop-fail (one table cell missing → fail naming route), scalar-drop-fail (one scalar prop missing → fail). All existing fixtures still pass unchanged.
- AC4: `INDEX.md` algorithm section documents typed collection (what is collected, short-value exemption).
- AC5: existing render-coverage fixture verifier passes; one deliberate break (remove a caption from a passing HTML copy in $TMPDIR, run verifier against it) turns red, then discarded.

## 3. Read-first list

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (whole file; `collectContentStrings` is the seam)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/paragraph-splitter.ts`, `types.ts`, `coverage-core.ts` (match/report flow)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` (read-only: `inputs.dist_root` already wired — no change)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` (contract + algorithm)
- Copy this pattern: one existing `kit/fixtures/pass-*` dir (expected.json + project layout) for the new fixture dirs.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: nothing. Owned paths: `data-extractor.ts` (edit), `INDEX.md` (edit), `kit/fixtures/` (additive only — never edit existing fixture dirs). Shared test resource: none.
Binding facts: entry tree shapes to walk: `items[]` (title/description), `stats[]`, `steps[]`, `links[]`, table `rows`/`cells`, gallery `images[]`+`captions`, top-level scalar props. Keep the walk conservative: collect strings/numbers from known payload keys wherever they appear under a data file (outside `meta` and `content`-reference siblings, mirroring existing exclusions). Handoff, route pairing, matcher, and report shape unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit existing fixture dirs or `expected.json` files — they guard past regressions. Exception: none.
- Do not change `handoff.ts`, `route-pairing.ts`, `coverage-core.ts`, or the report shape — out of scope, breaks consumers. Exception: a revised brief from A.
- Do not lower `MIN_PROSE_CHARS` for prose — the exemption applies to typed payloads only. Reason: prose-floor semantics stay. Exception: none.
- Do not touch extraction/check/writer/spine surfaces — sibling units own them. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: existing fixtures and untouched modules stay stable for sibling units and downstream readers; the only exception path is a revised brief from A.

## 6. Ordered steps

1. New fixtures first (AC3): build the three fixture dirs; run the existing verifier → new cases fail (proves they test new behavior).
2. `data-extractor.ts` (AC1–AC2): extend collection; verifier → all green including old fixtures.
3. `INDEX.md` (AC4): document the new algorithm lines.
4. Deliberate-break red check in $TMPDIR (AC5), discard scratch.
5. Run section-7 commands.
- Advisory size: 2 files + 3 fixture dirs, under 20 turns.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: the render-coverage fixture verifier (`bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`)
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results. A commit changing an existing test file matched by `src/test-files.ts` ends its message with a `Test-Change: <exact path> <source and reason>` trailer per changed old test file. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

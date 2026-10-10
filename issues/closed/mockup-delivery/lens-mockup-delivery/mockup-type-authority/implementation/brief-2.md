# Sub-brief U2: serving maps, review admission, prose

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/mockup-type-authority-u2` (run all commands there).
Prerequisite: U1 has landed (the copy exists at `integrations/lens/mockup-types.ts`).

## 1. Goal

Point the two serving MIME maps (plan D3) and review-variants admission (D4) at the
one type copy, and replace producer prose lists with a pointer to it (D5).

## 2. Numbered acceptance criteria

1. `static-http.mjs` has no MIME literal; it serves `.vtt` as `text/vtt`, `.mp4` as
   `video/mp4`, `.ttf` as `font/ttf` from the copy, and `.exe` as
   `application/octet-stream`. New `static-http.test.ts` cases prove all four.
2. `verify-variant-parity.ts` has no MIME literal; its new `--check-mime <ext...>`
   flag prints `ext=MIME` per argument from the copy and exits before any browser
   code. `.vtt`/`.mp4`/`.ttf` print copy MIME, `.exe` prints the octet-stream fallback.
3. `review-variants.mjs` has no `DISALLOWED_ASSET_EXT`; `disallowed_files` holds
   exactly the `assets/` files whose extension is not a copy key. `--self-test`
   passes including existing `otf-asset` and new `ttf-allowed` (`.ttf` absent from
   the list) and `exe-refused` (`.exe` present) fixtures.
4. Prose in `contracts.md` (both lines), `variant-planner.md` Step 10,
   `variant-builder.md` output contract, and `README.md` pre-validation paragraph
   names the copy path plus 25 MiB (26,214,400 bytes) with no inlined extension list
   and no `10 MiB` mockup bound. Batch bounds 200 files / 50 MiB still stated where
   they were. Font gate and photo copier lines untouched.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/lens/mockup-types.ts` (U1's landed copy: export names and order)
- `.claude/skills/_shared/libraries/static-http.mjs` lines 1-30 and `static-http.test.ts`
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` lines 35-70 and its `main()` arg parsing at the file end
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` lines 40-90 and the `otf-asset` self-test case plus fixture dir `test/variant-review-fixtures/otf-asset/`
- `.claude/skills/design-create-mockup/kit/contracts.md` lines 40-80

## 4. Change list and needed interfaces

Paths this unit owns: `.claude/skills/_shared/libraries/static-http.mjs`,
`.claude/skills/_shared/libraries/static-http.test.ts`,
`.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`,
`.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`,
`.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/ttf-allowed/`
(new), `.../exe-refused/` (new),
`.claude/skills/design-create-mockup/kit/contracts.md`,
`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`,
`.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`,
`integrations/lens/README.md`. Chunks that must land first: U1. Shared test
resource: none.

Copy interface (from U1): `integrations/lens/mockup-types.ts` exports
`LENS_MOCKUP_CONTENT_TYPES: Record<string, string>`,
`LENS_MOCKUP_TYPES_SOURCE_REVISION: string`, `LENS_MOCKUP_MAX_FILE_BYTES = 26214400`.
Import paths: from `static-http.mjs` and `verify-variant-parity.ts`,
`../../../../integrations/lens/mockup-types.ts`; from `review-variants.mjs`,
`../../../../../integrations/lens/mockup-types.ts`. Bun resolves `.ts` from `.mjs`.

Prose replacement (same meaning everywhere, fitted to each sentence): allowed
extensions are exactly the keys of `LENS_MOCKUP_CONTENT_TYPES` in
`integrations/lens/mockup-types.ts` (Lens revision recorded there); each file at
most 25 MiB (26,214,400 bytes).

New fixtures mirror `otf-asset/`: a `variant-01-<name>.html` plus an `assets/`
file (`.ttf` dummy bytes for allowed, `.exe` bytes for refused) and a self-test
case entry asserting presence/absence in `disallowed_files`.

## 5. Do-not, reasons and exceptions

- Do not touch `integrations/lens/shared.ts`, `mockup-types.ts`, the release
  script, `doctor.ts`, or `upload.ts`: U1/U3 own them; exception: none.
- Do not extend the Playwright self-test of `verify-variant-parity.ts`: the
  `--check-mime` flag is the whole proof; exception: a revised brief from A.
- Do not touch `check-font-delivery.ts`, the `variant-planner.md` `.otf` halt
  line, or `media-asset-preparation.md`: locked exclusions keep domain rules;
  exception: a revised brief from A.
- Do not inline the extension list into prose: one copy only, or lists drift
  again; exception: a revised brief from A.
- Do not change scope or an interface on a conflict: return a mismatch with
  evidence; the exception is a revised brief from A authorizing that change.

Reasons restated: U1/U3 files would collide across waves; browser tests are the
expensive path the plan deliberately avoided; exclusions are locked design;
inlined lists recreate the eleven-list bug; scope changes need the plan author.

## 6. Ordered steps

1. `static-http.mjs` + `static-http.test.ts`: import the copy, delete the literal,
   add the four MIME cases first (red), then green (criterion 1).
2. `verify-variant-parity.ts`: import the copy, delete the literal, add
   `--check-mime` before browser code; prove the four extensions via the flag
   (criterion 2).
3. `review-variants.mjs` + fixtures: generic admission, two new fixtures plus
   case entries; run `--self-test` (criterion 3). Confirm `otf-asset` still passes.
4. Prose: the five edits (criterion 4). Grep the four owned doc files for stale
   `10 MiB` mockup bounds and inlined lists.
5. Run the section 7 command.

Advisory size: about 11 files, under 40 turns.

## 7. Commands

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/skills/_shared/libraries/static-http.test.ts
bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --check-mime .vtt .mp4 .ttf .exe
bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command results. Commit only owned paths
in one commit; the message ends with a `Test-Change:` trailer per changed old test
file (`static-http.test.ts`, `review-variants.mjs` self-test cases) naming what
was added and that no existing expectation changed. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief U1: type copy, pre-validation, release check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/mockup-type-authority-u1` (run all commands there).

## 1. Goal

Create the single framework copy of the Lens mockup type map (plan D1), rewire upload
pre-validation to it with a 25 MiB limit (D2), and ship the release check that proves
the copy equals Lens at its recorded revision (D6).

## 2. Numbered acceptance criteria

1. `integrations/lens/mockup-types.ts` exports `LENS_MOCKUP_CONTENT_TYPES` with
   exactly the 18 Lens pairs in Lens order (section 4), `LENS_MOCKUP_TYPES_SOURCE_REVISION`
   equal to the full sha of Lens commit `9b5f6a4`, and `LENS_MOCKUP_MAX_FILE_BYTES = 26214400`.
2. `integrations/lens/shared.ts` contains no `LENS_MOCKUP_EXTENSIONS`; `validateMockupFiles`
   admits `.vtt`, `.mp4`, `.ttf`, refuses `.exe` with a reason containing
   `not in LENS_MOCKUP_CONTENT_TYPES`, accepts a 26214400-byte file and refuses a
   26214401-byte file with a reason naming `LENS_MOCKUP_MAX_FILE_BYTES`.
3. New `lens.test.ts` cases pass: copy-keys admission, `.exe` shared-rule message,
   both size boundaries, oversize upload with zero network calls, and a mixed
   good-plus-refused set that uploads nothing (zero `fetch` calls).
4. New `integrations/lens/scripts/check-mockup-types.ts`: live default run
   (`bun integrations/lens/scripts/check-mockup-types.ts`) exits 0; `--self-test`
   passes recorded-pass, one-MIME-changed fails naming the extension, and reorder
   passes; `--recorded` replays a saved body; the script never reads a local Lens
   checkout (grep for filesystem reads of `mockupPath` or Lens repo paths finds none).
5. `package.json` gains `test:mockup-types-release` running the script; it is absent
   from `framework:verify:core`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/lens/shared.ts` lines 570-680 (constants, `validateMockupFile`, batch split)
- `integrations/tests/lens.test.ts` (`mockupFile` helper, `mockNoNetwork`, `validateMockupFiles` matrix test near line 1730, oversize test near line 2119)
- `.claude/skills/_shared/scripts/check-font-delivery.ts` (`--self-test` pattern to copy)
- Lens source (read-only): `git -C /home/ivan/Work/infra/tamdoma/lens show 9b5f6a4:packages/shared/src/mockupPath.ts`

## 4. Change list and needed interfaces

Paths this unit owns: `integrations/lens/mockup-types.ts` (new),
`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`,
`integrations/lens/scripts/check-mockup-types.ts` (new),
`integrations/tests/fixtures/lens-mockup-types/recorded.ts` (new), `package.json`
(one script line). Chunks that must land first: none. Shared test resource: none.

Lens pairs (verify against the `git show` above; it wins over this copy):

```ts
{ '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.vtt': 'text/vtt',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }
```

Revision: `git -C /home/ivan/Work/infra/tamdoma/lens rev-parse '9b5f6a4^{commit}'`
prints the full sha; stamp it as the literal. Never open, print, or read any `.env`.

`shared.ts`: import the copy; delete the extensions array; extension check becomes a
key lookup; size check uses the copy limit; keep `LENS_MOCKUP_MAX_BATCH_FILES` (200)
and `LENS_MOCKUP_MAX_BATCH_BYTES` (50 MiB) where they are; re-export the limit so
existing `from '../lens/shared'` importers keep working.

Release script CLI: `bun integrations/lens/scripts/check-mockup-types.ts
[--rev <sha>] [--recorded <file>] [--self-test]`. Default rev is the copy's revision
constant. Live fetch runs
`gh api -H "Accept: application/vnd.github.raw" "repos/Tamdoma/tamdoma-lens/contents/packages/shared/src/mockupPath.ts?ref=<sha>"`.
Parse the `MOCKUP_CONTENT_TYPES` literal pairs out of the body (a small regex over
`'ext': 'mime'` entries is enough); compare pairs as a set. Pass prints the pair
count and exits 0; fail prints each missing/extra/mismatched extension and exits 1.
`recorded.ts` is one real fetch body prefixed with a comment header: source URL,
capture date, exact `gh api` command.

## 5. Do-not, reasons and exceptions

- Do not touch `integrations/lens/commands/doctor.ts` or `upload.ts`: U3 owns the
  support check; exception: none.
- Do not touch serving maps, review-variants, or prose docs: U2 owns them; exception: none.
- Do not add the release script to `framework:verify:core` or any `checks` command:
  it needs network plus `gh`; exception: a revised brief from A.
- Do not widen the refusal messages into full sentences tests must match verbatim:
  keep the D2 substrings stable; exception: a revised brief from A.
- Do not change scope or an interface on a conflict: return a mismatch with evidence;
  the exception is a revised brief from A authorizing that change.

Reasons restated: U3/U2 own their files so parallel waves do not collide; the
release check must stay offline-safe; verbatim prose assertions couple tests to
wording; scope changes need the plan author's sign-off.

## 6. Ordered steps

1. `mockup-types.ts`: write the copy (criterion 1). Verify the pairs and sha against
   the Lens `git show` output.
2. `shared.ts`: rewire validation to the copy (criterion 2). Extend `lens.test.ts`
   first (red), then make it green (criterion 3): admission, `.exe` message,
   boundaries, oversize zero-network, mixed-set zero-network.
3. `check-mockup-types.ts` plus `recorded.ts`: capture one real fetch, write the
   script with `--self-test` (criterion 4). Show one deliberate break (changed MIME
   in a temp recorded body) turning the replay red, then green.
4. `package.json`: add the script line (criterion 5). Run the section 7 command.
5. Final grep: `LENS_MOCKUP_EXTENSIONS` gone from `shared.ts` and `lens.test.ts`
   (except the Test-Change trailer); no `10 * 1024 * 1024` mockup limit remains.

Advisory size: about 6 files, under 24 turns.

## 7. Commands

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./integrations/tests/lens.test.ts
bun integrations/lens/scripts/check-mockup-types.ts --self-test
bun integrations/lens/scripts/check-mockup-types.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. Commit only owned paths in
one commit; the message ends with a `Test-Change: integrations/tests/lens.test.ts
added <cases>, no existing expectation changed` trailer. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

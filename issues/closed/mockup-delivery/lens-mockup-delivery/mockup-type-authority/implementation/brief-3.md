# Sub-brief U3: live support check in doctor and upload

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/mockup-type-authority-u3` (run all commands there).
Prerequisite: U1 has landed (the copy exists at `integrations/lens/mockup-types.ts`).

## 1. Goal

Gate doctor and upload on live Lens support for the copy's types and 25 MiB limit
(plan D7): full support passes, missing support names the item plus `deploy Lens
first`, broken discovery fails closed with URL/status/response.

## 2. Numbered acceptance criteria

1. New `integrations/lens/mockup-support.ts` exports `fetchLensSchema(baseUrl,
   basePath)` (unauthenticated `GET /v1/schema`, throws a discovery error carrying
   URL, status, and body snippet on non-200 or malformed JSON) and
   `checkMockupSupport(copyTypes, copyLimit, schema)` returning missing type and
   short-limit items; extra Lens types or a larger Lens limit yield no items.
2. `doctor.ts` gains a `support` step after `schema`: with the recorded live schema
   it reports ok; with a schema lacking `.vtt` it fails naming `.vtt` and `deploy
   Lens first`; with a 403 or malformed body it reports URL, status, and response
   with `support unknown`; with extra types/a larger limit it passes.
3. `upload.ts` runs the same check at the top of `executePreparedUpload`, before
   remote list/upload/prune: missing `.vtt` throws naming `.vtt` and `deploy Lens
   first` with zero POST/DELETE calls; 403/malformed throws with URL/status/response
   and `support unknown`; local pre-validation failures still make zero calls of any
   kind (no fetch at all).
4. `integrations/tests/fixtures/lens-schema/live.json` holds one real
   `GET /v1/schema` body with a header comment (source URL, capture date, exact
   `curl` command); new `integrations/tests/lens-mockup-support.test.ts` proves
   criteria 1-3 with mocked `fetch` (recorded live body plus hand-written
   missing-vtt/forbidden-403/malformed/extra-compatible inputs).
5. One live `bun run integration lens doctor` from this worktree exits 0 with the
   `support` step ok against production Lens.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/lens/mockup-types.ts` (U1's landed copy)
- `integrations/lens/commands/doctor.ts` (full file: step pattern to copy)
- `integrations/lens/commands/upload.ts` (`executePreparedUpload` order, `prepareUpload`)
- `integrations/lens/shared.ts` (`lensRequestJson` helper and error style)
- `integrations/tests/lens.test.ts` (doctor tests and `mockNoNetwork`/`mockLensFetch` patterns)

## 4. Change list and needed interfaces

Paths this unit owns: `integrations/lens/mockup-support.ts` (new),
`integrations/lens/commands/doctor.ts`, `integrations/lens/commands/upload.ts`,
`integrations/tests/lens-mockup-support.test.ts` (new),
`integrations/tests/fixtures/lens-schema/live.json` (new). Chunks that must land
first: U1. Shared test resource: live production Lens `/v1/schema` (read-only).

Message shapes (tests assert the quoted substrings, never full sentences):
missing type: `Lens lacks mockup type ".vtt" (copy needs text/vtt); deploy Lens first`;
short limit: `Lens mockup limit <n> below copy 26214400; deploy Lens first`;
discovery: `GET <url> -> <status>: <snippet>; support unknown, repair access`.

`fetchLensSchema` reuses the `lensRequestJson` unauthenticated shape (no token;
`/v1/schema` is public) but must surface status plus a truncated body on failure,
so it needs its own small fetch wrapper rather than the throwing helper. `doctor`
keeps its existing `schema` step and parses the same body for `support` (one fetch,
two steps). `upload` fetches once in `executePreparedUpload` before `readRemoteMockupPaths`.

Live fixture: `curl -s https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/schema`
(no auth, read-only); wrap in a JSON file with `_header` keys for source, date,
command. Live doctor run: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env
run integration lens doctor` so values stay inside the run process; paste only the
steps summary, never values. Never open, print, or read any `.env`.

## 5. Do-not, reasons and exceptions

- Do not touch `integrations/lens/shared.ts`, `mockup-types.ts`, the release
  script, serving maps, review-variants, or prose: U1/U2 own them; exception: none.
- Do not write to Lens (no upload, prune, rotate, or deploy): this leaf is
  read-only; the only live call is doctor; exception: a revised brief from A.
- Do not let upload proceed when support is unknown: fail closed, or a half
  upload returns; exception: a revised brief from A.
- Do not widen the copy from Lens extras: extra types/limits pass without
  touching framework production; exception: a revised brief from A.
- Do not change scope or an interface on a conflict: return a mismatch with
  evidence; the exception is a revised brief from A authorizing that change.

Reasons restated: U1/U2 files would collide across waves; any write breaks the
no-grant safety case; fail-open recreates half-uploaded mockups; widening breaks
the pinned-copy rule; scope changes need the plan author.

## 6. Ordered steps

1. `mockup-support.ts` plus `live.json`: capture the real schema, write fetch and
   check (criterion 1). Derive the `.vtt`/limit/extra cases first (red), then green.
2. `doctor.ts`: add the `support` step reusing the fetched body (criterion 2).
3. `upload.ts`: gate `executePreparedUpload` before the remote list (criterion 3).
   Prove missing-type and 403 paths make zero POST/DELETE via mocked fetch, and
   that a `.exe` set still makes zero calls at all.
4. `lens-mockup-support.test.ts`: the full mocked matrix for criteria 1-3.
5. Live doctor run (criterion 5), then the section 7 command.

Advisory size: about 5 files, under 24 turns.

## 7. Commands

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./integrations/tests/lens-mockup-support.test.ts
bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env run integration lens doctor
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. Commit only owned paths
in one commit (new test file needs no trailer). Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

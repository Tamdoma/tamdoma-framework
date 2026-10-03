# Brief 1 (U1): EmDash REST client

## 1. Goal
Plan D3 (with I1). Add one typed REST client for the EmDash API used by `add-offer` and `end-offer`. Wave 1, no prerequisites.

## 2. Numbered acceptance criteria
1. `createEmDashApi({siteUrl, token}): EmDashApi` exposes `listCollections`, `getManifest`, `createBlockType`, `createCollection`, `updateCollection`, `createField`, `uploadMedia`, `setMediaAlt`, `createEntry`, `getEntry`, `listEntries`, `previewUrl`, `publish`, `unpublish`, `createRedirect`. No method sends DELETE and none is named delete/remove.
2. Every call sends `Authorization: Bearer <token>`. POST and PUT also send `X-EmDash-Request: 1`. GET sends neither a body nor that header.
3. `listEntries(collection, {status?})` pages with `limit=100` and `cursor` until the response data has no `nextCursor` key, and returns all items. A page whose `items` is not an array throws.
4. A non-2xx response throws `EmDashApiError` carrying `method`, `path`, `status`, `emdashCode` (from `error.code` in the JSON body, else null) and the first 500 bytes of the body. A 2xx non-JSON or non-object body throws `EmDashApiError` with code `EMDASH_ENVELOPE_DRIFT`. A fetch rejection throws `EmDashApiError` with status 0. No retry.
5. The token never appears in any thrown message (use `redact`, register the token with `registerSecret`).
6. Routes (all under `/_emdash/api`): `GET /manifest`, `GET /schema/collections`, `POST /schema/block-types` `{slug,label,fields}`, `POST /schema/collections` `{slug,label,urlPattern,group,supports}`, `PUT /schema/collections/{slug}`, `POST /schema/collections/{slug}/fields`, `POST /media` (multipart field `file`), `PUT /media/{id}` `{alt}`, `POST /content/{collection}` `{slug?,status:"draft",data}`, `GET /content/{collection}/{id}` (returns `{item,_rev}`), `GET /content/{collection}?status=…&limit=100&cursor=…`, `POST /content/{collection}/{id}/preview-url`, `POST /content/{collection}/{id}/publish` `{_rev}`, `POST /content/{collection}/{id}/unpublish`, `POST /redirects` `{source,destination?,type,groupName}`. Path segments use `encodeURIComponent`. Responses are `{data: …}` envelopes: methods return the typed `data`.
Tests: extend nothing, add `test/unit/emdash-api.test.ts`. One `Bun.serve` stub of HTTP behavior proves request shape only (headers, paths, pagination, error mapping, no token in messages). Behavior against real EmDash is proven by later units.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/content-update.ts` lines 179-205 and 296-360 (`authedJson`, error shape, envelope drift): copy the pattern, do not edit that file.
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` lines 180-215 and 370-460 (real calls: media upload, list paging, publish).
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`redact`, `registerSecret`, `resolveSecret`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- Existing unit test style: `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts`.

## 4. Change list and interfaces
- New `.claude/skills/dev-build-emdash/scripts/lib/emdash-api.ts` exporting `EmDashApi`, `EmDashApiError`, `createEmDashApi`, and the entry/collection/field/media/redirect data types the methods use. Strictly typed, no `any`.
- `SchemaField` for `createBlockType`/`createField` is the interface in `scripts/lib/block-mapping.ts`: import the type, do not redefine.
- New `.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts`.
- Owned paths: only those two files. No shared test resource. Nothing must land first.

## 5. Do-not, reasons and exceptions
- Do not add delete methods, retries or fallbacks: the design forbids any DELETE (`DELETE /schema/block-types/{slug}` is not a working path) and a failed call must stop the run with full context. Exception: none.
- Do not edit `content-update.ts` or `fill-local.ts`: out of scope, they have private helpers. Exception: none.
- Do not record or replay EmDash responses: the stub only checks request shape. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. Write `test/unit/emdash-api.test.ts` first (criteria 2-5, red).
2. Implement `emdash-api.ts` (criteria 1-6), green.
3. Run the changed-tests command.
Advisory size: 2 files, under 12 turns.

## 7. Commands
`bun test ./.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts` then `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`. Run `bun install --frozen-lockfile` first in your worktree.

## 8. Done-when, evidence and report
All criteria proven by the unit file, pasted output. Commit only your chunk and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

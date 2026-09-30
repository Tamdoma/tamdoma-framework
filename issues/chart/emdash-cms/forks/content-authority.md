# Content authority after import

## Question
Q1. On an EmDash site, how do post-launch framework edits (write-content apply-change, site annotations, client-review repairs, missing-fields) reach content: through the mapping script as `emdash content update`, or are they disabled once the client owns content?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Operator lock: EmDash is truth after import, no sync back (runtime-shape Taken).
- Writer apply-change edits markdown deliverables today (`write-content/subroutines/targeted/apply-change.md:12-16`). Before import it must write `src/data`.
- A map: post-launch edits through the EmDash API in scope. C map G4: fog.
- Field reports (A,B): published reads can return draft data (B F6), which any framework edit that reads before writing must avoid.
- Attach-point revision (2026-09-29): client-review repairs run before import and write `src/data`, so they leave this fork. What remains is every framework write after import: `seo-fix-call` after go-live, and any later writer or annotation edit.
- Merged round: `../slots/content-authority-merged.md`, peer rounds `../slots/content-authority-{B,C}.md`, rebuttals `../slots/content-authority-rebuttal-{B,C}.md`.

## Taken
Operator 2026-09-29, verbatim: "1a |"
- 1a: the runtime-shape 2a conversion script gains one update mode. Import records a `src/data` page to entry ID map. Each fix goes to the owner of the broken thing: a stored value goes to EmDash, a generator goes to code. When the fix plan is prepared, each content fix is recorded as entry ID, revision token, field path by block `_key`, old value and new value, and is approved at the existing plan checkpoint. At apply time the script writes through REST `PUT /_emdash/api/content/{collection}/{id}` (`data` or `seo`) with the recorded token. A conflict, held lock or pending client draft sends that item back for review, and a fresh token is never fetched to push past it. It publishes with the revision returned by the write, reads through `.../compare`, and proves each fix on a fresh fetch of the served page. Evidence for content fixes is entry ID, revision and a served-page check, and `affected_files` stays for file changes. The same path serves later direct `write-content` apply-change, `targeted/missing-fields` and `targeted/apply-site-annotations` requests on a launched site. Menus, settings and media use their own APIs, each probed separately. The leaf uses an admin-created bearer token held in an env var. Reason: one scripted path, no model spend, and client edits are never overwritten. Foreclosed: 1b manual dashboard tasks, 1c edit `src/data` and push.

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - `GET /_emdash/api/content/pages/{id}`: returns `{item, _rev}`.
  - `PUT .../{id}` with `{data, _rev}` and header `X-EmDash-Request: 1`: 200. It creates a draft revision and leaves the live revision unchanged. Returns a new `_rev`.
  - Same `PUT` with the old `_rev`: `CONFLICT` "Content has been modified since last read (version conflict)".
  - `GET .../{id}/compare`: `hasChanges: true` with live and draft data.
  - `POST .../{id}/publish` with `{_rev}`: 200, draft becomes live.
  - Limits: lock conflict, pending client draft, SEO write and served-page cache refresh are proven only on the deployed site (S3).
- S2 REST edits. Local (2026-09-30). Identity: dev admin session and API tokens on copies of the probe fixture served by `astro dev` on 127.0.0.1, and `wrangler dev --local` for the built Worker. Versions: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro 7.3.5, wrangler 4.143.1, bun 1.4.2, Playwright 1.63.0. All tokens were revoked afterwards (list read-back empty) and the servers stopped. Deployed counterparts are in verification S6.
  - An SEO-only `PUT` on a published entry changes the live page with no publish step, because SEO is not revisioned.
  - With an Editor holding `POST .../{id}/lock` (7-minute lease), `PUT`, SEO-only `PUT` and publish from an admin token returned 409 `ENTRY_LOCKED` with `{userId, userName, acquiredAt, expiresAt}`. `overrideLock: true` returned 200.
  - `DELETE .../{id}` 200 moves the entry to trash, and `DELETE .../{id}/permanent` 200 then removes it. `permanent` on an untrashed entry returns 404.
  - `markdownToPortableText` and `portableTextToMarkdown` from `emdash/client` round-trip headings, lists and links identically apart from a trailing newline.
  - Rule for L9: fixes never pass `overrideLock`. `ENTRY_LOCKED` returns the fix for review. An SEO fix is live on save, so it runs only after approval.

# Brief: upload-kit

## What
Add the upload kit to `.claude/skills/dev-cf-workers-deploy/kit/`, beside `lens-review-worker.mjs`, as two files:
- `kit/upload-settings.json`, the single home of: the exact upload path and download path prefix, the R2 binding name, the three `ratelimits` entries (per-IP upload, per-site upload, per-IP download, each with binding name, namespace ID, limit and period), the allowed extensions (pdf, jpg, jpeg, png, webp, dwg, dxf) with their server-chosen Content-Type, the per-file size in bytes (15 MiB), the file count (5) and the retention days (30). (C)
- `kit/upload-worker.mjs`, which imports the settings file, handles only the exact upload POST path and download GET paths, and passes every other request to `env.ASSETS.fetch(request)`. (C)

Upload request: one file per `POST`, the raw file bytes as the body and the client file name, URI-encoded, in an `x-file-name` header, as in the prototype (INTAKE.md). The byte cap counts the bytes actually received while reading the body. A 200 response is JSON `{ "url": "<absolute download link on the request origin>" }`. (A,B,C)

Upload checks: the same-origin `Origin` check, the per-IP and per-site rate limits with keys that include the host (429 over the limit), the extension allowlist, the received-bytes size check, empty-body rejection, a key `YYYY-MM-DD/<uuid>.<ext>`, and the sanitized display name kept only in object metadata. Download: refuse a key whose date is more than the retention days old, otherwise serve the object with `Content-Disposition: attachment` using the sanitized name, `X-Content-Type-Options: nosniff`, `X-Robots-Tag: noindex`, `Cache-Control: private, no-store` and the server-chosen Content-Type, under the looser per-IP download limit. Wrong methods return 405, unknown keys 404, and a missing or malformed `x-file-name` or a malformed key returns 400 instead of throwing. (A,B,C) Keys and file contents are never logged.

## Why
Tamdoma/tamdoma-framework#111: a client needs to attach drawings to a quote form. Formspark's own file upload is not used. Files go to a private R2 bucket behind the site Worker, and the form sends only the links. Later leaves copy these two files into upload sites and read the settings for the deploy config, the lifecycle rule and the browser script.

## Done-criteria
1. Against fake R2 and rate-limit bindings, an allowed file posted with the site's own `Origin` returns `{ url }` whose key has the form `YYYY-MM-DD/<uuid>.<ext>` and no part of the client file name, and a GET of that link returns the same bytes with the download headers listed in What.
2. A disallowed extension, a body over the byte cap by received bytes, an empty body and a foreign `Origin` are each refused. A missing or malformed `x-file-name` or a malformed key returns 400, a wrong method returns 405, and a request outside the upload paths reaches `env.ASSETS.fetch`. (A,B,C)
3. Sequential uploads from one client key reach 429 once the fake limiter reports the limit, and the limiter keys include the host.
4. A download whose key date is older than the retention days is refused while the object still exists.
5. No log line the Worker writes in these runs contains an object key or file content.

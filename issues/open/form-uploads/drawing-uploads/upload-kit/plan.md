# Plan: upload-kit

Two kit files under `.claude/skills/dev-cf-workers-deploy/kit/` plus the criterion test file (already committed red, `adffae4e6`). No deploy, no real bindings — the standing design calls `fetch(request, env)` directly with fakes; real binding behavior was proven at charting (readiness proofs P1–P3).

## Decisions

- D1. Paths and bindings reuse the values proven by the 2026-10-15 charting probe: `uploadPath: "/_uploads"`, `downloadPrefix: "/_uploads/"`, `r2Binding: "UPLOADS"`. Upload = `POST /_uploads`, download = `GET /_uploads/<key>`; the single prefix doubles as both. Answers design "Open for the plan" (path values, binding names).
- D2. `rateLimits`: `uploadIp` `{ binding: "UPLOAD_IP_LIMIT", namespaceId: "911101", limit: 10, period: 60 }`, `uploadSite` `{ binding: "UPLOAD_SITE_LIMIT", namespaceId: "911102", limit: 30, period: 60 }` — both probe-proven. `downloadIp` `{ binding: "DOWNLOAD_IP_LIMIT", namespaceId: "911103", limit: 120, period: 60 }` — the next free ID beside the probe's 911101/911102; the brief fixes only the looser ordering, 120/60s is 4x the per-site upload limit. Answers design "Open for the plan" (namespace IDs, download limit value).
- D3. Limiter keys: `<url.host>:<cf-connecting-ip>` for per-IP limits, `<url.host>` for the per-site limit. Answers the brief's "keys that include the host".
- D4. Display-name rule = the prototype's `safeFileName` (INTAKE.md: NFKD, strip combining marks, `đ→dj`/`Đ→Dj`, lowercase, `[a-z0-9._-]` runs to `-`, collapse `-`, trim `-.`, last 80 chars, empty → `"file"`). It is emitted only into R2 `customMetadata.name` and the `Content-Disposition` filename. Answers design "Open for the plan" (sanitizing rule).
- D5. Refusal statuses reuse the proven prototype codes where the brief leaves them open: foreign `Origin` → 403, disallowed extension → 415, over-cap body → 413. Brief-mandated: missing/malformed `x-file-name` → 400, malformed key → 400, unknown key → 404, wrong method on either path → 405, over-limit → 429. Retention refusal → 410 (the object exists, so 404 would lie; it is deliberately unrecoverable). Answers design "Open for the plan" (open status codes).
- D6. Key grammar on download: `^\d{4}-\d{2}-\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(allowed ext)$`; anything else under `downloadPrefix` is a 400, so no regex check can 404. Retention: `floor((todayUTC − keyDateUTC)/day) > retentionDays` → 410.
- D7. Size check counts received bytes only while reading `request.body` (Reader → `Uint8Array` chunks, abort past `maxFileBytes`, cancel the reader). No `content-length` shortcut: a chunked body without the header must still refuse. One read path, one counter.
- D8. Upload check order: Origin → `x-file-name` decode/sanitize/extension → rate limits → stream-and-cap body → empty → `r2.put` with `httpMetadata.contentType` + `customMetadata.name` → 200 `{ url }`.
- D9. Settings consumed as a plain `import settings from "./upload-settings.json"`. Bun's test runner and Wrangler's esbuild bundling both resolve plain JSON imports; `.mjs` + `.json` means the JSON must carry `import` syntax that esbuild also accepts. Env binding names are read from `settings` (`env[settings.r2Binding]`, `env[settings.rateLimits.<k>.binding]`) so the settings file stays the single home.
- D10. The Worker writes no logs; criterion 5's spy test proves absence stays true.
- D11. No brief/design conflict found; no doc needs updating — `SKILL.md` references only `kit/quickref.md`, and no doc enumerates kit members.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` — kit file style and location.
- `.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts` — committed red tests; the implementation contract.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — runner conventions (bun:test, `import.meta.dir` relative imports).
- `issues/chart/form-uploads/INTAKE.md` — prototype worker (lines ~150–260): upload/download handlers, `safeFileName`, refusal codes.
- `issues/chart/form-uploads/forks/deploy-shape.md`, `storage-abuse.md` — Taken bindings and probe results.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; the bun-test exit-handler and pid-0 cleanup lessons are not triggered (tests need no process-level cleanup).

## Interfaces needed

- `env` at `fetch(request, env)`: `env.ASSETS.fetch`, `env[settings.r2Binding]` `{ put, get }`, `env[settings.rateLimits.*.binding]` `{ limit({ key }) → { success } }`. R2 objects on `get` need `body`, `customMetadata`, `writeHttpMetadata`.
- `crypto.randomUUID()`, `request.body.getReader()`, standard `Response`/`Headers` — all available in the Worker runtime and Bun.

## Waves

Wave 1 — U1: `.claude/skills/dev-cf-workers-deploy/kit/upload-settings.json` + `.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs` together (one module imports the other; splitting would leave a red intermediate).

Single-unit wave → serial-solo run: implement-issue's rule has A implement directly, no workers.

## Verification

All proofs run in the worktree via `akrogon run-check`. Command for every criterion: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts` (also covered by `bun run test:cf-workers-deploy`, which `framework:verify:core` includes). The test file is committed; current state is module-not-found red:

```text
run 4f12b511-c575-44c0-acbb-d447826631cd
error: Cannot find module '../kit/upload-worker.mjs' from '.../test/upload-worker.test.ts'
 0 pass / 1 fail / 1 error
```

| Criterion | Proof (test → observation) | Size | Rerun trigger |
|---|---|---|---|
| 1 round-trip | "same-origin POST returns { url }…" asserts status 200, `url` shape `YYYY-MM-DD/<uuid>.<ext>` on the request origin, no client-name part in the key, stored `customMetadata.name`, then GET returns identical bytes + `attachment`/`nosniff`/`noindex`/`private, no-store`/stored Content-Type. Catches: key leaking the client name, missing download headers, content-type echo. | seconds | any change to worker or settings |
| 2 refusals | Per-refusal tests: `.exe` 4xx, streamed cap+1 body with no content-length → 413 (proves received-byte counting, not header trust), empty → 400, foreign Origin → 403, missing/malformed `x-file-name` → 400, four malformed-key shapes → 400, unknown well-formed key → 404, GET-on-upload/POST-on-download → 405, three outside paths → `x-assets-marker` + recorded ASSETS call. Catches: each acceptance-path hole individually. | seconds | same |
| 3 rate limits | "sequential uploads…reach 429": five 200s under an allowing fake, `setAllowed(0)`, next upload → 429; recorded limiter keys all contain `site.example`, per-IP keys contain `1.2.3.4`, site key equals `site.example`. Plus download limiter → 429. Asserts presence and key shape, no exact count (binding is per-location and approximate). | seconds | same |
| 4 retention | Object exists under a `retentionDays+1`-dated key → GET 410 while `r2.objects` still holds it; `retentionDays`-old key still 200 (off-by-one guard). | seconds | same |
| 5 no logging | `console.{log,info,warn,error,debug}` spied through upload, download and three refusals; joined arguments contain neither the key nor the unique body marker. | seconds | same |

No new proof machinery: `bun test` exists at `AKROGON_BASE`, fakes are in-file. No `Missing:` env names (status shows none; the design names no credentials). No operator blockers.

## Doc checklist

No doc affected: `SKILL.md` frontmatter lists only `kit/quickref.md`; quickref documents actions, not kit membership; the settings contract is code-level and read by later leaves' own plans.

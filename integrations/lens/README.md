# Lens Integration

`integrations/lens/` is the framework-owned bridge to the Lens annotation app. It talks to the versioned `/v1` API served at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.

## Commands

- `bun run integration lens doctor`
- `bun run integration lens ensure-domain --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens ensure-site-domain --host <site-host> --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens ensure-mockup-host --host <mockup-host> --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens ensure-project --name <project-name> --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens ensure-review-link --start-url <url> [--label <label>] --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens mint-key`
- `bun run integration lens partner`
- `bun run integration lens project`
- `bun run integration lens pull`
- `bun run integration lens refresh-mockup-host --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens resolve --id <annotation-id> --applied-annotations <path> --deliverable-dir <path> [--content-dir <path>] --annotations-snapshot <path> [--served-url <url>] --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens resolve --id <annotation-id> --operator-reason "<reason>" --annotations-snapshot <path> --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens rotate-key --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens upload --dir <folder> --agent-acknowledged-write true --connector-handoff <handoff-path>`
- `bun run integration lens verify-closures --applied-annotations <path> --deliverable-dir <path> [--content-dir <path>] [--served-url <url>]`

The integration declares a single `prod` profile — the framework always talks to production Lens, and the runner defaults to an integration's sole declared profile, so no `--profile` flag is needed.

In a clean environment without credentials:

- `bun run integration lens doctor` still checks config loading and `GET /v1/schema`
- the `env` step reports the missing credential env var
- the `session` step reports that the token exchange was skipped because credentials are missing

This is expected behavior, not a framework crash.

## Required Env Vars

Two distinct, non-interchangeable credential sets with different scope ceilings:

Project set — consumed by the runner commands. Project API keys start with `lenspk_`:

- `LENS_PROJECT_API_KEY_PROD`
- `LENS_PROJECT_ID_PROD`

Partner set — bootstrap/automation credential consumed command-locally by `mint-key`, `rotate-key`, `partner`, the guarded `ensure-*` provisioning commands, and `refresh-mockup-host` (declared as `profiles.prod.credentials.partner_api_key_env`; profile resolution itself never reads it). Partner API keys start with `lenspp_`:

- `LENS_PARTNER_API_KEY_PROD`

`mint-key`, `rotate-key`, `partner`, the guarded `ensure-*` commands, and `refresh-mockup-host` are credential-tolerant: they run without `LENS_PROJECT_API_KEY_PROD` because they run before it exists (or produce it).

## How Agents Reach Lens

Base URL (from `config.yaml`): `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` — the framework is always attached to production Lens; there is no local profile.

Discovery chain:

1. `GET /v1/schema` — credential-tolerant health/discovery probe returning `{ "name": "tamdoma-lens-api", "apiVersion": "v1", "openapi": "/v1/openapi.json" }`
2. Follow the `openapi` field: `GET /v1/openapi.json` is the full API contract

Token exchange — machine callers exchange a long-lived API key for a short-lived scoped token:

```http
POST /v1/auth/token
Content-Type: application/json

{ "apiKey": "lenspk_...", "requestedScopes": ["projects.read", "annotations.read", "annotations.resolve"], "ttlSec": 900 }
```

The response carries the token in the `token` field (plus `expiresAt`, `kind`, `grantedScopes`). Requested scopes are narrowed to the key kind's ceiling; `annotations.read` is always granted. Token TTL defaults to 15 minutes and is capped at 60 minutes. Every authenticated request then sends `Authorization: Bearer <token>`.

Scopes the runner commands need:

- `projects.read` — `GET /v1/projects/{projectId}`
- `annotations.read` — `GET /v1/projects/{projectId}/annotations`
- `annotations.resolve` — `PATCH /v1/projects/{projectId}/annotations/{annotationId}`
- `mockups.read` — `GET /v1/projects/{projectId}/mockups`
- `mockups.write` — `POST /v1/projects/{projectId}/mockups`, `DELETE /v1/projects/{projectId}/mockups?path=`

`mint-key`, `rotate-key`, `partner`, and the guarded provisioning commands skip the runner-managed exchange and exchange the partner key command-locally instead, each with its minimal scope set:

| Command | Requested scopes |
| --- | --- |
| `mint-key` | `projects.read`, `keys.read` |
| `partner` | `partner.read` (read-only partner-record view; never mutates) |
| `rotate-key` | `projects.read`, `keys.read`, `keys.manage` |
| `ensure-project` | `projects.read`, `projects.write` |
| `ensure-domain` | `partner.read`, `domains.read`, `domains.write` (`partner.read` because the command sources the host from the partner record) |
| `ensure-site-domain` | `domains.read`, `domains.write` (the explicit host needs no partner read) |
| `ensure-mockup-host` | `partner.read`, `partner.write` |
| `refresh-mockup-host` | `partner.write` |
| `ensure-review-link` | `review-links.read`, `review-links.write` |

Errors are machine-readable `{ "error": { "code", "message" } }` envelopes with proper HTTP status codes.

Additional read surface not wrapped by runner commands (call directly with a bearer token):

- `GET /v1/projects/{projectId}/pages` — per-page annotation rollup (requires `pages.read`)
- `GET /v1/projects/{projectId}/export?format=md` — open annotations as Markdown (requires `export.read`)

## Credential Bootstrap

All plaintext credentials are revealed exactly once at mint/rotate time and are never retrievable again.

The framework-native project-key bootstrap is the primary path. With `LENS_PARTNER_API_KEY_PROD` and `LENS_PROJECT_ID_PROD` in the root `.env`:

1. `bun run integration lens mint-key` — exchanges the partner key command-locally (`projects.read`, `keys.read`), then calls `GET /v1/projects/{projectId}/api-key` (ensure-on-read). A freshly minted key's plaintext prints once to the terminal in a delimited reveal block; paste it into the root `.env` as `LENS_PROJECT_API_KEY_PROD` yourself — the command never reads or writes `.env`. The returned JSON carries only masked metadata (`keyPrefix`, `keyLast4`).
2. If a key is already active, `mint-key` reports its masked metadata; the plaintext is unrecoverable. `bun run integration lens rotate-key --agent-acknowledged-write true --connector-handoff <handoff-path>` (`keys.manage`) mints a replacement and reveals it once; the previous key stops working immediately.

The manual master-login chain remains the fallback when no partner API key exists yet:

1. Master login: `POST /v1/auth/login` with the reserved `master` identifier.
2. Partner credential issue/reset: `POST /v1/partners/{partnerId}/credentials` — the partner password is revealed once as `oneTimePassword`.
3. Partner login: `POST /v1/auth/login` with the partner id as identifier.
4. Partner API key: `GET /v1/partner/api-key` (ensure-on-read, requires a partner principal with `keys.read`); rotate via `POST /v1/partner/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.
5. Project API key: `GET /v1/projects/{projectId}/api-key` (ensure-on-read, requires `keys.read` and tenancy access); rotate via `POST /v1/projects/{projectId}/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.

Requested scopes at `POST /v1/auth/token` are granted subject to the partner key's scope ceiling; `mint-key` and `rotate-key` fail with a scope error when the ceiling is below what they request.

## Provisioning Commands

The guarded `ensure-*` commands take a project from "doesn't exist" to a client-ready mockup or built-site review link idempotently. They require `--agent-acknowledged-write true` and exchange the partner key command-locally.

- `ensure-project --name <project-name>` — lists the tenancy's projects and matches by name or `client_slug`; a match is a no-op that reports the existing ids. When absent it `POST /v1/projects { name }` (Lens derives `client_slug` server-side): the new project's API key plaintext prints once in the standard reveal block, and one plain line instructs pasting the project id into the root `.env` as `LENS_PROJECT_ID_PROD`. The command never reads or writes `.env`, and the JSON result/artifact carry only masked key metadata (`keyPrefix`, `keyLast4`).
- `ensure-mockup-host --host <mockup-host>` — reads `GET /v1/partner/mockup-hostname`, then provisions with `PUT /v1/partner/mockup-hostname { "hostname": "<mockup-host>" }` only when no active host exists and there is no different pending hostname. It reports the CNAME target (`dns_target`) and lifecycle status. When an active `mockup_host` exists, it reports it and exits without mutating; a wrong active or different pending hostname is corrected in the Lens dashboard.
- `refresh-mockup-host` — runs one guarded `POST /v1/partner/mockup-hostname/refresh`. Pending DNS/certificate states return success with `promoted: false`; an active hostname returns `promoted: true`; a parsed `failed` lifecycle status throws a command failure. HTTP errors such as `HOSTNAME_NOT_FOUND`, `RATE_LIMITED`, and `CLOUDFLARE_ERROR` propagate with their `LensHttpError` context.
- `ensure-domain` — takes no data flags: it reads the active partner `mockup_host` and registers it as an allowed host on the configured project with `mode: exact`. When the partner has no active `mockup_host` it fails naming the provision → CNAME → refresh flow as the prerequisite. A 409 `DOMAIN_EXISTS` response is idempotent success. It gates review-link start URLs and widget origin checks; it is not a static-serving precondition (see Serving contract under Publishing Mockups).
- `ensure-site-domain --host <site-host>` — registers an explicit built-site staging host with `mode: exact` using only domain read/write scopes. A typed `DOMAIN_EXISTS` response is idempotent success. It does not read or alter the partner mockup-host lifecycle.
- `ensure-review-link --start-url <url> [--label <label>]` — reuses an active review link whose normalized `startUrl` matches, else creates one. A 400 `START_URL_NOT_ALLOWED` error propagates naming the prerequisite commands.

`ensure-domain`, `ensure-site-domain`, and `ensure-review-link` resolve the project id from `LENS_PROJECT_ID_PROD` (like `mint-key`); `ensure-project`, `ensure-mockup-host`, and `refresh-mockup-host` run before that env var exists. Mockup bootstrap order remains: `ensure-project` → paste id → `ensure-mockup-host` → operator adds the reported CNAME → `refresh-mockup-host` until `promoted: true` → `ensure-domain` → `ensure-review-link`.

Each command writes its machine-readable result to `.temp/integrations/lens/<project-id>/<command>.latest.json` (unscoped under `.temp/integrations/lens/` for partner-level results without a project id).

## Publishing Mockups

`bun run integration lens upload --dir <folder> --agent-acknowledged-write true --connector-handoff <handoff-path>` mirrors one local folder to the project's mockup root: it uploads the complete local file set (multipart batches over `POST /v1/projects/{projectId}/mockups`, each form field name the relative path), prunes every remote path absent locally (`DELETE ?path=`), then re-lists and fails loudly unless the remote set exactly equals the local set. **Callers pass the complete intended serving set — anything absent locally is pruned remotely.** An empty local folder is refused outright, since mirroring it would wipe the remote set. Files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`; the slug derives server-side from the project row, so the caller never supplies it. Framework callers publish exclusively through this `/v1` route and never hold R2 credentials.

## Reviewing Built Sites

Built-site review does not use mockup upload. `dev-cf-workers-deploy` serves the existing `dist/` through a kit-owned wrapper only while deploy config `review.mode` is on. The wrapper injects `widget-runtime.js` and `widget.js` into HTML at serve time; source files and `dist/` remain injection-free, while non-HTML asset responses pass through unchanged.

The connector registers the workers.dev host with `ensure-site-domain`, verifies a known local built page against the served title/description/first-H1 slice, requires exactly one of each widget marker, and ensures one review link rooted at `https://<site-host>/`. Durable site state uses `$schema: lens-site-review-state-v1` under workspace development deliverables, outside the repository Workers Builds deploys. Each fix round pulls a byte-identical snapshot, delegates source application/proof to `dev-build-astro`, redeploys exact declared files through `review_deploy`, then resolves annotations covered by the producer manifest or closed by a confirmed operator reason. Confirmed go-live proves the static-only build and widget absence before DNS mutation.

Local pre-validation fails all-or-nothing before any network call: allowed extensions are exactly the keys of `LENS_MOCKUP_CONTENT_TYPES` in `integrations/lens/mockup-types.ts` (Lens revision recorded there), 25 MiB (26,214,400 bytes) per file, no empty files, and POSIX-relative paths (no `..` segments, encoded separators, backslashes, or trailing slashes). Batches split at 200 files / 50 MiB. POST and DELETE share a 60/min rate limit; there is no retry loop — a rate-limited or failed run fails loudly, and because the mirror is idempotent, rerunning the same folder converges. The prune never runs after a failed upload. Before the first upload batch, the command also fetches live `GET /v1/schema` and requires Lens to support every copy type with equal MIME and a per-file limit of at least 26,214,400 bytes; anything missing fails naming the item with `deploy Lens first`, and a failed, denied, or malformed discovery fails closed with URL, status, and response. `doctor` reports the same verdict as its `support` step.

For `.html` files that pass those shape checks, pre-validation also scans the decoded `action`, `cite`, `data`, `formaction`, `href`, `poster`, and `src` values; every candidate in `srcset` and `imagesrcset`; and every ASCII-whitespace-separated `ping` token. A reference beginning with one slash but not two is rejected because it resolves at the host root instead of beneath the published `/<client_slug>/` prefix. Relative paths (including `./` and `../`), fragments, queries, empty values, protocol-relative URLs, and scheme-qualified URLs are allowed by this rule. `<base href>` is stricter: only a purely relative base is accepted; root-absolute, protocol-relative, and scheme-qualified bases are rejected because they can re-root otherwise relative references. The runner completes this local pre-validation before session exchange, so any rejection makes zero network calls.

This gate proves prefix compatibility for the closed HTML-attribute inventory only. It does not prove that `../` stays inside the published set, fetch external resources, scan CSS or JavaScript text, or reject malformed HTML beyond the parser's lenient interpretation. It never rewrites artifacts. URL rewriting remains a possible future opt-in feature, not upload behavior.

The artifact at `.temp/integrations/lens/<project-id>/upload.latest.json` records `written` (paths with byte counts), `deleted`, `remoteBefore`/`remoteAfter` path sets, `batches`, and `totalBytes`. The command never writes `_lens-review/` state — durable review state belongs to `dev-lens-connector`.

### Serving contract

Static serving from the advertised mockup base URL requires all four facts:

- The partner has an active promoted `mockup_host`; `refresh-mockup-host` reports `promoted: true`.
- Cloudflare delivers the request to the Mockups Worker with the partner hostname preserved; the partner DNS record is a DNS-only CNAME to the reported `dns_target`.
- The requested object exists under the server-derived `/<client_slug>/` key; the upload command's re-list equality check verifies the mirrored remote set.
- Any previous host-cache miss for the hostname has aged out of the Worker's 30-second in-isolate cache.

Domain registration through `ensure-domain` and review links are not static-serving preconditions. They gate review-link start URLs, widget origins, and annotation sessions, and remain required for those flows.

Once all four serving facts hold, any residual delay is bounded by the 30-second host cache; a longer delay is a fault, not propagation.

| Miss class | Meaning | Operator action |
| --- | --- | --- |
| Host/routing miss (`pending — Lens mockup-serving-contract leaf differentiate-serving-404s`) | The host is not promoted in `mockup_host`, or Cloudflare did not preserve the partner hostname to the Worker. | Run `refresh-mockup-host`, confirm `promoted: true`, and check the DNS-only CNAME to the reported `dns_target`. |
| Invalid path (`pending — Lens mockup-serving-contract leaf differentiate-serving-404s`) | The caller built a URL/path shape the Worker will not serve. | Check the request path shape and rebuild the URL under `/<client_slug>/`. |
| No object (`pending — Lens mockup-serving-contract leaf differentiate-serving-404s`) | Nothing exists at the derived mockup key for that path. | Re-run `upload`, then inspect `remoteAfter` and prune evidence in the upload artifact. |

## Old `/agent/*` → `/v1` Mapping

Historical reference only — the `/agent/*` surface is retired and no framework code calls it.

| Retired route | Current route |
| --- | --- |
| `GET /agent/schema` | `GET /v1/schema` |
| `POST /agent/session/exchange` | `POST /v1/auth/token` (request `{ "apiKey": ... }`, response field `token`) |
| `GET /agent/project` | `GET /v1/projects/{projectId}` (wrapped `{ "project": { ... } }`) |
| `GET /agent/annotations` | `GET /v1/projects/{projectId}/annotations` (bounded list, `status`/`url` filters; no `limit`, no cursor) |
| `POST /agent/annotations/:id/resolve` | `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{ "status": "resolved" }` (returns `{ "ok": true }`) |

Field changes: `/v1` responses use snake_case (`page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`, `primary_host`, `open_count`); the integration maps them back to the existing camelCase artifact shape at the response boundary. `target_json` arrives as a JSON-encoded string and is parsed by the integration. `target_type` allows `element`, `text`, and `page` — artifact `target.type` may now carry `page`.

## Divergence From The Generic App API Contract

`integrations/docs/app-api-contract.md` names the key exchange `session/exchange` with response field `agentToken`. Live Lens intentionally diverges: the exchange lives at `/v1/auth/token` and returns `token`. The integration layer owns this translation via the declarative `auth.exchange_path` and `auth.token_field` config fields; the generic defaults (`/session/exchange`, `agentToken`) stay untouched for every other integration.

## Artifacts

`bun run integration lens pull` writes:

- `.temp/integrations/lens/<project-id>/annotations.latest.json`
- `.temp/integrations/lens/<project-id>/annotations.latest.md`

The Markdown artifact is human-readable and groups annotations by page URL. The JSON artifact is the machine-readable snapshot.

`verify-closures` writes `.temp/integrations/lens/<project-id>/verify-closures.latest.json`. It assigns each resolved annotation to one of four sets, each with a fixed `meaning` string. `resolvedWithSubstantiatedProof` means every assertion holds against the named local evidence files. `resolvedWithUnsubstantiatedProof` carries the code and detail for a failed assertion. `resolvedWithUnverifiableProof` means the proving round predates `edit_evidence`. `resolvedWithoutSuppliedProof` means the supplied manifest provides no proof for the annotation.

For mockup content, `verify-closures` and `resolve` check rendered paths under `--deliverable-dir` and writer paths under `--content-dir`. Each asserted-present literal must occur in at least one file under each root. With `--served-url`, the audit also carries a report-only `servedSurface` array.

## Write Guard

`resolve`, `rotate-key`, `upload`, all `ensure-*` commands, and `refresh-mockup-host` are write commands. The runner refuses to dispatch any of them without `--agent-acknowledged-write true`. PreToolUse also requires a schema-valid `--connector-handoff` selecting the command's owning `dev-lens-connector` subroutine. `resolve` additionally requires one explicit `--id` and an `--annotations-snapshot` holding that id. It closes by exactly one of two ways, never both for one id: an `--applied-annotations` manifest whose latest round proves that id was applied, with a `--deliverable-dir` for evidence routed to the deliverable root and the fingerprint recomputed from the snapshot — it refuses to PATCH when the entry's evidence is missing, unreadable, or a literal assertion fails — or a non-blank `--operator-reason` the operator confirmed, which needs no manifest and returns the reason. The typed evidence codes are `LENS_CLOSURE_EVIDENCE_MISSING`, `_PRESENT_ABSENT`, `_ABSENT_PRESENT`, and `_UNREADABLE`. A mockup content entry that names both rendered and writer files requires `--content-dir`. `upload` requires one explicit `--dir`.

## CSP Requirements

Lens review mode makes these five required request kinds:

| Request kind | Governing directive fallback chain | Required origin |
|---|---|---|
| Script element | `script-src-elem` → `script-src` → `default-src` | `https://lens.tamdoma.ai` |
| Stylesheet element | `style-src-elem` → `style-src` → `default-src` | `https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev` |
| API connection | `connect-src` → `default-src` | `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` |
| Inline style | `style-src-elem` → `style-src` → `default-src` and `style-src-attr` → `style-src` → `default-src` | `'unsafe-inline'` |
| Image element | `img-src` → `default-src` | `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` |

An element-specific directive overrides its base directive. When neither is present, `default-src` governs that request kind; when the entire chain is absent, that request kind is unrestricted by CSP.

Consumers using the deploy-owned review wrapper do not change their shipped production CSP. The wrapper widens only the served review response, preserving `default-src`, report-only policy, and unrelated directives. Existing consumers must rerun deploy `prep` to reinstall the current wrapper before their next review deployment. `REVIEW_WRAPPER_MISMATCH` enforces byte parity; rerunning `prep` is the remedy.

The wrapper deliberately relaxes the served review response only for these sources; review mode therefore does not exercise the consumer's original restrictions for them. A governing script directive containing `'strict-dynamic'`, a blocking header `sandbox`, or malformed CSP is refused by the review gate rather than weakened.

---
name: phases/setup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Create the Astro project structure manually (no interactive wizards):
  src/ folders, config, package.json from the pinned template, env files,
  and kit pattern files copied byte-unchanged.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where to build the Astro project under the active workspace artifact root"
  - key: project_name
    type: string
    description: "Project identifier (from blueprint)"
  optional:
  - key: site_url
    type: string
    description: "Canonical site URL. Written to <output_path>/.env.production as SITE."
  - key: offer_slug
    type: string
    description: "Bound offer slug (join mode)."
outputs:
  - key: project_path
    type: path
    description: "Astro project path"
---

# Subroutine: phases/setup

## Purpose

Create project structure manually (no interactive wizards).

## When to Use

Invoke on the data-extraction-prep route after phases/environment-check reports a fresh project, or when the whole-skill default path reaches Phase 2.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |
| `project_name` | string | Yes | Project identifier (from blueprint) |
| `site_url` | string | No | Canonical site URL written to .env.production as SITE |
| `offer_slug` | string | No | Bound offer slug (join mode) |

## Process

### Step 1: Existing-Project Guard

If [output_path] already holds an Astro project (package.json with an astro dependency, astro.config.mjs, and src/), end this entry and log it; its writes apply to fresh projects only.

Create project structure manually (no interactive wizards):

```
[output_path]/
|-- src/
|   |-- components/     # Astro components
|   |-- layouts/        # Page layouts
|   |-- pages/          # Route files
|   |-- data/           # JSON content files
|   |-- content/        # Content Collections
|   \-- styles/         # Global CSS
|-- public/             # Static assets
|-- astro.config.mjs    # Configuration
|-- site-url.cjs        # Site URL resolver (byte-equal to kit pattern)
|-- page-map-writer.cjs # Page map writer (byte-equal to kit pattern)
|-- .env.production     # Committed build-provided SITE=<site_url>
|-- .env.development    # Dev environment (SITE=http://localhost:4321)
|-- .env.example        # Environment template for reference
|-- tailwind.config.mjs # Tailwind config
\-- package.json        # Dependencies
```

**Use templates:** Load `../../kit/pattern-astro-config-template.mjs` and copy `../../kit/pattern-sitemap-finalizer.cjs` byte-unchanged to `[output_path]/sitemap-finalizer.cjs`. Copy `../../kit/pattern-site-url.cjs` byte-unchanged to `[output_path]/site-url.cjs` beside `astro.config.mjs`. Copy `../../kit/pattern-page-map-writer.cjs` byte-unchanged to `[output_path]/page-map-writer.cjs` beside `astro.config.mjs`; the config's `page-map` integration imports it, so `astro dev` breaks when the file is absent. Copy `../../kit/pattern-build-origin.cjs` byte-unchanged to `[output_path]/build-origin.cjs` beside `astro.config.mjs`; the config's `build-origin` integration imports it and it writes `.build-origin.json` inside the built root plus `.build-published.json` in the project root. Copy `../../kit/pattern-page-url.ts` byte-unchanged to `[output_path]/src/scripts/page-url.ts`.

**Create package.json from the manifest template:** Read `../../kit/pattern-package.json`, replace `[project-name]`, and write to `[output_path]/package.json`. Its versions are the `ASTRO_BASELINE` pin; do not install dependencies ad-hoc with different versions.

**Create env files:** Copy from `../../kit/pattern-env.development` and `../../kit/pattern-env.example`. Write `[output_path]/.env.production` containing `SITE=<site_url>` so the handoff-provided site URL reaches `astro build`; `pattern-gitignore` whitelists `.env.production`, so the committed URL travels with the repo.

**Gitignore:** Use `../../kit/pattern-gitignore` as the env section of the project's `.gitignore` (it also carries the gate-report ignore line).

**Production override:** For Cloudflare Pages production, add `SITE=https://yourdomain.com` in the dashboard. On other platforms, set `SITE` in their env vars UI.

**Pre-build CSP policy:** The build entry owns this compile: `scripts/build-entry.ts` runs `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project [output_path] [--analytics <analytics-config.yaml path>] [--forms <forms.yaml path>]` as its CSP step immediately before `npm run build` on every static build. Never run the compile as a separate pre-build step; the flags below document what the entry's invocation forwards, with whichever contribution inputs exist. Pass `--analytics` for `analytics-config.yaml` and `--forms` for the forms manifest at `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`; omitting an input is valid, because `collectContributions` starts from the build-owner baseline, while a flag naming a file that does not exist fails. Each provider-embed note is written as `<project>/csp-embed-<provider>.json` and the compile discovers it by name, the same discovery class as the font delivery notes it finds itself — `font-delivery.json` at the project root and `src/offers/<slug>/font-delivery.json` per bound offer — and writes its outputs at fixed paths under the project root, so no font or output flags exist; passing one of the removed flags exits 2 naming it. Every run writes `public/_headers` and `csp-policy.json` under `--project`; when `src/emdash/` exists it also writes `src/emdash/csp-policy.json` so `src/worker.ts` imports the policy as a JSON module — no second run is needed. The `_headers` write owns only the marked region of `public/_headers` between `# tamdoma:headers:begin` and `# tamdoma:headers:end`: under `/*` the compiled CSP line plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Strict-Transport-Security: max-age=31536000`, then a separate `https://:version.:subdomain.workers.dev/*` rule holding only `X-Robots-Tag: noindex`, then a `/_assets/*` rule holding only `Cache-Control: public, max-age=31536000, immutable`. Lines outside the region are kept byte-exact; a file without markers is adopted by dropping its complete legacy signature blocks (the three rules above), and a foreign rule that collides with the region is refused before anything is written. An analytics-config `security.headers` map overrides those four baseline names, matched case-insensitively one line per name; the names `Content-Security-Policy`, `Content-Security-Policy-Report-Only`, `X-Robots-Tag`, and `Cache-Control` are refused with an error naming the file and the key. This runs before `astro build` so the build copies `public/_headers` into `dist/` verbatim; the build record then carries the compiled header and the `csp-policy.json` `contributions_sha256` fingerprint. A contribution change after the build — including an edit to a discovered `font-delivery.json` — makes a fresh run's `contributions_sha256` differ from the built record's, or makes the writer's current `_headers` region render differ from the marked region of `dist/_headers`; the gate registry then runs `csp-freshness` on the build-verify route, which exits `CSP_STALE` or `HEADERS_STALE` and returns the site to the build owner.


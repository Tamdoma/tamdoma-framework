# Merged opening map, client-offboarding

Merged by A from map-A.md, map-B.md, map-C.md, map-D.md, 2026-11-12, HEAD 49522eb576. Tags name the slots that wrote the line.

## Verified

- No handover flow exists at HEAD (A,B,C,D). Closest flows are the satellite decommission skills, which destroy hosting and never package source; their pattern (operator-run admin skill, explicit confirm) is reusable, their code is not (A,B,C,D).
- `_comment`/`_source`/`$source` keys and `lens-annotation` values: no writer or reader at HEAD (B,D); 0 of 685 tracked-or-not `website/src/data/**.json` files under /home/ivan/Work carry them (A check, 2026-11-12). C's "confirmed present in a consumer" did not reproduce. Structured key stripping is not needed as its own step; the trace scan covers any old copy (A,B,D).
- Comments citing framework paths come from kit templates (`dev-build-astro/kit/pattern-*.astro`, `pattern-astro-config-template.mjs` `Reference:` headers) and `_template_notes` in `kit/pattern-page-data.template.json`; nothing reads them (B,D). CLR has 7 such lines in 101 files, YP 0 (D).
- Framework files in the Astro root are more than #604 lists: `.render-coverage-report.json`, `.indexability-intent.json` (gates read both), `.page-map.json`, `.page-bindings.json`, `page-map-writer.cjs`, `build-origin.cjs`, `.build-published.json`, `csp-policy.json`, `site-media-map.json`, `lens-review-worker.mjs`, `review-csp-contract.ts` (holds the agency workers.dev subdomain) and others (A,B,C,D). `.schema-recommendations.json` has no producer at HEAD (B,C,D). Some helpers are imported by `astro.config.mjs`, so dropping all dot-files by spelling can break the client build (B,D).
- CSP: `write-policy.ts` is the single author of `_headers` from inputs; `reviewGrantFindings` already fails a shipped Lens grant (A,B,C,D). Older consumer `_headers` (CLR, YP) still carry `lens.tamdoma.ai`, `*.workers.dev`, `*.pages.dev`, Botpoison, and YP bakes the Lens widget into `BaseLayout.astro` (B,D). The generic `workers.dev` noindex rule names no agency and stays (B,D).
- Gallery media on R2 is consumer-specific; framework R2 use is the form-uploads bucket and EmDash (A,B,C,D). The upload bucket holds visitor files: an inventory row, never packaged (D).
- Forms: records `.spec/shared/business/integrations/formspark.yaml` and `forms.yaml`; form ids also sit as literals in page data (C,D). `forms.public.json` and `botpoison.ts` are consumer-local (D).
- No single services record; facts sit in `csp-policy.json` contributions, `integrations/*.yaml`, `deploy.yaml`, analytics files, `package.json` (A,B,C,D). Ownership (agency or client account) is not derivable from an id (B,C,D).
- Tracked `.env.development` exists in CLR and the kit `.gitignore` allows it; YP tracks `dist/` (172 MB) (D, C similar).
- #532 closed, routed to a Shopify chart; not a generic precedent (B,C).
- Skinsation's local `website/` is empty; #604's exact claims rest on the report (A,B,C,D).

## Mechanism

The Astro project folder is both the client's product and the framework's workspace, and agency account ids are literals in its data; nothing marks the client's part, and service ownership has no single record, so each handover redraws both by hand (A,B,C,D).

## Options

- Container: one typed admin skill with one script, Direct mode (A,B,C,D). Blueprint/workspace: too heavy for one producer (A,B,C,D). Extension: cannot run after its blueprint ended (A,C,D). Mini-blueprint: re-plans known steps, no script phase (A,B,C,D). Takes a project path, not a site type (D).
- Package source: `git archive <commit>:<path>` (D); `git ls-files` copy without `.git` (A,C); reviewed manifest from tracked files at a pinned revision (B). All exclude history and untracked files.
- Exclusion: path allowlist plus drop every `.env*` (A,B,C,D); denylist rejected (A,B,C,D). Build helpers the config imports are kept or the hook removed with a rebuild proof (B,D).
- Traces: script makes byte changes, then scans for trace terms taken from records (skill names, `.spec/`, agency origins) and secret shapes; agent edits only files the scan names, then reruns (B,C,D; A close). Strip-all-comments rejected (D).
- Scan hits: script refuses to zip (C, B "unfinished export", D); A open on whether the operator may accept named residual hits.
- CSP: recompile through `write-policy.ts` with agency inputs removed (A,C); remove agency sources from the shipped `_headers` through the `effective-policy.ts` parser (D). C: a second hand path to `_headers` drifts. D: old sites carry origins no current input holds.
- Inventory: derived at export from existing records plus source/build URLs, owner answered at the gate (A,B,C,D). New build-time services record deferred (B,C,D).
- Disconnect: per row transfer (value stays, human step listed) or disconnect (A,B,C,D). Disconnect value: visible inactive state or placeholder, never an empty id that submits nowhere (B,D); empty id plus removed forms input (C). Remove the Botpoison dependency (B,C) or leave it, not needed (D).
- Media: list outside-origin media with count and size, copy by public GET on a gate yes, rewrite base URL (A,B,C,D); report files over 25 MiB (Workers/Pages per-asset limit) (B,C,D); separate media archive above a size (C). Bucket handover impossible across accounts without keys (B,C,D).
- Build compare: baseline and cleaned builds with one toolchain, normalized hashed names and comments, expected changes from the substitution table; residual shown to the operator (A,B,C,D). Build from the cleaned tree alone so a helper reading `.spec/` fails here, not at the client (D).
- Gate: once after a preview run: project and commit, per-row owner/action, media copy, residual difference, optional dist (A,B,C,D); agency footer credit (D).
- Guide: kit template filled by the script (A,B,C,D).
- Producer cleanup: remove kit `Reference:` headers and `_template_notes` (D now; B deferred). Move gate evidence out of the Astro root (B,C,D deferred).
- Landing pages: second run on another project path (D), same pipeline (B,C); check whether landing pages are Astro projects (D, low confidence).
- Split: one leaf (A,B); three in a chain (C); four in a chain plus a parallel kit-cleanup leaf (D).

## Evidence

- Cloudflare Workers/Pages limits: 25 MiB per asset (B,C,D; primary, read 2026-11-12).
- R2 buckets do not move between accounts (B,C,D).
- GA4 property move needs admin on both accounts; GTM has no container move, grant then remove (B,C,D).
- Formspark moves forms between workspaces only via support (B,D).
- GitHub sensitive-data guidance: history rewrites do not clear clones; ship no history (B,C,D).
- Registrar transfer locks (60-day, 10-day, DNSSEC) (C,D).
- Unsplash licences each user directly; other stock/font terms unread (D); OFL requires notices survive (B).

## Pitfalls and what removes each

- Secrets in history: no `.git` in the package (A,B,C,D).
- Tracked `.env.example`/`.env.development` with values: allowlist drops every `.env*` (C,D).
- Silent lead loss after handover: disconnected forms visibly inactive and the guide says so before deploy steps (B,C,D).
- Large media on the target host: per-file sizes and oversize list in the guide (B,C,D).
- Stale export: export report and guide carry the source commit and date; reruns write a new package (B,C,D).
- Licences: fonts and stock as unknown-owner rows, notices kept (B,C,D).
- Account transfers, DNS, revocation: human steps in the inventory, never executed (A,B,C,D).

## Open questions

- Whether a new flow's own refusal is a change to what blocks (N4): B,C,D say no, it changes no existing block (D note).
- Whether landing-pages output is an Astro project.

## Differences

- CSP edit route (A,C recompile vs D parser edit).
- Disconnect value (B,D placeholder vs C empty id).
- Botpoison dependency removal (B,C yes vs D no).
- Kit trace cleanup now (D) vs deferred (B).
- Split granularity (A,B one; C three; D five).

# Brief 1: admin-client-handover script (U1)

## 1. Goal

Build the CLI behind the `admin-client-handover` skill: `bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts <preview|apply|write> <repo-root>` turns one built static Astro project inside a consumer repo into a reviewable cleaned copy and, on a later `write`, a handover package. Plan decisions D1-D14; design binding decisions in the leaf's `design.md` (export-shape Q2-Q7 corrections) apply.

## 2. Numbered acceptance criteria

The planned test file `.claude/hooks/tests/client-handover.test.ts` is the acceptance surface; all five tests pass. Do not edit the test. Concretely it requires:

1. `preview <repo> --project <rel> --commit <sha>`: `git archive` the commit's project path into `.temp/client-handover/run/`; remove `.env*` files and symlinks; keep only the allowlist; print `row <key> | <subject> | <record>` inventory lines, `media <url> <bytes>B` lines (HEAD content-length, GET fallback), `prefix <url>` lines for `baseUrl`-style prefixes, `hit <file>: <term>` scan lines, `stop <reason>` for unsupported projects; change nothing outside `.temp/`; create `.temp/.gitignore` containing `*` when `.temp/` is created.
2. `apply <repo> --answers <file>`: recompute `base/` = archive minus env/symlinks/drops plus script steps; substitute `REPLACE-WITH-YOUR-FORM-ID` for each `disconnect` form id; unconditional removal of Lens host, `*.workers.dev`, `*.pages.dev` CSP sources plus localized media origins in `public/_headers`; disconnect-row origins removed only when the provisional cleaned build requests nothing at that origin (removal applied to both `work/` and `base/`); download `media.include` URLs into `work/public<pathname>` following redirects; rewrite literal URLs and `media.prefixes` mappings in allowlisted files; build `build-original/` (archive minus env) and `build-clean/` (`work/`) each with `bun install --frozen-lockfile` then `bun run build` and `SITE` env; compare CSP findings per route between the two builds; compare dist trees; print the final review sections `residue`, `unlisted differences`, `new CSP findings`, `agent edits` (`@@` diff hunks of `work/` vs `base/` per scan-named file), `change list`, `inventory`, `zip contents`. Never writes a zip.
3. `write <repo>`: creates `.temp/client-handover/<full commit>-<UTC second>` exclusively (`-2`, `-3`… on collision, `HANDOVER_NOW` env overrides the stamp); writes `export-report.md` (change list, dropped files/symlinks, compare result, remaining hits, unlisted differences), `source.zip` (zip root = `work/` contents via `zip -qr -X`), optional `dist.zip` (scanned `build-clean/dist`) when `includeDist`.
4. Scan terms: `.spec/`, framework skill folder names (script repo's `.claude/skills/`), `Reference: libraries/`, `Reference: subroutines/`, Lens hosts (parse `REVIEW_*_ORIGIN` string literals from `<repo>/integrations/lens/review-csp-contract.ts`, fall back to `<repo>/<project>/review-csp-contract.ts`, then this repo's own copy), account `workers.dev`/`pages.dev` hosts from deploy records, botpoison literals (`botpoison`, `api.botpoison.com`, `unpkg.com/@botpoison/`, `data-botpoison-public-key`) when its row is `disconnect`, basenames of dropped files, literal values of `disconnect`/`remove` rows, `extraTerms` literals.
5. Keep-allowlist (closed): `src/`, `public/`, `scripts/`, `vendor/`, `package.json`, `bun.lock`, `tsconfig*.json`, `astro.config.mjs`, `wrangler.jsonc`, `.gitignore`, non-dropped root `.cjs`/`.js` helpers `astro.config.mjs` requires. Drop: `.env*`, symlinks (record them), `dist/`, `.astro/`, `_variant-code/`, `manifest.yaml`, `font-delivery.json`, `csp-policy.json`, `.indexability-intent.json`, `.page-bindings.json`, `.page-map.json`, `.render-coverage-report.json`, `build-origin.cjs`, `page-map-writer.cjs`, `lens-review-worker.mjs`, `review-csp-contract.ts`, anything else not allowlisted.
6. Media seeds: `collectRequests` image/media requests of the original build, `data-src` attributes (own parse), absolute http(s) URL literals in `work/src/data/**`; visitor-upload URLs (under deploy record's uploads base) never downloaded.
7. `DEPLOY.md`/`INVENTORY.md` generated at apply into `work/` root from `../kit/deploy-guide.md` (owned by another unit — treat the file as the interface: placeholders `{{build_command}}` `{{site}}` `{{runtime_versions}}` `{{commit}}` `{{date}}` `{{placeholders}}` `{{oversize_media}}` `{{inventory}}`); placeholders section lists each `REPLACE-WITH-YOUR-FORM-ID` with its file before the deploy steps; over-25-MiB files named; never an `.env` value.
8. Dist compare: pair by exact path, else hash-stripped basename (trailing `.<6-12 alnum>` segment before extension), else identical bytes; skip evidence basenames (`.build-origin.json`, `.page-map.json`); a difference is listed when a changed text line contains a change-list literal or scan term, or a binary replaced by a media download; otherwise unlisted and printed.
9. Preview stop conditions: `emdash` in dependencies, `output: 'server'|'hybrid'`, non-`bun.lock` lockfile or missing `bun.lock`, missing `package.json`/`astro.config.mjs`, project path absent at the commit — each printed as `stop <reason>`, exit non-zero.
10. Answers file: `--answers` JSON `{site, includeDist, footerCredit, rows:{<key>:keep|transfer|disconnect|remove}, media:{copy, include:[], prefixes:{}}, extraTerms:[]}`; unknown top-level keys fail naming the key; row keys come from preview `row` lines of shape `form:<action-url>`, `service:<origin>`, `storage:<bucket>`, `domain:<host>`, `env:<filename>`, `host:<url>`.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.
- `.claude/hooks/tests/client-handover.test.ts` (in this worktree) — the full acceptance fixture and invocation contract; read it first.
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` — import `collectRequests`, `readHeaderPolicies`, `checkPoliciesForRequests` directly.
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` — copy `checkBuilt`'s assembly (header policies + collected + `checkPoliciesForRequests`); the CLI is not reusable.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — CLI style precedent (arg parse, halts, output).
- `integrations/lens/review-csp-contract.ts` — `REVIEW_*_ORIGIN` literals.

## 4. Change list and interfaces

Owned paths: `.claude/skills/admin-client-handover/scripts/**` only. `SKILL.md` and `kit/` belong to another worker (U2, same wave); if `kit/deploy-guide.md` is absent while you develop, write a scratch copy under `$TMPDIR` for local verification and use the placeholder names from section 2 item 7 — do not create `kit/` files. State layout `.temp/client-handover/run/{archive,base,work,build-original,build-clean}` (D2). No shared test resource with U2. Nothing must land first.

## 5. Do-not

- Do not edit `.claude/hooks/tests/client-handover.test.ts` or any file outside `scripts/`. A planned test that is wrong or stays red once your code is correct is a **mismatch** — return it with the conflicting requirement and evidence, never a test fix.
- Do not open `.env*` contents — name matching only; remove by filename.
- Do not call Cloudflare/Formspark/Google APIs; media download is plain public GET.
- Do not use the `check-effective-policy.ts` CLI (`assertDistRoot` refuses scratch); import the library.
- Do not write outside `<repo>/.temp/`; do not stop processes by name pattern (no `pkill`/`killall`).
- Do not create `SKILL.md`, `kit/`, registration entries, or `package.json` changes.
- No automatic zip refusal: `write` always writes and records residue (design N4 decision).
- Restated: scope or interface conflicts return as mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the test file and effective-policy.ts end to end.
2. `bun install --frozen-lockfile --backend=copyfile` in this worktree.
3. Write `run-client-handover.ts` and `scripts/libraries/*` (suggested split: `archive.ts`, `inventory.ts`, `media.ts`, `scan.ts`, `csp-edit.ts`, `compare.ts`, `review.ts`, `write.ts`; shape is yours).
4. Iterate against the test file until all five tests pass, watching the 60s per-test budget — the fixture's build is dependency-free and fast.
5. Typecheck your files: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <your files>`.
6. Commit your chunk only.

Advisory size: ~8-10 files, under 60 turns.

## 7. Commands

- `akrogon run-check --name u1-tests -- bun test ./.claude/hooks/tests/client-handover.test.ts` (cite the `check u1-tests:` line; `akrogon log <path>` reads it back). You may iterate with the bare `bun test` while developing; only run-check output counts as kept evidence.
- Typecheck as in step 5.

## 8. Done-when, evidence and report

All five tests green under run-check, typecheck clean, one commit holding only `scripts/**` files. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

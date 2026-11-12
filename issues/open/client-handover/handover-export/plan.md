# Plan: handover-export

Slot A synthesis, 2026-11-12. Bound by `design.md` verbatim decisions and corrections; brief's done-criteria 1-8.

## Decisions

- D1 Entry and calls. One CLI `bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts <preview|apply|write> <repo-root>`, run from a framework install dir (consumers carry `.claude/skills/`). Flags: `preview --project <path> --commit <sha>`; `apply --answers <file>` (file only, no flag form); `write` takes no flag. `HANDOVER_NOW=<YYYY-MM-DDTHH-MM-SSZ>` env overrides the package timestamp (test seam for criterion 7). The framework's `package.json` gains `client:handover` so `skills:typecheck` and the Commands tables stay consistent. All file lookups of the script's own repo (deploy-guide kit, `integrations/lens/review-csp-contract.ts`) anchor on `import.meta.dir`, never cwd.
- D2 Run state under `<repo>/.temp/client-handover/run/`: `archive/` (raw `git archive` extract), `base/` (script-only state, recomputed every apply), `work/` (scratch copy the agent edits), `build-original/`, `build-clean/` (install+build copies; `work/` itself never gains `node_modules`/`dist`). `preview` clears `run/` and re-extracts; `apply` errors naming `preview` when `run/` is absent; a package folder `.temp/client-handover/<full commit>-<UTC second>` is created only by `write`. `.temp/.gitignore` holding `*` is written when the script creates `.temp/`; an existing `.temp/` is left alone. Nothing outside `.temp/` is written, which is how "the repo is untouched" holds by construction.
- D3 Keep-allowlist (closed): `src/`, `public/`, `scripts/`, `vendor/`, `package.json`, `bun.lock`, `tsconfig*.json`, `astro.config.mjs`, `wrangler.jsonc`, `.gitignore`, plus root `.cjs`/`.js` helpers `astro.config.mjs` `require`s that are not on the drop list. Everything else in the archive is dropped. `.gitignore` is kept deliberately: it is not framework-internal, and keeping it protects the client's own `.env` handling after handover (noted for review since the design allowlist does not name it). `scripts/` and `vendor/` keep the fixture's dependency-free build helper and `file:` dependency inside the boundary; on real sites `scripts/` is where worker-adjacent project code may live. Review note: the design allowlist names neither; the closed allowlist needs them to stay closed instead of listing every file.
- D4 Drop list: every `.env*` (name match only, content never opened), every symlink (listed in `export-report.md`), `dist/`, `.astro/`, `.git/` artifacts, `_variant-code/`, and framework evidence files `manifest.yaml`, `font-delivery.json`, `csp-policy.json`, `.indexability-intent.json`, `.page-bindings.json`, `.page-map.json`, `.render-coverage-report.json`, plus helpers `build-origin.cjs`, `page-map-writer.cjs`, `lens-review-worker.mjs`, `review-csp-contract.ts`. Helper rule (open question 1, resolved against Stopsol c9e1e3417): a helper whose only output is framework evidence is dropped — `page-map-writer.cjs` writes `.page-map.json`, `build-origin.cjs` writes `dist/.build-origin.json`, `lens-review-worker.mjs` is the review wrapper, `review-csp-contract.ts` is a check file; `site-url.cjs` and `sitemap-finalizer.cjs` shape site output (`site`, `sitemap.xml`) and stay; `media-worker.mjs` serves site requests and stays. `font-delivery.json` is dropped as framework evidence although it carries license provenance — noted for review. The basename of every dropped file is a scan term.
- D5 Preview stop conditions, printed with the reason: `package.json` dependencies or devDependencies contain `emdash`; `astro.config.mjs` `output:` is `'server'` or `'hybrid'` (absent counts as static); a lockfile other than `bun.lock` is present or `bun.lock` is missing; `package.json` or `astro.config.mjs` is missing; the project path is absent at the commit.
- D6 Inventory rows: `{key, subject, record, owner?, action?}` where key = `form:<action-url>` per `forms.yaml` entry (canonical `.spec/workspaces/*/deliverables/development/forms/forms.yaml`), `service:<origin-or-name>` per `csp-policy.json` contribution, `.spec/shared/business/integrations/*.yaml` record, `package.json` provider dependency, and outside origin from original-build requests and `src/data/**` URL literals; `storage:<bucket_name>` per `worker.uploads`; `domain:<host>` per `custom_domains`; `env:<filename>` per dropped `.env*`; `host:<url>` per `workers_dev_url`. Deploy records read at `.spec/workspaces/*/infrastructure/deploy.yaml` (Stopsol's real shape). Absent record → no rows, and preview names the absent record. Preview prints `row <key> | <subject> | <record>`, `media <url> <bytes>B`, `prefix <url>`, `hit <file>: <term>`, `stop <reason>`.
- D7 Answers file (open question 3): `--answers` points at JSON `{site, includeDist, footerCredit, rows: {<key>: "keep"|"transfer"|"disconnect"|"remove"}, media: {copy, include: [urls], prefixes: {<literal prefix>: <local prefix>}}, extraTerms: [literals]}`. Unknown top-level keys fail naming the key. Row keys come from preview's `row` lines. `extraTerms` carries agent-declared scan literals such as the footer-credit string (no record holds it).
- D8 Media (open question 4 + prefix handling): seed = `collectRequests` image/media requests of the original build (src/srcset/poster), `data-src` attributes the script parses from built HTML itself, and absolute `http(s)` URL literals in `work/src/data/**`. Visitor-upload URLs (anything under `worker.uploads_public_base_url`, or the bucket's recorded public base) are excluded from download and listed as an inventory row only. Preview prints each found URL with HEAD `content-length` (GET fallback) and prints each `baseUrl`-style prefix for the agent. `apply` downloads only `media.include` URLs — literal URLs are rewritten to `/<url pathname>` in every allowlisted file containing them, and each `media.prefixes` entry rewrites the literal prefix to its local prefix in the tree (open question 4: expanded prefixes arrive through `include` for the file URLs and `prefixes` for the rewrite; the agent computes the join). Download = public GET following redirects, bytes written to `work/public<pathname>`; two URLs mapping to one pathname fail apply naming the collision. Files over 25 MiB land in `DEPLOY.md`. A media origin no longer requested after localization is treated like a disconnect row for CSP token removal.
- D9 Scan terms (exact set): literal `.spec/`; every framework skill folder name in the script repo's `.claude/skills/` (the installed set, so consumer-specific skill names are caught); `Reference: libraries/` and `Reference: subroutines/`; Lens hosts (the three `REVIEW_*_ORIGIN` hosts read from `<repo>/integrations/lens/review-csp-contract.ts`, falling back to `<repo>/<project>/review-csp-contract.ts`, then the script repo's copy); the account `workers.dev` host and any `pages.dev` project host from deploy records (never the generic `*.workers.dev` noindex form); `data-botpoison-public-key`, `botpoison`, `api.botpoison.com`, `unpkg.com/@botpoison/` when the botpoison row is `disconnect`; basenames of dropped files; every literal value of a row answered `disconnect` or `remove` (form ids, not the shared `submit-form.com` origin); every `extraTerms` literal. Scan = content search over `work/` allowlisted files plus a filename check for dropped basenames.
- D10 Apply order and CSP proof: (1) recompute `base/` = archive minus `.env*`/symlinks/drops plus script steps (form-id → `REPLACE-WITH-YOUR-FORM-ID` per disconnect row, unconditional CSP tokens removed from `public/_headers`, media downloads+rewrites when `media.copy`, `DEPLOY.md`/`INVENTORY.md` generated); (2) scan `base/` → the set of files where an agent edit is expected; (3) scan `work/` → residue; (4) `work/` vs `base/` file diff → change list: files named by the base scan are listed (diff hunks shown in the review), other differing files are unlisted; (5) copy `archive`-minus-env → `build-original/` and `work/` → `build-clean/`, run `bun install --frozen-lockfile` then `bun run build` with `SITE` in each; (6) collect requests from the provisional clean build: an origin of a `disconnect` row still requested keeps its CSP token and the review prints `kept: <origin>`; otherwise the token is removed from `work/public/_headers` and the same removal is applied to `base/` (so the script's own conditional step never shows as an agent edit), then `build-clean/` is rebuilt once; (7) assemble policies exactly like `check-effective-policy.ts` `checkBuilt` (`readHeaderPolicies` + `collectRequests` + `checkPoliciesForRequests` with `baseUrl` = `SITE`, direct import, never the CLI — `assertDistRoot` refuses scratch roots) for both builds; findings of the clean build absent from the original build's are `new CSP findings`; (8) dist compare per D11-D12; (9) print the final review sections in order: `residue`, `unlisted differences`, `new CSP findings`, `agent edits` (per-file `@@` hunks vs `base/`), `change list`, `inventory`, `zip contents`. Every apply recomputes `base/` and re-runs the script steps, so apply is idempotent on a repaired `work/` and holds no state between runs (correction 2 rule).
- D11 Hashed-asset pairing (open question 2): pair dist files by exact path first; for unpaired files strip a trailing `.<base64url-ish 6-12 chars>` segment before the final extension and pair by normalized basename; remaining unpaired files pair by identical bytes; leftovers are `only-in-original`/`only-in-clean` differences. No manifest dependency — Stopsol's `dist/_assets/` names follow this hash shape, and byte-compare pairing covers the rest.
- D12 Listed vs unlisted dist differences: a dist file difference is *listed* when it is covered by the change list — a changed text line contains a change-list literal (substituted value, removed CSP token, old or new media URL/prefix) or a scan term; a binary file replaced by a media download (`dist<url pathname>`); or a hashed pair whose normalized name belongs to a downloaded media path. `.build-origin.json`, `.page-map.json` and other evidence basenames are skipped by name. Everything else is unlisted and printed for the operator — this is the conservative surface B's note intends (the compare cannot prove correctness of edits inside scan-named files, so the review shows every agent-edit file's hunks and every unclassified diff).
- D13 Write: creates `.temp/client-handover/<commit>-<HANDOVER_NOW-or-UTC-second>` with `mkdir` exclusive; on EEXIST tries `-2`, `-3`, …; never writes into an existing folder. Always writes (no automatic refusal — N4 late item): `export-report.md` records the change list, dropped files and symlinks, compare result, every remaining scan hit and every unlisted difference; `source.zip` via system `zip -qr -X` at zip root from `work/`; `dist.zip` (when `includeDist`) from `build-clean/dist`, scanned with the same terms and recorded.
- D14 `DEPLOY.md`/`INVENTORY.md` are generated during `apply` into `work/` (visible in the review and diff-listed by name, never unlisted) from `kit/deploy-guide.md` placeholders: `{{build_command}}` = `bun install --frozen-lockfile && bun run build` (bun.lock is the supported lockfile), `{{site}}`, `{{runtime_versions}}` (bun/node versions in use), `{{commit}}`, `{{date}}`, `{{placeholders}}` (each `REPLACE-WITH-YOUR-FORM-ID` with its file, placed before the deploy steps), `{{oversize_media}}`, `{{inventory}}` (key, owner, action per row). No `.env*` value can reach them: values are never read.
- D15 SKILL.md mirrors `admin-factory-update`: `lane: script`, `user-invocable: true`, `argument-kind: positional`, `workspace: admin`, `model:` pin without effort (joins the unpinned list). Body states the three calls, the gate questions verbatim, the repair loop (edit only files the scan names, in `work/`, rerun apply until residue and unlisted differences are empty, then present the review and wait for the operator's go before `write`), what construction excludes (history, untracked files, `.env*`, symlinks) and what it does not (a credential literal in a tracked file — named), the static-only CSP limit (meta/header policies and requests written in built HTML/CSS; runtime script requests are not seen), and that transfers, revocations, DNS and domain moves are human steps.
- D16 U1 internal module split (implementation may adjust): `scripts/libraries/` — `archive.ts`, `inventory.ts`, `media.ts`, `scan.ts`, `csp-edit.ts`, `compare.ts`, `review.ts`, `write.ts`; the test exercises only the CLI, so internal shape is free.

## Read-first

- `brief.md`, `design.md` (this leaf), `issues/chart/client-offboarding/forks/export-shape.md` (proofs)
- `.claude/skills/admin-factory-update/SKILL.md` — script-lane precedent
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` — `collectRequests`, `readHeaderPolicies`, `checkPoliciesForRequests`
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` — `checkBuilt` assembly to copy, CLI not reusable
- `integrations/lens/review-csp-contract.ts` — `REVIEW_*_ORIGIN` hosts
- `.claude/skills/_shared/schemas/forms-config.md` — canonical `forms.yaml` path
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker.uploads` shape
- `.claude/workflow/scripts/contracts-verify.ts` (`SCRIPT_LANE_SKILLS`), `.claude/hooks/tests/skill-effort-pins.test.ts` (unpinned list), `.claude/hooks/tests/scan-context-loading.ts` (coverage doc), `package.json` (`client:handover`, `skills:typecheck`), `.claude/docs/commands.md`, `.claude/workflow/orchestrator.md` (Commands tables)
- Stopsol `website` at c9e1e3417 — the criterion-8 consumer shape (root helpers, `public/_headers`, `manifest.yaml`, `dist/` tracked)

## Interfaces

- `collectRequests(distRoot, baseUrl)` → per-route `{requests, metaPolicies}`; reads src/srcset/poster only — `data-src` and `src/data/**` URLs are the script's own parse.
- `readHeaderPolicies(distRoot)` → `Map<route, ReviewCspPolicyOccurrence[]>` from `dist/_headers`.
- `checkPoliciesForRequests(routes, baseUrl)` → `PolicyFinding[]`; assemble `{route, requests, policies: header ++ meta}` per `checkBuilt`.
- System `git archive <commit>:<path>` (git 2.56.0), `zip -qr -X`, `unzip` (Info-ZIP, proven at charting), `bun install --frozen-lockfile`, `bun run build` with `SITE`.
- Records: `forms.yaml` (forms-config-v1), `csp-policy.json` contributions, `.spec/shared/business/integrations/*.yaml`, `.spec/workspaces/*/infrastructure/deploy.yaml` (`worker.uploads.bucket_name`, `workers_dev_url`, `custom_domains`), `package.json` deps, `astro.config.mjs` requires.

## Waves

Wave 1 (parallel, disjoint paths):

- U1 Script: `.claude/skills/admin-client-handover/scripts/**` (entry + libraries per D16). Owns all CLI behavior D1-D14. No test file changes.
- U2 Skill doc + kit: `.claude/skills/admin-client-handover/SKILL.md`, `.claude/skills/admin-client-handover/kit/deploy-guide.md` (placeholder set fixed in D14).

Wave 2 (depends on U2's SKILL.md existing for contract checks):

- U3 Registration + docs: `SCRIPT_LANE_SKILLS` entry in `.claude/workflow/scripts/contracts-verify.ts`; unpinned list in `.claude/hooks/tests/skill-effort-pins.test.ts`; `client:handover` script + `skills:typecheck` file list in `package.json`; Commands tables in `.claude/docs/commands.md` and `.claude/workflow/orchestrator.md`; regenerate `.claude/hooks/tests/context-loading-coverage.md` via `bun .claude/hooks/tests/scan-context-loading.ts`; run `bun run generate:deps` and keep the diff only if `skill-dependencies.yaml` changes.

Not a wave: criterion 8's real run is verification (below), recorded in `implementation/report.md`.

## Verification (criterion → proof)

Commands run from the worktree root; the configured runner for hooks tests is `bun test`. New file: `.claude/hooks/tests/client-handover.test.ts` (already written and committed this pass, before product code).

| C | Proof command | Observation | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/client-handover.test.ts -t 'preview reports'` | Preview stdout carries every inventory row with its record (`submit-form.com/FORMID-AAAA`, `formspark.yaml`, `fixture-uploads`, `deploy.yaml`), media URLs with byte sizes, the `library/` prefix, and scan hits (`.spec/`, `page-map-writer.cjs`, `lens.tamdoma.ai`); `git status --porcelain` outside `.temp/` is unchanged. | seconds | archive/inventory/scan/record-parse changes |
| 2,4,6 | `bun test ./.claude/hooks/tests/client-handover.test.ts -t 'clean package'` | `source.zip` listing holds only allowlisted paths plus downloads, `DEPLOY.md`, `INVENTORY.md`; no `.git`/`.env*`/symlink/untracked/dropped/evidence entries; kept helpers present; form ids substituted; `_headers` lost exactly the removed tokens (token-set diff assertion, all non-CSP lines byte-identical); downloaded bytes equal served bytes including the redirect and the prefix-expanded `library/` files; the uploads URL is absent from hits and unmodified in `media.json`; `big.mp4` (26 MiB) in `DEPLOY.md`; guide facts present with placeholders before deploy steps; no env value anywhere. Apply's review prints `residue: none`, `unlisted differences: none`, `new CSP findings: none`, agent edits as `@@` hunks. | seconds | allowlist/drop/substitution/CSP/media/guide changes |
| 3 | same file `-t 'clean package'` (token assertions) + `-t 'removed origin'` | The variant (agent strips `submit-form.com` while the placeholder form still submits there) makes apply print a new CSP finding naming `submit-form.com`; token assertions prove only source tokens changed. | seconds | CSP edit or findings-compare changes |
| 5 | `bun test ./.claude/hooks/tests/client-handover.test.ts -t 'residue and unlisted'` | Leftover `.spec/` term in `extra.json` and a one-byte `robots.txt` change are named in the review (`unlisted difference`); no package holds `source.zip` before `write`; the write's `export-report.md` records both. | seconds | scan/change-list/review/write changes |
| 7 | `bun test ./.claude/hooks/tests/client-handover.test.ts -t 'second write'` | Two `write` calls with the same `HANDOVER_NOW` produce `<commit>-<ts>` and `<commit>-<ts>-2`; the first `source.zip`/`export-report.md` bytes are unchanged after the second write. | seconds | package naming/creation changes |
| 8 | real run, recorded in `implementation/report.md` (not a hooks test): `git clone -q /home/ivan/Work/personal/Stopsol <scratch>` → `checkout c9e1e3417` → preview/apply/write on `website` → `unzip source.zip` into a fresh dir → `bun install --frozen-lockfile` → `SITE=https://stopsol.rs bun run build` | The extracted package installs and builds alone; package path and outcome recorded. | minutes | allowlist/drop/build-order changes, or before merge |

Slow-run restart boundaries: the real run's install+build (minutes, network to npm) is the only restart-prone step; rerun from `apply` since `run/archive` persists.

## Condition checks (each criterion condition → decision → case or traced reason)

- "changes nothing outside `.temp/`" → D2: all script paths live under `.temp/client-handover/`; T1's git-status assertion is the case.
- "only the recorded commit's allowlisted paths" → D3/D4 + `git archive` construction: untracked files and working-tree edits cannot enter an archive; case = T2 zip-listing assertions (`untracked-note.txt`, `footer-link.astro`, dirty `footer.json` edit absent).
- "helpers the cleaned config still imports are present" → D4 keep rule + T2 `site-url.cjs`/`sitemap-finalizer.cjs` assertions.
- "disconnect origin removed only when no request uses it" → D10 step 6; case = T3 (submit-form.com removed while the placeholder form requests it → finding printed) and T2 (submit-form.com token retained).
- "script's CSP edit changes only source tokens" → D10 token-level edit; case = T2 token-set diff + non-CSP-line byte equality.
- "media downloaded with redirects, served bytes, oversize listed, uploads never" → D8; case = T2 (redirect byte equality, 26 MiB listing, `/uploads/` absent from server hits).
- "no zip before write; residue recorded" → D13 write-only packaging; case = T4's empty package list before `write` and report assertions.
- "no `.env*` value in DEPLOY/INVENTORY" → D14 fill from facts only; case = T2 `fixture-secret-value-9f3`/`SITE_TOKEN` absence.
- "same-second write collision" → D13 exclusive mkdir + `-2` suffix + `HANDOVER_NOW` injection; case = T5.
- "apply idempotent on repaired work" → D10 stateless recompute; traced: every apply rebuilds `base/` from `archive/` and re-runs steps; T4's second apply on edited `work/` shows it.

Each new test's intended red (missing product code — the entry script does not exist yet, so the planned-violation edits cannot be demonstrated; recorded per pass rule):

- `check c1-preview: 1 implementation/check-c1-preview-1794514609075-1060081.log` — `expect(preview(f).status).toBe(0)` received 1 (entry absent).
- `check c2-clean-package: 1 implementation/check-c2-clean-package-1794514610873-1060183.log` — same.
- `check c3-csp-variant: 1 implementation/check-c3-csp-variant-1794514611011-1060274.log` — same.
- `check c5-residue-review: 1 implementation/check-c5-residue-review-1794514613045-1060381.log` — same.
- `check c7-second-write: 1 implementation/check-c7-second-write-1794514613189-1060472.log` — same.

## Docs

- `.claude/docs/commands.md` — one Commands-table row + section for `/admin-client-handover`.
- `.claude/workflow/orchestrator.md` — one Commands-table row.
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated row.
- `.claude/workflow/skill-dependencies.yaml` — regenerate; likely unchanged (no handoff inputs).
- `.claude/skills/admin-client-handover/SKILL.md` and `kit/deploy-guide.md` — new.
- `.claude/hooks/tests/client-handover.test.ts` — new (this commit).
- `package.json`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/skill-effort-pins.test.ts` — registration lines.
- No agent-facing doc beyond the SKILL.md is affected.

## Grants and env

No `grants[]` entries and no paid/live operations in this pass: checks are local `bun test` runs; media GETs are the fixture's local server. `akrogon status` shows no `Missing:` env lines (`env_names: []`); the design names no credential variables. Criterion 8's `bun install` reaches the public npm registry unauthenticated — no grant needed (same class as the recorded charting curls).

## Notes for review

- `.gitignore` kept (D3) and `font-delivery.json` dropped (D4) are the two borderline allowlist calls; design's allowlist names neither.
- `scripts/` and `vendor/` added to the closed allowlist so it stays closed (D3).
- Preview uses a placeholder `baseUrl` for `collectRequests` since `SITE` is only answered at the gate; the apply-time run uses the real `SITE` (D8).

## Implementation notes

- 2026-11-12, check.repair B: add per-row ownership answers and carry agency/client/unknown ownership through the review and generated inventory, as brief criterion 6 and design's binding inventory/gate decisions require; D7 omitted ownership from its answers shape.

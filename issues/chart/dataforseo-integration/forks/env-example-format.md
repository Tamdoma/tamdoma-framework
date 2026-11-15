# env-example-format

## Question

The root `.env.example` (107 lines, 26 keys, 9 sections) is the committed list of every env var name the framework reads. It ships to client projects in framework releases (.claude/skills/admin-factory-update/test/replay-consumer.ts:290). The operator wants it tidied: categorized correctly, consistent format, redundant comments removed, every key and every quick how-to kept, DataForSEO added as a staple. The only machine rules are in verify-secret-env-index-shared.ts:60-90: `KEY=` lines with empty values, no duplicates, comments and blank lines free, any order; plus the drift check that every name the framework reads is listed (`bun run validators:verify-secret-env-index`, passing 2026-11-14).

Today's inconsistencies: section headers mix purpose ("Deploy accounts"), source paths ("integrations/lens/config.yaml, prod profile") and mechanism ("secret-env literals", "framework-default secrets"); EmDash keys sit in two sections ("Deploy accounts" holds the agency-wide EmDash keys, "EmDash" the per-site ones); blank lines between sections are 1 or 2; how-to arrows mix `->` and `>`; some comments describe internals (`settings.*_env`, "consumed command-locally by ...") instead of what the operator does.

### 1 · How should keys be grouped into sections?

By service (Cloudflare, GitHub, EmDash, Lens, ...), by job (Deploy, CMS, Forms, SEO data, Media), by who fills it and how often (once per agency vs per client project), or a mix. Name what each section heading says.

### 2 · What does every key's comment look like?

One fixed shape per key or per group (for example: what it is, where to get it, when it is needed), the arrow style, line width, and whether section headings or comments name framework files (config paths, `settings.*_env`, skill names).

### 3 · Which current comments count as redundant, and how is "nothing lost" checked?

The operator: "Don't omit any info that we have there now, but remove redundant comments while still keeping and preserving the quick guide on how to do something." Decide what may go (internal mechanism notes, repeated phrases) and what must stay (every how-to step, every scope rule such as "one per agency", every warning). Decide how the leaf proves nothing was lost (key set unchanged plus what review).

### 4 · Where does DataForSEO go and what does its entry say?

Two keys, `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` (integration-shape Taken 1). Section placement, and the how-to text (where the API login and API password come from).

### 5 · Does anything keep the format from drifting after the tidy?

Future integrations add rows when the verifier reports them (integrations/docs/add-integration.md:15). Options include nothing, a short format note at the top of `.env.example` itself, a line in add-integration.md, or a verifier rule. The operator asked for "just a tidy up".

### Carries

- Operator, verbatim (split answer 1a, 2026-11-14): "While we are at it, please also make sure to format the .env.example file consistently. Use the consultants to find the best, cleanest, and tidiest format. Don't omit any info that we have there now, but remove redundant comments while still keeping and preserving the quick guide on how to do something. Just make sure they are all set up categorically correctly, etc. We just need a tidy up."
- Operator, verbatim: "Make DataForSEO a staple in `.env.example`."
- Operator, verbatim: "all of the technical aspects must fit the framework and not invent new mechanisms."
- integration-shape Taken (forks/integration-shape.md): credential names `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`; runner reads the `.env` of the project it runs from.
- Machine rules: .claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts and verify-secret-env-index-shared.ts; operator doc .claude/docs/secret-env-operator-setup.md.
- File ships to client projects: .claude/skills/admin-factory-update/test/replay-consumer.ts:290.
- Access: Claude seats may Read and Edit `.env.example` only (N7). Never open any other env file.

## Findings

Exchange 2026-11-14: blind notes slots/env-example-format-{A,B,C,D}.md, merged slots/env-example-format-merged.md, rebuttals slots/env-example-format-rebuttal-{B,C,D}.md. Only `.env.example` opened.

- better-than-training · verify-secret-env-index-shared.ts:59-80, :207-212 · parser reads `KEY=` only, comments above keys only, drift check two-way (an undeclared name in the file fails) · DataForSEO rows must land with or after `integrations/dataforseo/config.yaml` (B,C,D).
- better-than-training · repo grep 2026-11-14 · no code or test reads comments, headings or order; scope facts exist only in these comments (D) · regrouping is safe, scope phrases must stay on their keys.
- better-than-training · admin-factory-update/SKILL.md:14, replay-consumer.ts:290 · file is replaced in client projects every update · per-agency wording rides into every project.
- better-than-training · commits 362b2f88e7, 3b01769ae3, abf845de2f · last three rows added in three styles (D); B notes the file was already mixed.
- better-than-training · git show f8c62635bf · a header ("Copy to .env and fill in values locally", verifier and setup guide named) was removed in a commit titled "add issues" (D, C verified).
- practitioner-adjacent · dotenv-linter ExtraBlankLine (extra_blank_line.rs, docs, read 2026-11-14) · warns only on two blank lines in a row · one blank max (C,D).
- better-than-training · Laravel, Supabase, Cal.com `.env.example` (read 2026-11-14) · grouped by service or area, comment above key, Laravel has one-line groups · per-service sections with one-key sections are normal (D).
- model-knowledge · no named practitioner convention for comment prose found (B,C,D searched dotenv-linter, 12factor, three repos).
- better-than-training · .env.example:7,9,11,48,50,59,68,71,74,90,92 · 11 comment lines already use "What: where." · that form needs no rewrite; at 100 columns 2 lines rewrap, at 80 22 do (D).
- better-than-training · dev-build-emdash/scripts/setup-claim.playwright.ts:9-12 · launch setup claim writes `EMDASH_TOKEN` (site admin API token) to the client env file · a one-line comment can be added from code (B,C,D).
- better-than-training · dev-cf-workers-deploy/data/deploy-accounts.example.yaml:3-5 · registry label `tamdoma-primary`, env names fixed `TAMDOMA_*` · the file's `<LABEL>_` note does not match code; D keep-as-written, B do not repeat the wrong claim.
- better-than-training · integrations/lens/README.md:42 vs .env.example:52-53 · Lens partner-key command list is incomplete (missing `partner`, `refresh-mockup-host`) (D).
- better-than-training · dataforseo.com/help-center/dfs-dashboard-how-to-find-everything (updated 23.10.2026) · API password visible 24 h after sign-up, then "Send by e-mail" · recovery line (B,D).
- Outside scope (D): emdash-env.template:3-6, :20-26 tells authors to add placeholder values (verifier rejects values); `EMDASH_ADMIN_PASSKEY` written to client env but absent from `.env.example`.

## Taken

Round 1, 2026-11-14. Operator reply, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a | 8a". All recommended options; no mechanism or contract correction, so no final-shape check.

1. Sections (1a): one section per service, heading the service name only, `# --- <Service> ---`. 13 sections in job order: Cloudflare, GitHub, EmDash, Lens, Portal, Formspark, DataForSEO, Ahrefs, PageSpeed, SEO Spider, Monkey Indexer, OpenAI, ElevenLabs. EmDash is one section with two labelled groups (agency values, per client site). Botpoison stays in Formspark. Scope phrases stay on the key that states them; a scope line under a heading only where every key in the section already shares it (Formspark "filled per client"). No new scope claims. The `<LABEL>_` note stays once, in the first section it covers.
2. Comment shape (2a): comment directly above its key; true pairs share one comment; first line `<What it is>: <where to get it>.` with steps joined by ` -> `; warnings and rules as following sentences; break after the colon or between sentences, never inside a path; one blank line between entries and around headings, never two in a row, none inside an entry; lines under 100 columns. No config paths, `settings.*_env` tags or source file names in headings or comments; commands the operator runs, guide pointers and value prefixes stay.
3. Removal and proof (3a): closed removal list: config paths and "prod profile" in headings, "secret-env literals", "framework-default secrets", `settings.project_id_env` and `settings.*_env` tags, "consumed command-locally" and "via session exchange" wording, source file names (`photo-generate.ts`). The facts inside stay (Lens and Portal command names kept as written; OpenAI purpose kept). Everything else stays: click paths, commands, scope and quantity rules, limits, warnings, prefixes, examples, guide pointers, "optional", callbacks, bucket lock, Formspark scopes and expiry, 100-form limit, Botpoison secret never here, PageSpeed API restriction, Lens key revealed once, ElevenLabs fallback condition. Test for any phrase: if deleting it changes when or how the operator acts, it stays. Proof: (a) `bun run validators:verify-secret-env-index` passes; (b) sorted key list equals the old list plus `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`; (c) a one-off literal compare (backticked commands, numbers, URLs, prefixes, examples; punctuation and arrows skipped) run and deleted, every missing literal listed as removed; (d) a per-fact ledger, one row per old fact with its new line or "removed" with its removal-list reason, checked by a reader who did not write the tidy; the operator sees only removed rows.
4. `EMDASH_TOKEN` (4a): add `# Site admin API token: written by the launch setup claim.` Source: .claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:9-12.
5. `<LABEL>_` note (5a): kept as written; mismatch filed separately (item 8).
6. DataForSEO entry (6a), verbatim target:

```text
# --- DataForSEO ---

# API login and API password for search results, page content and business data:
# app.dataforseo.com -> API Access. The password is not your sign-in password.
# It is hidden 24 hours after sign-up: click "Send by e-mail" there.
# Paid per call. Set a daily spending limit: app.dataforseo.com -> API Settings.
# Check both: `bun run integration dataforseo doctor`.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

   The rows land in the same change as `integrations/dataforseo/config.yaml` (the drift check fails on an undeclared name, verify-secret-env-index-shared.ts:207-212).
7. Top note (7a): four comment lines at the top: what the file is (names of every secret the framework reads), copy to `.env` and fill values there, values here stay empty, setup guide `.claude/docs/secret-env-operator-setup.md`, new rows copy the shape of the section above. No clause in add-integration.md, no verifier rule.
8. Side findings (8a): file each as a separate unverified report: emdash-env.template placeholder values; `EMDASH_ADMIN_PASSKEY` missing from `.env.example`; Lens partner-key command list incomplete; `<LABEL>_` note mismatch.

Chosen drawing (2a), verbatim:

```text
2a
# --- Cloudflare ---

# Account id: Cloudflare dashboard -> Workers & Pages -> account home.
TAMDOMA_CF_ACCOUNT_ID=
```

Binding avoidance mechanisms: comments above keys only; scope phrases never hoisted; closed removal list with the act-test; four-part proof with a separate reader; DataForSEO rows with the config.

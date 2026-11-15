# Design: env-example-tidy

## Binding decisions, verbatim

### env-example-format (issues/chart/dataforseo-integration/forks/env-example-format.md, Taken)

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

Exclusions: item 6's "rows land in the same change as `integrations/dataforseo/config.yaml`" is delivered by `dataforseo-commands`; this leaf keeps that block's text and moves it into the DataForSEO slot. Item 3(b) reads, against this leaf's base, as "the sorted key list equals the base's", because the base already holds the two DataForSEO keys from the prerequisite leaf. Item 8 is done (Tamdoma/tamdoma-framework#636-#639) and its four mismatches stay as written here. Integration-shape decisions belong to `dataforseo-commands`. Signposts S1-S7 govern consumer charts, not this file.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no product code changes and no test is added. The proof is the existing secret-env index check (in `framework:verify:cheap`), a one-off literal compare deleted after use, and a per-fact ledger read by the reviewer. "A test never keeps a hand-copied list" applies: the compare reads both files, never a copied key list. No outside call.

## Leaf architecture

Owned surface: the root `.env.example` only, comments and blank lines, no key added, removed or valued.

Consumers of the changed file:
- `verify-secret-env-index-shared.ts` reads `KEY=` lines only, skips comments and blanks, rejects values and duplicates, and requires the key set to match declared names both ways (chart finding, lines 59-80 and 207-212). Comments above keys are safe; comments after `=` would become values.
- `admin-factory-update` replaces the file in client projects on each update (replay-consumer.ts:290); no code reads comment text, headings or order (repo grep 2026-11-14).

Exclusions with owners: the DataForSEO block text (dataforseo-commands, verbatim from item 6); the four filed mismatches (#636-#639, unowned until charted).

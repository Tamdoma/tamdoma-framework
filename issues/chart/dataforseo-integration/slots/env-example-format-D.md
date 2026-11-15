# Fork notes: env-example-format, slot D

Blind notes, 2026-11-14. The only env file opened was `.env.example`. No DataForSEO call.

Evidence tiers: T1 operator material. T2 named practitioner or well-known project with a stated convention. T3 primary docs, code, or observed practice in a repository. T4 my knowledge.

External sources, all fetched 2026-11-14:

- X1 (T2). dotenv-linter states rules for env files: no more than one blank line in a row, no duplicate keys, keys in order inside groups split by blank lines (github.com/dotenv-linter/dotenv-linter README, and its docs repo `checks/unordered_key.md`).
- X2 (T3). Laravel `.env.example`: keys grouped by service prefix, exactly one blank line between groups, no headings.
- X3 (T3). Supabase `docker/.env.example`: one banner per section in the form "Name - Description", comment directly above its key.
- X4 (T3). Cal.com `.env.example`: banner per section, comment above the key, how-to steps and links in comments.
- X5 (T3). 12factor.net/config says nothing about example files or comments.
- No named practitioner with a stated convention for comments in an example file was found. Searched: dotenv-linter docs, 12factor.net, the three repositories above.

Repository facts used in several answers:

- F1. The parser reads keys only. Comments and blank lines are skipped (verify-secret-env-index-shared.ts:59-65). A comment after `KEY=` on the same line is an error, because any text after `=` counts as a value (:80).
- F2. The drift check is two-way: a name missing from the file fails, and a name in the file that no code declares also fails (verify-secret-env-index-shared.ts:207-212).
- F3. No test and no code depends on comment text, heading text or key order in this file. The verifier is the only reader.
- F4. Scope and source facts live only in these comments. "One per agency", "one app per client site", "filled per client" and "issued by the portal operator" appear in no other document.
- F5. The file is replaced in client projects on every framework update (.claude/skills/admin-factory-update/SKILL.md:14). A client edit to it stops the update (:31).
- F6. Three recent rows were added in three styles: OpenAI under "Deploy accounts" with no "where to get it" (commit 362b2f88e7), PageSpeed with a config path in the heading (3b01769ae3), Formspark with a scope in the heading (abf845de2f).

## 1 · Grouping

### Pick

1.O1. One section per service, in job order. The heading is the service name plus its use in plain words: `# --- <Service>: <what it is used for> ---`.

Order: Cloudflare, GitHub, EmDash CMS, Lens, Portal, Formspark, DataForSEO, Ahrefs, PageSpeed, SEO Spider, Monkey Indexer, OpenAI, ElevenLabs. That is deploy, then CMS, then client review, then forms, then SEO data, then media.

Reason: the how-to steps are per service, because one dashboard hands out several keys. Key prefixes already follow services. A new integration adds one section and moves nothing. The author needs no judgment about which job a key belongs to. That judgment is what put OpenAI under "Deploy accounts".

EmDash becomes one section with two labelled groups: "Deploy account values" and "Per client site". This ends the split across two sections.

Cost: 13 sections for 28 keys, five of them with one key. A one-key section is four lines.

Sample, real keys, existing facts only:

```
# --- Cloudflare: Workers deploys ---
# Account id: Cloudflare dashboard -> Workers & Pages -> account home.
TAMDOMA_CF_ACCOUNT_ID=
# API token with Workers Builds permissions: Cloudflare dashboard -> My Profile -> API Tokens.
TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN=

# --- Formspark: client forms ---
# Filled per client.
# API token: Formspark dashboard -> API tokens. Scopes workspaces:read, forms:read,
# forms:write. Expiry Never.
FORMSPARK_TOKEN=
# Paid workspace this client's forms go into: Formspark dashboard -> workspace settings.
# Replace with a new upgraded workspace when the build halts on the 100-form or submission limit.
FORMSPARK_WORKSPACE_ID=
# This client's Botpoison public key (pk_...): botpoison.com dashboard.
# Its secret key is pasted per form in the Formspark dashboard, never here.
BOTPOISON_PUBLIC_KEY=

# --- Ahrefs: backlink and keyword data ---
# API key: app.ahrefs.com -> account settings.
AHREFS_API_KEY=
```

### Rejected

- 1.O2. By job only (Deploy, CMS, Forms, SEO data, Media). Rejected because job buckets are a judgment call for each new key, and F6 shows that call going wrong.
- 1.O3. By who fills it and how often. Rejected because it splits one service across two places. That is today's EmDash complaint. Scope is also unknown for most keys (1.Q1).
- 1.O4. Own section only for services with two or more keys, single keys pooled under a job heading. Fewer lines. Rejected because it is two rules, and a service that gains a second key has to move.
- 1.O5. Keep today's "Deploy accounts" as one section for Cloudflare, GitHub and the EmDash account keys, because the registry stores them as one record (.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml:3-17). Rejected because the operator fills them in three different dashboards.

### Evidence

- T1. Operator: "set up categorically correctly".
- T3. OpenAI's only reader is the satellite photo generator (.claude/skills/dev-render-satellite/scripts/photo-generate.ts:470). It is not a deploy key.
- T3. X2, X3, X4 all group by service or component.
- T3. F3: regrouping breaks nothing.

### Pitfalls

- 1.P1. The `<LABEL>_` note applies to seven `TAMDOMA_` keys that would now sit in three sections. Removed by keeping the note once, in the Cloudflare section, worded to cover the GitHub and EmDash account keys.
- 1.P2. Hoisting a scope phrase over a group can add a claim. "One per agency" is written on three EmDash keys today, not on the backup bucket. Removed by leaving each scope phrase on the key that has it.
- 1.P3. Botpoison is a second service inside the Formspark section. Keep it there. It is a Formspark integration setting (integrations/formspark/config.yaml:18) and its comment refers to the Formspark dashboard.

### Question the fork does not ask

- 1.Q1. Should the operator state the scope for the services that have none today? That is Cloudflare, GitHub, Lens, Portal, SEO Spider, Ahrefs, Monkey Indexer, ElevenLabs, PageSpeed and OpenAI. I would not guess. Without an answer, the tidy leaves scope unstated where it is unstated now.

## 2 · Comment shape

### Pick

2.O1. One shape per key, directly above the key.

- First line: `# <What it is>: <where to get it>.` Steps are joined with ` -> `.
- Following lines: rules and warnings, one sentence each.
- Keys that share one comment sit together under it (the OAuth id and secret, the SSH host and user).
- Section-wide notes (optional, scope) go right under the heading.
- One blank line between sections. None inside a section, except between the two EmDash groups.
- Comments wrap at 100 columns.
- Headings and comments name no config path, no `settings.*_env`, no source file. They keep commands the operator runs and guides the operator reads.

Reason: the reader wants two things per key, what it is and where to get it. A fixed first line lets them scan. F1 forces comments above the key.

Cost: two lines get rewrapped (lines 11 and 53 are 117 and 104 columns today). One `>` path becomes `->` (line 39).

### Rejected

- 2.O2. Three fixed fields per key (what, where, when needed). Rejected because "when" is "always" for most keys, so the field would be padding.
- 2.O3. One comment block per section, keys listed bare beneath. Rejected because the where-to-get path differs per key in most sections.
- 2.O4. Keys in alphabetical order inside groups, as dotenv-linter checks (X1). Rejected because fill order reads better (token, workspace, then Botpoison) and the repository does not run that linter.
- 2.O5. Unicode arrows. Rejected because `->` is already used six times and types on any keyboard.

### Evidence

- T2. X1: at most one blank line in a row.
- T3. X3 and X4 put the comment above the key.
- T3. The `# --- X ---` banner is already the file's form, 9 times, and `// --- X ---` is used in 94 source files. Keep it.
- T3. `biome.json` sets no line width, so 100 is my choice, not a house rule.

### Pitfalls

- 2.P1. A comment on the same line as a key breaks the verifier (F1). Removed by the above-the-key rule.
- 2.P2. Rewrapping can split a path across lines. Removed by breaking only between sentences or steps.
- 2.P3. Dropping "integration" from headings loses nothing, but dropping a README pointer does. The Lens partner key points to "the partner bootstrap chain in integrations/lens/README.md". That is a guide. It stays.

### Question the fork does not ask

- 2.Q1. `EMDASH_TOKEN` has no comment today. A uniform file needs one. Code says it is this site's admin API token, written to the project `.env` by the launch setup claim (.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:9-11). May the tidy add that line? It adds information. It omits none.

## 3 · What is redundant, and the proof

### Pick

3.O1. Remove four kinds of text. Keep everything else.

- R1. Source labels in headings: config paths, "prod profile", "secret-env literals", "framework-default secrets".
- R2. Field names in comments: `(settings.project_id_env)`, `(settings.*_env)`.
- R3. Mechanism wording: "consumed command-locally", "via session exchange". The fact inside stays, reworded as "needed by mint-key, rotate-key and the ensure-* commands".
- R4. Source file names: `photo-generate.ts`. The purpose stays.

Must stay: every dashboard path, every command, every scope phrase, every limit and warning, every key prefix (`lenspk_`, `lenspp_`, `pk_`), every example value, every pointer to a guide, every "optional".

Proof, two parts:

1. Machine: `bun run validators:verify-secret-env-index` passes. That proves the key set.
2. Review: a ledger with one row per fact in the old file, giving its new line or "removed" with R1 to R4. A reader who did not write the tidy checks it against both files. The operator sees only the removed rows.

Reason: F4. A lost scope phrase exists nowhere else, so the check must be per fact, not per line.

Cost: the ledger is about 60 rows of review work.

### Rejected

- 3.O2. Key-set check only. Rejected because it proves nothing about comments, which is where the loss can happen.
- 3.O3. A script that checks a list of tokens survives. Rejected because it demands exact words and fails on a correct rewording, such as `>` to `->`.
- 3.O4. Keep every comment word and only reorder. Rejected because the operator asked for redundant comments to go.

### Evidence

- T1. Operator: "Don't omit any info ... remove redundant comments while still keeping and preserving the quick guide".
- T3. The verifier derives R1 and R2 from code on every run (verify-secret-env-index.ts:99-139). The file does not need to repeat them.
- T3. F4.

### Pitfalls

- 3.P1. A reviewer who wrote the tidy checks their own ledger. Removed by a different reader.
- 3.P2. "Prod profile" may matter to the operator. The `_PROD` suffix on the key carries it. Listed in the removed rows so the operator can object.
- 3.P3. The `<LABEL>_` note does not match the code. The registry label is `tamdoma-primary` and names are fixed strings, not derived (deploy-accounts.example.yaml:3-5). The tidy keeps the note as written. Changing a claim is not tidying.

### Question the fork does not ask

- 3.Q1. Should the `<LABEL>_` note be corrected, and by whom? I would file it as a separate observation.

## 4 · DataForSEO

### Pick

4.O1. Its own section, first of the SEO data sections, after Formspark.

```
# --- DataForSEO: search results, page content and business data ---
# Paid per call. Set a daily spending limit: app.dataforseo.com -> API Settings.
# API login and API password: app.dataforseo.com -> API Access.
# The API password is generated by DataForSEO and is not the sign-in password.
# Check both: `bun run integration dataforseo doctor`.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

Reason: it follows 1.O1 and 2.O1. The password line prevents the likeliest mistake. The limit line is the one safety step outside the code. The doctor line follows the Lens rows, which also name their command.

Cost: the doctor line depends on the integration-shape decision. If the command name changes, this line changes.

### Rejected

- 4.O2. Inside a shared "SEO data" section with Ahrefs and PageSpeed. Rejected with 1.O2.
- 4.O3. Marked optional. Rejected because the operator said "staple".
- 4.O4. Login and password with separate comments. Rejected because they come from one page.

### Evidence

- T1. Operator: "Make DataForSEO a staple in `.env.example`."
- T3. "Find your API login and password" at app.dataforseo.com/api-access, and "the API password is generated automatically by DataForSEO and is different from your account password" (docs.dataforseo.com/v3/auth/, 2026-11-14).
- T3. Daily limit in API Settings (dataforseo.com/help-center/limit-my-payments, updated 2024-07-17).

### Pitfalls

- 4.P1. The two rows fail the verifier if they land before the integration's `config.yaml` (F2, "extra in .env.example"). Removed by adding the rows in the same change as the config. A config with `status: planned` also counts (integrations/docs/integration-contract.md:31).
- 4.P2. The tidy and the DataForSEO rows touch the same file in two leaves. Removed by ordering: tidy first, rows second, or one leaf for both.
- 4.P3. The file is replaced in client projects on update (F5), so the rows reach a client only with a release. The values still go into that project's `.env` by hand.

### Question the fork does not ask

- 4.Q1. Does the entry say the same account serves every client project? I left it out. It is the operator's practice, not a fact I can cite.

## 5 · Drift

### Pick

5.O1. A short note at the top of `.env.example`. Nothing else.

```
# Names of every secret the framework reads. Copy to .env and fill in the values there.
# Values here stay empty. Setup guide: .claude/docs/secret-env-operator-setup.md
# Format: one section per service, `# --- Service: use ---`. Above each key, one comment:
# what it is, then where to get it, steps joined with ->.
```

Reason: the file is the one place every author of a new row opens. Authors of keys that are not integrations never read add-integration.md. The first two lines also restore what the file said until commit f8c62635bf removed its header.

Cost: four lines. Format is still kept by review, not by a check.

### Rejected

- 5.O2. Nothing. Rejected on F6: three rows, three styles, in five months.
- 5.O3. A line in add-integration.md. Rejected because it is a second home for the same rule and reaches only integration authors. Line 15 there already sends them to this file.
- 5.O4. A verifier rule for format. Rejected because the operator asked for "just a tidy up" and no new mechanisms, and a format check blocks correct work on wording.

### Evidence

- T1. Operator: "We just need a tidy up" and "not invent new mechanisms".
- T3. The removed header read "Copy to .env and fill in values locally" and named the verifier and the setup guide (`git show f8c62635bf -- .env.example`).
- T3. The setup guide still describes the file as "the committed credential-name index" (.claude/docs/secret-env-operator-setup.md:10-12).
- T3. X3 opens with a file-top note.

### Pitfalls

- 5.P1. The note goes stale if the format changes. It is four lines in the file it describes, so the same edit fixes both.
- 5.P2. The header may have been removed on purpose. See 5.Q1.

### Questions the fork does not ask

- 5.Q1. Was the old header removed on purpose in f8c62635bf? The commit subject is "add issues".
- 5.Q2. `emdash-env.template` tells authors to append rows with placeholder values to `.env.example` (.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:3-6, :20-26). Placeholder values fail the verifier, and an edit in a client project stops framework updates (F5). This is outside the tidy. I would file it as a separate observation.

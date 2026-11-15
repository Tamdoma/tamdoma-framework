# Env example format: slot B

## 1. Grouping

**Pick and cost.** Group by service or integration: OpenAI, Cloudflare, GitHub deploy, EmDash, Lens, Portal, Formspark and Botpoison, SEO Spider, Ahrefs, Monkey Indexer, ElevenLabs, PageSpeed, DataForSEO. Keep all EmDash keys together, with agency-wide and per-site comment blocks inside the section. Cost: more headings, but each setup has one obvious home.

**Rejected.** Job-only headings scatter shared services and force readers to guess which job uses a key. Owner/frequency-only headings split one integration across sections. A mixed hierarchy adds another choice without improving this short file.

**Evidence.** Operator, 2026-11-14, requires correct categories and preservation: `issues/chart/dataforseo-integration/forks/env-example-format.md:19`. Primary repository, accessed 2026-11-14: EmDash agency keys and per-site keys are separated in `.env.example:14` and `.env.example:36`; Formspark and Botpoison share a per-client workflow at `.env.example:66`.

**Sample.** The EmDash excerpt is illustrative, not the whole section; all other current keys and guidance remain.

```dotenv
# --- Cloudflare ---

# Account ID: Cloudflare dashboard -> Workers & Pages -> account home.
TAMDOMA_CF_ACCOUNT_ID=

# --- EmDash ---

# Agency sender domain: onboard once in Cloudflare Email Sending on the agency account.
# Invites, login links, and account recovery send from it.
TAMDOMA_EMAIL_SENDER_DOMAIN=

# --- DataForSEO ---

# Dashboard -> API Access: use the API login and generated API password.
# The API password is not the dashboard password; request it by email if hidden.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

**Pitfalls and removal.** Service names can hide shared workflows. Keep the Formspark/Botpoison relationship and EmDash scope in nearby comments. Do not duplicate a key to place it in two categories.

**Question.** Is there an established operator-facing section order worth preserving, beyond grouping the services?

## 2. Comments and style

**Pick and cost.** Use `# --- Service ---`, one blank line between sections and meaningful key groups, comments immediately above the relevant keys, and `->` for dashboard navigation. Explain purpose, when needed, and how to obtain or configure it where known. Share comments for a true pair or group. Wrap for readability around 100 characters, with no hard width. Keep commands and useful guide paths, not configuration-schema labels. Cost: some groups need longer comments to preserve instructions.

**Rejected.** Fixed fields on every key repeat obvious information or invent unknown setup steps. One comment per group without exceptions makes per-key differences unclear. A strict line width and mandatory exact wording enforce form rather than usefulness. File paths as headings expose internal organization rather than the service being configured.

**Evidence.** Primary repository, accessed 2026-11-14: `.env.example:38` has an OAuth setup guide and `.env.example:48` a usable command; `.env.example:50` has a schema label. External practitioner convention: [dotenv-linter](https://github.com/wemake-services/dotenv-linter), accessed 2026-11-14, warns about duplicate keys and spaced delimiters, not a mandatory comment template.

**Pitfalls and removal.** A shared comment can be read as applying to an unrelated key. Group only genuinely shared instructions. Preserve concrete destinations and commands when shortening text; do not infer missing setup instructions.

**Question.** None.

## 3. Redundancy and preservation

**Pick and cost.** Remove duplicated section labels and schema annotations such as `settings.project_id_env` and `settings.*_env`, while keeping the underlying user-facing purpose. Compress repeated phrases only when their meaning remains explicit. Preserve all current operational facts, not just steps: provider paths, scopes, expiry, prefixes, ownership, frequency, optionality, fallbacks, usage, warnings, callbacks, retention, referenced guides and commands. Compare the old and proposed files manually by key and shared comment block, tracing each fact to its new location. Cost: a careful semantic review beyond the verifier.

**Rejected.** Deleting all internal references would lose actionable guide paths and commands. Preserving every original sentence blocks the requested tidy. Comparing key names or passing the verifier alone cannot establish that instructions survived.

**Evidence.** Operator, 2026-11-14: preserve information and quick guides, `issues/chart/dataforseo-integration/forks/env-example-format.md:19`. Primary repository: `.env.example:16` label convention, `:23` backup retention, `:39` callbacks, `:52` Lens bootstrap guide, `:68` scopes and expiry, `:72` limits, `:74` secret handling, `:98` voice fallback. Verifier checks parse and key drift, not comment meaning: `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:3`.

**Pitfalls and removal.** `EMDASH_TOKEN` has no explicit explanation at `.env.example:43`; do not imply OAuth instructions describe it without evidence. Preserve the existing key and grouping and verify its meaning before adding an explanation. Compare the original 26-key set plus exactly the two DataForSEO names against the result, then run `bun run validators:verify-secret-env-index` after integration declarations exist.

**Question.** None.

## 4. DataForSEO

**Pick and cost.** Add a DataForSEO section with the two blank keys and the sample guide above. State API Access, the generated API password, its difference from the dashboard password, and email recovery when hidden. Cost: two short comment lines.

**Rejected.** Putting the pair in a generic SEO heading hides its provider-specific setup. A generic API-key instruction would misstate the two-part credentials. Omitting recovery makes a hidden password harder to obtain.

**Evidence.** Operator, 2026-11-14: `issues/chart/dataforseo-integration/forks/env-example-format.md:36` names the two keys. Primary [DataForSEO authentication](https://docs.dataforseo.com/v3/auth/) and [dashboard guide](https://dataforseo.com/help-center/dfs-dashboard-how-to-find-everything), accessed 2026-11-14, identify API Access, the distinct generated API password, and email recovery.

**Pitfalls and removal.** Do not call the password the account password or put real values in the template. The runner uses the project environment; confirm setup in the project where the command runs (`integrations/_internal/profiles.ts:56`).

**Question.** None.

## 5. Drift

**Pick and cost.** Add no new format rule or documentation. Use the tidied file itself as the example and keep the existing key verifier and human review. Cost: comment quality and categorization can drift and require review.

**Rejected.** A top-of-file style note duplicates what the file demonstrates. Editing the integration guide widens a tidy-only request. A verifier for headings, wording, order, or line width makes subjective formatting a mechanical gate; the current verifier already checks function.

**Evidence.** Operator, 2026-11-14: this is “just a tidy up,” `issues/chart/dataforseo-integration/forks/env-example-format.md:19`. Primary repository, accessed 2026-11-14: `integrations/docs/add-integration.md:15` already directs authors to the existing index verifier; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:8` permits arbitrary order and comments.

**Pitfalls and removal.** The verifier will not catch a lost guide or bad category. The leaf's semantic review must check those, while the existing verifier checks keys and empty values. This is not a permanent automated guarantee.

**Question.** None.

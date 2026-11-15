# Env example format: slot B rebuttal

## 1. Grouping and headings

**One section per service wins.** Pooled SEO headings group unrelated providers and hide where to find DataForSEO. Job or scope headings split services and require assumptions about scope. Primary repository, accessed 2026-11-14: `.env.example:14` and `.env.example:36` already split EmDash across two groups. Keep Formspark and Botpoison together because their instructions describe the same client setup (`.env.example:66`).

**Service-only headings win.** Purpose is useful where needed in the comments. Repeating it in every heading creates more text to maintain without improving lookup. Primary repository: Lens already explains its keys immediately below its heading (`.env.example:46`).

**Scope.** Do not hoist an agency scope over the backup bucket without proof. The file specifies one per agency for individual entries but not that bucket (`.env.example:18`, `:23`, `:27`, `:31`).

## 2. Comments and spacing

**First line.** Do not mandate `What: where` or labelled `Get it`, `Where`, and `When` fields. Some entries need a command, conditional use, or shared instructions rather than a dashboard. State only what is relevant. Primary repository: `.env.example:48` and `:98`.

**Spacing and width.** One blank line between sections and meaningful groups makes the long EmDash section scannable. Use about 100 columns as a soft target, not an 80- or 100-column gate. The existing verifier permits comments and blank lines without such restrictions (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:8`). The [dotenv-linter rule](https://dotenv-linter.readthedocs.io/en/latest/pages/violations/) against repeated blank lines does not prohibit a single blank line inside a section. Accessed 2026-11-14.

**Merged attribution.** Q2 says B supports no source file names in comments. My pick removes schema labels and path-based headings, but preserves useful guide paths and commands. It does not support deleting every source file reference regardless of meaning. Preserve identifiable use where it is the only current information (`.env.example:3`).

## 3. Command lists and proof

**Lens and Portal.** Keep the existing command names in shorter prose when they identify the feature or when the credential is needed. Remove “consumed command-locally” and other mechanism wording. Dropping the lists loses use information the operator asked to preserve. Primary repository: `.env.example:52` and `:59`; operator instruction `issues/chart/dataforseo-integration/forks/env-example-format.md:26`.

**Proof.** A manual per-fact comparison and key-set check win. A token-matching script can flag a correctly reworded path or miss a changed relationship; an exhaustive ledger and separate reader are not needed as a fixed new process for this tidy. Have a reviewer trace the old facts to the new comments, and run the existing verifier. Primary repository: `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:3` shows the verifier checks names and parsing, not comment meaning.

**EMDASH_TOKEN.** I change my earlier position: the inspected code now supports a brief accurate comment that launch setup creates the site's admin API token and writes it to the client environment. It creates an admin-scoped token and saves it under this name (`.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:258`, `:286`). Do not imply the OAuth setup guide creates it.

**Label claim.** Do not silently carry a statement as verified when the example registry label is `tamdoma-primary` but the env names use `TAMDOMA_` (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml:3`). This example disproves a literal label-prefix match. Preserve the actual naming information without repeating the incorrect exact-match claim, or flag it for the operator if the intended rule remains unclear.

## 4. DataForSEO extras

Keep the password recovery line: the password becomes hidden and the dashboard can email it. Primary [DataForSEO dashboard guide](https://dataforseo.com/help-center/dfs-dashboard-how-to-find-everything), accessed 2026-11-14. Do not claim one agency account without evidence. Daily spending limits and doctor commands may be useful, but are not necessary to identify or obtain these two values; leave them to the integration guide rather than widen this tidy.

## 5. Drift

Keep the file as the formatting example and add no new style note or guide edit. Existing `integrations/docs/add-integration.md:15` already points authors to the index verifier. A header does not enforce comment quality, and a new style rule adds maintenance beyond the requested tidy. A short setup pointer would be useful only if the operator wants it; I retain my earlier pick of no added note.

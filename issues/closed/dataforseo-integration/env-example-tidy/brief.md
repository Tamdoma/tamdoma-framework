# Brief: env-example-tidy

## What

Rewrite the root `.env.example` comments and layout only: one section per service in the fixed order, one comment shape, the 4-line top note, the `EMDASH_TOKEN` comment, and the closed removal list applied. Every key stays, every value stays empty, every how-to stays. It consumes the DataForSEO block that `dataforseo-commands` adds to `.env.example` (blocked-by), keeping its text and putting it in its section slot.

## Why

The file is the operator's list of every secret name the framework reads and ships to every client project on update. Its sections mix purpose, file paths and mechanism, EmDash sits in two places, and three recent rows use three styles. The operator asked for a tidy that loses nothing.

## Done-criteria

1. `.env.example` opens with the 4-line top note, then 13 sections headed `# --- <Service> ---` in this order: Cloudflare, GitHub, EmDash, Lens, Portal, Formspark, DataForSEO, Ahrefs, PageSpeed, SEO Spider, Monkey Indexer, OpenAI, ElevenLabs. Each key's comment sits directly above it in the `<What it is>: <where to get it>.` shape with ` -> ` steps, no two blank lines in a row, every line under 100 columns, and no item from the removal list remains.
2. `EMDASH_TOKEN` carries `# Site admin API token: written by the launch setup claim.`
3. The sorted key list equals the base's sorted key list, and `bun run validators:verify-secret-env-index` passes.
4. A one-off literal compare of base and new file (backticked commands, numbers, URLs, value prefixes, examples; punctuation and arrows skipped) finds every base literal in the new file, or lists it in the implementation report as removed with its removal-list reason. The compare script is deleted before the leaf ends.
5. The implementation report holds a per-fact ledger: one row per fact in the base file with its new line, or "removed" with its removal-list reason. The check reviewer, who did not write the tidy, checks every row against both files.

# Rebuttal C: deploy-runtime

The merge matches C's round on 1a, 2a and 3a. Three corrections.

## 1. Secrets do not come from `.env` names (line 9)
The framework reads every secret from the process environment: `skills/_shared/libraries/secret-env/index.ts:48` (`process.env[envVar]`), the same path `cf_api_token_env` uses. EmDash also warns not to commit `.env` (`getting-started.mdx:101`). Replace "from `.env` names" with "from environment variables named in the deploy accounts registry, the same way `cf_api_token_env` is read".

## 2. The site URL rewrite at go-live is mandatory, and passkeys need re-registration (line 36)
`packages/core/src/api/site-url.ts:23-31`: the configured origin wins, otherwise the stored `emdash:site_url` option, which setup writes with the workers.dev origin. So if go-live ever deploys without `vars.EMDASH_SITE_URL`, the site keeps the workers.dev origin after cutover. And `siteUrl` is the passkey `rpId` (`reference/configuration.mdx:451-470`), so any passkey registered during review stops working at cutover, and `EMDASH_ALLOWED_ORIGINS` cannot bridge it because entries must be subdomains of `siteUrl` (`:503`). Append to 3a: "The go-live evidence records the deployed `EMDASH_SITE_URL` equals the canonical origin. Passkeys are registered only after go-live (lock 4a); any registered earlier are re-registered."

## 3. The cron limit is a per-account site cap (line 16)
Every EmDash Worker needs one cron trigger (`cloudflare.mdx:44-46`). Five per account on the free plan means five EmDash sites per free account, a tighter cap than the ten D1 databases on line 19. Replace line 16 with: "The free plan allows 5 cron triggers per account, so a free account hosts at most five EmDash sites. The account plan is a bring-up preflight check next to the D1 count."

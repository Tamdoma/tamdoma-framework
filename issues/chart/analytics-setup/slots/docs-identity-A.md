# docs-identity: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- context7.md:53 takes the first search result. Search ranks by text relevance, so a plugin named after the library wins (tailwindcss-animate).
- Installed packages carry their identity: package.json repository (astro -> github.com/withastro/astro). Context7 IDs are GitHub-style /owner/repo, plus /websites/* and /llmstxt/* for doc sites.
- GTM, GA4 and Clarity are not packages. Their docs live on developers.google.com, support.google.com and learn.microsoft.com.

## D1 · Identity
- 1a (recommended): no table. The connector returns the top candidates with metadata. The calling agent picks the one that is the requested library, reading id, title and description against the installed package.json name and repository (or the product's official domain), and records why. Function check in the script: for an installed package, the chosen id's owner must equal the repository owner (withastro, tailwindlabs). No match means DOCS_UNAVAILABLE, never the first result.
- 1b: pinned ID table per library. Hardcoded, goes stale, needs upkeep for every new dependency. Against operator direction.
- 1c: script-only identity rule (owner match) with no agent step. Fails for doc-site ids (/websites/astro_build_en) and non-package products.

## D2 · Non-package products
- Official docs URL from the product's own domain, fetched through the existing primary-URL path (context7.md:67), chosen by the agent and checked by domain (google.com, microsoft.com).

## D3 · Evidence
- Only accepted sources enter evidence tables. A rejected candidate is logged as rejected with its id, never as evidence.

# Canonical derivation — slot B

The kit should calculate one clean page URL and use it for canonical, `og:url` and `twitter:url`. The mismatch comes from using Astro's build-time file URL as the public route. This round chooses the default derivation only. It does not decide build gates or rebuilding existing clients, and does not reopen the delivered satellite work.

## 1. Should the layout remove Astro's generated file suffix before building the default URL?

The layout defaults to `Astro.url.href` (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:32`), while the config chooses file output and no trailing slash (`kit/pattern-astro-config-template.mjs:88`, `:99`). For a normal page, the default should therefore turn `https://example.com/services/repair.html` into `https://example.com/services/repair`, matching the sitemap.

Paths beginning `kit/`, `libraries/` or `test/` below are relative to `.claude/skills/dev-build-astro/`. All research was read **2026-09-29**.

**Research: operator tier · `issues/chart/kit-canonical-url/INTAKE.md:18`, `:41` ·** The report identifies `.html` canonicals, clean sitemap routes and a pathname-normalization workaround. This puts the fix in URL derivation rather than changing deployment format.

**Research: better-than-training tier, installed source · `node_modules/astro/package.json:3`; `node_modules/astro/dist/core/build/generate.js:469`, `:483`, `:500` ·** Installed Astro 7.3.3 adds one `.html` suffix for file-format page rendering and uses `index.html` for the site root. Its `addPageName` at `:463` separately records the logical route. This supports reversing the generated suffix, not guessing routes from page titles or source filenames.

**Research: better-than-training tier, installed source · `node_modules/@astrojs/sitemap/package.json:4`; `node_modules/@astrojs/sitemap/dist/index.js:60` ·** Installed sitemap 3.7.4 combines configured site/base with route pathnames. `kit/pattern-sitemap-finalizer.cjs:111` removes excluded entries but does not rewrite retained `<loc>` values. Its normalization at `:85` is for matching noindex routes, not a canonical-URL API to reuse blindly.

**Research: better-than-training tier, primary documentation · [Astro build.format](https://docs.astro.build/en/reference/configuration-reference/#buildformat) ·** Astro documents `.html` in `Astro.url.pathname` during file builds. Both `about.astro` and `about/index.astro` produce `about.html`. This confirms the mechanism without requiring a change to `build.format`.

**Research: better-than-training tier, repository code · `kit/pattern-layout-template.astro:78`, `:84`, `:88`; `libraries/seo-structured-data.md:30`, `:59`; `test/mpa-navigation/src/layouts/BaseLayout.astro:33` ·** Canonical and Open Graph already share one value, but the kit has no `twitter:url`. The SEO example and navigation fixture repeat the faulty default. Fixing only the main template leaves another authoring example that can recreate it.

- **1a (recommended): Derive the default centrally from the page pathname and configured site.** In the static file-build path, remove exactly Astro's generated terminal `.html`; map the site-root `index.html` to the configured base root. Preserve the base prefix once, nested segments, case and URL encoding. Resolve the resulting absolute pathname against `Astro.site`, discarding request query/hash. Keep the root spelling consistent with sitemap output and ordinary routes without trailing slashes. Use this single value for all three tags, adding `twitter:url` to the kit. Apply the same derivation to the SEO example and test fixture. This fixes pages that omit the optional canonical prop without requiring every page author to supply it.
- **1b: Require every page to pass its clean route explicitly.** Resolve that route against the configured site and share the result across the tags. This avoids reversing a build filename, but adds a required input to every page/layout call and dynamic-page generator. It needs complete call-site coverage and no remaining `Astro.url.href` fallback.
- **1c: Rewrite the three tags after the build using the route list.** This can use the same route authority as sitemap generation, but introduces a second HTML-writing stage and leaves development output wrong until that stage runs. It is more machinery than this default needs.

**Pitfalls:** Do not strip `.html` from the entire URL or every segment. A logical route ending in `.html` receives another generated suffix, so remove only one. Do not collapse every nested `/index.html`: in file mode it can represent a real dynamic `/section/index` route. Treat the root index relative to the configured base, not only literal `/index.html`. The config advertises base deployments (`kit/pattern-astro-config-template.mjs:44`). Do not double-prefix that base or use a localhost/request origin when `Astro.site` supplies the sitemap origin. The site resolver already halts when missing (`kit/pattern-site-url.cjs:1`). Preserve existing noindex suppression when adding the third tag; the separate 404-gate decision remains open.

## Challenge check

The simple suffix rule is justified for the kit's static file builds, not every possible Astro rendering mode. Development, on-demand rendering and rewrites do not necessarily present the same synthetic pathname. The implementation must distinguish that build input from an already-clean route instead of stripping a legitimate extension in every environment. [Astro's originPathname documentation](https://docs.astro.build/en/reference/api-reference/#originpathname) describes the original request before rewrites, not a guaranteed clean build route.

I recommend 1a because the current default can be corrected centrally. I would choose 1b if supported route shapes cannot be mapped unambiguously. No build or prototype was run, and no code was changed. The later gate discussion should consider root, nested and dynamic routes, base deployments, encoded segments and already-clean URLs rather than only the reported single-level slug.

Reply **1a**, **1b** or **1c**.

## Other material forks or fog

- **Explicit canonical overrides:** `kit/pattern-layout-template.astro:24` accepts `canonicalUrl`. Does “every page matches its sitemap route” forbid a differing override, or permit intentional duplicate-content canonicals? This affects the later equality gate. A default-only fix cannot settle that contract.
- **Supported URL shapes:** Confirm whether base deployments and extension-bearing dynamic routes are supported inputs. The advertised base option makes a root-only fix insufficient; directory/preserve output modes would need their own rule if brought into scope.
- **Authoring-surface coverage:** The SEO example also emits the three tags independently and lacks the kit's noindex condition (`libraries/seo-structured-data.md:44`). Decide how that example follows the layout contract. This reshapes the later noindex-gate coverage, without deciding whether to add that gate or rebuild clients.

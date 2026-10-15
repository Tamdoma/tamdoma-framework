# Headers owner

## Question
Q1: Which step owns `_headers`, carrying the CSP, the security headers and a host-scoped preview noindex rule from prep through review and go-live?
- The CSP writer (`write-policy.ts`) writes the whole file (C).
- Deploy prep adds the security and preview rules when it syncs `_headers` (C).

Q2: Does this chart also carry the headers into EmDash sites, whose pages are made by the Worker and get nothing from `_headers`?

### Carries
- One declared owner for `_headers` (B,C).
- Off route: output_dir meaning, locked by closed leaf workers-subfolder-deploy D3/D9.

## Findings
- `write-policy.ts:380` overwrites `public/_headers` with CSP only, and `deploy-core.ts:1886-1896` copies `dist/_headers` into `public/_headers` (C).
- loadAnalyticsHeaders (`deploy-core.ts:1222-1235`) is dead code and can be deleted (C). Corrected 2026-10-16: its caller is EmDash conversion (`dev-build-emdash/scripts/write-profile.ts:570-571`) (A,B,C).
- Prefer host-scoped asset headers over custom Worker code, and prove Worker-generated and review responses too (B).
- 2026-10-16 exchange: [merged](../slots/headers-owner-merged.md), [B](../slots/headers-owner-B.md), [C](../slots/headers-owner-C.md), rebuttals [B](../slots/headers-owner-rebuttal-B.md), [C](../slots/headers-owner-rebuttal-C.md) (no disagreement).
- Pick (A,B,C): `write-policy.ts` (`_shared/libraries/csp/scripts/write-policy.ts:387-392`, run pre-build at `dev-build-astro/subroutines/phases/setup.md:88`) is the only author of the whole `public/_headers`: CSP plus baseline security headers under `/*`, and `https://:a.:b.workers.dev/*` with `X-Robots-Tag: noindex`. No host name needed; the rule covers the worker, version and review hosts and cannot match a custom domain (A,C; B R5 accepts).
- better-than-training · https://developers.cloudflare.com/workers/static-assets/headers/ (updated 2026-09-22, read 2026-10-16) · rules apply to static asset responses only, not Worker-generated ones; host placeholders stop at `.`; matching rules combine and duplicates comma-join; Cloudflare's own indexing example is `https://:version.:subdomain.workers.dev/*`; 100 rules. Whether rules reach `env.ASSETS.fetch` output is not documented (A). Changed: a live probe is required.
- better-than-training · `kit/lens-review-worker.mjs:30-40` · the review wrapper keeps the ASSETS response headers and reconciles the CSP it reads there, so it already assumes asset headers reach ASSETS responses (A,C).
- Baseline (C, B Q2): constants beside `BASELINE` (`write-policy.ts:42-47`): nosniff, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, matching `dev-build-astro/kit/pattern-middleware.template.ts:62-64`. An analytics-config `security.headers` map overrides by name, one line per name; CSP and `X-Robots-Tag` names are refused, names compared case-insensitively (B R3).
- Freshness (B R1, R2): prep's byte copy (`deploy-core.ts:1886-1895`, from 669bf2743 "copy published headers unchanged") can put a stale built file over a fresh source, and CSP freshness (`verify-csp-freshness.ts:159-177`) checks the CSP only. A: extend the existing post-build freshness check to compare the whole built `dist/_headers` with what the writer renders now, halting on mismatch; prep's copy stays as locked by that closed fix.
- EmDash (B R4, C Q1/P4): Worker-generated responses get nothing from `_headers`; conversion writes `{}` when `security.headers` is absent. A: emdash-convert-fit ("succeeds without losing site behaviour") is the natural owner; this chart's promise then covers static and review serving only.
- Doc contradiction: `SKILL.md:283` says EmDash prep skips the `public/_headers` write, code gates only on `dist_root` (`deploy-core.ts:1886`) (A,B).
- 2026-10-16 final-shape check ([shape](../slots/headers-owner-final-shape.md), [B](../slots/headers-owner-final-check-B.md), [C](../slots/headers-owner-final-check-C.md)): B F1 prep consumes an unchecked dist; B F2 the full-file check must not take the no-CSP shortcut; C F1 the parser cannot be shared without a move; C F2 the check needs a scope and the render needs the `security.headers` map as input. B F2 and C F2 conflicted on when the check runs. [A's resolution](../slots/headers-owner-resolution.md): B (no disagreement), C (no disagreement).

## Taken
Operator 2026-10-16: "1a | 2a"

Q1, 1a: the build's CSP writer is the only author of `_headers`. Reason: one writer cannot be overwritten by a second, and Cloudflare applies host-scoped asset rules without Worker code. Binding:
- `write-policy.ts` (`_shared/libraries/csp/scripts/write-policy.ts:387-392`) writes the whole `public/_headers`: under `/*` the compiled CSP line (unchanged) plus constants beside `BASELINE` (`:42-47`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`. A separate rule `https://:version.:subdomain.workers.dev/*` sets `X-Robots-Tag: noindex`.
- Analytics-config `security.headers` overrides a constant by name, compared case-insensitively, one line per name. `Content-Security-Policy`, `Content-Security-Policy-Report-Only` and `X-Robots-Tag` names are refused through write-policy's existing `fail(filePath, detail)` naming the key (B R3, C F1).
- The ~15-line `security.headers` shape parse (`deploy-core.ts:1205-1220`) moves into the csp library, sync on the already-loaded YAML. deploy-core keeps `loadAnalyticsHeaders` as a wrapper for `dev-build-emdash/scripts/write-profile.ts:570-571`; each caller raises its own error type. Merge and refusal live only in write-policy's render step, so EmDash never inherits the refusal (C F1).
- The exported render takes the contributions and the parsed `security.headers` map, so writer and verifier render the same text from the same `--analytics` file (C F2).
- `dev-build-astro/subroutines/phases/setup.md:88` runs write-policy on every static build with whichever inputs exist; none is valid because `collectContributions` starts from `BASELINE` (`write-policy.ts:332-348`) (A; B,C no disagreement).
- `verify-csp-freshness.ts` also renders the full expected `_headers` and compares it with `<dist_root>/_headers` on every static build; a mismatch or a missing file fails `HEADERS_STALE`. The no-input/no-record shortcut (`:148-150`) stays for the CSP record only, never for the full-file compare (B F2; C's recorded-block condition rejected because it leaves exactly the sites with no `_headers` unprotected).
- Prep stops writing `public/_headers`. `deploy-core.ts:1886-1895` becomes a static-runtime check: `<dist_root>/_headers` must exist and equal `<project_root>/public/_headers` byte for byte, else halt `HEADERS_STALE` naming both paths; the `csp_headers_absent` warning becomes that halt. Closed csp-contribution-compiler criterion 4 (`issues/closed/csp-authority/csp-contribution-compiler/brief.md:22`, "ships those built headers byte-equal and does not recompile") still holds: what ships is checked equal to what was built (B F1).
- Tests: a writer test (constants, override, refused names, noindex rule) and a freshness test (fresh passes, changed override fails, missing file fails), plus the prep equality halt.
- Required probe P-headers before handoff: a throwaway Worker with a static page and the rendered `_headers`; read headers on the workers.dev URL and a version URL; switch to the review config (`main` = `kit/lens-review-worker.mjs`, `run_worker_first`, `ASSETS` binding) and read again on both hosts; delete the Worker and read back its absence. The docs do not say whether rules reach `env.ASSETS.fetch` output.
- Docs: `write-policy.ts:13`, `dev-build-astro/libraries/csp-security-guide.md:76`, `post-build-gate.md` CSP pre-check and `CSP_STALE` rows, and the `SKILL.md:283` EmDash prep sentence.
- Adoption: a site built before this change fails the post-build gate once on its next build until the pre-build write-policy step reruns (`post-build-gate.md:334` remediation). Those sites ship today with no workers.dev noindex and no baseline headers.
- Foreclosed: prep adding rules, a second `_headers` writer, Worker code for static sites, a host input for the noindex rule (B R5).

Q2, 2a: EmDash header parity goes to [emdash-convert-fit](../../emdash-convert-fit/CHART.md). Reason: EmDash pages are made by the Worker, so `_headers` cannot reach them; that chart already promises conversion "without losing site behaviour". Binding: this chart's destination covers static sites and review serving only. The EmDash middleware work (noindex on hosts other than `canonical_host`, falling back to the csp library's baseline when `security.headers` is absent; `write-profile.ts:570-571` writes `{}` today) is recorded in that chart's Fog. EmDash asset responses gain the new `_headers` lines as a side effect, which is harmless.

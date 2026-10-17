# Design: headers-single-writer

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md sources #254 and #176). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 3bbc65b06; `deploy-core.ts` has since moved (upload-deploy-record landed), so the plan locates each place by function name.

Exclusions for this leaf: the `output_dir` and deploy.yaml comments parts of #254 and all of #176's doc work belong to leaf prep-docs, which carries the same sources. EmDash middleware headers belong to the emdash-convert-fit chart (Q2 below). A project's own Worker entry needs no work (prep-carryover Q3).

### Fork: headers-owner (issues/chart/workers-deploy-run/forks/headers-owner.md)

#### Taken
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

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call during the leaf. Probe P-headers (readiness `proofs`) already showed the Cloudflare side: `_headers` rules reach workers.dev, version URLs and the review wrapper's `ASSETS` responses. The leaf proves only its own code.
- Writer proofs run the real `write-policy.ts` CLI on a temporary project, the same way `.claude/hooks/tests/csp-spine.test.ts` and the formspark upload spec already do. Freshness proofs run the real `verify-csp-freshness.ts` CLI on a temporary dist. Prep proofs run `runPrep` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. No new machinery.
- Criterion 1 expects the CSP line produced by the base revision's writer for the same inputs. The test computes it from the compiler, never from a pasted header string.
- #254 is a proven bug: criteria 1 and 4 are shown failing on the base revision first. Criteria 2 and 3 are new behaviour: one deliberate break each (skip the override merge, skip the full-file compare) turns its case red.
- Existing tests that assert today's prep copy (`deploy-core.test.ts` prep `_headers` cases, `csp-spine.test.ts` prep cases) change expectation with a `Test-Change:` trailer citing the headers-owner Taken binding "Prep stops writing `public/_headers`". Closed csp-contribution-compiler criterion 4 ("ships those built headers byte-equal and does not recompile") stays proven by the equality check.
- Criterion 5 is a regression guard for the moved parser, and no existing test proves it: `dev-build-emdash/test/write-profile.test.ts:110-117` only checks that `src/emdash/security-headers.json` exists, its fixture analytics configs declare no `security.headers`, and no test in either skill covers `loadAnalyticsHeaders` or its malformed halt (B, C grep 2026-10-16). Its proof goes in `write-profile.test.ts` through the existing CLI fixture: the happy path gains a contents assertion (`{}` for today's fixture, which also covers the absent map); one case supplies a map holding a write-policy-refused key (`x-robots-tag`) and asserts it is written unchanged, so EmDash does not inherit the refusal; one case supplies a malformed map and asserts the run exits 1 with stderr naming `INVALID_CONFIG` (the `DeployHalt` message starts with its code, `halt-codes.ts:83`, and `write-profile.ts:663-671` prints it). (A,B,C)

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`:
  - Constants beside `BASELINE` for the three baseline headers, in the values the binding names (the same values `dev-build-astro/kit/pattern-middleware.template.ts` sets).
  - One exported render function taking the contributions (or the compiled policy) and the parsed `security.headers` map, returning the whole `_headers` text. `run` writes that text to `--out-headers` and keeps writing `--out-policy` as today. The CSP line keeps its exact current form.
  - Override merge and reserved-name refusal live only here and fail through the existing `fail(filePath, detail)`.
  - The usage comment says what the file now holds. It also fixes the claim that missing optional inputs are skipped: an absent flag is skipped, a flag naming a missing file fails.
- `.claude/skills/_shared/libraries/csp/`: a new sync parser for the `security.headers` shape (map of header name to string), moved from deploy-core's `analyticsSecurityHeaders`. It takes the already-loaded YAML value and returns the map or a shape error; each caller raises its own error type.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`:
  - `loadAnalyticsHeaders` stays exported with the same result and the same `INVALID_CONFIG` halt, now built on the moved parser. Its only caller is `dev-build-emdash/scripts/write-profile.ts`.
  - The `runPrep` block gated on `dist_root` stops writing. For static runtime it reads `<dist_root>/_headers` (`loadBuiltHeaders`) and `<project_root>/public/_headers` and halts `HEADERS_STALE` (phase `prep/emit-deploy-config`, context names both paths and which side is missing or different) unless both exist and are byte-equal. The `csp_headers_absent` warning goes. With no `dist_root` it checks nothing, as today it writes nothing; the blueprint's prep dispatch passes no `dist_root` today.
  - For EmDash runtime the block does nothing.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json`: add `HEADERS_STALE`, following the precedent `UPLOAD_KIT_MISMATCH` set (both lists, no `_schema_version` change).
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`: after the CSP record checks, render the whole expected `_headers` with the writer's exported render from the same inputs (the `--analytics` file supplies `security.headers`) and compare it with `<dist_root>/_headers`. Missing or different exits 1 with `HEADERS_STALE reason=<missing|drift> ... owner=build-owner action=return_to_build_owner`. The early "no inputs and no recorded CSP block" success no longer skips this compare.
- Docs: `dev-build-astro/subroutines/phases/setup.md` (write-policy on every static build, with whichever inputs exist), `dev-build-astro/subroutines/phases/post-build-gate.md` (pre-check text, exit table, `HEADERS_STALE` remediation row: rerun the pre-build write-policy step and rebuild), `dev-build-astro/libraries/csp-security-guide.md`, dev-cf-workers-deploy `SKILL.md` (`dist_root` description and the EmDash prep sentence) and `subroutines/prep/emit-deploy-config.md` (`dist_root` description and the sentence that says the headers step applies to static and EmDash profiles).

Consumers of the changed state:
- The Astro build copies `public/_headers` into `dist/` unchanged, and Workers Builds rebuilds from the committed source, so the committed `public/_headers` is what Cloudflare serves. Reusable as is.
- `kit/lens-review-worker.mjs` keeps the `ASSETS` response headers and reconciles the CSP it reads there. P-headers showed it keeps the new lines. Unchanged.
- `_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` reads the first `Content-Security-Policy:` line from the written file. Extra lines do not change that read. Unchanged.
- `csp-policy.json` and the `.build-origin.json` CSP block keep their shape and fingerprint. Unchanged.
- EmDash builds also run write-policy, so EmDash asset responses gain the new lines, which the binding calls harmless.
- `dev-build-emdash/scripts/write-profile.ts` keeps calling `loadAnalyticsHeaders` and still writes `headers ?? {}`.
- `arch-create-analytics-config` templates do not carry `security.headers`, and `analytics-config-contracts.test.ts` asserts the security hints exclude it. The map stays optional and read-only here. Nothing is added to the template.
- Open for the plan: list every other caller of `write-policy.ts`, `collectContributions` and `toPolicyFile` at the leaf's base and confirm none depends on `_headers` holding only the CSP block.

Adoption: a site built before this change fails the post-build gate once with `HEADERS_STALE` until the pre-build write-policy step reruns. The remediation row covers it.

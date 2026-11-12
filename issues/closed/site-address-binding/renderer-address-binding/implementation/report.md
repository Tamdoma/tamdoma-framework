# Renderer Address Binding — Report

## Scope delivered

`siteUrlFor` delegates to the shared `siteAddress` lookup: ledger name
first, the config domain with its override rule as the no-record
fallback, and `LEDGER_DOMAIN_NAME_INVALID` for a recorded-invalid name.
Resolution is hoisted into a per-site map before the render loop, so an
invalid recorded name halts the build before any site's dist writes.
`fillSchemaPayload` now runs `bindSchemaSiteOrigin` first on every
filled payload: it collects node `@id` origins, halts
`SCHEMA_SITE_ORIGIN_SPLIT` when they disagree, rewrites site-owned
positions (node `@id`s positionally, plus `url` values matching the
node's own id or the site root) to the site's current address, and
returns stored bytes untouched when the origin is already current.
Ships as renderer 1.17.2; adoption moves through the existing
`renderer-upgrade.json` intent.

## Results per criterion

| # | Criterion | Result |
|---|-----------|--------|
| 1 | Ledger change → schema host changes | `site-address-binding.test.ts` T1: `write-site-domain` then the orchestrated build puts the new host in every site-owned position; the old host appears nowhere in dist. |
| 2 | Foreign URLs untouched | T3: a provider URL sharing the old origin is unchanged and is the only old-host string left. |
| 3 | Equal addresses emit stored bytes | T5a: every emitted `@id`/`url`/ref equals a stored schema string; no rewrite-to-same churn. |
| 4 | Agreeing inputs → byte-equal dist | T5b: same inputs under 1.16.0 and 1.17.0 produce file-for-file identical dist trees. |
| 5 | Shared rules apply | T5a override arm: no ledger name + `per_site_overrides` builds with the override name. Invalid arm: a recorded invalid name halts `LEDGER_DOMAIN_NAME_INVALID`; the config name is never used. |
| 6 | New release is frozen | T6: `renderers/1.17.0` complete with closure + expectations; every earlier frozen file keeps its closure bytes. |
| 7 | Gate holds | T7: a 1.16.0-pinned record keeps its bytes; adding the site to `renderer-upgrade.json` re-pins to the new release and binds. |
| Guard | Split-origin stored graph | T10: two `@id` origins halt `SCHEMA_SITE_ORIGIN_SPLIT` naming the site and slug. |

## Checks

- `run-check --name crit1-green2` → pass (criterion 1+2 arm).
- `run-check --name dev-arms2` → pass (criterion 2, both criterion 5 arms).
- `run-check --name criteria-final` → all 10 green on the committed head.
- `run-check --name freeze-pinned2` → `bun freeze-renderer.ts` under the repo-pinned Bun 1.4.3.
- `run-check --name exp-verify-1.4.4` → `record-expectations.ts` default verify; all versions reproduce; 1.4.4 appended to 1.17.0's `runtimes.json`.
- `run-check --name chain-evidence-capture2` → `bun run chain-evidence:capture` rebound `manifest.json` to `versions.renderer_version 1.17.0`.
- `akrogon verify` → green at `0606a98d306fda1df1d6ddbb9eec11686da2eb31`.

## Commits

- `e69ddff023` test(renderer-address-binding): reproduce stale schema host after ledger rename
- `49a0872296` test(renderer-address-binding): correct about-page path and halt code assertions
- `f0e5bce09f` feat(renderer-address-binding): bind site-owned schema URLs to the current address
- `0606a98d30` chore(renderer-address-binding): recapture chain audit evidence at renderer 1.17.0

## Test-expectation corrections

- `ldJsonAt` assertion for the about page: the chain site-1 about page
  builds at `/awards-and-recognition`, not `/about` (real sitemap).
- The invalid-name assertion checks the thrown error's `.code`
  (`LEDGER_DOMAIN_NAME_INVALID`); `DomainPurchaseHalt` does not embed
  the code in `.message`. Both committed under a `Test-Change:` trailer.

## check.fix round (review-B F1)

B found and repaired F1 (`review-B.md`): a provider `url` equal to the
old site root was rewritten as site-owned. The repair tightened
`rebaseValue` — a `url` moves only on a node carrying its own `@id` —
and shipped it as renderer **1.17.1** (freeze refuses to overwrite a
cut version; 1.17.0 stays frozen unchanged). Commits `327ba61dfe`
(reproduction, red) and `90fc256e5e` (fix + 1.17.1 freeze) before
rebase; the branch then refreshed onto main `a791482f02`, replayed to
head `99f1a52912`.

A's handoff items done in this pass:

- `run-check --name capture-1.17.1` → `bun run chain-evidence:capture`
  rebound `manifest.json` to `versions.renderer_version 1.17.1`.
- `run-check --name v11-rerun` → `manifest evidence keys recompute`
  green (was red at `repair-b-manifest` under 1.17.1).
- `run-check --name fixture-network` → `run-fixture-network.test.ts` green.
- `run-check --name criteria-checkfix` → all 11 criterion tests green
  on the rebased + recaptured head `153c03241`.
- `akrogon verify` → green at `153c0324189cceec5107ee27139eff917c11eda5`.
- Docs updated: SKILL.md "New sites use 1.17.1"; run.md binds at
  1.17.1+; this report's close text names 1.17.1 as the minimum fixed
  renderer. Refresh recorded: prior base `1a3c6108f2` → new base
  `a791482f02`; prior head `90fc256e5e` → handed-off head `153c03241`.

## check.fix round 2 (merge rejection F2 + F3)

Merge attempt `2671401e` rejected `framework:verify` on the leaf head:
the zero-origin halt in `bindSchemaSiteOrigin` broke 12 existing suite
cases staging package fixtures whose page payloads carry no `@id`
(F2), and `check-site-design.test.ts`'s resolution-order case pinned
`1.17.0` expecting `RENDERER_VERSION_UNAVAILABLE` (F3).

Repairs, narrowest reproducing commands shown red then green under
`akrogon run-check`:

- F3 (A, `efbd083106`): pin `1.99.0` — `check f3-red: 1` → `check f3-green: 0`.
- F2 (worker U1, cherry-picked `10b833e2ed`): `origins.size === 0`
  returns the payload unbound; `>1` still halts — `check f2-red-a/c: 1`
  → `check f2-green-a/b: 0` (frontmatter 15, photo-gate 27, client-link 3).
- F2 fixture (`83a3b9485`): `readable-outbound-links` e2e staged
  `LocalBusiness` `@id`s on provider hosts — a shape no template emits.
  Dropped the three `@id` lines; `check f2-green-c2: 0` (10/10).
- Release `46f03ccc3a`: `RENDERER_VERSION` 1.17.2, frozen under pinned
  Bun 1.4.3 (`check freeze-1.17.2: 0`), expectations verified on 1.4.4
  (`check exp-verify-1.17.2: 0`), chain evidence recaptured
  (`check capture-1.17.2: 0`); SKILL.md/run.md name 1.17.2.

Reproduction notes: `check f2-red-b: 0` and `f2-red-b143: 0` — the
photo-gate cases fail only on a full-file run (B's merge evidence), so
the file-level command stands as the reproducer. `f2-red-a` (6 fails)
and `f2-red-c` (2 fails) capture the red state.

Final proof on head `46f03ccc3a`: `check criteria-round2: 0` (11/11),
`akrogon verify` green at `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`.

## #592 close text

Minimum fixed renderer: **1.17.2**. A domain change recorded through
`write-site-domain` is reflected in the build's structured data without
a schema replan once the site resolves to renderer 1.17.2 or newer
(via `renderer-upgrade.json` or fresh adoption). Site-owned `@id`, root
and self-`url` positions bind to the current address; unrelated
business and off-site URLs pass through unchanged; a stored graph whose
node `@id`s disagree on origin halts `SCHEMA_SITE_ORIGIN_SPLIT` instead
of rebinding on mixed evidence, and a recorded-invalid ledger name
halts `LEDGER_DOMAIN_NAME_INVALID` before any site renders.

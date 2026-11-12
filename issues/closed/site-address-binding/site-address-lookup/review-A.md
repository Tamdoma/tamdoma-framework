# Review A: site-address-lookup

Base: 5450d748cfe3fbec73a768dee6b44ec45ea937fb. Reviewed head: 06cd26bf9bbf117820665817344df1ac72ce470d. Diff: 4 files, +128/−11.

Reviewed: plan.md (incl. Implementation notes D3 correction), design.md, brief.md, implementation/report.md, the full diff, and live helpers (`canonicalHostname`, `siteUrlFor`, `writeSiteDomain`, `checkDrift`).

## Findings

### Fix — `siteAddress` accepts and rewrites recorded values that are not domain names, and rewrites valid ones beyond canonical scaffolding

Realistic source: operator `write-site-domain --name` is a real user action; the ledger schema gates only `minLength: 1`, so any non-empty string lands (`satellite-ledger.ts:514-545`, ledger.schema `domain_state`).

Consequence today, two halves, both operator-reachable at head:

1. `canonicalHostname` parses `https://<name>` as a URL and returns `url.hostname`-derived output, so values carrying userinfo, path or non-`www` rewrites pass validation and get silently rewritten instead of halting. Live probe at head: `canonicalHostname('user@x.com')` → `x.com`; `canonicalHostname('x.com/path')` → `x.com`; `canonicalHostname('münchen.de')` → `xn--mnchen-3ya.de`. Recording `user@x.com` lets the plan run complete and writes `https://x.com` — criterion 3 requires a populated-but-invalid recorded name to halt naming site and value; a userinfo-bearing string is not a domain name, so the criterion's negative is unsatisfied for an entire class of inputs the current check accepts.
2. For names that *are* domain names, `canonicalHostname` strips `www.` and lowercases. Recording `www.shop.example` writes `https://shop.example` into `02-schema/schema.json` — the plan file names a host the operator never recorded, while the renderer's `siteUrlFor` (render-sites.ts:163-181) writes the recorded name verbatim. Until the sibling leaf lands, this leaf recreates the #592 split for `www`-recorded sites, and even after it lands the plan file would still carry the stripped form. Criterion 2 ("writes the new host") is met only for hosts unaffected by `www`-stripping.

Repair direction: keep validity via URL parse but require the recorded value to be a bare host once URL scaffolding is removed — i.e. reject userinfo, path, query and fragment (and anything `new URL` throws on), then return `url.host` (or hostname+port) so scheme/trailing-slash forms normalize per the criterion-5 precedent while `www.`, case and labels are preserved. `https://site-1.example/` must still normalize to `site-1.example` for the drift guard.

## Evidence

- `akrogon verify` green on 06cd26bf9 (implement pass receipt).
- `check crit1246-v2: 0`, `check crit3-v2: 0`, `check crit5-fix: 0`, `check full-suite: 0` (82/82) — all kept in `implementation/`.
- Probe run on the diff's live code: `bun -e` output above shows `www.` strip, userinfo acceptance, path acceptance, punycode conversion.
- No AREA.md in the diff. SKILL.md clause audited against live code: accurate except it does not claim the invalid-name coverage gap; no documented behavior changed otherwise.
- No count lines needed: no covered operations.

## Non-findings checked

- `?.domain?.name` fallback covers `domain: null`, missing ledger site, absent `name`; null/non-string `name` hits `canonicalHostname`'s catch → halt. Fallback on `preferred_name` stays verbatim — criterion 1 byte-identity preserved.
- Pre-scan runs before every write path (`personaTmpPath` writes, staging, renames) and covers peers; `planSites` `ledger` argument predates `applyIdeaDecisions`, which cannot touch `sites[].domain`.
- Update-run refusal untouched: still `effectiveSiteDomain` vs `canonicalHostname` compare, `PLAN_UPDATE_INPUT_REFUSED` — design-bound.
- `HALT_CODES` ordering; type-only import widening; `bun build` bundlability for the renderer leaf — all verified.
- Test-Change trailer on 06cd26bf9: renames the arm-2 host because `moved-site-1.example` contained `site-1.example` — judged: real failing-output reason, no expectation weakened.
- tsc pre-existing errors on network-plan.ts reproduce identically on base.

## Verdict

fix

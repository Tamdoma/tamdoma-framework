# Rest split overlap audit (U3, C4)

Decision run 2 (exit 0, wall 661 s): rest 485.05 s is the longest lane
(fast 175.82 / variant 135.20 / audit 142.23 / render 375.73 / cf-deploy 438.81).
Split after `test:sb-runner-reporting` (index 80): rest-a = members 0..80
(81 scripts, 247.8 s), rest-b = members 81..122 (42 scripts, 237.2 s).
Emdash pair (indices 89-90) both in rest-b, kit before e2e, install→unit→e2e
inside the kit body unchanged. Set proof: `set(a)|set(b)==set(rest)`,
disjoint, order preserved (past in the derivation run).

## Method

Per-member write-indicator sweep (`bun test` dirs + `bun` file targets of all
123 rest members for `.temp`/`.e2e-evidence`/`process.chdir`/fixed
`writeFile`/`mkdir` roots), plus a repo-wide `.temp`-root safety net attributing
every fixed root to one of the six parallel lanes (plus fast) by target-path
ownership. Verbatim searches are in the sweep scripts (`/tmp/split-scan.txt`,
`/tmp/split-net.txt`).

## Boundary verdicts

- rest-a ↔ rest-b: no shared fixed root. A-roots (28 groups incl.
  `.temp/test-cleanup-design`, `.temp/integrations/*`, `.temp/fixture-network-*`,
  `.temp/renderer-expectations`, `.temp/batch-admission`, `.temp/batch-sentinel`)
  and B-roots (emdash-kit dir + `.e2e-evidence`, `.temp/.../variant-code-carry/*`,
  `.temp/network-deploy-tests`, `.temp/dev-cf-*-tests`, `.temp/selftest-aggregation`,
  `.temp/cast-draft-changelog*`, `.temp/offer-tracking-selftest`,
  pid-suffixed `.temp/csp-spine-tests`) are disjoint by name.
- Within-A sharing: `.temp/test-cleanup-design` is written by
  `test:local-business-coverage` and `test:canonical-section-coherence`, both in
  rest-a → sequential, no race.
- Heavy ↔ rest: unchanged from verify-lanes' no-collision finding; the split
  moves no member across the heavy/rest boundary. Spot-verified:
  variant-parity (B) writes `.temp/homepage-variant-process/variant-code-carry/…`,
  a distinct leaf from the variant lane's `rendered-variant-review`, with no
  `rmSync` above its leaf.
- Net flags (3, all cleared): `extract-worker-reads-proof` is fast-only (the
  workflow script runs under its hooks test; attribution artifact);
  `test-content-quality` in fast's `paths.test.ts` is a pure resolver assertion,
  no write; `.temp/fixtures/lens-connector/deliverable` is written by both fast
  (`validate-handoff-fixtures.test.ts`) and rest-a (`verify-connector-fixtures.ts`)
  but fast runs strictly before core (sequential), so no race — pre-existing
  shape, untouched by the split.

## Verdict

No two parallel lanes write the same fixed path. C4 holds.

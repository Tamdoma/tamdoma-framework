# Leaf shape

## Question

Q1. One leaf with every fix plus the freeze, or source leaves plus a final freeze leaf?

### Carries

- Locks: one new frozen version 1.10.3; frozen versions never edited. [hero-scope](hero-scope.md) Taken.

## Findings

- Only one leaf can freeze 1.10.3 (`.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` refuses an existing version). (A,B)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` `verifySourceDrift` compares current source output with the version in `modules.json`, so a source-only merge fails while current is 1.10.2, and an early version bump fails the frozen-current checks. (B, accepted by A)
- No other open leaf edits renderer bundle files (designs of every `issues/open` leaf, read 2026-10-23). (A)
- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` `inspectDecl` rejects literal component colours, so the hero's white backing, black scrim and white aliases need a narrow allowance. (B)
- #372 report measured a single body-face preload at performance 95-99, CLS 0-0.029; one preload stays. (A,B)
- Lighthouse is not on this host's PATH; the audit calls `lighthouse` from PATH (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runLighthouse`). (A)
- The #371 photo is not available locally. Representative input: `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg`, 1600x900, 570,450-byte baseline JPEG (#371's was 1536x1024, 672,249 bytes). (A)
- Exchange: `slots/leaf-shape-B.md`, `slots/leaf-shape-merged.md`, `slots/leaf-shape-rebuttal-B.md`.

### Proof: Lighthouse CLI from a temporary install

- Operation: npm registry download of `lighthouse@12.8.2` into a temporary prefix, then the audit's own Lighthouse command form against a local static page.
- Commands: `npm install --prefix <tmp>/lh --no-audit --no-fund lighthouse@12.8.2`; `PATH=<tmp>/lh/node_modules/.bin:$PATH lighthouse http://127.0.0.1:8765/ --output=json --quiet --chrome-flags="--headless --disable-crash-reporter"` with `python3 -m http.server 8765 --bind 127.0.0.1` serving a one-page probe.
- Identity: local user `ivan` on this host, anonymous public npm registry, no credential.
- Versions: npm 11.20.0, Lighthouse 12.8.2, system Chrome `/usr/bin/google-chrome-stable` found by Lighthouse's launcher.
- Date: 2026-10-23.
- Result: install 6.6 s; `lighthouse --version` 12.8.2; run exit 0, categories performance 1, accessibility 1, best-practices 0.96, seo 1, no runtime error. A first run before the server was ready failed with a Chrome interstitial, so the server must answer before Lighthouse starts.
- Cleanup: temporary prefix, probe page and server removed after charting (`ls` shows absence).
- Limits: does not prove the per-site audit's own static server (`.claude/skills/_shared/libraries/static-http.mjs`), the satellite score, or scores under the consumer host's load.

## Taken

A's pick under autopilot, 2026-10-23: 1a.

- One leaf `satellite-renderer-1-10-3` owns #364, #367, #371, #372, #373 and the #366 hero part, their proofs, version metadata and the single freeze. Sources: #364, #367, #371, #372, #373.
- The real Lighthouse run of the existing per-site audit runs first on a candidate freeze in a temporary repository, and the real freeze happens only after it passes; the final frozen output is checked again. A failure is repaired in source, never in a frozen bundle.
- #372: one preload, the body family's 400 face, chosen by role; `font-display: swap` kept.
- Reason: a split cannot merge green under `verifySourceDrift` without weakening a check; one leaf removes the integration hand-off.
- Rejected: source leaves plus a freeze leaf, a hero/photo leaf plus the rest, interim frozen versions, a separate live-run leaf.
- No standing dissent (B's rehearsal point is part of the pick).

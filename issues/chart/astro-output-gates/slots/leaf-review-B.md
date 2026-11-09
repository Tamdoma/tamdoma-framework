# Leaf review B

2026-11-08. Disagreements only. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/77367f00-faae-447b-b550-92fb714a1d34/scratchpad/drafts/`.

## raster-image-gate

none.

## social-card-static and social-card-emdash

**R16. Gate criterion requires evidence the failed crawler does not deliver.**

- Leaf/file: social-card-emdash, `social-preview-card/social-card-emdash/brief.md`, criterion 3, versus criterion 4; design.md's interpretation of criteria 3–4.
- Defect: criterion 3 requires sitemap-shape to diagnose the runtime returning HTML/404 for the card, while criterion 4 requires crawl-compare to stop on that response. No contract requires the failed crawl to finalize a checked output or preserve response evidence. The gate cannot infer an HTTP status from a file that was never captured. A hand-built dist fixture can prove missing/invalid bytes, but not that runtime-response clause.
- Evidence: read `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`, main. Its page loop precedes the final tree hash and build-origin/published records. Read `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, assertDistRoot: the CLI requires the completed matching build record before entering verifyEmdashDist.
- Fix: keep runtime HTML/non-success refusal in criterion 4. Change criterion 3's last clause to missing or invalid captured image bytes in an otherwise valid dist-emdash fixture. This assigns each failure to the stage that can actually observe it, without adding a failed-crawl artifact protocol.

**R17. The stated deliberate break does not turn the mismatch test red.**

- Leaf/file: social-card-static, `social-preview-card/social-card-static/design.md:19`, Standing design interpretation.
- Defect: replacing the og/twitter comparison with an og/page-URL comparison still rejects a normal mismatch case. The negative case remains green, so this does not establish the required break-sensitive proof.
- Evidence: read that design statement and criterion 4. For a page at `https://example.com/`, og image `https://example.com/one.jpg` and Twitter image `https://example.com/two.png`, both comparisons reject. This is a direct comparison result, not an implementation test run.
- Fix: use two existing, valid, sufficiently large image files for the mismatch case, and deliberately remove/bypass the equality requirement. That must make the negative case unexpectedly pass and its test fail. Alternatively, the proposed wrong comparator can turn a known-good matching-card case red, but name that case instead.

**R18. The cross-leaf chain lacks its required spine contract.**

- Leaves/files: both social leaves' brief.md Done-criteria and design.md Standing design/Leaf architecture, plus `issues/chart/astro-output-gates/CHART.md`.
- Defect: the dependent explicitly consumes the static generator's card and shared checker, but neither stage has a spine criterion and the chart names no spine command or stage table. Separate generator tests and an EmDash test supplied with a ready-made card could satisfy the written criteria without proving the producer-to-consumer chain.
- Evidence: read both complete contracts and CHART.md headings/search. The rule is explicit in shapes.md, Preflight and validation, and standing-design.md's chain trigger. Existing machinery is available: `.claude/skills/dev-build-emdash/scripts/spine.ts`, CONVERSION_STEPS, already invokes write-profile, build-seed, fill-local, crawl-compare, run-gates and export. `test/crawl-compare.test.ts`, setupFilledProject, currently starts at write-profile and does not invoke card production.
- Fix: name an existing consumer-suite spine, its full-verify linkage and a stage table. Add each leaf's stage criterion and ownership for the necessary integration. The chain must run the actual card producer, preserve that output into conversion, capture the served bytes and run the actual shared gate. Identify any obsolete fixture stand-in being replaced. Reuse existing machinery rather than creating a runner in either product leaf. Keep the existing static → EmDash blocked-by edge.

**R19. The recorded verifier proof omits its mandatory argument.**

- Leaf/file: social-card-static, `social-preview-card/social-card-static/readiness.yaml`, second proofs entry, command.
- Defect: the recorded command lacks `--dist-root`, so it cannot produce the claimed successful sitemap-shape result as written.
- Evidence: read readiness.yaml and `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`, CLI entrypoint, plus scripts/lib/dist-dir.js, parseDistRoot. A missing flag returns DIST_ROOT_MISSING before verification. My original four-case probe supplied the flag.
- Fix: record the actual invocation, including `<fixture-project-root> --dist-root <fixture-project-root>/dist`, and the runtime used. No new measurement is needed if this corrects the preserved command from the actual run.

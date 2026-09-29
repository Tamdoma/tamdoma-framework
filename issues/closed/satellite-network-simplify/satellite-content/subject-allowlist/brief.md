# Brief: subject-allowlist

## What
Content prep adds each page's own subject entities to that page's brief `proper_noun_allowlist`. Subject entities are the proper nouns in the page's sitemap title and any geo name the sitemap or geography gives for that page. A page about a named place, such as "Rita Ranch", then assembles without `unknown_proper_noun`.

## Why
live-replay's labelled run 16 halted after content-writing:

```text
advance-phase: refused: manifest coverage incomplete for phase
content-writing: missing unit outputs: site-1/rita-ranch
```

`buildReviewProperNounAllowlist` (`write-satellite-content/scripts/content-weaver-contract.ts:981`) never includes the page's own subject. Assembly flagged "Rita Ranch" as `unknown_proper_noun`, and the unit stayed unassembled. Evidence: `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #10.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A page whose sitemap title names a place ("Rita Ranch") gets that name in its brief allowlist, and a body naming it assembles clean.
2. The subject is added only to that page's brief. A sibling page's brief does not gain it.
3. Names outside the allowlist still raise `unknown_proper_noun`.
4. A test runs real prep on the satellite fixture network with a place-titled page and asserts criteria 1 to 3.
5. The write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

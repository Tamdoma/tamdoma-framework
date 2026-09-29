# Brief: verify-subject-allowlist

## What
content-verify (`write-satellite-content/scripts/verify-network.ts`) checks each page's proper nouns against the same per-page allowlist that prep wrote into that page's brief, including the page's subject entities. One builder or the brief itself is the single source, so prep and verify cannot disagree.

## Why
live-replay's labelled run 18 halted at content-verify gate-1 with 25 repairs: the planted fault plus 24 `unknown_proper_noun: paragraph-1: <Title Case Heading>` findings, for example `Custom Shower Systems And Body Sprays`. subject-allowlist added page subjects only in `prepare-briefs.ts:715`. `verify-network.ts:326` still calls `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)` without them. Evidence: `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #11.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A page whose body names its own title subject passes content-verify with no `unknown_proper_noun` finding.
2. A name absent from that page's allowlist still fails verify, and one page's subject does not pass on a sibling page.
3. Prep's brief allowlist and verify's allowlist for the same page are equal. A test asserts this on real prep output over the satellite fixture network.
4. The write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

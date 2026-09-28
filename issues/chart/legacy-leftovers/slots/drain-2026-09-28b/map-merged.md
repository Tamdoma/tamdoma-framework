# Drain map merged, 2026-09-28b

Main at dfaefb46b. Tags: (A) own check, (B) map-B.md, (C) map-C.md.

## Per seed

- #87 retired (both). v1 Astro build only. remove-legacy-route DC1/DC5.
- #88 needs charting (both). audit-core.ts:840-846 splits whole page on [.!?]. v2 still runs it. Seed carries a proven local fix: split at block boundaries, count only segments closed by . ! ? (A).
- #89 retired (C, A). v2 08-audit holds only this audit's outputs (render-sites.ts:535-536), review goes to 08-review. The swept folders are v1 impeccable phases. B held needs-charting because audit-core.ts:489-492 still renames the whole folder.
- #90 item 2 needs charting (both). Network comparison writes its log only on success (audit-core.ts:643). Items 1 and 3 are v1 post-audit and pretool paths (C, A: postAudit at :1113 not called by v2).
- #91 fixed (both). audit-core.ts:663-675, 761-765.
- #92 needs charting (both). gather-network-state.ts:204 first failure, :289-294 no approval action.
- #93 phase advance fixed by phase-advance (B). Residual: git-executor.ts:164-178 falls back to all eligible files, :198-204 fakes phase index (B). Commits skip on main (A, git-executor.ts:157-161). C held retired.
- #94 needs charting (both). jsconfig.json:5 missing comma.
- #95 status blocker fixed by satellite-review 8169915b9 (both). Skill is dead code (C). Runbook pin kept by remove-legacy-route brief-6:56-58 (A).
- #96 needs charting (both). context-embed.ts:49-61 parses bare YAML as fenced frontmatter.
- #97 needs charting (both). deploy-core.ts:241 workersDev false.
- #98 needs charting (both). derive-canonical.ts:15-24 host overrides canonical_domain, link-check.ts:38-51 route files only.
- #99 retired (both).
- #100 needs charting (both). v2 manual gate never armed. posttool-core.ts:399-411, resolve-gate.ts:187-189. Fixture hides it (run-fixture-network.ts:803-806).
- #101 needs charting (both). route-pairing.ts ignores data file route.
- #102 needs charting (both). dev-cf-workers-deploy requires a sitemap always.
- #103 fixed (both). 400609680 hero-subheadline.

## Destinations

- X1 satellite-approval-gate: #100, #92. Fork: who arms the gate.
- X2 audit-prose-and-log: #88, #90. No fork (seed's proven split).
- X3 plain-fixes: #94, #96. No fork.
- X4 route-source-map: #98, #101. Fork: shared route map or per-consumer fix.
- X5 cf-deploy-fixes: #97, #102. Fork: where all-noindex intent comes from.
- X6 legacy-leftovers: #95, #93 residual. Forks: bootstrap skill, auto phase commits.

## Proposed operator round (A)

1. X1: who arms a manual checkpoint gate? 1a (A, B, C lean) entering the manual phase arms it in shared progression. 1b approve command arms and resolves in one step.
2. X4: 2a (C) dev-build-astro emits one route map read by changelog link-check and paragraph coverage. 2b (B) each consumer fixes itself, explicit route evidence for #98.
3. X5 #102: 3a (A) derive all-noindex from built pages, skip sitemap and record it. 3b (C) read an intent file or handoff flag.
4. X6 #95: 4a delete admin-bootstrap-operator-ds after remove-legacy-route lands, with its runbook line. 4b repair it.
5. X6 #93: 5a (B) remove automatic phase commits (never run on main, add a co-author the operator forbids). 5b keep and fix scope and counts.
6. Closures: 6a close #91 and #103 now, #87 #89 #99 when remove-legacy-route lands. 6b close all five now.
X2 uses the seed's proven split for #88 (block boundaries, only . ! ? closed segments). X3 has no fork.

## After rebuttals (rebuttal-B.md, rebuttal-C.md)

- #90 item 3 fixed by the mode-specific input contract, preflight.md:12-19 and audit-core.ts:344-353 (B). Only item 2 remains.
- X4 owns all three parts of #101, including data-extractor.ts:78-83 references counted as prose and missing SECONDARY copy (B).
- 2b attribution removed. B asked for explicit route-to-source evidence, not separate consumers (B).
- #88 fork restored: keep the variance blocker on prose only, or remove it (B prefers removal).
- Question 3: C flips to 3a. B wants intent file plus pages. dev-build-astro verification-gates.md:241 already checks intent routes carry noindex at build time (A).
- #93 residual: C drops "retired", all agree X6 owns it.

## Taken, operator 2026-09-28 (verbatim)

"1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

- 1a X2 keep variance check on prose only, seed's proven split.
- 2a X1 entering a manual approval phase arms the gate.
- 3a X4 build writes one route map both tools read, covering all three #101 parts.
- 5a X6 delete admin-bootstrap-operator-ds after remove-legacy-route lands.
- 7a closed #91 and #103 (akrogon close, done 2026-09-28). #87 #89 #99 close when remove-legacy-route lands.
- 4 and 6 open. Explanation requested. 6 reshaped into commit design, blind B and C answers in fork-commit-B.md, fork-commit-C.md.
- Correction (A): the earlier "auto-commits never run on main" was wrong. executeBranch (git-executor.ts:79-144) branches off main first, commit on main is skipped only when no branch signal ran. #93 shows commits ran.

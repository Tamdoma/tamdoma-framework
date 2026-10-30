# Review A: copy-repair-directions

Base: `37a3263d573c5cbb693b703eefd9892b7b9eb0c7` — reviewed head: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`

## Scope checked

`git diff <base>..HEAD`: `verify-network.ts` (CopyVerdictPage shape, isCopyVerdictPage, routeCopyVerdict), `phases/verify.md`, `targeted/repair-paragraphs.md`, `verify-network.test.ts`. Judged against plan D1–D6, brief criteria 1–3, design exclusions (no cycle state, references, round count, gate-repairs.ts).

## Judgment

- D1/D2/D3 implemented as planned: direction parsed at the boundary (non-string = wrong shape), required only over `routed` members computed before the check, whitespace-only rejected, rejection names `<site>/<slug>` and throws before items, briefs or `repairs.json` exist. Absent-member errors keep precedence.
- D4: raw append ` direction: ` + text — V3's red run proved quoting breaks verbatim, so raw is required by criterion 2, not a choice.
- Criterion 1: T1 covers missing/whitespace/non-string rejections naming the page plus no-envelope/no-briefs; bound pass accepted. Peer members and peer-only findings route nothing and need no direction (T2 + corrected routing test both exercise it).
- Criterion 2: T2 asserts verbatim carriage beside the passage detail, including an inner double-quote, and no cross-page leakage.
- Criterion 3: `verify.md` states the judge contract (distinct structure and shapes to avoid per routed page) and the rejection; `repair-paragraphs.md` states the writer contract in the site's own voice. `cross-site-copy-rule.md` untouched — single rule source per design.
- Docs sweep: no other page describes the verdict shape or repair items (`grep copy-verdict/copy_verdict` and `cross_site_copy_review` over `.claude/skills`, `docs`, guides). No AREA.md in the diff; no documented behavior outside the two edited pages changed.
- Test governance: `e782e17bf` and `ce988010e` each carry a `Test-Change:` trailer; the `ce988010e` fixture edit cites criterion 1 and changes no expectation. Planned tests ran through the planned commands post-implementation; suite green (512 pass) on the reviewed head.
- Proof-command correction (C3 grep literal) recorded in report.md with equivalence evidence (both patterns match zero lines on base). Within A's correction authority under the plan.synthesis rule; B judges it independently.
- `akrogon verify` run `570eaf39-…` on head `ce988010e`: green (~19 min).

## Findings

None.

Pre-existing observation, not a finding (outside this diff): on an invalid-verdict halt the emit step prints a `gate-repairs: cannot parse findings file` ENOENT after the halt line under the in-process test runner; it appears identically before this leaf's code and the page name still reaches stderr first.

## Verdict

`ready`

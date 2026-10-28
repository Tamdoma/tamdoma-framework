# Review A: convert-fit-parity

Base reviewed: `5c4ada3af8f538dd839e7f4266c66f434b314539`. Head reviewed: `2bd2905ffbaee9a7bb89435482c637e8a89bbbfc` (matches implementation/report.md).

## Evidence read

- `plan.md` (D1-D8, pinned contract), `design.md`, `implementation/report.md`, criterion proof logs (`crit13-final`, `crit258-final`, `crit4-final`, `crit67-final` — all exit 0 on head), `akrogon verify` receipt green on `2bd2905ff`.
- Full diff `5c4ada3af..2bd2905ff` across product files (write-profile.ts, convert-fit.ts, compare.ts, pattern-emdash-layout.astro, quickref.md, README.md) and test files.
- Live-surface check: `grep -rln 'SITE_GRAPH\|JSON_LD_GRAPH'` — remaining hits are hook test recordings, the D6-exempted emdash-kit fixture layout, and the new tests' assertions. No live `findJsonLdGraph` callers.

## Criterion checks

- C1-C4 (served per-route blocks, exactly-once, absent-route): proven by `crit13-final` and `crit4-final` runs; `json-ld` aspect compares ordered block lists so a double-emission fails the aspect (exactly-once is proven, not just containment).
- C5 (no SITE_GRAPH / no first-found / extraction clean): `crit258-final` — src-only marker dropped, ANALYTICS literals checked for `ld+json`.
- C6-C7 (fix text, `.json`-only exemption): `crit67-final`; ordering of `replacedFileFindings` checks keeps basename/component exemptions before the narrowed data exemption — semantically identical outcome on prior inputs.
- C8 (contract text): pattern/quickref no longer name SITE_GRAPH; README updated.
- Regression reasoning: `jsonLdRouteMap` on ld+json-free dist returns `{}` → `jsonLdBlocks` = `[]` (same emission as `SITE_GRAPH` null); `scriptSources`/`extractLayoutMarkup` skips match nothing in existing fixtures; `replacedFileFindings` is strictly narrower in exemption only. Existing suites exercised by no other mechanism are behaviorally unaffected.
- `AREA.md` files in diff: none. Docs describing changed behavior (quickref, README, pattern header) updated; `libraries/emdash-runtime-guide.md` carries no SITE_GRAPH claim — unchanged, correct.

## Nits

- N1: `dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro` keeps `SITE_GRAPH` and a comment describing conversion's old paste — stale relative to the new contract, though deliberate under plan D6 (no test or doc compares it with the pattern). Promotion evidence: a consumer that diffs fixture-vs-pattern or a copy path that ships this file.
- N2: `ld+json` type matching is case-sensitive in both `jsonLdRouteMap` capture and `extractLayoutMarkup` skip — a static build emitting `TYPE="Application/LD+JSON"` would land blocks in both the map and ANALYTICS (double-emit). Deferred: no observed build emits mixed-case `type`; promotion evidence: a real fixture/site carrying mixed-case attribute case.
- N3: file-shape collision (`about.html` vs `about/index.html`) resolves to first sorted file — deterministic but arbitrary when a build emits both. Deferred: Astro emits one format per build; promotion evidence: a real build output containing both shapes for one route.

## Verdict: nits

No Fixes. Requesting `merge`.

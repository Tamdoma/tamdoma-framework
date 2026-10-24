# Review A — topic-facts-research (initial check.review)

Base: `5b14c62dffaefbcfa532974cae9e33034c1a3093` (AKROGON_BASE after refresh). Reviewed head: `c90791550` (10 commits: red proofs, fixture citations freeze, U1, U2, repro test, objective fix, U3 snapshot, deps regen, two trailer-only citation commits).

Evidence read: plan.md (incl. Implementation notes), design.md, brief.md, implementation/report.md, full diff of scripts/schema/tests/docs, live `topic-facts.json` in the re-recorded snapshot, worker logs. Checks cited from A's own runs: `check lane-facts2: 0` (6/6 criterion tests), `check lane-snapshot: 0`, `check lane-fixture2: 0`, `check lane-fixture-run: 0` (real fixture run, determinism clean), `check lane-cases3: 0`, `check cheap2: 0`, `verify leaf a298b04f5: green`. No AREA.md files in the diff; SKILL.md/quickref/subroutine claims verified against live script behavior (verdicts, resume order, halt codes all match).

## Fix

- **F1 — Duplicate fact ids: `factId` omits the excerpt and collides whenever one page takes two facts from one source.** Actual realistic source: the leaf's own recorded real session output — `snapshot/files/.../topic-facts.json`, page `site-1/roto-rooter-jingle-turns-67` carries two facts both `id: 5b23cf3ddd6eddac` (different excerpts, same source_url). Consequence today: (a) `TOPIC_FACTS_EXCERPT_ABSENT` names only the shared id — with two colliding facts from one source the operator cannot tell which excerpt failed; (b) the named designed consumer `topic-facts-writing` design Q2 binds `topic_bindings` entries `{fact_id, passage}` — an ambiguous id breaks that contract as soon as the sibling consumes this artifact shape; the Implementation note chose excerpt-independence to satisfy C1's "name the frozen fact id", but uniqueness was lost instead (id per `sha256(site/slug|source_url|ordinal)` or an excerpt-position term preserves both properties). Criterion/gap hit: D4's fact id is the fact's identity in the frozen artifact and in every error that names it; the shipped artifact violates identity uniqueness, provable in the recorded file today.

## Nits

- **N1 — `usable` publisher exception below the floor.** `buildCaptureRecord` marks a 2xx capture `usable` whenever `publisher` is set, regardless of `chars` (comment + Implementation note justify it as a vetted targeted-search find; C5's locked fixture relies on it). Reproduction concern: a targeted-search capture that hits a soft bot wall returning a short non-check page gets marked usable; a junk excerpt could then freeze. Deferred because the planned criterion-2 scenario (the bot-check page without a publisher) is still unusable and named, the excerpt must still occur verbatim and answer the title, and the escape is documented in plan notes. Evidence to promote: a recorded or hand-captured below-floor publisher capture supplying a bad excerpt through freeze.
- **N2 — `--capture` does not constrain the URL to https.** `runCapture` fetches whatever `--url` receives; `USAGE` says `<https>` but nothing enforces it (an `http://` URL would capture unauthenticated content; `file:` is rejected by fetch itself). Deferred: the session is the only caller and sources are https by design; no reachable path produces a non-https record today. Evidence to promote: any captured record on disk with a non-https `url`.

## Verdict

`fix` — one Fix (F1) plus two Nits.

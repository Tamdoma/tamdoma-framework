# Design: first-boot-acceptance

## Binding decisions, verbatim

### Acceptance compare and revert (#909) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/acceptance-revert.md, `## Taken` and chosen option)

- 4a (recommended) `proveServedPage` decodes HTML entities in one pass (named `&amp; &lt; &gt; &quot; &apos;`, numeric) before `present`/`absent`; run-acceptance keeps `mark` fail-fast, each successful write registers its undo, a `finally` runs pending undos newest-first, a failing undo is reported beside the original failure.

Pitfalls avoided: live edits, temp pages and media left after a thrown step; `&amp;lt;` double-decoding (single pass); a revert error hiding the cause.

A's pick under full autopilot, not operator words: 4a. Reason: signpost 1a (fix once at the layer that owns the compare) and C's evidence. Standing dissent: none.

### First-boot check 5 fixture (#908) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/first-boot-fixture.md, `## Taken` and chosen option)

- 5a (recommended) Check 5 clones home's live entry into `home.collection` and writes all six test values (unicode, two lines, table `Col1`, nested list `Nested 1a`, link `/about`) into the first `type: "text"` field of a block home already holds, read from the seed at the existing lookup paths; no such field fails check 5 naming why. The served read uses the collection's `urlPattern`. No hard-coded fields, `body_prose` or `pages`. A non-201 logs the redacted body.

Pitfalls avoided: a 404 served read on another URL pattern (B); writing prose into `href`.

A's pick under full autopilot, not operator words: 5a, corrected from the final shape with B's and C's item 2 findings (B,C). Reason: signpost 1a, fixture built from the site's own schema. Standing dissent: none.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: compare, revert and fixture choice each have one right answer per input and get deterministic tests over a stubbed EmDash API; no live site. No fallback: a home with no `text` field fails check 5 with its reason instead of trying another field type.

## Leaf architecture

- Owned: `dev-build-emdash/scripts/content-update.ts` (`proveServedPage`), `scripts/run-acceptance.ts` (undo registry and `finally`), `scripts/verify-first-boot.ts` (check 5 fixture, collection, served URL, error body); tests named in the brief.
- Consumers of `proveServedPage` (all gain the decode, none changes): `run-acceptance.ts` steps, `verify-first-boot.ts` check 4, `spine.ts` content-fix paths, `run-content-fix-apply.ts`.
- Consumers of the run's stop-at-first-failure: `test/first-boot.test.ts` media-500 case (must stay green).
- Open for the plan: the redaction helper check 5 uses for the body (an existing `redact`), and the 400-character cut.
- Open for the plan: how check 5 reads the collection's `urlPattern` (same seed file as the field type).
- Excluded: the decision against marker-only matching (forks/acceptance-revert.md 4b); existing sites' acceptance results (consumer state).

# Verify without framework history (#690)

## Question

1. What happens to the `finding-records` base comparison (`baseKinds()` and the test `every retained code keeps the kind the base table named it`)?
   - 1a (recommended) Delete `baseKinds()` and the base half. Keep a git-free assertion that the three retired codes stay absent. Basis: it was one leaf's migration proof; a kind edit is an ordinary reviewed change to the one source table.
   - 1b Run the comparison only when `AKROGON_BASE` is set, skip by name otherwise.
   - 1c Use `AKROGON_BASE ?? HEAD`.
2. What does `schema-producer-gate.ts` do in a consumer?
   - 2a (recommended) When `.claude/installed-release` exists and neither `--base` nor `AKROGON_BASE` is supplied, exit 0 and print valid JSON on stdout saying it skipped and why. The framework repo keeps today's rule.
   - 2b With no `--base` and no `AKROGON_BASE`, skip everywhere (drop the `origin/HEAD` fallback).
   - 2c Move `test:schema-version-bumps` out of `framework:verify:cheap`.
3. What happens to the other tests that read framework history (`content-batch-replay.ts` `BASE_REV`, `internal-gate-proof-resume.test.ts` `HEAD^`)?
   - 3a (recommended) Same leaf. Delete the base/head byte-identical replay test, `content-batch-replay.ts` and `content-batch-cleanup.test.ts`. Commit the id-bearing manifests read at `BASE_REV` into the tree as fixtures so the id-bearing proof keeps running. Leave `HEAD^` (not reproduced in a real consumer shape).
   - 3b Record only.
4. Does the leaf change `getting-started.md:78`, which tells consumers to run `framework:verify`?
   - 4a (recommended) No. Recorded for the operator's open row N4 (chart mirrored-seeds-617-630). It changes what a consumer is told to run.
   - 4b Yes, drop `framework:verify` from the consumer's path.

### Carries

- Signposts 2a, 3a, 4a, 5a, 6a, 7a (forks/signposts.md).
- Operator lock 2026-10-10 (issues/chart/merge-gate/forks/cheap-checks.md, Taken 2a): "schema-producer-gate takes its base from AKROGON_BASE, or from an explicit `--base <ref>` for standalone runs. With neither, it fails and says which to supply. No silent fallback to local main." Also 1a there places `test:schema-version-bumps` in `framework:verify:cheap`.
- A's 2026-10-27 autopilot pick (issues/chart/local-verify-parsers/forks/verify-parsers.md Q1 1a) added the `origin/HEAD` fallback; not operator words.

## Findings

Exchange: slots/map-{A,B,C,D,E}.md, slots/map-merged.md, slots/rebuttal-{B,C,D,E}.md.

- Reproduced at HEAD 0c067142e in scratch consumer repos (site-only `origin/main`, framework committed on top): `finding-records.test.ts` exits 1 at `:90`, or at `:84` with no `origin/main` (B,C,D,E). akrogon exports `AKROGON_BASE` in every seat and check run (akrogon `src/seat.ts:295`, `src/run-check.ts:326`) (A).
- `ITEM_KIND` and `RepairableCode` derive from `FINDING_RECORDS` (`finding-records.ts:79-87`), so parity tests pass by construction after a kind edit; a re-kind (for example `body_h1` paragraphs to links) typechecks and passes parity (E, B). Two later leaves patched exemption sets into the base test (`be32053f2`, `201fd809e`) (C,D). The test regex-scrapes source indent (`finding-records.test.ts:86-88`) (C).
- Schema gate in a consumer: false pass on an unbumped change against a site-only `origin/HEAD` (B, reproduced); UsageError exit 1 with no `origin/HEAD` (C,D, reproduced). `verify-aliases.test.ts:495-500` requires `test:schema-version-bumps` reached exactly once in the `framework:verify` closure (C). Gate JSON stdout is parsed by `schema-gate.fixtures.ts:228` (C).
- `content-batch-replay.ts:17` `BASE_REV c660cdb05e` (2026-11-04, "leaf merge-base with main"); `content-batch-schemas.test.ts:223-259` and `content-batch-cleanup.test.ts` fail in a consumer without that object (C reproduced; D: `git -C flexadur cat-file -e c660cdb05e` exits 1). The replay pins HEAD output to a fixed commit's output, so it breaks whenever `assemble-page.ts` output changes (C). Consumers hold partial framework history by date of their last merge, so the failing case must be a repo with no framework objects (D).
- `getting-started.md:78` still sends consumers into the full suite; `8580cc3b7` removed the client-skill route (B,C,D).

## Taken

A's picks under full autopilot, 2026-11-18, not operator words: `1a 2a 3a 4a`.

- 1a. Decided by signposts 2a and 4a: a check correct work must edit to pass (two exemption patches already) is a self-pin. Stated basis, per E: the leaf's migration proof is done, and a kind edit is an ordinary reviewed change to the single source table; no test claims to catch a re-kind after this. What still catches the rest: compile errors for still-used deleted codes, the retired-code assertion, dispatch cases in `verify-network.test.ts` (785, 851, 1154). Rejected 1b (keeps the self-pin wherever akrogon runs, which is every leaf) and 1c (same, plus a no-op plain run). Standing dissent: E would keep 1b for the re-kind property.
- 2a. Decided by the operator lock: in the framework repo "with neither, it fails" stays exactly as today, and a consumer has no producer change to judge (framework paths are never edited there, getting-started.md:95). A reads the 2026-10-10 lock as scoped to framework producer runs, the case it was asked about; this reading is recorded for the operator. Rejected 2b (contradicts the lock's "with neither, it fails" in the framework) and 2c (contradicts the lock's 1a placement, breaks `verify-aliases.test.ts:495-500`, needs an `issues/config.yaml` step). Cost: a markerless consumer still reads its own `origin/HEAD` until its first update writes the marker (B). Standing dissent: D (gate only where a base is pinned) and E (explicit-base rule everywhere).
- 3a. Decided by 6a (C and D reproduced the consumer failure) and 2a (a base/head equality proof cannot prove anything after its leaf merged). The id-bearing manifests are real recorded data and stay as committed fixtures (B: separate the live property from the historical input). `HEAD^` stays, recorded only (6a, not reproduced). Rejected 3b (leaves `test:satellite-content` red in consumers after the leaf lands, D).
- 4a. Decided by the operator's open row N4 and the session's scope. Rejected 4b. Recorded only.

Binding avoidance mechanisms: the failing case is a scratch repo with no framework objects and a site-only `origin` (D, LESSONS.md:36); the framework repo still rejects a real unbumped schema change with no base supplied the same way as today (B); the skip JSON keeps the shape `schema-gate.fixtures.ts` parses (C).

Correction 2026-11-18, A's, adopting the final-shape checks (slots/final-check-{B,C,D,E}.md), binding for 2a and 3a only:
- 2a: argument validation runs first, so malformed arguments stay a UsageError with the marker present (B,E). The skip fires only when `.claude/installed-release` is a regular file, no `--base` is given and `AKROGON_BASE` is empty, and it is checked before `origin/HEAD` is looked up, so a consumer with no `origin/HEAD` also skips (C). The reason names the marker path; the gate reads no sha from it (D), so an empty or malformed marker cannot crash it; a marker that is not a regular file leaves today's resolution in place (B: visible, never a silent suppression).
- 3a: the committed id-bearing manifests are scrubbed: every host is replaced by a synthetic domain, session and tool ids and their pairing kept (B: `site-1` holds webstore.ansi.org and extension.arizona.edu; hard limit on committed fixtures).

Correction 2026-11-18, A's, adopting the leaf review (slots/leaf-review-{B,C,D,E}.md), binding for 2a and 3a only:
- 2a: a blank `AKROGON_BASE` counts as not supplied, as the gate already trims it (D).
- 3a: scrubbing keeps every (site, page, judgment) session and tool id pair; the implementation compares the pairs once against the manifests at `c660cdb05e` and records the result in its report, and no shipped test reads that commit (B).

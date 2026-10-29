# Implementation report: binding-checks

Serial-solo implement (config `subagents`; every wave holds one unit — both fixes share
`candidate-binding.js` and one test file). No workers, no sub-briefs.

Base: `565f50ed0` (post-refresh `AKROGON_BASE`). Head: `9567d1356`.
Refresh: fetched `origin`, rebased leaf `56ff8f77b` (base `1e5d75957`) onto `origin/main`
`565f50ed0` → test commit became `85c7e6a26`, fix `9567d1356` sits on top. No conflicts.
Commits: `85c7e6a26` tests-first (planned, from plan.synthesis), `9567d1356` product fix.

## Changed files and reasons

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  - `EXTERNAL_SCHEME` → `/^[a-z][a-z0-9+.-]*:\S/i` and exported (D1): a literal "Word:
    text" value is no longer a scheme token in `looksLikeRef`.
  - `checkBinding` `propValues` misfit loop skips `propBound[prop].kind !== 'literal'` (D2):
    refs stop producing `props-misfit` on shape; membership loop untouched.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
  - `EXTERNAL_SCHEME_RE` deleted; `EXTERNAL_SCHEME` destructured from the
    candidate-binding require; both uses (`leafTargetVerdict`, `checkLeafTargets`)
    switched (D1).
- `.claude/hooks/tests/binding-checks.test.ts` (test-correction, own trailer):
  the scheme-regex detector counted `[a-z0-9+.-]*:\/\/` inside the placeholder **host**
  matcher (`leafTargetVerdict`, mirrors `isPlaceholderTarget`); only a class ending in a
  bare `:` is a scheme rule. Corrected expectation, cited in commit `9567d1356`.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/165-anchor-comment/fixture.json`
  (test-correction, own trailer): the before-run's planted `body: "anchor: service-area"`
  is "Word: text" prose — its `unresolved-ref` expectation contradicts brief criterion 1.
  The #165 defect (missing paragraph) stays proven by `unbound-unit`; `expectCount` 2→1.

## Proofs (all on head `9567d1356`, unless noted)

- C1: `check c1-colon-literals: 0` — "Word: text" literals produce no `unresolved-ref`.
  `check c1c5-extraction-fixtures: 0` — `colon-prose` fixture passes; earlier base run
  `check plan-c1c5-fixtures: 1` printed the #448 line
  `plumbing intro unresolved-ref heading=Dvojnica: muhara dev-extract-batch`.
- C2: `check c2-scheme-boundary: 0` — `ftp:files` and `Dvojnica: muhara` on `ctaHref`
  still `unresolved-ref`; existing unsafe/supported-destination cases unchanged and green.
- C3: `check c3-single-scheme: 0` — export verified and `check-extracted-entries.js`
  holds no scheme regex of its own (base run `plan-c3-single-scheme: 1` showed both legs
  red). Red-under-break of the corrected detector: a `:\S` scheme literal still matches
  the detector regex, so reintroducing a copy fails.
- C4: `check c4-ref-shape-skip: 0` — refs to `season: Fact`, `items: Array<{name}>`,
  `count: number`, `ok: boolean` produce zero findings; dangling ref still reports
  `unresolved-ref`; undeclared-prop ref membership covered by the existing
  `prop outside the component Props map` case (green in whole-file run).
- C5: `check c5-literal-misfits: 0` — literal wrong shapes still `props-misfit`, matching
  literals `[]`; `object-prop` fixture both legs pass inside `c1c5-extraction-fixtures`.
- Whole spine file: `check c-all-spine: 0` — 99 pass / 0 fail vs base 97/2
  (`plan-spine-baseline: 1`, both red legs this leaf's new cases).
- `akrogon verify` (checks.cheap: bun install under flock, `akrogon guard own-modules`,
  `framework:verify:cheap`): `verify leaf 9567d13560fd9623c13e45d5412ca8e765d12e2a: green`.

No retries, no inconsistent checks, no known-red runs. No slow or live runs: every proof
is seconds, model-free.

## Known limitations / unverified criteria

None. All five done-criteria have green proofs on the committed head.

## check.fix after red merge attempt 1129b07a-5de0-4673-a219-272df9ca8fcc

Recorded failing output (merge verify run `34b06c14`, `bun run framework:verify`,
exit 1): `test:cf-workers-deploy` browser-capture failures — F1 `deploy-core.test.ts:10259`
captured `/loaded.txt?w=` response hash `undefined`; retry `04b7b0bd` (same head) moved the
failure to F2–F4 (`:10093` hash `undefined`, `:10166` settle bound 390ms→hung-request message,
`:10206` elapsed 2526ms ≥1800ms). Rejected run base `7ed70ac92334aa2478378b756869d587391290cf`,
head `2bfb8d3ffd98375ac757e2159553f98bc981294b`.

Reproducing command (B's `Handed to A` narrow command, run on the rejected head after refresh;
the branch was already rebased onto `7ed70ac9`, so base and head are unchanged):
`akrogon run-check --name merge-capture-repro -- bun test --isolate --timeout=30000
./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '<the four named cases>'`
→ `check merge-capture-repro: 0`, all four pass in 3.60s.

Green rerun on the rejected head: no repair needed, no proof-command correction. The rejected
failures are browser-capture timing flakes under `framework:verify`'s parallel load (two runs
on the identical head failed different tests), consistent with B's recorded causal judgment
that no changed file sits on that path.

`akrogon verify` on committed head `2bfb8d3ff`:
`verify leaf 2bfb8d3ffd98375ac757e2159553f98bc981294b: green`.

No new commits; no test edits. Done-criterion proofs keep their earlier green runs — no
criterion proof's inputs changed since.

# Handoff review · verify-speed · slot C

Read as an implementer, 2026-10-08. Every cited file and line re-checked in the repo.

## manifest-deterministic · implementable; one wording defect
- M1 · design.md:13. `checksum-utils.ts:13` (`specPath('checksums.json')`) and `validate-spec-path.ts:60` (`'checksums.json': 'control-plane'`) both name `.spec/checksums.json`, not the hook manifest; the design lists the second as a name hit of the hook manifest. Only `generate-checksums.ts:11`, `AREA.md:27` and `README.md:49,202` name `.claude/hooks/checksums.json`, and no runtime reader exists (grep over hooks, validation, pretool, infrastructure, workflow scripts). Fix: say "no reader; named only in AREA.md:27 and README.md:49,202".

## verify-lanes · no defects
The closure test at `verify-aliases.test.ts:99-110` expands composition aliases through `isCompositionAlias`, so the five-lane core passes it unchanged; literal shape, consumers and probe P1 check out.

## verify-pile-rules · three defects
- P1 · brief.md:7 cites `package.json:180-183`; line 182 is `test:render-satellite`. The three ledger scripts are 180, 181 and 183. Fix the citation.
- P2 · brief.md:14 criterion 5 and design.md:14: the filesystem-level test "runs in a core script" with no script named, and `disallowedFiles` (`review-variants.mjs:79`) is not exported; the file has no `export` at all. Fix: export `disallowedFiles`, place the test under `.claude/skills/test-audit-design-impeccable/test/`, which core already reaches through `test:audit-design-impeccable` (`package.json:25`), and say so. That also keeps this leaf off the core list except for the four removals, shrinking its overlap with verify-lanes and hot-suite-concurrency.
- P3 · design.md:14: the closure test at 99-110 compares against the `AKROGON_BASE` package.json, so removing the four names from core turns it red until the criterion 3 rewrite lands; the design says the rewrite happens but not that both go in one commit. Add "same commit", or an intermediate check pass fails on `hooks:selftest`.

## hot-suite-concurrency · three defects
- H1 · state.yaml:6 `blocked-by: [verify-lanes]` misses verify-pile-rules. Both edit `review-variants.mjs` (pile-rules removes the `otf-asset` case at line 254; this leaf rewrites the loop at 376-433) and both touch `verify-aliases.test.ts` and the rest list. Fix: `blocked-by: [verify-lanes, verify-pile-rules]`, and brief Why names what it consumes from pile-rules: the 12-case list and the rest list without the four names, so the split-rest halves are measured on the final list.
- H2 · design.md:13 "about lines 366-433": 366 is inside `casePlanPath`; the self-test runner is `results`/`mkdirSync` at 376 and the loop from 379 to the `fail(...)` at 433. Fix: 376-433.
- H3 · brief.md:11 criterion 2: a child killed by the spawn `timeout` gets SIGTERM, but the Chrome it launched through `page-measure.mjs` is a grandchild and can outlive it. The proof in design.md:10 (a case forced past its deadline) must also show no Chrome with that case's temp profile remains after exit, or the criterion is not observable. Add that read-back to the interpretation.

## akrogon merge-covers-key · three defects
- A1 · design.md:6 "Chart for this issue: `issues/chart/merge-covers/` in this repo": akrogon's `issues/chart/` has no such folder (listed 2026-10-08). The door writes one chart folder per destination before the leaf, or the line points at the framework chart. Fix either way before `state.yaml` is written.
- A2 · design.md:11 `withSetup` is `src/config.ts:231-243`, not 229-243, and the design should say the new key is passed through unmapped: `withSetup` wraps `checks`, `merge_checks` and `advisory` commands in the `setup` flock (lines 236-242) and `merge_covers` holds names, so wrapping it would corrupt them. One sentence prevents that mistake.
- A3 · brief.md:14 criterion 5 "the config output and the setup and merge guides show the key and what it skips": `akrogon config` prints the effective config object (`src/akrogon.ts:41`, spread of `withSetup(repoConfig)` at `config.ts:267`), so the key appears with no code once it is in the schema, but the output cannot show "what it skips". Fix: split into "the key appears in `akrogon config` output" and "`docs/guide/merge.md:3` and `docs/guide/setup.md:54` state which checks merge skips".
- Wording, brief.md:7: "pays about 106 s twice" reads as 212 s; it pays an extra 106 s.

Readiness and state: all five sections present in every leaf; proofs P1 and P2 recorded with limits; `sources` carried on every framework leaf and empty on the akrogon leaf as shapes allows; `repo` keys `framework` and `akrogon` are registered. No leaf touches `issues/`.

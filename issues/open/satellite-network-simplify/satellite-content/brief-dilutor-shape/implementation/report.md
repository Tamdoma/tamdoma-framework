# Implementation report: brief-dilutor-shape

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (plan D1-D4): `DilutorsDoc` now types plan entries as `{url, title, source?, verified_at?}` and `siteInputs` projects to `{url, title}` when building `dilutorsBySlug`; module-top Ajv compile of `data/page-brief.schema.json` with `{allErrors: true, strict: false}` matching `assemble-page.ts`; `briefJson` validates the built brief and halts `PREP_BRIEF_SCHEMA_INVALID: <siteId>/<slug>: <instancePath> <message> (schema: <schemaPath>)` before stringify, so a failure writes nothing (all ledger mutations and file writes happen after the site loop).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (plan D5-D6): provenance test (link-allocator-shaped entries with `source: 'fresh'` plus fixed `verified_at` yield exact `{url, title}` keys and Ajv-valid briefs) and halt test (`Bad-Slug` sitemap page exits 1 with the named error, no briefs/manifest/assignments/handoffs, ledger byte-identical).

Single worker wave (u1, brief-1.md); one unit, test-first red/green. Worker return folded in below; full worker log at `implementation/worker-u1-report.md`.

## Commands run with pasted results

Worker (worktree `brief-dilutor-shape-u1`, since removed), red then green:

```text
# red (base script): 17 pass, 2 fail (extra source/verified_at keys; prep exits 0)
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
# green (fixed script): 19 pass, 0 fail
```

B on lane after cherry-pick (`fc8bbcde1`):

```text
$ bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
19 pass, 0 fail
$ bun test ./.claude/skills/write-satellite-content/test/
123 pass, 3 fail (all 3 in phase-close.test.ts: effort-pin-missing pretool block)
$ bun run hooks:parity
17 pass, 0 fail
$ bun run contracts:verify
contracts: ok (warnings only: pre-existing malformed outputs_written in test-audit-backlink-portfolio)
$ bun run test:satellite-fixture-network
determinism: files_compared=345, mismatches=[]; CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS
$ bun run hooks:typecheck
clean, exit 0
$ bunx tsc --noEmit --strict ...esModuleInterop --types bun .claude/skills/write-satellite-content/scripts/prepare-briefs.ts
clean, exit 0
$ bun run framework:verify
exit 2, blocked at the parallel group: lint exit 1 (10 errors, all .claude/hooks/infrastructure/* node: protocol),
skills:typecheck exit 2 (22 errors, all dev-render-satellite/scripts/render-page.ts markdown-it/implicit any).
Zero findings in either touched file; prepare-briefs.ts is not in skills:typecheck's file list.
Full log: /tmp/fw-verify.log (lane worktree shell)
```

Pre-existing proof for the 3 phase-close failures (clean-base reproduction): with both touched files restored to base content via `git checkout 1c45ab409 -- <2 files>`, `bun test ./phase-close.test.ts` gives the identical 1 pass / 3 fail with the same `effort-pin-missing` pretool refusal; the test file does not reference prepare-briefs. Lane restored after; tree clean at `fc8bbcde1`.

## Base and committed head

- Base: `1c45ab409a3c3baa1203ea5a039e54eb2745f7f8`
- Committed head: `fc8bbcde1` (cherry-pick of worker commit `4abd4fd76`, 2 files, +106/-2)
- Lane worktree clean; no empty commit made.

## Known limitations

- Plan's open limitation stands: prep validates only briefs it writes; worker repair copies under `briefs/repairs/` are still validated only at assembly.
- `framework:verify` and the 3 `phase-close.test.ts` cases are red at baseline (evidence above); per the red-baseline lesson they count as Nits, read as "no new errors in touched files", which holds.
- No doc updates: plan names no affected doc and the diff makes none stale (no doc describes the brief dilutor shape).

## Unverified criteria

- Plan AC5 `bun run framework:verify` as a whole pass: unverified, blocked by the pre-existing lint and skills:typecheck failures above, both in files this diff does not touch. All other AC5 commands pass individually on the lane.

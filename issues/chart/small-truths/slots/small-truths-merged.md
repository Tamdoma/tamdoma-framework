# small-truths merged notes (A from small-truths-A.md, B from -B.md, C from -C.md)

## Q1 #993 variants[].optional
- b flatten (A,B,C). No unknown-key refusal exists; plain string/path optionals get no value check; `one_of`/`when_mode` are group fields, unaffected (B,C). Live: 3 SKILL.md plus about 12 subroutine manifests (B,C); 5 entries move, the duplicates of top-level keys are deleted (B,C). Variant objects left with no `required` are removed (B). `validateManifestStructure` refuses a variant key other than `when`/`required` (B,C). `scan-skill-shape.ts` drops its variants optional section; the test cast and `variants.optional` test branches go (B,C).
- One behavior change: the two `path` keys (`url_lists_root`, `approved_redirect_map_path`) start getting the resolver's overlay path check via `allManifestEntries` (C, B names `overlayPathError`). The leaf proves one redirect-inventory handoff through the resolver (C).
- a rejected (A,B,C): five walks for a field that changes no outcome. c rejected (A,B,C).
- Differ: C asks whether to delete `activeManifestEntries` (no production caller). A: out of scope.

## Q2 #966/#991 migrate-to-baseline
- a close both, record the retirement question for the operator (B,C). Reachability confirmed by probe (B,C). `@babel/parser` resolves from the script folder; sibling scripts already require it (B,C).
- b rejected (B,C): `.astro` layout text cannot go through babel, so scanners stay and a second method is added; the sibling babel checkers take 313 lines to classify two blocks (B). Narrow b on CSP only, about 65 to 25 lines, ranked second (C).
- d one masking pass (A): rejected on review by A after B's count. The three scanners are 57 lines; a mask plus switching 27 search sites to masked text is not less code.
- c rejected (A,B,C).
- Differ: A first picked d. A now follows a.

## Q3 #979 kit/thank-you.astro
- a delete, repoint `open-event-items.test.ts`, `ga4-direct.md`, `gtm.md` to `kit/status-lead.js` (A,B,C). No worker is handed the file (B,C). `status-lead.js` holds the literal the test needs (A,B,C).
- Both B and C note `kit/form-error.astro` in the same position. Not in this report.

## Q4 #985 batch allowed-tools
- a add Bash to the four, fix template and parallel.md (A,B).
- d new (C): close the four-skill part with no edit; replace the template rule and the parallel.md clause with one true sentence: the `!` startup line is allowed by `Bash(bun:*)` in `.claude/settings.json` (pinned by `page-line-contract.test.ts`), so `allowed-tools` lists only the tools the worker's own steps use. Evidence: a direct `claude -p` dispatch of `design-variant-batch` with `[Read, Write]` started on 2026-10-09 (`hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/session.json`); the 2026-09-18 failure ran in an untrusted scratch workspace that ignored the allow list. `test-check-batch`'s body says "Never use Bash", so adding Bash contradicts it (C). A verified 2026-12-02: settings line 13 `Bash(bun:*)`, the test, and the recording's dispatch block.
- c rejected (A,B,C): three scripts dispatch `design-variant-batch` directly, and `buildSlotRender` needs the ten `!` lines (B,C).
- b rejected (A,B,C).
- Differ: B says the 2026-09-18 probe proves the denial; C says it proves it only for an untrusted workspace.

## Q5 #980 video controller
- a gate `offerManual` on `NotAllowedError` in the kit controller and rule text only (A,B,C). Guard `err && err.name === 'NotAllowedError'` (B). Rule text names autoplay denial, not every failure (B,C). The three fixture pages stay: one has a pinned sha256 and never calls `play()` under reduced motion, two are recorded delivery outputs (B,C). The leaf runs `record-mockup-video.ts` `assertVideoMarkup` against the gated form (C) and checks `media-asset-integration.md` holds no second copy (B).

## Q6 #960 verify-fixtures
- a root-as-fixture plus zero-case failure (A,B). B probe: image-slot-coverage on a leaf root crashes with ENOENT on `<leaf>/all-resolved-pass`, so it is loud but misleading; render-paragraph-coverage exits 0 silent.
- b zero-case failure only, render-paragraph-coverage runner only (C): every code caller passes a parent folder; leaf-folder commands appear only in closed briefs.
- Differ: A,B want the per-fixture command to work; C wants one line.

## Q7 #968 lint
- a `--diagnostic-level=error` (A,B,C). Three probes agree: default output omits the planted error, the flag prints it with location, clean tree exits 0. C: visibility depends on file sort order, biome does not print errors first.

## Q8 #971 publisher
- a `ref: "HEAD"`, delete the `wrangler-removed.fixtures.ts` workaround (A,B,C). Three probes agree; cause traced to `git rm --cached` safety check against real HEAD and working tree (A,B,C). Only that fixture moves `main` (B,C).
- B and C both raise `-f` on `git rm --cached` in `release-build.ts` (private index, so the check protects nothing). C: not needed once the publisher uses HEAD. A: no live caller passes a ref that differs from the checkout (CI checks out `GITHUB_SHA`).

## Q9 #976 .temp paths
- a `CONSUMER` from `ROOT`; delete the never-running stale-evidence test (A,C).
- b as a plus rename the `.temp` constants to `.temp/capture-analysis-validation/...` (B), matching the script's own receipt folder. The recording's `session.json`, `meta.json` and README cite the old names (A grep).
- Coverage: B says the stub tests cover all three repaired cases; C says oversize-handoff without `late_token` is not covered and adds a 3-line stub. A: `check-context-acceptance.ts` refuses a missing `late_token`; no stub test omits it.
- C: no `package.json` script runs `check-context-acceptance.test.ts` at all (A verified: zero matches). C: three other absolute `/home/ivan/...` sites (`context-acceptance-consumer.ts`, `blueprint-run.ts`, `run-shape-inline-trace.ts`).

## Open questions for the operator (recorded only)
- Retire migrate-to-baseline.js if no consumer site predates the baseline (B,C).
- One batch dispatch path: refuse direct batch dispatch and move the three proof scripts to pooled slots (B,C).
- `kit/form-error.astro` orphaned (B,C).
- `check-context-acceptance.test.ts` runs in no suite (C).

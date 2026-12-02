# small-truths proposed final shape (A's picks under Full autopilot, 2026-12-02)

Corrections to the fork's listed options are marked [CORRECTION].

- Q1 #993: b. Flatten every live `variants[].optional` entry (SKILL.md and subroutine manifests) into top-level `inputs.optional`; delete entries that duplicate an existing top-level key, merging their scope wording into its description; remove variant objects left with no `required`; `validateManifestStructure` refuses any variant key other than `when` and `required`; delete the `variants.optional` handling in `scan-skill-shape.ts` and the test cast and `variants.optional` branches in `validate-handoff-schema.test.ts`. [CORRECTION] The two `path` keys (`url_lists_root`, `approved_redirect_map_path`) start getting the resolver's overlay path check; the leaf proves one redirect-inventory handoff through the resolver.
- Q2 #966/#991: a. Close both under signposts 1a and 6a, with the retirement question recorded for the operator. A's option d (masking pass) withdrawn: the three scanners are 57 lines, and a mask plus 27 search-site changes is not less code (B).
- Q3 #979: a. Delete `kit/thank-you.astro`; `open-event-items.test.ts`, `ga4-direct.md` and `gtm.md` name `kit/status-lead.js`.
- Q4 #985: [CORRECTION] d (C, B joined in rebuttal). No skill frontmatter changes. `_template/SKILL.md`'s batch allowed-tools rule and `parallel.md`'s allowed-tools clause are replaced by one true sentence each: the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use.
- Q5 #980: a. `offerManual` runs only when the rejection's name is `NotAllowedError` (`err && err.name === 'NotAllowedError'`); the rule sentence says controls appear when autoplay is denied. Fixture pages unchanged. Charting observation: `record-mockup-video.ts` `assertVideoMarkup` needs only `setAttribute('controls'` or `controls = true` present, which the gated form keeps.
- Q6 #960: [CORRECTION] O2 (C's offer, half of B's a). render-paragraph-coverage only: `fixtureDirectories` returns `[root]` when `root` holds `expected.json`, and a run that collects zero fixtures fails naming the root. image-slot-coverage unchanged: a leaf or empty root already fails loudly (ENOENT on `all-resolved-pass`), and making it run a leaf needs a second mode for a command no code caller uses.
- Q7 #968: a. `lint` script adds `--diagnostic-level=error`.
- Q8 #971: a. `publishRelease` passes `ref: "HEAD"`; delete the `update-ref refs/heads/main` workaround in `wrangler-removed.fixtures.ts`. `-f` on `git rm --cached` in `release-build.ts` not taken: no caller builds a ref that differs from its checkout once the publisher uses HEAD, and CI checks out `GITHUB_SHA`.
- Q9 #976: [CORRECTION] b with the recording untouched. `CONSUMER` becomes `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')` and `RUN_REL` `path.join('.temp', 'capture-analysis-validation', 'run')`; the committed recording files (`session.json`, `meta.json`, README) are not edited. Delete `OLDEV` and the never-running stale-evidence test. [CORRECTION] No replacement stub: the deleted case never ran (its folder exists nowhere) and no package.json script runs this test file, so nothing is lost and a new case there would run nowhere. B and C dissent (both want a missing-`late_token` stub).

## Split (A)

Three standalone issues in framework, independent, no blocked-by:
1. `flatten-variant-optional` (#993).
2. `status-lead-seed` (#979).
3. `small-truth-fixes` (#960, #968, #971, #976, #980, #985): six one-line-to-ten-line changes in separate files, one leaf so the lifecycle cost is paid once.
#966 and #991 close at the handoff review.

## Recorded for the operator, not charted
- Retire migrate-to-baseline.js if no consumer predates the baseline (B,C).
- One batch dispatch path: refuse direct batch dispatch, move three proof scripts to pooled slots (B,C).
- `kit/form-error.astro` orphaned (B,C).
- `check-context-acceptance.test.ts` runs in no suite (C).
- Three other absolute `/home/ivan/...` paths: `context-acceptance-consumer.ts`, `blueprint-run.ts`, `run-shape-inline-trace.ts` (C).

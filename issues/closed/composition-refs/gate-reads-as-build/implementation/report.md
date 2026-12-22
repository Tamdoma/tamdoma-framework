# Implementation report: gate-reads-as-build (slot A, phase implement)

## Base and head

- Base (`AKROGON_BASE` from `akrogon config`): `6433fa9eee0bf31ad5e2ba7112a6ae3bf29d0f3a`
- Refresh: fetched `origin` before coding; `origin/main` equals the base above, so no rebase moved the branch. No outstanding work existed to commit before the refresh.
- Planner test commit (already on branch): `60b11762ab3bce349b484700c20f18b8f381e43e` (criterion 1 kept step, red before implementation; red log `implementation/check-criteria-red-1797432088588-502613.log`, cited in `plan.md`)
- Implementation commit (HEAD): `2701270b7121bd5033dc35211afbd90ec72086fe` — `fix(gate-reads-as-build): read manifest pages with the build reader`
- Verify: `akrogon verify` on HEAD — `verify leaf 2701270b7121bd5033dc35211afbd90ec72086fe: green` (setup log `implementation/check-setup-1797432240479-522196.log`, cheap log `implementation/check-cheap-1797432250246-522196.log`, both exit 0)

## Changed files and reasons

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
  - `parseFrontmatter` returns `bodyOffset` (end + 1, or 0 with no frontmatter), matching the build's reader input.
  - New `readComposition`: a composition without `slug` goes by its file basename (the `loadCompositions` rule); used for the main composition and by `readCompositionDir`.
  - Page discovery reads `manifest.yaml` under the content root with the shared `loadWriterManifest`, only when it exists. A walked writer file that a manifest unit_id names (by `unit.path`) also gets `buildUnits` from `parseWriterSections(truncated body, bodyOffset)` — the build's own reader, same body and offset as `derivePage`.
  - `compositionPages` finds the writer page by the build's key first: each `pages[]` entry for a template, the composition `slug` for a single page. When the manifest lists no such page, today's lookup (frontmatter slug, then route) stays. Known routes and fragment anchors are built exactly as before.
  - The `checkBinding` call passes `buildUnits` for manifest-listed pages only. Header comment states the new check.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  - `checkBinding` gains one option, `buildUnits`. A ref (list elements included) that resolves in the gate inventory but is missing in the build units is dangling, so it prints the existing `unresolved-ref`, or `n1-unresolved` on a shared source. No new rule name. Callers that pass no `buildUnits` (landing checks in `check-extracted-entries.js`) are unchanged. Option documented in the header.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/writer-units.ts`
  - `unitize` heading slug no longer strips a leading ordinal: `## 1. Hello` slugs to `1-hello`, like every other slug maker. Printed step titles in `item-grammar.ts` unchanged.
- `.claude/skills/design-create-compositions/kit/contracts.md` (criterion 6)
  - Shape line (line 218) plus the sentence after it (line 221), the `props` bullet (line 241) and rule 21 (line 351) each now state: on website pages a fragment names a heading's slug (a unique H3 when sections share the source), and a counter id printed in an `EVIDENCE` line such as `#list-2` is not a ref. `<h3-slug>` replaced by `<heading-slug>` in all three places.

No test file was changed by A in this pass; the criterion 1 step and its `.claude/test-growth/gate-reads-as-build.md` reason were committed by the planner in `60b11762ab`.

## Proof per criterion

All runs below on committed HEAD `2701270b71` unless noted. No command was sized minutes, hours or unknown.

- C1: kept step in `props-forms.test.ts` ("a manifest-listed page ref the build cannot find is unresolved-ref") passes; plus recorded-run cases `list-ref` (gate prints `unresolved-ref hero#list-1` and `hero#list-2`, gate=1 build=1) and `array-ref` (gate prints `unresolved-ref hero#paragraph-1` for the list element beside a valid element, gate=1 build=1).
  - `akrogon run-check --name criteria-propsforms-committed -- bun test ./.claude/skills/design-create-compositions/test/props-forms.test.ts` → `check criteria-propsforms-committed: 0 implementation/check-criteria-propsforms-committed-1797432237239-521795.log` (3 pass, 0 fail)
  - Recorded run log `implementation/check-criteria-charting-committed-1797432236590-520670.log` → exit 0.
- C2: recorded run cases `numbered-heading` (gate=0 build=0), `two-numbered` (0/0), `plain-heading` (0/0), `heading-named-list-1` (0/0), `bare-source` (0/0). Same charting log as C1.
- C3: recorded run cases `draft-same-route-good` 0/0, `draft-same-route-bad` 1/1, `draft-same-slug-good` 0/0, `draft-same-slug-bad` 1/1, `manifest-route-good` 0/0, `manifest-route-bad` 1/1, `no-route-good` 0/0, `no-route-bad` 1/1, `route-shadow` 1/1, `route-shadow-good` 0/0, `unit-id-homepage` 0/0. Same charting log.
- C4: recorded run case `unlisted-thank-you` gate=0 build=0 (link to the unlisted page's route still passes). Same charting log.
- C5: existing kept suites, unchanged:
  - `bun run test:action-check` → `check c5-action-check-committed: 0 implementation/check-c5-action-check-committed-1797432259379-523443.log`
  - `bun run test:check-extracted-entries` → `check c5-extracted-committed: 0 implementation/check-c5-extracted-committed-1797432273958-524780.log`
  - `bun test ./.claude/hooks/tests/landing-label-coverage.test.ts ./.claude/hooks/tests/landing-composition.test.ts` → `check c5-landing-committed: 0 implementation/check-c5-landing-committed-1797432275356-526498.log` (12 pass, 0 fail; includes census on/off and `#paragraph-N` landing refs). The label-coverage test starts the gate with `node` and uses no manifest, so no `.ts` module loads there.
  - Also run once on the same tree before committing: `check-c5-action-check-1797432196832-512755.log`, `check-c5-extracted-1797432213102-515048.log`, `check-c5-landing-1797432216479-517134.log`, all exit 0. And `.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts` → `check writer-units-tests: 0 implementation/check-writer-units-tests-1797432221091-519974.log` (8 pass).
- C6: reviewing seat's reading of `contracts.md` lines 218/221, 241 and 351 (above). No test form holds for this criterion.

Recorded-run command: `akrogon run-check --name criteria-charting-committed -- bun <leaf>/charting-cases.ts <worktree root>` (first run of the same command pre-commit: `implementation/check-criteria-charting-1797432185040-510534.log`, exit 0, same case exits).

## Known limitations and unverified criteria

- `shared-source` recorded case stays gate=0 build=1 (`N1_SOURCE_UNRESOLVED` in the build). That is the design's stated exclusion (#1075: which H3 a shared source takes), not a criterion failure.
- A manifest unit whose path is not a walked file under the content root gets no `buildUnits` and falls back to today's lookup (the tried form's behavior).
- A manifest-listed page with the same section marker twice makes `parseWriterSections` throw and the gate stops on that error, as the build refuses the page today.
- No criterion is unverified. C6 rests on the reviewing seat's reading, per `plan.md`.

# Leaf review B: satellite-fit-checks

Seat B, 2026-11-24. Framework main `5351fc6f3f`. Concrete defects only. The number in brackets is the brief's defect category. Tier: file read today unless marked "not run".

## All four leaves

- V1 [6]. Each design's Exclusions line says "the other three forks" and then lists four names, its own included.

## contact-forms-take-a-message (#866)

- V2 [6]. Design, State changes: "`site-package-render.ts` (renders by profile and layout)". Read: `site-package-render.ts` finds the profile by id in `CONTACT_FIELD_PROFILES` and passes it to `validateSitePackage`. It never reads the pair's `layout`. The conclusion "no consumer changes" still holds.
- V3 [4]. Readiness says "expected none" for affected recordings, and the design leaves "whether any committed fixture network draws fresh" open. Two holders of drawn pairs are not named. `run-fixture-network.ts` imports the real `network-plan.ts` producers, and the committed `test/fixture-network/sites/site-1..4/04-content/briefs/contact.json` hold drawn pairs, site-4 with `callback`. `arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`, read by `site-draws-preview.test.ts`, holds a drawn pair too. Not run: whether the fixture run replays a recorded sitemap for those sites.

## link-states-stay-readable (#867)

- V4 [2, 5]. Criterion 6 names the test file `homepage-chain-spine.test.ts` as its proof, and that proof never runs the measure. The spine's design check (`execChainDesignCheck` in `run-fixture-network.ts`) spawns `check-site-design.ts` with `SATELLITE_REVIEW_CAPTURE_STUB: '1'`, and criterion 5 makes the stub skip the measure. Three packages are committed (`site-1`, `site-2`, `site-2-repair`). Criterion 2's unstubbed test covers one "committed package".
- V5 [1]. If a committed homepage-chain package fails the new measure, criterion 6 needs a package edit. `homepage-chain/site-packages/` is not in owned surfaces. Not run: the measure on those packages.
- V6 [1, 6]. Owned surfaces say "`audit-evidence/manifest.json` renderer pins if the spine reads the current version". It does. `assertChainEvidence` (`run-fixture-network.ts`) throws `CHAIN_EVIDENCE_STALE` when `manifest.versions.renderer !== RENDERER_VERSION`, and also when a bound input hash differs. Its message gives the fix as `bun run chain-evidence:capture`. The manifest sits beside recorded `lighthouse.json`, `contrast.json` and `exiftool.json`. So the version bump needs a re-capture of the whole `audit-evidence/` set, not a pin edit. Readiness holds no proof that this capture runs on this host.
- V7 [4]. `evaluateTextStyleEvidence` is listed as "consumed" with no producer for its input. It takes `TextStyleEvidence` records: foreground, font size, weight, opacity and a `backgrounds` chain of colour, image and opacity. The only producer on main is blepsis `extract_text_style_evidence` (called from `audit-core.ts`), a one-shot command that cannot hold a hover or focus state, and the leaf excludes blepsis changes. Criterion 3 depends on these fields: `resolvedBackground` marks a record unresolved from its opacity and background layers.
- V8 [6]. Path `.claude/skills/_shared/libraries/contrast-core.ts` does not exist. The file is `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`.

## photo-rule-judges-anatomy (#869)

- V9 [6, 4]. The design's "Tests pinning 1.0.0" fact and owned-test list are wrong. Read (`grep rule_version`): the literal `rule_version: '1.0.0'` sits in `all-kind-review.test.ts`, in `photo-carry.test.ts` (three places, each beside a current `photoInputKey`) and in `test/run-fixtures.ts`. `photo-verdicts.test.ts` uses the constant. `package-audit.test.ts` holds only `schema_version` 1.0.0. `photo-relevance-rule.test.ts` holds no version literal. Owned surfaces miss `photo-carry.test.ts` and `run-fixtures.ts`, although criterion 2 names the photo-carry tests.
- V10 [1, 3]. Exclusions keep `photo-carry/case/.../prior-review.json` at 1.0.0 "when the case proves a rule-change re-judge". The committed `photo-carry/recording/.../photo-carry.json` records `carried: 1, judge: 2`, so the case proves a carry. Its prior photo verdict holds `rule_version` 1.0.0 and an `input_key` hashed over the 1.0.0 rule, and `run-unit-outcome-proof.ts` seeds that file as it is. A 1.1.0 re-record from the unchanged case carries nothing. The prior verdict needs 1.1.0 and a recomputed key. The leaf names no writer for it (`build-review-cases.ts` `priorReview` writes no photo verdicts), and the case file is not in owned surfaces.
- V11 [5]. Criterion 1 names `check-photo-relevance-rule.ts` as proof for the example JSON block. The script checks version tokens only in the paragraph that holds the rule text. The example's `rule_version` in `rendered-satellite-review.md` is in a separate block. `photo-relevance-rule.test.ts` only checks that the file names the word `rule_version`. The example's version has no proof.
- V12 [5]. Criterion 3 rests on a full capture: a parent that dispatches a Skill child, which judges the photos. The recorded proofs are one dry run on `photo-carry` and two bare launches, and their limits say "not a dispatched child, a full capture". `nav-wrap` has no dry run.

## homepage-art-fits-subject (#870)

- V13 [6]. Paths `subroutines/network-plan.md` and `subroutines/site-design.md` do not exist. Both files are under `subroutines/units/`.
- V14 [2]. Criterion 3 names the test file `homepage-chain-spine.test.ts`, and "no recording re-recorded" describes work the leaf does not do.

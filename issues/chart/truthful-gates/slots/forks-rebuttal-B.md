# Rebuttal B: truthful-gates forks

Slot B, 2026-11-22. Disagreements only, plus three withdrawals of my own lines. `DBA` = `.claude/skills/dev-build-astro`, `BUF` = the Buffalo repo.

## F1 (difference 1): keep exit 0, reject C's non-zero

- D1 Evidence: the seed's own route is correctly gateless. `_shared/subroutines/targeted/apply-change.md` has no build step, and 10 of 13 `DBA/SKILL.md` routes bind no gate by design. No seed shows a route left unbound by accident.
- Consequence if built as C says: a second home for route facts (`SKILL.md` `routes:` plus a gateless list in 5 registries), and every dispatch on a route someone forgot to list fails at its last step. It guards a failure nobody reported. Under the signposts' reading of "simplify" that is a check added on top.

## F2 (difference 2): metadata-boundary goes into the registry now

- D2 Evidence: `DBA/scripts/verify-metadata-boundary.js` scans `src/data/` `.ts` and `.json`. page-data-by-script keeps committed page data (its Q2 b), so the check keeps a subject until that chart's removal leaf, which is last in its order and waits on N2 and N3.
- Consequence if kept out: F2 a deletes the hand-run prose, so the check either keeps a prose call (two gate paths remain, and `gate-route-binding-replay.test.ts` keeps its hand-copied `subroutine` set) or stops running while agent extraction still exists. The move costs one registry object with `${project_path}`.

## F5 (difference 3): settle as c, not a alone

- D3 Evidence, the seed's cause: `BUF/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-04f5c5ef-*.md` line 28: "The component rendered it with `mdInline`." So option b stops the reported defect at build, naming the field.
- D4 Evidence, the class is wider than blockquotes. Measured with the site's `marked`: `parseInline` returns `- one\n- two`, `1. first\n2. second` and `## Heading` unchanged, and `marked.lexer` types them `list`, `list`, `heading`. `LEAK_PATTERNS` has no list rule. Rule a catches one token, and only when the quote starts with a quote mark. `> We stand behind our work` flattened mid-line passes.
- D5 Correction to my own map: I claimed a false-failure risk for a. Measured on Buffalo's 134 built pages with the walker's tag split, line-start `> ` and `>` plus opening quote match 0 segments. So a is cheap as a net. It is not the fix.
- Consequence if built as a alone: `mdInline` keeps flattening every block token, and each one needs its own dist regex after a visitor sees it (P8 of the opening map).

## F6 (difference 4)

- D6 Withdrawn: refuse-to-narrow (B O3). Its reset path, delete the record and compile again, is the step an agent takes on every exit 1, so the check trains its own bypass. What already catches the narrowing: the freshness gate, once its registry args bind `${analytics_config_path}` and `${forms_path}` from the handoff, as `script-execution` and `form-declarations` already do. A writer run with a flag left out then fails `CSP_STALE`, and a handoff without the key fails `GATE_INPUT_UNBOUND`. The point to build: the checker's inputs are bound by the registry, not copied from the writer's call. `post-build-gate.md` "CSP evidence pre-check" says "the same contribution input flags used by the pre-build write-policy step", which is why a narrowed policy passes today. The restore prose goes (C).
- D7 Withdrawn: delete the `source: google` branch (B O4). `DBA/scripts/lib/architecture/css-checks.js` Check 21 supports a link-path google entry ("a built HTML `<link href>` exactly equal to embed_url"), and deleting the branch would block that path's fonts. The over-grant on Fontsource sites is real (A confirmed it on Buffalo) but belongs to csp-authority's effective-policy check, not this chart.
- D8 Reject C's "cwd resolution for explicit paths". Evidence: every executed caller passes an absolute project with relative `public/_headers` and `csp-policy.json` (`csp-compiler.test.ts`, `csp-headers-region.test.ts`, `csp-spine.test.ts`, `blueprint-fixture.ts`, `live-worker-proof.ts`, `formspark/upload.spec.ts`). Consequence: they all start writing into the runner's cwd, the same stray-file defect in the other direction, and the flags stay. Fixed outputs remove the choice.

## F7

- D9 Reject "semantic port, never `git apply`" (C) for the four files that are byte-identical between base and main (`verify-variant-parity.ts`, `contracts.md`, `component-construction.md`, `fail-layout-box/dist/index.html`; sha compare). Consequence of re-typing: what lands is not what N3 verifies, and a model transcription step is added. Copy those files and the 6 fixture folders byte for byte. Hand-apply only `post-build-gate.md`.
- D10 Item 8, A's lean (the diff's mockup-matched filter) does not touch item 8. `.footer-top` matches on the mockup after load, so the filter keeps it required and it still fails in dist.
- D11 Item 8, dropping `code-selectors` (C a, my O3) removes one of three places the same state fails. A review change that renames a section or a scenario target also fails `diffBoxes` ("missing [data-section]") and `runScenario` ("target not found").
- D12 Item 8, owner message (C c, my O1). Consequence: every approved client-review design change blocks build-verify until design-create-components re-carries `_variant-code/`, a paid design rerun per review round.
- D13 Refinement of "superseded after review": the one-right-answer source exists. `DBA/subroutines/targeted/apply-site-annotations.md` "Step 5: Atomic Manifest Append Last" writes an `applied-annotations-v1` manifest whose entries carry `disposition`. Parity is superseded only when a round holds an `applied_design` entry. `applied_content` rounds do not supersede. It departs from the seed's expected behavior ("caught with a message naming its owner"), which is not a lock, so it needs one line to the operator.

## F8 (difference 6)

- D14 Withdrawn: collision check in place of `not-prose` (B O2). The #811 lock says the site's fix "becomes canonical in the framework", and the site's fix is `@utility` plus `not-prose` on the carried heading. C a follows the lock. The collision check deletes nothing, so it is an addition this chart should not carry. My N3 question about the two component patches is moot for the same reason.

## Leaf split (difference 7)

- D15 Reject A's single CSP leaf. The embed port waits on N3, a human-only step. Font discovery, fixed outputs and the freshness gate are not from the walk's diff. One leaf holds them behind N3 against signpost 6a ("the operator's verification holds only the affected leaf's handoff"). Split: inputs, outputs and gate now, embed notes after N3.
- D16 Reject C's #812 with #824. One is a branch in `.claude/hooks/scripts/run-verification-gates.ts`, the other deletes dev-build-astro prose and a script. No shared file, no dependency, different verify areas. #824 belongs inside F2 a, which already lists the specimen deletion and edits the same `post-build-gate.md` "Subroutine checks" block.
- D17 Correction to my own split: merge my gates-run-once and specimen leaves for that reason. B's count becomes 8.
- D18 Reject C's #813 with #814 if F5 lands as b or c. #813 is script only. #814 then adds a kit file and changes `content-rendering-helpers.md`, model-facing prose. Pairing ties a pure-script fix to a prose change.

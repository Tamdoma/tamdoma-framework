# Review A: hero-photo-width

Initial review, blind. Base `e5f8edf389f225d0588e51449fb39f9e35b9945c`,
reviewed head `520fb175c5` (4 commits: tests, emission, freeze, evidence
recapture).

## Evidence

- Diff inspected: `render-page.ts` `photoImg`, `render-sites.ts` bump,
  `SKILL.md`, new test file, `site-dist-photos.test.ts` property rewrite,
  `renderers/1.18.1/` bundle, `renderer-expectations/1.18.1.json`,
  audit-evidence `manifest.json`.
- `photoImg` emits exactly the locked emission:
  `style="max-width: min(100%, <W>px); max-height: <H>px"` on every photo
  `<img>`; `sizes` only with `srcset`:
  `(min-width: <W>px) <W>px, 100vw` eager / `auto, (min-width: <W>px) <W>px, 100vw` lazy.
- `grep` of `renderers/1.18.1/render.js` finds `min(100%,` (new emission);
  `1.18.0/render.js` has no `min-width`/`min(100%,` — frozen predecessors
  untouched; `git diff --stat <base> -- renderers/` names only `1.18.1`.
- Proofs (kept logs in `implementation/`): crit1 box bound green
  (`check-crit1-head-…-1673653.log`), crit2 12/12
  (`check-crit2-head-…-1674376.log`), `package-freeze` 5/5
  (`check-crit3-freeze-…-1663014.log`), `akrogon verify` green on
  `520fb175c5` (`check-cheap-1795024436387-1935686.log`).
- `akrogon verify` on `e74161e7c0` was red
  (`CHAIN_EVIDENCE_STALE: manifest 1.18.0 != installed 1.18.1`); cause in
  the leaf's diff (the bump), repaired by prescribed recapture — evidence
  sets byte-identical, manifest only. `Test-Change` trailer present.
- Deliberate-break reds recorded in `plan.md` and logs: base (1824>1599),
  height-only clamp (1200>1066), `min-width` narrow leg (2000>360),
  `sizes` px slot (1598), lazy `auto` drop.
- AREA.md check: no `AREA.md` in the diff. Doc sweep for emission claims:
  `SKILL.md` updated; no doc describes `photoImg` internals except
  `kit/quickref.md` (Fix below).
- Report commands match `plan.md`'s named proof commands; no planned test
  skipped or filtered.

## Findings

- F1 Fix — stale emitted-markup contract in
  `.claude/skills/dev-render-satellite/kit/quickref.md:19`. It documents
  photo `<img>` `sizes` as `` `100vw` eager / `auto, 100vw` lazy `` — the
  exact literals this leaf replaced. Source: any seat or test author
  reading the quickref as the emission contract judges the new bound
  `sizes` against the documented one and files a false defect. Consequence:
  wrong contract on a shipped surface today; hits criterion 2 (the `sizes`
  contract the quickref describes) and the implement-rule's doc
  maintenance. Repair: update the parenthetical to the bound form
  (`(min-width: <W>px) <W>px, 100vw` eager / `auto, …` lazy), same shape
  as `SKILL.md` change.

## Verdict

`fix` — F1.

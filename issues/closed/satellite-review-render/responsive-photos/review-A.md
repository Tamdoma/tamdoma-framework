# Review A: responsive-photos (initial, check.review)

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Reviewed head: `7fa08a5e5` (commits `3ffbb736f` tests, `1283ed421` U1, `fb4699599` U2+bundle, `7fa08a5e5` trailer-only).

## Diff vs plan

Product diff (`site-dist.ts`, `render-page.ts`, `context.ts`, `render-sites.ts`) is the plan D1-D3 change verbatim, confirmed green by the cited runs in `implementation/report.md` (`check u1-srcset: 0`, `check c1c2-final: 0`, `check c3a-final: 0`, `check c3a-chain: 0`, `check c3b-suite: 0`, `check freeze-1-12-1: 0`, `check expectations-pinned-bun: 0`, `verify leaf fb46995999508e19428343aac515a5a515912e0f: green`, receipt `05b10cd1`). No older `renderers/` tree touched; `renderers/1.12.1/` is new-only. `runtimes.json` registers 1.4.4 + pinned 1.4.3.

Code checks done by reading: `srcset` emitted only when candidates exist; `sizes` emitted only alongside `srcset` (no orphan `sizes`); `w < photo.width` filter means a ≤640px or decode-failed photo keeps source-only + no srcset; failed decodes write no file (writeFileSync sits after the try); partial decode failure keeps the successful candidates referenced. `fetchpriority="high"` on all eager `<img>` matches the brief's literal "Eager photos get". Test expectations match the brief's exact attribute values.

## Doc check (live surface)

- `AREA.md` change: paths in the edited sentence exist (`.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`); "renderer 1.12.x" is accurate for the bundler comment.
- `kit/quickref.md` line now correctly describes every-placement derivatives and the img attributes. No other doc named the old hero-only derivative behaviour (grep for `srcset|derivative|hero-background` across SKILL.md, kit/, docs/ clean).
- `site-package-render.ts` banner comment `renderers/1.12.x` — accurate.

## AREA.md check

The single changed line names `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `render-sites.ts`, `PACKAGE_MIN_RENDERER`, halt codes — all present in tree/source. No missing paths in the changed line.

## Findings

### F1 — Fix: SKILL.md halt boundary sentence now false

`.claude/skills/dev-render-satellite/SKILL.md:141` (after the leaf's edit): "New sites use 1.12.1. **A package pinned below it halts `SITE_PACKAGE_VERSION_UNSUPPORTED`**". The antecedent "it" moved from 1.12.0 to 1.12.1, so the doc now claims a package site pinned to **1.12.0** halts. It does not: `PACKAGE_MIN_RENDERER = "1.12.0"` in `render-sites.ts`, `checkPackageVersion` halts only `semver < 1.12.0`, and the recorded expectations sweep reproduces 1.12.0 package renders green (`check expectations-pinned-bun: 0`, `expectations 1.12.0 reproduce on Bun 1.4.3 [PASS]`). Realistic source: any operator or agent pinning an already-built package site to its recorded 1.12.0, or the sibling `design-prep` leaf writing `to_version: 1.12.0`, reads this page and believes the pin is rejected. Consequence today: the SKILL doc wrongly rules out the supported 1.12.0 pin — the documented halt boundary is off by one minor version. Repair: keep the halt boundary at 1.12.0 in that sentence (e.g. "A package pinned below 1.12.0 halts `SITE_PACKAGE_VERSION_UNSUPPORTED`; a package-less site at 1.12.0 or newer halts `SITE_PACKAGE_MISSING`." — the "at 1.12.0" half of the same sentence is also worth pinning to "1.12.0 or newer" while there since a package-less site at 1.12.1 halts too).

## Nits

None promoted. The deliberate-break reds required for the new srcset behaviour exist under `implementation/` from the synthesis pass (`responsive-photos-break-upscale`, `responsive-photos-break-photoimg`); the report does not cite them by label — recording here rather than blocking, since the evidence exists in the leaf folder and the plan acceptance table names it.

## Verdict

`fix` — F1 is a wrong-claim doc defect introduced by this leaf's own edit, one-line repair.

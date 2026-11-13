# Review A: exact-final-urls

Base `b0af639281`, reviewed head `549e6bec40` (`b0af639281..HEAD`, 6 commits, 13 files, +283/−66). Blind review; peer review not read (none exists yet).

## Verification evidence reviewed

- Criterion proofs: `check criteria-final: 0` — `bun run test:redirect-continuity` on `549e6bec40`, 52/52 PASS; planned-red shown at `check plan-red: 1` (all 5 new tests fail for the designed causes on base).
- Configured checks: `akrogon verify` receipt `6b813997-02ba-46d0-a283-11059a83d276` — `verify leaf 549e6bec40: green` (`cheap` on fresh checkout).
- Wave picks: `wave1-after-u1`, `wave1-after-u2` reds confined to unlanded sibling units; `wave1-complete: 0`.
- Count audit: no grants, no paid/live launches; run-check logs match the report's cited commands; no unexplained activity.

## Diff judgment

- `emit-map.ts` (D2/D5): `sourceVariants(source, entry, routes)` drops a variant equal to the target pathname only for non-`external` rows, drops the twin (`v !== entry.source`) when `routes.has(v)`; `emitRedirects` gains required `pagesRoot`; CLI requires `--pages-root`. Matches plan; `external` keeps every form; pattern routes never consulted.
- `propose-map.ts` (D4): fold removed (`routes.has(source)` only); `slash_twins` built from unresolved entries whose twin is a static route; `validateValue` runs on the schema-pure proposal before the field is attached; CLI strips + prints.
- `review-and-freeze.ts`: same strip before `writeJsonAtomic`/`freezeRedirectMap`, `slash_twins` passthrough on stdout — consistent with propose, and required because `freezeRedirectMap` revalidates under `additionalProperties: false`.
- `verify-redirect-continuity.ts` (D1/D2-verify/D3/D7): `builtTargets` splits `exactUrls`/`terminalFiles` correctly (`x/index.html→/x/`, `x.html→/x`, `index.html→/`); `expectedForms` is an independent copy (no emitter import — the subroutine's lock holds); live-route and internal targets require exact membership with `; use <exact>` suggestions; shadowing loop over parsed rules covers `merged` too.
- Agreement traced emit↔verify: both copies apply the twin skip by their own fact (routes vs exactUrls) and the target skip by disposition; the only divergence is on rows that are invalid anyway (live page shadowed or no built page), where verify's refusal is the design's intended block.
- `extension.yaml`/docs/hook-test lists: `pages_root` wired into the emission phase; `emit-map.md` declares it; `pretool-skill.test.ts` and `validate-handoff-schema.test.ts` updated so the 5-handoff flow validates (341 pass at `u4-hook-tests3: 0`).
- Doc sweep: `emit-map.md`, `propose-map.md`, `redirect-continuity.md`, `extension.md`, `SKILL.md` updated to changed behavior; `kit/quickref.md` reviewed — claims still true, no change needed; no `AREA.md` in the diff; `dev-build-astro` href-gate docs describe a different gate owned by `website-final-hrefs` (design exclusion).
- `Test-Change:` trailers present on `a89d2783fe` and `549e6bec4`, citing exactly the changed test files; worker commits touch no test files.
- Design exclusions honored: emDash `redirect-split.ts` untouched; schemas unchanged; no shared fact with the href gate.

## Findings

None at Fix bar. Deliberate asymmetries (emit judges routes from `src/pages`, verify judges pages from `dist/`; a `prerender = false` source page yields a `Missing emitted rule` block the agent resolves by rewriting the source) are plan D10, recorded. Shadowing refusal covering only built pages is plan D3 scope, recorded.

## Verdict

`ready`

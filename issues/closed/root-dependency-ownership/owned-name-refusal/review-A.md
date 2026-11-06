# Review A: owned-name-refusal

Base `49c5e2f7`, reviewed head `b30897538`. Initial review, blind of B.

## Scope

Diff: `root-files.ts` (+11/-2: `ownedNameReason` builder, both `refuse` call sites), `fixture-harness.ts` (+6: `OWNED_NAME`/`DEP_ROUTES`/`SCRIPT_ROUTES`), `root-package-conflict.fixtures.ts` and `root-markerless.fixtures.ts` (+6 each: reason assertions), two new fixture files (123 + 107 lines).

## Verdict: ready

Findings: none. Nits: none — per-file helper duplication in sibling fixtures matches this suite's convention (`manifestText`, `readPkg` already duplicated).

## Evidence

- D1/D2 hold: one `ownedNameReason(key)` serves both refusals; `dep.`→dep routes, else script routes; `collectKeys` only emits `dep.`/`scripts.` keys so the else arm is exhaustive by construction. Exit 1 (`refuse`) and `--overwrite` non-application unchanged — the `refuse` call is the only mutation at both sites.
- C1: `markerless-owned-name` green at head (`check-markerless-owned-name-1793898616453-181119.log`) — exit 1, exactly two `refusal: package.json dep.<name>` lines, ownership + dep routes.
- C2: `marker-backed-owned-name` green (`check-marker-backed-owned-name-1793898620170-181536.log`) — same fragments for `dep.astro`, exit 1 with and without `--overwrite`, value kept. Same key + same constants ⇒ identical reason text as C1.
- C3: `markerless-script-owned` and `conflict-owned-script` green (`check-markerless-script-owned-1793898622941-182224.log`, `check-conflict-owned-script-1793898620506-181863.log`); marker-backed file case 2 adds `--overwrite`.
- C4/C5: `factory-fixtures` green, 54 files (`check-factory-fixtures-1793898661829-183248.log`); `akrogon verify` leaf green (`check-cheap-1793898683491-202543.log`).
- Order check on dep lines: `dep.@astrojs/sitemap` sorts before `dep.astro` (`@` < `a` byte-wise); `exit1Lines.sort()` is a whole-line lexical sort — line 0 = sitemap as asserted.
- Markerless fixture Case 2 correction (`bf56fa2a`): correct — `scripts.lint` on the consumer only is consumer-only (`nPresent` false → `continue`), never an owned-name refusal; `scripts.build` is the release-declared name the criterion needs. Trailer cites criterion 3.
- `assertTreeUnchanged` + marker assertions retained in all refusal cases.
- Test-Change trailers: 5 on ece03a1f, 1 on bf56fa2a, all single-line, all parse.
- Docs: no AREA.md in diff; no page describes the package.json refusal reason (grep over `.claude/skills/AREA.md`, `.claude/README.md`, `docs/`, `SKILL.md` — the only `refusal` hit is unrelated site-design text). No documented behavior changed beyond the printed line, which the design intends to carry the route.
- Design exclusions respected: `DEP_GROUPS`, release manifest, `SKILL.md`, client repos untouched.
- Report accuracy: commands, heads and results match the kept logs; known limitation (root-site consumers must move deps or adopt release versions) recorded.

## Launch counting / env / operator actions

None: no grants, no paid/live launches, no missing env. Verdict requests `merge`.

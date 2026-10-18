# Repair brief U2 (M6): version-scoped contact-pair staging + re-record renderer expectations

Worktree: `/home/ivan/.akrogon/worktrees/framework/frozen-assignment-u2` (detached HEAD at the leaf tip; install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).

## 1. Goal

Repair merge-rejection M6 from review-B (`2026-10-18 solo merge attempt 9ecc0a2c`): `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (alias `test:renderer-expectations`) exits 1 —

- `expectation mismatch <v> site-1` for versions 1.0.0, 1.0.1, 1.1.0, 1.1.1, 1.2.0, 1.3.0, 1.6.3, 1.7.0 (new dist_tree_hash; tokens_sha256 unchanged `46fa791e...`).
- `render.js failed for site-3: CONTACT_PAIR_INVALID: contact field profile commercial is not in CONTACT_FIELD_PROFILES` for versions 1.4.0–1.6.2.
- Source-drift check also mismatches (fixture inputs changed, not renderer source).

Root cause: init's frozen hosting labels reseeded the fixture network — drawn sitemaps/personas changed, so dist hashes drift (re-record needed), and the drawn `contact_pair` pool now allocates `commercial`/`callback`/`compact` which renderers <1.6.3 reject (CONTACT_FIELD_PROFILES in their frozen `render.js` holds only `minimal`, `standard`, `detailed`; layouts `stacked`, `two-column` in every version — verify).

Fix: (a) version-scoped contact-pair staging in `record-expectations.ts`, exactly mirroring the existing `stagePersonasFor` pattern — the bundle receives the pair it can render; the real pair is restored after; (b) re-record every version's expectations through the sanctioned `--record` mode. Precedent for both halves: `git show 619f16231` (solved the same CONTACT_PAIR_INVALID by reseeding the committed config — do NOT do that; staging is narrower and leaves all draws untouched) and the `stagePersonasFor` function in the same file.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` exits 0: every version reproduces, source-drift check passes, both named scenarios pass.
2. Contact-pair staging in `verifyVersion` and `recordExpectations`: for each site, find the contact page (`page_kind === 'contact'`) in `03-ia/sitemap.json`, read `04-content/briefs/<slug>.json`; if its `contact_pair.field_profile` is not in the version bundle's `CONTACT_FIELD_PROFILES` (parsed from `<versionDir>/render.js`), substitute a supported profile — prefer `minimal`; keep the recorded `layout` if it is in the bundle's `CONTACT_LAYOUTS`, else substitute the first layout. Original bytes restored in `finally` alongside `personaOriginals`. Bundles with no `CONTACT_FIELD_PROFILES` constant are skipped (no staging).
3. Every `test/fixtures/renderer-expectations/<v>.json` is re-recorded via `bun .claude/skills/dev-render-satellite/test/record-expectations.ts <tmpRoot> --record <v>` (the same writer `freeze-renderer.ts` uses), AFTER the staging change exists so old versions record green.
4. No version bump, no `runtimes.json` edits, no expectation JSON hand-edited — files come out of `--record` byte-for-byte.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — the file under change; `stagePersonasFor` (~line 470) is the pattern to mirror; `verifyVersion` and `recordExpectations` are the two sites that need staging.
- `.claude/skills/dev-render-satellite/renderers/1.4.0/render.js` — `CONTACT_FIELD_PROFILES`/`CONTACT_LAYOUTS` block (~line 17300); grep the other versions to confirm which versions lack it.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `reconcileSiteContent` writes contact briefs carrying the sitemap's `contact_pair` (`04-content/briefs/<slug>.json`).
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — current `contactPairs()` pool (why `commercial` etc. are drawn).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — shows `--record` is the sanctioned writer.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-render-satellite/test/record-expectations.ts` and `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/*.json`. Nothing else.

Interfaces:

- Brief file shape: `{ slug, page_kind, contact_pair: { field_profile, layout } }`.
- `render.js` profile parse: the bundle inlines `CONTACT_FIELD_PROFILES = [ { id: "<profile>", fields: [...] }, ... ]` — extract `id:` values inside that array's block (and `CONTACT_LAYOUTS = [...]`).
- `stagePersonasFor(versionDir, ctx): Map<string,string>` — mirror its signature/restore discipline: a `stageContactPairsFor(versionDir, ctx)` returning original brief file bytes; restored in the same `finally`.
- `--record <v>` writes `<SKILL_DIR>/test/fixtures/renderer-expectations/<v>.json`; run it per version 1.0.0–1.7.0 (all 13).

## 5. Do-not, reasons and exceptions

- Do NOT change `layout_variance_seed_offset`, `control/satellite-network-config.json`, `pool-observations.json`, or anything outside the owned paths — other repair units own draws; reseeding is rejected for this fix.
- Do NOT edit the produced expectation JSON by hand, do NOT bump `RENDERER_VERSION`/modules.json, do NOT weaken the mismatch comparison. Exception: none.
- Do NOT alter `verifySourceDrift` or the named scenarios beyond what they need to pass unchanged.
- Mismatch rule: if a frozen version renders a page whose inputs cannot be staged within this pattern (e.g. a vocabulary field the old bundle can't represent), return a mismatch with evidence, don't invent a second mechanism.
- Do not stop processes by command-line pattern; report stuck runs.
- Restated: only the two owned paths; the recorded bytes are `--record` output or nothing; mismatch beats scope creep.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree. (criterion 1)
2. Reproduce red: run the section-7 command once, confirm the M6 failure signature, cite the `check` line. (criterion 1)
3. Add `stageContactPairsFor` + wiring in `verifyVersion`/`recordExpectations`. (criterion 2)
4. `--record` each version 1.0.0–1.7.0. (criterion 3)
5. Rerun the section-7 command to green; `git status` shows only owned paths. (criteria 1,4)
6. Commit with the required trailer block. (criterion 4)

Advisory size: ~30 lines of new function + 13 regenerated JSON fixtures; under ~25 turns.

## 7. Commands

Targeted reproducer (cite the printed `check <label>: <exit> <path>` line):

`akrogon run-check --name 'renderer-expectations' -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts`

The `--record` invocations are writes, not checks — keep their stdout in your report text (no run-check needed for the record step itself; the reproducer run IS the kept proof).

No `akrogon verify`, no full suite. A runs those.

## 8. Done-when, evidence and report

Done when the reproducer exits 0 (all versions reproduce + source-drift + both scenarios), the diff is confined to owned paths, and the commit lands in your worktree.

Commit message ends with `Test-Change:` trailers in the final block:
`Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts check.fix M6 (merge red 9ecc0a2c: CONTACT_PAIR_INVALID on 1.4.0-1.6.2 + dist drift); version-scoped contact-pair staging mirrors stagePersonasFor, no expectation weakened`
`Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/*.json check.fix M6; re-recorded via --record under the labeled-config fixture inputs`

Report the four lines verbatim plus the check line(s) you cited:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

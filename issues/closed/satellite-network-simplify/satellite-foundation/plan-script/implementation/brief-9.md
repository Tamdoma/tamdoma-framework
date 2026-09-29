# Brief 9: Plan loop

## 1. Goal

Implement plan D3 plus the D12 plan integration. Checklist item 18. Acceptance A3, A14, A16. Depends
on briefs 1, 3-8; verify each consumed signature before editing and return a mismatch on drift.

## 2. Numbered acceptance criteria

1. `network-plan.ts --config --control-root --artifact-root [--now]` loops config-order sites through
   persona (imported `generatePersona`), sitemap (imported `generateSitemap`), schema (brief-4),
   link (brief-5), slots (brief-6). Pool paths come from `networkPoolPaths(networkRoot, geo)` per
   site; providers from `00-network/providers.json`; citations from `00-network/citations.json`
   (inline `{url,title}` validation); per-site seed from `siteSeed`.
2. Plan runs every affected site every time and appends one `network-plan` ledger entry with the
   design hashes (`input_hash` over config, pool bytes, citations, providers, plus ideas for planned
   sites; `output_hash` over every written file). All writes go to temp files renamed into place.
3. A halt mid-loop appends one `failed` entry naming the site, exits non-zero, and reports no
   completion. Rerun resumes to completion. Two runs on the same inputs with the same `--now` give
   byte-identical outputs and the same `output_hash`.
4. Negative and edge tests: unknown archetype in a persona seed; a page mix needing more slugs than
   its pool holds; a one-site network; a two-city network with different route keys.
5. Cycle integration: plan writes only `affectedSites`; handed-off targets halt
   `UPDATE_SITE_HANDED_OFF`; `new_article` ideas append after drawn pages with slugs recorded via
   `setPlannedSlug` before any write; set `planned_slug` re-emits at its position without touching
   outcomes; collisions reject `TITLE_COLLISION`; `applied` dilutor outcomes apply in memory before
   writing; snapshot-covered pages compare before any rename and drift halts `PLAN_DRIFT` naming file
   and page. Tests: affected-only write with peer tree hash unchanged; new page last with dilutor
   swap in both link files; drift halt with no write; collision rejection; handed-off halt; double
   plan-run stability before and after content assembly; next-cycle re-append of a deployed page with
   no collision; rejected ideas not planned.
6. Pre-existing producer/consumer tests still pass; report any update and why.

## 3. Read-first list

- `plan.md` D3/D12 and Plan CLI interface (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` "Plan" (same folder)
- Brief-1/3/4/5/6/7/8 outputs in the worktree (verify signatures first)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`generatePersona` import shape)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`generateSitemap` import shape)
- `.claude/workspaces/seo/satellite-network/lib/{pool-paths,update-cycle,deployed-snapshot}.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`; new tests in that
skill's `test/` dir. Tests build temp control/artifact roots with fixture pools, citations, and
providers; they never touch live checkout roots.

```ts
interface PlanCli { config: string; controlRoot: string; artifactRoot: string; now?: string }
```

Per-site step: build handoff inputs from config + seeds + `networkPoolPaths(artifactRoot, geo)`; run
the five producers in order into temp files; on success rename all, on error append `failed` and
exit non-zero. `now` stamps ledger times and `generated_at`; it is excluded from `input_hash`.
Cycle path: compute `affectedSites` once; for snapshot comparison read `currentSnapshot` per affected
site and compare drawn entries before any rename. Slug derivation for appended pages: lowercase,
non-alphanumerics to `-`, matching the sitemap `slug` pattern.

## 5. Do-not, reasons and exceptions

- Do not change any producer module; wire them as-is. Reason: briefs 3-6, 8 own them. Exception: a
  mismatch to B on drift.
- Do not publish snapshots; plan only reads them. Reason: blueprint-route owns publishing. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: producers stay untouched because their briefs own them; publishing stays out because
  another leaf owns it; `issues/` stays untouched because the lifecycle rejects it; scope changes come
  back as mismatches unless B revises this brief.

## 6. Ordered steps

1. Straight-line loop with hashes, temp+rename, and ledger entry; tests first, red then green
   (criteria 1-2).
2. Halt/resume/determinism tests (criterion 3).
3. Negative and edge tests (criterion 4).
4. Cycle integration with one test per behavior (criterion 5).
5. Producer/consumer regression check (criterion 6); run section 7.

Advisory size: about 4 files, under 28 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

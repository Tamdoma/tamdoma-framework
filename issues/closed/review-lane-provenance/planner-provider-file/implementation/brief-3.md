# Brief 3: planner skill docs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/planner-provider-file`. All paths below are relative to it. Briefs 1–2 (code + tests) have landed. Do not touch `issues/` in the worktree.

## 1. Goal

Update the three planner docs the plan names (SKILL.md, kit/quickref.md, process.md) so no stale claim about provider sourcing, input count, or failure modes survives.

## 2. Numbered acceptance criteria

- AC1: `SKILL.md` frontmatter `inputs.required` gains `providers_path` (`type: path`, description mirroring `persona_path`); Input section names six required inputs; Step 1 validates `providers_path` presence; Step 5 describes the ordered `ranking.order` draw, client-first, skipped slug-pool draw for `provider_review`, and `topn_list.providers`; Validation Checklist checks six inputs, ordered draw, and `topn_list.providers`.
- AC2: `kit/quickref.md` Invocation lists `providers_path`; Review IA section describes provider-file sourcing (exact-city selection, ordered draw, client first, `topn_list.providers`); Failure Modes lists `PROVIDER_GEOGRAPHY_MISSING`, `PROVIDER_SLUG_COLLISION`, `PROVIDERS_SCHEMA_INVALID` and redefines `PROVIDER_POOL_TOO_SMALL` as short sliced order.
- AC3: `process.md` runtime sequence and failure-modes table match the landed behavior (provider validation before pool loads; the four halt codes).
- AC4: `bun run skills:scan` (N3) plus section 7 commands pass; no doc in the skill still references `data/provider-pools/` or five required inputs.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (pattern to copy: existing `persona_path` input entry and Step/Checklist wording)
- `.claude/skills/arch-differentiate-satellite-anatomy/kit/quickref.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/process.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (behavior authority for wording)
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files: `SKILL.md`, `kit/quickref.md`, `process.md` under `.claude/skills/arch-differentiate-satellite-anatomy/`. Nothing else.

Binding facts: six required inputs (`site_type`, `niche`, `geography`, `seed`, `persona_path`, `providers_path`); selection exact `geography.city === target_city`; draw `ranking.order.slice(0, count)` in order, client first; `topn_list.providers` is the full order; halts `PROVIDERS_SCHEMA_INVALID` / `PROVIDER_GEOGRAPHY_MISSING` / `PROVIDER_POOL_TOO_SMALL` / `PROVIDER_SLUG_COLLISION`; `data/provider-pools/` deleted.

## 5. Do-not, reasons and exceptions

- Do not edit code, schemas, fixtures, tests, examples, or wiring files: landed or owned elsewhere. Exception: none.
- Do not add new SKILL.md sections, kit pages, or process chapters: doc-consistent update only, no authoring expansion. Exception: none.
- Do not restate the full provider-file shape in prose: cite `data/providers.schema.json` by path to avoid a second drift surface. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because each guards another brief's scope or prevents doc drift; the only way past one is a mismatch return plus a revised brief from B.

## 6. Ordered steps

1. Edit `SKILL.md` (AC1): frontmatter entry, Input, Step 1, Step 5, Checklist.
2. Edit `kit/quickref.md` (AC2) and `process.md` (AC3).
3. Grep the skill dir for `provider-pools` and `five required`; run `bun run skills:scan` + section 7 (AC4).

Advisory size: about 3 files, under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
bun run skills:scan
bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold with pasted command results. No test file changes, so no red/green pair is owed; the `skills:scan` + contracts run is the verification.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

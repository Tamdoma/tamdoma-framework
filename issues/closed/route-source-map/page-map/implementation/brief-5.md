# Brief-5: extractor reference-skip + SECONDARY prose (C5)

## 1. Goal

Teach `data-extractor.ts` to skip `content` reference strings and to census SECONDARY archetype copy
outside `blocks[].content` (plan D8, D9). Prerequisites landed: none (edits one file). This unit owns
`render-paragraph-coverage/scripts/lib/data-extractor.ts`.

## 2. Numbered acceptance criteria

- A1: A record like `{content: "treatmentList", treatmentList: {blocks: [{content: "Real copy here."}]}}`
  does not emit the literal `treatmentList` as a paragraph, and still emits `Real copy here.`
  (D8: skip iff the string matches `/^[A-Za-z_$][A-Za-z0-9_$]*$/` and names a sibling own property
  holding a non-null object or array).
- A2: A record like `{content: "Just some prose here."}` with no such sibling still emits its content.
- A3: For a data file whose stem is an archetype slug (segments from
  `dev-build-astro/kit/nonindexable-archetypes.json` plus `404`, loaded at runtime via the
  `repo-paths` resolver; missing file halts `MISSING_INPUT`), extraction additionally collects every
  `content` string at any depth (A1 still applies) plus strings under `eyebrow`, `title`, `lead`,
  `heading`, `body` outside the `meta` subtree and outside `blocks[]` element objects.
- A4: Non-archetype files are byte-for-byte unchanged in behavior: nested non-blocks `content` stays
  uncensused (existing `pass-data-comments-emphasis` semantics), block `heading` values stay uncensused.
- A5: Red/green proof via a throwaway bun script importing the edited module directly (pass JSON
  fixtures through the real functions for A1-A4), deleted after.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u5/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (edit target)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u5/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` (repo-paths resolver usage to copy; do not edit)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u5/.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` (single source of truth; read at runtime, never inline)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u5/.claude/skills/dev-build-astro/test/mpa-navigation/src/data/pages/form-error.json` (archetype shape example)
- Plan D8/D9: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: `data-extractor.ts` only. No other edits.

Design: thread two flags through `collectContentStrings` (or a small options param): whether the
current file is archetype-scoped (decided once in `extractDataParagraphs` from the filename stem),
and whether the current object is a `blocks[]` element. Keep the existing `collectContent` parameter
behavior for non-archetype files. Load the archetype set once per `extractDataFiles` call (module
helper `loadArchetypeStems(): Set<string>` using `resolveRepoPathField`).

## 5. Do-not, reasons and exceptions

- Do not inline the archetype segment list: the kit JSON is the single source (repo lesson on
  derived-list duplication). Exception: a revised brief from B.
- Do not census legacy template prose (structural collection outside archetype files): out of scope
  and risks false FAILs on previously passing projects. Exception: a revised brief from B.
- Do not touch pairing, handoff, fixtures, or docs: owned by other units.
- Restated: no inlined list (single source of truth), no scope widening without a revised brief
  (fail-closed risk), no adjacent files (unit ownership).

## 6. Ordered steps

1. Read the extractor plus A1-A5. Implement D8 skip (A1, A2).
2. Implement the archetype pass with runtime set loading (A3) while preserving A4.
3. Write the throwaway proof script covering A1-A4 against the real module; run; delete (A5).
4. Run install plus section 7 commands.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u5`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

No other suite; targeted proof is the step-3 script.

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted command results. Commit only the one file on the detached worktree
and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

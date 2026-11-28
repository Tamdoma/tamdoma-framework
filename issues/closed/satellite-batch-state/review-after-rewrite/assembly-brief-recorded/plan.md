# Plan: assembly-brief-recorded

Synthesis for the review-after-rewrite leaf covering review-binding R7 only (design "Applies here"). One deterministic fixture test on a synthetic network proves both done-criteria; no model or paid stage runs.

## Decisions

- D1 Field: `evidence/<slug>.json` gains optional `generation.brief` — the brief path relative to the site's `04-content` (e.g. `briefs/repairs/frozen-pipes.json`). assemble-page stamps it into `finalEvidence.generation` as `relative(contentDir, resolve(briefPath))`, so page briefs record `briefs/<slug>.json` and repair briefs `briefs/repairs/<slug>.json`. The manifest row carries it because `generation` is copied verbatim by both manifestEntry writers.
- D2 Schemas: `generation.brief` added as `{ type: 'string', minLength: 1 }` in `page-evidence.schema.json` and `weave-manifest.schema.json` `$defs.page.generation`. Not required: pre-change evidence and manifests stay valid (signpost 8a, no migration).
- D3 Resolver and home: new `.claude/skills/write-satellite-content/scripts/assembly-brief.ts` exports `assemblyBriefPath(contentDir: string, slug: string): string` = `join(contentDir, brief)` when `evidence/<slug>.json` parses and carries `generation.brief`, else `join(contentDir, 'briefs', slug + '.json')`. One home, one contract (signpost 2a); all three callers import it.
- D4 Review-lane access (answers the design's Open question): `assembly-brief.ts` is also a CLI — `bun .claude/skills/write-satellite-content/scripts/assembly-brief.ts <content_dir> <slug>` prints the resolved absolute path. `lanes/satellite.md` Process step 3 resolves `<brief_path>` through it before assembling. Chosen over an assemble-page option because assemble's two-argument interface stays locked and the printed command is the smallest surface the prose lane needs.
- D5 `finalize-network.ts` EVIDENCE_UNSTAMPED preflight: `specPath` becomes `assemblyBriefPath(contentDir, slug)` for both the assemble-command print and the `missingDrafts` existence check. A recorded repair brief thus prints the command that actually assembles the page.
- D6 `body-binding.ts` `pageUpdate` reads `readJsonOrNull(assemblyBriefPath(contentDir, slug))` instead of hardcoding `briefs/<slug>.json`, so the binding replays the same brief assemble used — a swap-repaired page replays its repair brief's `update`.
- D7 Types: `generation.brief?: string` added to `ManifestPageRow`/`ManifestPage`/`EvidenceDoc` generation shapes in assemble-page.ts and finalize-network.ts; `bodyShaOf` needs none (reads `body_sha256` only).
- D8 `repair-page-procedure.md` unchanged: its `<spec_path>` already refers to the dispatched brief, not the page brief. (Pre-existing gap noted, not fixed: it references a `## Work` section this file does not contain.)

## Read-first

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — producer; evidence write ~L560, manifest entry ~L580, contentDir derivation ~L250.
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`, `weave-manifest.schema.json` — `generation` shapes, `additionalProperties: false`.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `pageUpdate` ~L92 is the hardcoded `briefs/` read.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — `specPath` ~L422 is the printed-command read.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — Process step 3 `<brief_path>` use site.
- Tests: `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` ("assembly brief recorded" describe, committed red), `.claude/skills/write-satellite-content/test/finalize-network.test.ts` (recorded-brief EVIDENCE_UNSTAMPED case, committed red).
- `learnings/LESSONS.md` read; no lesson changes this design.

## Interfaces

```ts
// .claude/skills/write-satellite-content/scripts/assembly-brief.ts (new)
export function assemblyBriefPath(contentDir: string, slug: string): string
// CLI: assembly-brief.ts <content_dir> <slug> -> prints the resolved path, exit 0.
```

`assemble-page.ts <brief_path> <body_path>` unchanged.

## Waves

Every wave holds one unit — serial-solo; A implements per implement-issue's serial rule.

- Wave 1, U1 producer + resolver: `.claude/skills/write-satellite-content/scripts/assembly-brief.ts` (new), `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `.claude/skills/write-satellite-content/data/page-evidence.schema.json`, `.claude/skills/write-satellite-content/data/weave-manifest.schema.json`.
- Wave 2, U2 consumers + docs (needs U1's export): `.claude/workspaces/seo/satellite-network/lib/body-binding.ts`, `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`, `.claude/skills/write-satellite-batch/SKILL.md` (generation-stamp parenthetical names `brief`).

## Criterion proofs

### Criterion 1 — swap-repaired page reassembles through the recorded brief; assertBodyBindings passes

- Test: `body-binding.test.ts` "assembly brief recorded > a swap-repaired page records its repair brief and reassembles through it". Real `assemble-page` runs publish + swap-repair + post-edit reassembly on a temp network; page-brief assemble prints `ASSEMBLY_FINDING` (red contrast), recorded-brief assemble prints `ASSEMBLY_OK`, `assertBodyBindings` resolves. Also covers criterion 2's record + manifest assertions.
- Condition checks traced: (a) record must be `04-content`-relative — the equality assertion `briefs/repairs/frozen-pipes.json` fails on an absolute or `briefs/`-prefixed-again record; shown red at planning because the field does not exist (missing-behavior red). (b) The resolver must be used by pageUpdate — the sentinel-leg test below discriminates it.
- Test: `body-binding.test.ts` "the binding replays the recorded brief, not the page brief" — a swap-recorded page whose body file carries a sentinel binds verbatim under the recorded brief but injects (hash_mismatch) under the page brief. Red at planning: `hash_mismatch bound=881c80… recomputed=29faad…`.
- Command: `bun test ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — seconds. Rerun trigger: any change to assemble-page, assembly-brief, body-binding, or content-weaver-contract's finalBodyFor. Real boundary: the on-disk evidence/manifest/brief files the production callers read.
- Red at planning: `check criterion-test-binding: 1 issues/.../implementation/check-criterion-test-binding-1795560055828-4092893.log` — the record assertions fail (`Expected: "briefs/repairs/frozen-pipes.json" / "briefs/frozen-pipes.json", Received: undefined`) and the sentinel leg fails with `hash_mismatch bound=881c80… recomputed=29faad…`. The page-brief contrast was verified by replaying the fixture's post-swap edited body through the page brief at base: exit 1 with `ASSEMBLY_FINDING links frozen-pipes paragraph-0 no_natural_host: Client Home -> https://client.example/` (the sentinel-free published body has no `[[BODY_LINK_HOST]]` host for the page brief's client link).

### Criterion 2 — every assembled page records its brief; schema-valid; fieldless evidence resolves to the page brief

- Same flow test asserts `generation.brief` in evidence and manifest row; assemble's own `validateEvidenceSchema`/`validateManifestSchema`/`validateManifestPageSchema`/`validateManifest` calls run before every write, so `ASSEMBLY_OK` is the schema-acceptance observation (a rejected field exits `*_SCHEMA_INVALID` and the test's exit-0 assertion fails).
- Test: `a page-brief assembly records the page brief; fieldless evidence resolves to it` — page-brief assemble stamps `briefs/<slug>.json`; deleting the field makes `assemblyBriefPath` return the page brief. Red at planning: `generation.brief` undefined (same kept log).
- Command: same as criterion 1 — seconds. Rerun trigger: schema or resolver changes.

### Design-condition proof — finalize's printed assemble command resolves the recorded brief

- Test: `finalize-network.test.ts` "the EVIDENCE_UNSTAMPED assemble command resolves the recorded brief" — evidence stamped with `generation.brief: 'briefs/repairs/page-01.json'` and a stale body hash; the halt prints the repairs-brief command and feeding the printed args to `assembleMain` succeeds. Red at planning: `check criterion-test-finalize: 1 issues/.../implementation/check-criterion-test-finalize-1795560059280-4093499.log` — printed line names `briefs/page-01.json`, not `briefs/repairs/page-01.json`.
- Command: `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` — seconds. Rerun trigger: finalize-network or assembly-brief changes.

## Notes for implement

- Sibling leaves `copy-review-record` and `verify-reviews-repairs` also touch `lanes/satellite.md` and `body-binding.ts`; keep edits to the lines this plan names.
- `node_modules` was installed in this worktree (`bun install --frozen-lockfile`) for `js-yaml`; it is git-ignored.
- `verify-network.ts`'s swap-row mutation copies `body_sha256`/judgments into an existing manifest row and leaves `brief` untouched — no change needed.
- No `Missing:` credentials (`akrogon status` shows `env_names: []`); all proofs are deterministic local tests.

## Implementation notes

- 2026-11-24 — For criterion 1, run the real satellite `check-review-edit.ts record` and `check` around the existing post-swap review edit, as required by `design.md:59`.

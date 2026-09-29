# Live run AC13: C3 lane on the fixture network

Date: 2026-09-27. Lane root (tmp): `/tmp/cb-live-run` (a copy of
`.claude/workspaces/seo/satellite-network/test/fixture-network/`).
The checked-in tree is byte-clean afterward (`git status` shows no
modification under `.claude/workspaces/`).

## Scope

The fixture network ships plan outputs but no plan inputs, so the run stages
tmp-only inputs (listed below) and trims the tmp config to `site-3`
(info_or_blog, 17 pages, no review kinds). All 17 pages were written fresh:
existing `pages/`, manifests, and refusals for site-3 were deleted in the tmp
copy before prep. Staged files (tmp only, never added to the repo):

- `seo/satellite-network/fixture-network-2026-q1/site-3/01-persona/persona.json`
- `.../site-3/03-ia/sitemap.json` (derived from the deleted pages' frontmatter)
- `.../site-3/04-content/link-plan.json` (footer client links)
- `.../site-3/04-content/dilutors.json` (one dilutor per page)
- `.../00-network/pools/*` (clean pools for albuquerque-nm)
- `.../00-network/providers.json` (inactive dossier)
- `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/ledger.json` (no cycles)
- `.claude/skills/_shared/constants/batch-slot-pool.json` (`{size: 5}`)

Env for every lane command: `CLAUDE_PROJECT_DIR=$LIVE
TAMDOMA_TEST_SPEC_ROOT=$LIVE/.spec`, cwd `$LIVE`, scripts from the worktree.

## Commands and results

Prep (1 command):

```bash
bun $WT/.claude/skills/write-satellite-content/scripts/prepare-briefs.ts fixture-network-2026-q1
# .../content-handoffs/round-1/content-fixture-network-2026-q1-r1-b1.json 8
# .../content-handoffs/round-1/content-fixture-network-2026-q1-r1-b2.json 8
# .../content-handoffs/round-1/content-fixture-network-2026-q1-r1-b3.json 1
```

17 briefs, `_content-manifest.yaml` (17 units), `_batch-assignments.yaml`
(3 single-site batches), 3 handoffs.

Worker (17 bodies plus evidence drafts, then assembly per page):

- Bodies: `seo/.../site-3/04-content/bodies/<slug>.body.md`, real session
  prose, one `[[DILUTOR_PLACEHOLDER_1]]` marker each.
- Evidence drafts: `.../evidence/<slug>.json` via the batch SKILL hashing
  command (footer plus dilutor judgments, `anchor_judgments_body_sha256`).
- Assembly first pass: 16 `ASSEMBLY_OK`, 1 finding
  (`paragraphs home paragraph-1 unknown_proper_noun: Rio Grande Pipe Notes`).
  Fixed the paragraph in-session, regenerated the draft, reran: `ASSEMBLY_OK`.
- Worker self-error: regenerating all drafts after the home fix clobbered the
  16 finals assembly had written; finalize then failed
  `FINALIZE_MANIFEST_SCHEMA_INVALID` (missing `generation`). Reran assembly
  for the 16 pages; all `ASSEMBLY_OK`. No code defect.

Finalize (1 command):

```bash
bun $WT/.claude/skills/write-satellite-content/scripts/finalize-network.ts fixture-network-2026-q1
# 17 complete
```

`weave-manifest.json` (17 pages, 2 links each), `refusals.json` (`[]`),
`refusals-explained.md`.

Seeded fault: appended `Let us delve into every hidden gem the tank may
hold.` to the finalized `pages/rainwater-harvesting.md` (banned tokens
`delve`, `delve into`, `hidden gem`, plus stale body and judgment hashes).

Verify (1 command, gate handoff `gate-live-1`, run dir `verify-run-live-1`):

```bash
bun $WT/.claude/skills/write-satellite-content/scripts/verify-network.ts fixture-network-2026-q1 gate-handoff-live-1.json
# WRITTEN /tmp/cb-live-run/verify-run-live-1/repairs.json 1
```

`repairs.json` holds exactly one entry: `site-3/rainwater-harvesting`, kind
`paragraphs`, group `site-3`, 5 items (2 stale-hash findings, 3 banned-token
findings). No other page named.

Repair round through batch-lane (1 command):

```bash
bun $WT/.claude/skills/_shared/scripts/batch-lane.ts repair verify-run-live-1/repairs.json \
  .spec/.../content-handoffs/round-2 content 2 .../round-1/objective.md \
  .spec/writing/logs/write-satellite-batch content-writing write-satellite-batch \
  gate-handoff-live-1.json
# .../round-2/content-r2-b1.json 1
```

One-unit repair handoff (`repair.kind: paragraphs`, 5 items, `spec_path` at
verify's repair brief). Worker repair: re-judged anchors via the SKILL hashing
command against the fixed body, wrote the draft, ran assembly with the repair
brief: `ASSEMBLY_OK rainwater-harvesting 322d3537...` (hash matches the
pre-fault value, as expected).

Finalize plus verify rerun (gate handoff `gate-live-2`):

```bash
# finalize: 17 complete
# verify: WRITTEN /tmp/cb-live-run/verify-run-live-2/repairs.json 0
```

Rerun `repairs`: `[]`.

## Artifact paths (all under /tmp/cb-live-run)

- Briefs: `seo/satellite-network/fixture-network-2026-q1/site-3/04-content/briefs/` (17)
- Bodies: `.../bodies/` (17); evidence: `.../evidence/` (17); pages: `.../pages/` (17)
- Manifest/assignments: `seo/satellite-network/fixture-network-2026-q1/_content-manifest.yaml`,
  `_batch-assignments.yaml`
- Handoffs: `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/content-handoffs/round-1/`
  (3), `round-2/` (1 repair)
- Gate handoffs/logs: `gate-handoff-live-1.json`, `gate-log-live-1.md`,
  `gate-handoff-live-2.json`, `gate-log-live-2.md`
- Verify runs: `verify-run-live-1/` (repairs: 1 entry), `verify-run-live-2/` (repairs: [])
- Evidence helper: `gen-evidence.ts` (loops the SKILL hashing command)

## Verdict

AC13 holds: one prep, worker, finalize, and verify run through the C3 lane
with real session prose; one seeded fault isolated to one page in `repairs.json`;
one-page repair; passing rerun.

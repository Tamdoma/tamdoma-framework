# Brief-5: photo gate route and placement instructions (U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u5`

## 1. Goal

Implement plan D1 (gate behavior), D2 (drop folders, operator message, done/skip), D3 (renderer resolution gate), and the gate half of D4/D5 (bundle prepare invocation, `photos.json` write with content hashes) plus the placement agent instructions.

## 2. Numbered acceptance criteria

1. The gate creates `06-images/pages/<slug>/` for every affected site's sitemap slug except `thank_you`, `not_found`, and `/404`; read-only peer sites get no folders. It writes `<networkRoot>/photo-request.md` listing every folder plus the layouts-look-better-and-more-varied warning, and prints the same message. Verified by a test on a fixture network with two affected sites and one peer.
2. A site whose resolved renderer lacks photo support halts `PHOTO_RENDERER_UNSUPPORTED` naming the site and the required upgrade version, before any folder is created. The gate never writes a renderer pin. Verified by a test with a `1.0.0` build record asserting the halt and asserting pins unchanged.
3. A canned `skip` reply (and a `done` reply with empty folders) writes per-site `photos.json` with empty entries and exits ok. Verified by a test.
4. Canned placements are validated (ajv schema plus U1 entry/target validation) and written to per-site `photos.json` with `_content_hashes`; an unresolved target, missing file, or bad entry halts naming site, page, and file. Verified by valid plus three invalid tests.
5. The gate invokes the frozen bundle `prepare` mode per affected site before placement input is consumed, so tokens, assignment, and `06-images/preview/` exist for the placement agent. Verified by asserting those files in the gate test.
6. `dev-render-satellite/SKILL.md` carries the `photo-gate` route row, `photo-gate.md` holds gate plus placement agent instructions (inspect photo with page content and preview, collect used placements from read-only peers then config-order earlier sites, vary placements, alt-from-purpose, unusable-with-reason), and `kit/quickref.md` has gate entries. Verified by inspection plus contracts check.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (renderer resolution rule and `RENDERER_VERSION` to reuse, not duplicate)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`photos.json` parse, `_content_hashes` comparison, absent-file behavior to match)
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts` (`prepare` request shape to invoke)
- `.claude/skills/dev-render-satellite/scripts/photo-targets.ts`, `photo-image.ts`, `schemas/photos.schema.json` (U1 validators and target syntax)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (ledger/config/affectedSites loading pattern to copy)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (new): handoff-driven gate CLI. Inputs: `network_id`, `reply` (`done`|`skip`), `placements` (canned array, `done` only), optional `site_ids`. Reads ledger/config, resolves affected sites, resolves each site's renderer (recorded build version when present else `RENDERER_VERSION`; photo support means version `>= 1.1.0` by numeric tuple compare), creates folders, writes `photo-request.md`, runs bundle prepare per site, validates and writes `photos.json`.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (new): gate plus placement agent instructions.
- `.claude/skills/dev-render-satellite/SKILL.md` (edit): `photo-gate` route only.
- `.claude/skills/dev-render-satellite/kit/quickref.md` (edit): gate entries only.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` (new): criteria 1-5.

Landed prerequisites: U1 (validators, schema, target syntax `hero` | section id | `<block>:before|after`), U2 (bundle prepare, site-dist `photos.json` handling, `_content_hashes` + `PHOTO_PLACEMENT_STALE`), U3 (`svg_only`), U7 (blueprint phase row). Match U2's `_content_hashes` form exactly by reading the landed `site-dist.ts`; match U2's absent-vs-empty `photos.json` behavior. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `site-dist.ts`, `render-bundle-entry.ts`, `render-sites.ts`, photo modules, or the schema. Those units own them; if an interface is insufficient return a mismatch with evidence. Exception: a revised brief from B.
- Do not duplicate the renderer-resolution rule. Import and reuse the `render-sites.ts` rule so gate and build can never disagree. Exception: none.
- Do not invent placement judgment in the script. The script is deterministic inputs-to-validated-`photos.json`; judgment lives in the subroutine doc. Exception: none.
- Do not create folders for peers or ineligible kinds. Criterion 1 exclusion is exact. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: sibling units own the wired modules, one resolution rule prevents gate/build skew, scripts stay deterministic, folder scope is locked, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Read landed `site-dist.ts` photo handling and `prepare` mode; write failing gate tests for criteria 1-2, then folder creation plus the `PHOTO_RENDERER_UNSUPPORTED` halt. Red then green.
2. Write failing tests for criteria 3-4, then reply handling plus placement validation and `photos.json` writing with `_content_hashes`. Red then green.
3. Wire bundle prepare invocation with criterion 5 assertions. Red then green.
4. Write `photo-gate.md`, the SKILL route row, and quickref entries (criterion 6); grep the SKILL for related claims.
5. Run section 7 commands.

Advisory size: about 5 files, under 26 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green turns: `bun test ./<test-path>` for the new gate test.

## 8. Done-when, evidence and report

Done when criteria 1-6 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

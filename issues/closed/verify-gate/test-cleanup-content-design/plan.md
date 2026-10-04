# Plan: test-cleanup-content-design

Synthesis for the content, design and audit group. `debate: no`, so this plan derives directly from brief.md, design.md and the live worktree.

## Decisions

- **D1 — Owned folders.** Every `.claude/skills/<skill>/**` folder not named by another test-cleanup leaf, excluding `_shared`. Concretely: all `admin-*` except `admin-emdash-fleet` and `admin-satellite-*`; all `arch-*` except `arch-discover-providers` and `arch-define-entity`; `cast-draft-changelog`; all `design-*` except `design-bootstrap-image-slots`; all `meta-*`; `_principles`, `_template`, `_fixtures`; all `test-*` except `test-audit-satellite-network` and `test-rendered-satellite-batch`; all `write-*` except `write-network-link-plan` and `write-satellite-content`; `dev-render-satellite` is NOT ours (name contains `satellite` → satellite leaf). Plus every `.claude/workspaces/**` path outside `seo/satellite-network` (owned test files found: `.claude/workspaces/seo/data-led-pr-campaign/tests/*.test.mjs` — 3 files, not wired into any script).
- **D2 — Step ownership.** A `framework:verify:core` chain step is ours when every repo path its command names sits in D1 folders. Steps naming paths in several groups or no path belong to test-cleanup-shared, even when they exercise our files: `skills:typecheck`, `test:redirect-continuity` (names dev-build-redirects + test-audit-technical-seo + test-verify), `test:ahrefs-client` (names `_shared` + test-audit-journey-strategy). We do not edit those steps; we keep our files green under them.
- **D3 — Owned area scripts (criterion 1 set).** `test:content-quality`, `test:report-coverage`, `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, `test:composition-rules`, `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:consent-jurisdiction`, `test:section-traceability`, `test:audit-design-impeccable`, `test:variant-review`, `test:factory-update`, `test:schema-version-bumps`, `test:mockup-refine`, `test:variant-plan`, `test:token-contrast`, `test:satellite-tokens`, `test:cast-draft-changelog`, `test:proper-noun-consistency`, plus owned `bun test` file sets a unit keeps or adds, and the 3 `data-led-pr-campaign` `.test.mjs` files (run directly; wiring them in is a package.json proposal).
- **D4 — Verdict contract.** One row per assertion or scenario, not per file: `id`, `file`, `verdict` ∈ keep | merge-or-replace | advisory | delete | open, `guarantee` (required-behavior | security | spend | data | none), `evidence` (one line), `survivor` (named proof for merge/replace, blank otherwise), `seeded-break` (I4 record or `n/a`), `notes`. Rows with missing evidence take `open` and keep running unchanged. Slow, old, red or snapshot are never reasons.
- **D5 — Replacement ordering.** For merge-or-replace, the surviving or replacement proof lands and passes in the same unit commit before the old check is removed. Fixture inputs may derive from the source of truth; expected answers never come from the code under test.
- **D6 — Exact-output checks.** Keep blocking only with a named contract or consumer (named in the row's `survivor`/`evidence`); otherwise rewrite to assert parsed meaning or mark advisory. A re-record names the requirement that changed.
- **D7 — Runner aggregation.** Any owned runner that stops at its own first failure is converted to collect-all-failures then exit non-zero (same contract the live `run-fixtures.ts` files already use: collect case results, print each FAIL, exit 1 if any). Each converted runner gets a test proving two seeded failing cases are both named with a non-zero exit (criterion 3). Unchanged runners need no such test.
- **D8 — package.json partition.** The `framework:verify:core` chain line and `framework:verify`/`framework:verify:fast` lines are written by the wiring unit only. A folder unit edits only its own named `test:*` script lines. Every other package.json change (removals, renames, chain membership, new scripts) is emitted as an I3 proposal. The verdict "advisory" for a script the operator consumes means keep the script but the wiring unit may move it out of the chain only if the brief's advisory definition applies — default: keep wired unless verdict says delete/merge.
- **D9 — Held item.** The SKILL.md line budget in `scan-skill-shape.ts:410-419` stays running unchanged; its leaf is shared's call, not ours.
- **D10 — Zero-test folders.** Owned skill folders with no tracked test files (e.g. `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-audit-deliverable`, `meta-*`, `_template`, `_principles`, `write-*` others) are recorded as one `no-test-files` line each in the unit's verdict file, not skipped silently.
- **D11 — Artifact placement.** Workers write verdict files and proposals to `<leaf>/implementation/` by absolute path (leaf folder is outside worker worktrees). Scratch goes under `.temp/` in the worker's own worktree, never committed. Nothing under `issues/` is committed.
- **D12 — Baseline first.** Each unit's first act is running its owned scripts and `bun test` sets at worktree base; a failure recorded with output goes to the verdict file as evidence, and the unit proceeds judging rather than assuming green.
- **D13 — No credentials.** `akrogon status` shows no `Missing:` lines; design confirms no auth, secrets or outside calls. `test:ahrefs-client`/`test:ahrefs-env-runner` belong to shared/backlink leaf steps; our units do not invoke live ahrefs.
- **D14 — Reports.** `<leaf>/implementation/verdicts-<unit>.md` holds the verdict table, old→new proof mapping and seeded-break evidence per unit; A folds them into `implementation/report.md`.

## Read-first paths

- `docs/reference-index.md` — area map
- `.claude/skills/AREA.md` — fixture layout convention: `test/run-fixtures.ts` or `scripts/verify-*-fixtures.ts` wired into `framework:verify:core`
- `brief.md`, `design.md` in the leaf folder — the five verdicts, exact-output rule, runner rule, exclusions
- `learnings/LESSONS.md` — applied lines: fail-fast sorted entries mask later failures (2026-09-28); `bun test` path needs `./` prefix (2026-09-13); missing guard evidence must fail (2026-09-29); leaf artifacts to authoritative checkout, never committed under `issues/` (2026-09-13); `as unknown` fixture casts (2026-09-18)
- `package.json` `scripts` — chain membership and script targets
- Owned runner files: `.claude/skills/*/test/run-fixtures.ts`, `.claude/skills/*/scripts/verify-*`

## Interfaces

- **I1 Verdict row** — markdown table row per D4, file `implementation/verdicts-<unit>.md`.
- **I2 Runner contract** — collect every case result, print one `FAIL <case> <reason>` per failure, `process.exit(failures ? 1 : 0)`; never throw on first failure.
- **I3 package.json proposal** — appended to `implementation/pkg-proposals-<unit>.md`: `add | remove | edit <script-name>` plus exact new line or chain segment.
- **I4 Seeded-break record** — `check: <name>` | `guard: <behavior>` | `break: <mutation applied>` | `red-cmd`/`red-output` | `green-cmd`/`green-output`. Stored in the unit verdict file; tests performing the break live in the unit's owned folder.

## Checklist (waves)

- [ ] **W1-U1 mockup** — owns `.claude/skills/design-create-mockup/**`; script lines `test:mockup-refine`, `test:variant-plan`; scratch `.temp/test-cleanup-mockup`. No shared resource. Requires: none.
- [ ] **W1-U2 satellite-content** — owns `.claude/skills/write-satellite-content/**` and `.claude/workspaces/seo/data-led-pr-campaign/**`; script line `test:content-prep-live-plan` (chain segment removal proposed, not applied — the step is shared-owned); scratch `.temp/test-cleanup-wsc`. No shared resource. Requires: none.
- [ ] **W1-U3 analytics+wireframe** — owns `.claude/skills/arch-create-analytics-config/**`, `.claude/skills/arch-create-wireframe/**`, `.claude/skills/cast-draft-changelog/**`; script lines `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:consent-jurisdiction`, `test:section-traceability`, `test:cast-draft-changelog`; scratch `.temp/test-cleanup-arch`. No shared resource. Requires: none.
- [ ] **W2-U4 content-quality+verify** — owns `.claude/skills/test-content-quality/**`, `.claude/skills/test-verify/**`; script lines `test:content-quality`, `test:report-coverage`, `test:proper-noun-consistency`; scratch `.temp/test-cleanup-tcq`. Requires: none.
- [ ] **W2-U5 design-cluster** — owns `.claude/skills/design-create-components/**`, `design-create-compositions/**`, `design-create-design-system/**`, `design-shape-extraction-batch/**`, `design-variant-batch/**`, `design-compose-batch/**`; script lines `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, `test:composition-rules`, `test:token-contrast`, `test:satellite-tokens`; scratch `.temp/test-cleanup-design`. Requires: none.
- [ ] **W2-U6 audit-cluster** — owns `.claude/skills/test-audit-design-impeccable/**`, `test-audit-journey-strategy/**`, `test-audit-backlink-portfolio/**`, `test-audit-deliverable/**`, `test-audit-technical-seo/**`, `test-check-batch/**`, `test-meta-tag-batch/**`, `test-schema-batch/**`, `test-verify` excluded (U4); script lines `test:audit-design-impeccable`, `test:variant-review`; scratch `.temp/test-cleanup-audit`. Shared resource note: `test:ahrefs-client` files live in journey-strategy — judged, but the script line is shared-owned; verdict only, no edit. Requires: none.
- [ ] **W3-U7 factory-update** — owns `.claude/skills/admin-factory-update/**` plus all zero-test owned `admin-*`, `meta-*`, `_template`, `_principles`, `_fixtures`, `write-*` (other than satellite folders/U2) folders recorded per D10; script lines `test:factory-update`, `test:schema-version-bumps`; scratch `.temp/test-cleanup-admin`. Requires: none.
- [ ] **W3-U8 wiring** — owns `package.json` chain lines (`framework:verify:core`, plus the leaf's own script edits that units proposed); applies every I3 proposal from landed units, keeps D3 scripts wired. Requires: W1, W2 and W3-U7 landed.
- [ ] Docs checklist: `.claude/skills/AREA.md` (one line — update only if a wired command or Key file named there is removed); per-skill `kit/`/SKILL.md docs only where a verdict changes a documented command (units name each in their verdict file); otherwise no doc affected. `learnings/` — only if a unit finds a reusable mechanism.

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Every owned area script exits 0 | For each D3 name: `bun run <name>`; plus `bun test ./<each kept .test.* file>` and `bun test .claude/workspaces/seo/data-led-pr-campaign/tests/` for unscripted files | A judged or migrated check is broken | minutes | Any unit commit touching an owned folder or package.json |
| 2. Seeded-break proof per removed/replaced/advisory check | Re-run each I4 `red-cmd` (must fail) and `green-cmd` (must pass); spot-check every verdict file has `seeded-break` filled for non-keep/open rows | A replacement that guards nothing, or a removal whose survivor does not catch the break | minutes | Any verdict row or replacement test change |
| 3. Converted runners report every failure | Run each criterion-3 test added under W-units (`bun test ./<runner-two-failures test>`): names both failures, exits non-zero | A runner still stopping at first failure | seconds | Any `run-fixtures`/`verify-*` edit |
| 4. `bun run contracts:verify && bun run hooks:parity` | Same command, in the leaf worktree | Contract or hook-parity drift from renamed/removed checks | seconds | Final, after every wave and after wiring |

Restart boundaries: none — no live or hours-size proof; the largest single run is `test:content-quality`/`test:audit-design-impeccable` at minutes scale, rerun whole.

## Implementation notes

- 2026-10-03: `test:ahrefs-env-runner` names only `.claude/skills/test-audit-backlink-portfolio/` paths, so it is an owned script under D2/D3 (missed in the D3 enumeration); assigned to W2-U6.

## Notes for review

- `test:content-prep-live-plan`, `test:ahrefs-client`, `test:redirect-continuity`, `skills:typecheck` exercise files in D1 folders but are shared-owned steps (D2); folder units judge the files, wiring unit does not touch those chain segments.
- `design-create-design-system` is ours even though `generate-satellite-tokens.ts` says "satellite": folder rule governs, not token names.
- `admin-factory-update` is ours by the not-named-elsewhere rule; it is framework-admin, but the group rule leaves it here.
- `verify-satellite-tokens.mjs` sits in `design-create-design-system/scripts/` unwired; W2-U5 judges it.
- Known limitation carried from design: SKILL.md line-budget ownership unresolved (D9), recorded not decided.

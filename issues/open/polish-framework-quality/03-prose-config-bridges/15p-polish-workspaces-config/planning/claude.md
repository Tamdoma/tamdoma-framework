# Position

Independent planning position for `polish-workspaces-config`, written from `planning/plan.md` plus a live scan of the named surfaces. The peer consultant file was not read.

Measured inventory: `.claude/workspaces/` is 75 files across 7 packages — 29 markdown files (7,966 lines, dominated by the three blueprints: national-brand 1,430, local-business 1,351, ecommerce 1,345), workspace code (`satellite-network`'s `orchestrator-wrapper.ts` 130, `pbn-ledger.ts` 130, `origin.ts` 4; `data-led-pr-campaign`'s six `.mjs` scripts at 2,912 lines plus three tests), and 14 workspace JSON schemas (`pbn-network-config` 1,818 lines, `ledger` 624, plus page-inventory/site-domains/voice-seed/pitch/data-led families). `.claude/schemas/` is 14 YAML files (1,463 lines; `state-workspace` 269, `skill` 255). `.claude/shared/` is 34 files / 8,230 lines — four section-catalogs of 1,961 lines each (7,844 lines of deliverable-shaping JSON), logo-templates (17 `.mjs` + version.json), background-patterns (9 `.mjs` + version.json). Strays: `agents/` (template only), `browser-packs/` (one candidate pack), `extensions/` (one test fixture), `guides/` (2), `scripts/preview-server.ts` 61 plus `test-preview-server.ts` 96. Root: `CLAUDE.md` 31 (lean), `README.md` 8, `.claude/README.md` 48, package.json scripts block, three tsconfigs.

The machine-coupling map, confirmed live — denser than the brief suggests:

- `pbn-network-config.schema.json` is consumed by path literal in at least four skill files plus the blueprints' PCC-SAT contracts; `ledger.schema.json` is ES-imported by `dev-cf-pages-deploy`'s `ledger.ts:2`, its test, and a workflow test (`:163`); `page-inventory`/`site-domains` schemas are path-literal in `write-pbn-drip-cadence`'s `validate-schemas.ts:15`; `voice-seed` in `write-pbn-content`'s quickref (`:35`); `phase-input-map.json` is runtime-read by `orchestrator-wrapper.ts:53`. Consequence: **file paths under `workspaces/` are rename-frozen** — `git mv` (Decision 8) is effectively unavailable for these files even within-leaf, and the plan must say so explicitly since three other leaves import from here (flagged for synthesis propagation to leaves 06/10/11's couplings).
- Blueprint frontmatter `phases` arrays are machine-walked by `blueprint.schema.yaml`, hooks, and a workflow test asserting **18 expectedPhases** — the leaf-04 tripwire in reverse: that test's constant and these frontmatter arrays must move together or not at all (they move not at all).
- Package script names are frozen facts: `framework:verify` cited 10+ places, `hooks:selftest` in `reference-index.md:431`, `hooks:typecheck`/`hooks:verify` in root `CLAUDE.md:28`.
- `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` appears ×5 as const+default in `pbn-network-config.schema.json:765–820` and is tested by `test-pbn-approve-trust-boundary.ts:29`.

On the brief's Decision-Framing question (the `hooks:selftest` chain): confirmed at 68 `&&`-joined entries, ~6,000 characters on one line (`package.json:8`), with `framework:verify` at 33 entries (`:54`). I concur with the default — leave as-is, log as deferred finding with the runner-script proposal sketched (a `scripts/run-selftests.ts` reading a manifest would be the natural shape) for separate operator approval. One argument the plan should carry: the chain is not just ugly, it is *order-bearing and failure-semantics-bearing* (`&&` short-circuits), so a runner would need to reproduce fail-fast ordering exactly — strengthening the case for not touching it here.

The schema-description question (settled by the Phase-03 ruling as the sanctioned polish surface) has one technical precondition my scan sharpens: description coverage is near-zero today (`pbn-network-config` 5 of 156 possible descriptions; `ledger` 0 of 84; the rest 0). *Adding* description keys changes schema file bytes and — for `ledger.schema.json`, which is imported as a module — potentially changes anything that hashes or snapshots the schema object. JSON Schema `description` is annotation-only for validation semantics, but the plan must verify no consumer hashes/serializes schema objects (check the canonical-hash tests and the workflow test at `:163`) before enrichment begins; if anything hashes, descriptions go only into schemas nothing hashes, and the rest are deferred. Also: enrichment at this scale (150+ new strings for pbn-network-config alone) is substantial new authoring — the plan should scope it to *high-traffic fields* (those surfaced in validation errors agents actually see) rather than blanket coverage, or the leaf balloons.

Prose findings:

- The three blueprints share a near-verbatim `## Architecture` block (12-line ASCII + sentence) and `## Verification Strategy` (~100 words) (`national-brand:453`, `local-business:442`, `ecommerce:450`). Dedup direction is tempting but blueprints are likely stamped/read standalone (each is a complete playbook); reference-instead-of-restatement would make each blueprint incomplete on its own. Verify readership (are blueprints ever read in a context where a cross-reference resolves?); default: normalize the three blocks byte-identical, keep all three, record the rejected dedup.
- `browser-override.schema.yaml:3` says "issue" where it means "schema" — one-word fact fix, flagged inline (Decision 16's obviously-safe class).
- `test-preview-server.ts` is wired nowhere (no package script, no hook, no doc reference found) — a zero-reference deletion candidate; per the standard's evidence bar, record the zero-reference evidence and propose deletion at plan approval rather than deleting unilaterally (`.claude/scripts/test-preview-server.ts`). Its sibling `preview-server.ts` IS referenced (`interaction-checkpoints.md:240`, `browser-default.md:50`) — keep, polish.
- Root `CLAUDE.md` is already lean (31 lines); polish is near-nil by design — state that in the plan to preempt makework.

Code findings: the three data-led `.mjs` drafts (`press-release-draft` 487, `journalist-pitch-draft` 593, `research-article-draft` 663) share an identical import block, YAML/frontmatter parsing, and `usage()` with no shared module — a clean **in-leaf, in-package** dedup (all copies and all importers live inside `data-led-pr-campaign/`), the leaf's best Decision-4 case; the package's three tests are the instrument. `orchestrator-wrapper.ts:52` re-reads `phase-input-map.json` on every call — a free, warm-path win (hoist to lazy module cache) that is behavior-identical for single-process runs; verify no test depends on re-read semantics. `pbn-ledger.ts:53` writes live state under `.spec/` — noted as a live-state surface: polish format only, never touch write semantics (Decision 19 adjacency).

The tsconfig finding needs escalation as a doc/code tension, not an edit: hooks and skills tsconfigs set `strict: true` but omit `noUncheckedIndexedAccess` and `verbatimModuleSyntax`, both of which `quality-standards.md` Part I mandates; `tsconfig.tests.json` explicitly sets `strict: false, noImplicitAny: false` (`:4`). Turning any of these on is a behavior/gate change (new compile errors across the tree — exactly the cross-cutting churn this series excludes) → record as the series' clearest standard-vs-config tension, route to operator, default no change (`tsconfig.tests.json:4`).

# Recommended Direction

1. Workstream A builds the frozen map with the two entries unique to this leaf: the **path-freeze list** (every workspaces file imported/path-literal'd from outside, with its consumers) and the **hash-sensitivity verdict** for each schema slated for description enrichment. Baseline the full gate suite (schemas and blueprints ride `hooks:selftest`).
2. Workstream B order: stray docs and guides (small) → blueprint narratives (Part II teaching-adjacent register; phase tables and skill refs untouched; the ×3 shared blocks normalized, dedup rejected with reasoning) → schema descriptions (high-traffic fields only, post hash-verdict, meaning-preserving per the Phase-03 ruling) → root files last, minimal (`CLAUDE.md` near-nil, README clarity, package.json untouched except the deferred-finding entry).
3. Workstream C: the data-led `.mjs` dedup into a package-local shared module with the three tests green; `orchestrator-wrapper` read-caching with test verification; `pbn-ledger`/`origin` format-only; exported shapes byte-frozen.
4. Escalations: tsconfig strictness tension (operator; default no change); selftest-chain runner proposal (deferred finding with sketch); `test-preview-server.ts` deletion (zero-reference evidence at plan approval).
5. `.claude/shared/` gets the lightest touch in the series: section-catalog JSON is deliverable-shaping data (frozen by Non-Goals), so only the folder-level READMEs/version notes are polishable — and the section-catalogs' *missing* version.json (logo-templates and background-patterns have one; section-catalogs don't) is recorded as a consistency finding, not fixed (adding one could affect any consumer that enumerates the folder).

# Risks

- The rename-freeze is the leaf's biggest divergence from sibling leaves: Decision 8's `git mv` allowance is a trap here — workspaces paths are load-bearing across three other leaves. The path-freeze list neutralizes it only if it is complete; build it by grepping consumers, not by memory.
- Schema-description enrichment is the one place this leaf *adds* many bytes to machine-read files; the hash-sensitivity verdict must precede any enrichment, and `ledger.schema.json` (module-imported, workflow-tested) is guilty-until-proven-innocent.
- Blueprint narratives wrap frozen phase tables; a Part II restructure that moves a phase table's position or heading could break the machine walk even with values intact — verify what the walker keys on (heading? frontmatter only?) before restructuring narrative sections.
- The expectedPhases=18 workflow test means even *adding* an illustrative phase example to a blueprint narrative could break the walk if the walker scans body content; same verification gates it.
- `pbn-ledger.ts` writes live operator state; any polish there gets the narrowest possible diff and a re-run of the satellite workflow test.

# Simpler Alternative

Docs-and-descriptions only: blueprint narratives, stray docs, schema descriptions; no code, no root files. Cheap, but it skips the data-led triplication (the leaf's clearest debt), the wrapper's re-read fix, and the escalations the operator needs surfaced (tsconfig, selftest chain), and fails Decision 20. Rejected; Workstream C is small and well-instrumented.

# Checklist

- [ ] Workstream A: surface inventory; frozen maps (schema structures, blueprint phase tables, package script names, tsconfig values) plus the path-freeze list with consumers and per-schema hash-sensitivity verdicts; full gate suite baselined.
- [ ] Workstream B: stray docs → blueprints (phase tables untouched; shared blocks normalized; walker-keying verified before restructure) → schema descriptions (high-traffic, hash-cleared only) → root files minimal; `browser-override` one-word fix flagged; parity notes per file.
- [ ] Workstream C: data-led shared-module dedup with three tests green; orchestrator-wrapper caching with test verification; ledger/origin format-only with satellite test re-run; exported shapes byte-frozen.
- [ ] Workstream D: full gates green; schema-consuming tests unchanged; frozen-map grep-diffs empty (incl. path-freeze and script names); escalations filed (tsconfig, selftest runner, test-preview-server deletion); deferred findings recorded (section-catalog version.json gap, live-state surface note); index rows updated only where purposes changed.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of workspaces/schemas/shared/strays/root files (2026-07-01); rebuttal pending Codex's independent position.

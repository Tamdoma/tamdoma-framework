# Plan: prose-asserts

Direct synthesis. `debate: "no"` in `state.yaml`; no positions or rebuttals. Source is `brief.md` plus locked `design.md`. Design wins on conflict; two divergences found, recorded under "Scope notes".

Classification was performed at plan time (design left hooks-side unclassified) and committed as artifacts:

- `implementation/prose-inventory-outside-hooks.md` — 41 files outside `.claude/hooks/tests/` with committed-md assertions; per-site line/class/consumer.
- `implementation/prose-inventory-hooks-tests.md` — 259 hooks tests scanned; 48 read committed markdown; 14 have P-class asserts.

## Read-first

- `implementation/prose-inventory-outside-hooks.md`, `implementation/prose-inventory-hooks-tests.md` — the per-site delete/keep lists with consumers (plan-time classification).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding. Lessons applied: `bun test` needs `./` prefix (2026-09-13); worktree needs `bun install` before lanes (2026-10-05); leaf artifacts live in the registered checkout, not the worktree (2026-09-13).
- `.claude/hooks/tests/verify-aliases.test.ts` — the lane-closure guard that proves DC3.
- `.claude/hooks/scripts/scan-skill-shape.ts` `checkCrossSkillLane` (:745-760) — largest wording pin; its own test `.claude/hooks/tests/scan-skill-shape.test.ts`.

## Decisions

- D1: Classification rule, verbatim from the brief. P (delete): asserts English wording in committed markdown. Keep: F (frontmatter fields), H (headings/table shapes code parses), L (literal tokens runtime code reads: commands, paths, ids, sentinels, enum values, halt codes). Deletion granularity is the single assertion (`expect`/`assert`/`fail` site), never a whole file unless every test in it dies.
- D2: If a deleted sentence contains an embedded kept token (path, output filename, enum), re-assert only that token at the minimal expression. Do not re-assert the sentence.
- D3: Absence-of-phrase asserts on committed docs (forbidden words, stale fragments, "must not contain HALT") are P — they pin wording, not runtime behavior. Delete. Distinguished from kept absence asserts of retired runtime tokens (`page-kind-brief-fields.test.ts` RETIRED_LITERALS — those are L tokens code would misread).
- D4: `verify-shape.ts` and `verify-prompts.ts` under `write-satellite-publish-cadence/scripts/` are orphan scripts (no package.json lane, no references). Their P sites (validationChecks phrases :85-86, description 40-80 word count :83-84) are deleted per design; the scripts keep their enumeration/F checks and stay unlaned.
- D5: `spec-contracts.test.ts` :51-54 and :149-151 are reword-tolerance probes — they prove the check is insensitive to wording. Design says "replace each anchor with a parsed one, or delete the case." Implementer replaces the prose-literal anchors with parsed-structure anchors; if no parsed anchor exists for the case, delete it.
- D6: `integrations/tests/lens.test.ts` CSP-table parity test (:95-115): delete the whole test. The README table is not parsed by code; the module (`review-csp-contract.ts`) is the source of truth already covered by the CSP-evaluation tests in the same file. The design's "generate the table" alternative is rejected: leaf adds no generation machinery (standing design: no new machinery).
- D7: `scan-skill-shape.ts` `checkCrossSkillLane` + orphan check deleted (exact-sentence wording pin). `scan-skill-shape.test.ts` loses the cases covering them. The `## Subroutines` catalog surjection and every other check stay.
- D8: `data-led-pr-campaign/tests/{journalist-pitch-scripts,research-article-scripts}.test.mjs` are OUT of scope: their regexes read generated `prompt.txt` output, not committed markdown. Design seeded them in error (design text admits "the script's own hardcoded prompt sentences" — source literals, not markdown). Review note.
- D9: Design's `verify-spec-contracts.ts:142-143` ('60 characters','160 characters') are kept: they are numeric caps the script parses from spec md — literal tokens code reads (L). Design flagged them; brief's keep-rule wins. Review note.
- D10: No package.json edits. Plan-time classification found zero lanes that empty: every touched lane retains F/L/H or non-md asserts. DC3's "lanes left with no assertions are removed" resolves to "none exist". `verify-aliases.test.ts` still runs as the closure guard.
- D11: Kept-by-decision stays untouched: Repairs epilogue hash (`check-gate-run-receipts.ts:73-80`), canned-prompt hashes (`run-fixture.ts:71-72`, `verify-canned-prompts.ts:36`), generated-file equality (`contracts-verify.ts:1158-1186`, `log-facts-contract.test.ts`), `satellite-ledger-instructions.test.ts`.
- D12: DC1 is a manual experiment, not a test. For every committed md file a deleted assertion read: reword one sentence (no frontmatter, heading, table, or literal token touched), run the lane(s) that read it green, record in report, revert. In-worktree edits only; never committed.
- D13: No new test files or test cases. Every done-criterion is proven by an existing lane/command or by report evidence; writing an assertion to prove "no prose assertions" would re-create what the leaf deletes.

## Files per unit (edit list)

### Unit A — integrations and fixtures lanes

- `integrations/tests/seo-spider-subroutines.test.ts` — delete ~25 P pins (inventory file section 1: :94-97, :104-118, :127-131, :149-150, :214, :220-223, :244-246 wording, :255-260 wording, :286-288, :294-296 wording); keep all F/L/H (:49-88, :125-126, :137-147, :168-212 shapes, :228-235, :272-281, :304-320).
- `integrations/tests/lens.test.ts` — delete the README CSP parity test (D6); keep the CSP-evaluation describe.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — delete :3089, :3552 fragment, :3577-3585 rubric pins; keep :3544-3552 F/L pins.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — delete :136-139, :151; keep :143-148, :152-153, :50-56.
- `.claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts` — delete :83-86 (D4).
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — delete :348 and the wording half of :359 (keep the `deploying`/`domain_ready` state tokens if the assert is rewritten to them alone, else delete :359 — both tokens are already pinned by ledger code paths).
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` — delete P pins at :778-799 and :815-825 wording sentences (inventory marks exact spans); keep all F/L/H.
- `.claude/workspaces/seo/satellite-network/test/` — no P sites found; untouched.

### Unit B — test-verify and verify scripts

- `.claude/skills/test-verify/test/spec-contracts.test.ts` — D5 anchor replacement or case deletion at :51-54, :149-151.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — keep L per D9; delete only if an asserted span is prose wrapper without a parsed token (none identified).
- `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js` — delete :25 (`/Files Touched/` heading assert — no code parses it); keep :7-28 rest.
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — delete :229,:233 wording halves; keep table-row/type literals.
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — untouched; inventory shows only H/L sites (HALT codes, row shapes).
- `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` — untouched; inventory shows only H/F/L sites.
- `.claude/hooks/scripts/scan-skill-shape.ts` — delete `checkCrossSkillLane` and its call site (D7).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — delete the cases covering the removed check; keep the rest.

### Unit C — hooks tests

P-assert sites per `implementation/prose-inventory-hooks-tests.md` A1/A2; delete P asserts only:

- `analytics-config-contracts.test.ts` (:118-121 wording)
- `landing-writer-context.test.ts` (TOOL_TOKENS absence + Step-2 prose)
- `website-writer-context.test.ts` (titleFormula/nameForbidden prose pins)
- `extension-selection-flow.test.ts` (refusal/resume prose :55-75)
- `strategy-output-relocation.test.ts` (discovery-doc wording)
- `research-voc-context.test.ts` (INFERRED_RULE sentence :22-24/:73-74)
- `research-route.test.ts` (prose pins; keep routes/H/F)
- `page-assembly-fidelity-carrier.test.ts` (:47,:57,:62,:65 prose; keep HALT codes and frontmatter)
- `orchestrator-wrapper.test.ts` (wrapper doc prose)
- `client-voice-spine.test.ts` (FORBIDDEN_WRITER_TEXT absence pins)
- `workflow-forbidden-phrases.test.ts` (single scan test — file becomes empty, delete file)
- `retirement-signals.test.ts` (~:330 halt-runbook wording)
- `context7-connector.test.ts` (:174-175 'HALT' absence)
- `media-manifest-relocation.test.ts` (single stale-fragment test — file becomes empty, delete file)

Worker re-verifies each site against the inventory before deleting; any site the inventory misclassified is recorded in the report, not silently kept or silently cut.

## Waves

Wave 1 (3 units, disjoint paths, no shared resources, no prerequisites):

| Unit | Owned paths | Shared test resource | Waits on |
|---|---|---|---|
| A | `integrations/tests/`, `.claude/skills/test-audit-satellite-network/test/`, `.claude/skills/write-satellite-content/test/`, `.claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts`, `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` | none | — |
| B | `.claude/skills/test-verify/`, `.claude/skills/design-bootstrap-image-slots/test/`, `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`, `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/scan-skill-shape.test.ts` | none | — |
| C | `.claude/hooks/tests/` (all files except `scan-skill-shape.test.ts`) | none | — |

DC1 experiments run inside each unit's worktree on markdown its deleted asserts read; reverted before commit. DC2 kept-assertion record is each unit's section of `implementation/prose-classification.md` (leaf-folder artifact, not committed code).

## Done-criterion proofs

| Criterion | Proof | Command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| DC1 wording-only edit passes | Report evidence: per-md-file reword + green lane output + revert record | each unit's file-level lane commands below | a hidden wording pin surviving deletion | seconds–minutes per file | any assert edit touching that md's readers |
| DC2 kept asserts are F/L/H with consumer | `implementation/prose-classification.md` naming each kept site + consuming code | derived from inventory tables; spot-check by rerunning file-level lanes | a kept P assert, or a kept assert with no consumer | minutes | any assert kept/dropped |
| DC3 empty lanes removed; verify-aliases green | `akrogon run-check --name verify-aliases -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` | — | orphaned base script names, double-run files, closure drift | seconds | any package.json or lane membership edit |

Leaf checks (`checks.cheap` covers typecheck/lint/contracts; `hooks:selftest` mandated since hooks tests change):

- `akrogon run-check --name cheap -- <configured cheap command>`
- `akrogon run-check --name hooks-selftest -- bun run hooks:selftest`
- `akrogon run-check --name lane-<x> -- <file-level lane command>` for every lane whose files were touched:
  - `bun test ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/lens.test.ts`
  - `bun test ./.claude/skills/test-audit-satellite-network/test/` (after `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` if the script is itself the lane entry — worker follows the lane's own command shape)
  - `bun test --isolate ./.claude/skills/write-satellite-content/test/`
  - `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (file-level; full `test:cf-pages-deploy` lane green is merge's job)
  - `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
  - `bun test ./.claude/skills/test-verify/test/`
  - `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts`
  - `bun test ./.claude/skills/design-bootstrap-image-slots/test/`
  - `node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`
  - `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
  - `bun .claude/hooks/scripts/scan-skill-shape.ts` (skills:scan body)

Per-design note: D measured prose asserts under 10 CPU-s; before/after CPU numbers are not a criterion — upkeep and noise are.

## Implementation notes (2026-10-14)

- N1: The planned assertion deletions are this leaf's product. The worker rule 'writes and edits no test' means no new tests and no expectation fixes; executing the planned P-site deletions is the unit's work (refines brief-template section 2).
- N2: Every commit touching a `src/test-files.ts`-matched path (any `test|tests|fixtures|e2e|spec` path segment or `*.test.*`/`*.spec.*`/`_test.*` basename, including deletions) carries one `Test-Change: <exact path> <source and reason>` trailer per matched file in the final trailer block. Source here: the prose-asserts brief (wording-only assertion deletion).
- N3: DC1 for corpus scans (`workflow-forbidden-phrases` over `.claude/workflow/**`, `media-manifest-relocation` over `.claude/**`, `scan-skill-shape`'s removed check over `.claude/skills/**`) samples one committed md per walked subtree instead of every file — a corpus scan holds no per-file assertion, so per-file repetition demonstrates nothing; the report names sampled files and the full walk scope (refines DC1 'every markdown file').
- N4: `implementation/prose-classification.md` = the two inventory artifacts filtered to kept sites, corrected by worker-reported deltas; A assembles it at merge time (refines DC2 record mechanics).
- N5: Each worker worktree runs `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` before its test commands (setup from `akrogon config`).
- N6: Hooks test files run with `--isolate` (2026-09-26 lesson: shared-process ordering); every `bun test` path arg carries a `./` prefix (2026-09-13 lesson).

- N7 (check.fix, 2026-10-14): `research-route.test.ts` keeps a minimal `inputs.area_facts` token assert (L — consumed by `allocate-area-facts.ts`); the inventory misclassified it P. Executable check: `bun test --isolate ./.claude/hooks/tests/research-route.test.ts` must pass and contain the token.
- N8 (check.fix): `client-voice-spine.test.ts` FORBIDDEN_WRITER_TEXT asserts target generated briefs and recorded JSONL — outside committed-markdown scope; restored. `website-writer-context.test.ts` `seo-conversion-manual.md` existsSync check likewise restored (filesystem existence is not a wording pin).
- N9 (check.fix): retained prose pins found by B's probe are deleted: `page-assembly-fidelity-carrier` 'HOME, CUSTOM, and named-template pages' reduced to the `HOME` token; `analytics-config-contracts` line selector changed from 'Integrations file exists' to the `gtm.container_public_id` literal the assert actually checks.
- N10 (check.fix): spec-contracts tolerance probes deleted (D5's second arm — no parsed anchor exists; `coverage_basis` is a prefix match, `renditions=` unparsed). Word-tolerance for spec md is unasserted; acceptable per D5.

## Acceptance criteria

- C1 (DC1): report records, for each committed md file read by a deleted assertion, the reworded sentence, the lane run green, and the revert. Files listed verbatim.
- C2 (DC2): `implementation/prose-classification.md` lists every kept committed-md assert with its consuming code path; zero P asserts remain (grep evidence in report).
- C3 (DC3): `verify-aliases.test.ts` green under `run-check`; package.json diff is empty or contains only removals of emptied lanes (none expected per D10).
- C4: `cheap` and `hooks:selftest` green under `run-check`; every touched-lane command green.
- C5: deleted-file set limited to `workflow-forbidden-phrases.test.ts` and `media-manifest-relocation.test.ts`, or explicitly justified additions in the report.

## Docs affected

None. This leaf edits test and verify code only; no SKILL.md, subroutine, or human doc changes. (DC1's md rewords are reverted, never committed.)

## Credentials

None. `akrogon status` shows no `Missing:` lines; brief/design name no credentials; `env: []` in config.

## Open limitations

- The DC1 experiment is manual and bounded to one sentence per md file; a prose pin expressing the same fact in different words elsewhere in the same file is not caught by it. C2's kept-list review is the real guard.
- Orphan verify scripts (`verify-shape.ts`, `verify-prompts.ts`) get their P sites deleted but stay unlaned — their remaining checks still never run in verify. Fixing lane membership is out of scope.
- PURE-P hooks files keep their non-md tests (e.g. `client-voice-spine.test.ts` keeps 80+ fixture tests); only committed-md coupling is removed.

## No new tests — rationale

DC1: a wording-only edit passing is proven by the lane run itself, not by an added assert. DC2: proven by the classification record and review. DC3: `verify-aliases.test.ts` already exists and fails on orphaned lanes and closure drift. Any new test asserting "no file asserts prose" would be the machinery this leaf exists to delete.

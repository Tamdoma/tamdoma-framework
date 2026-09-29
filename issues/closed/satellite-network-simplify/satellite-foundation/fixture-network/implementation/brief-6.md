# Brief 6: contract test + boundary tests + negatives + enum check + wiring (plan checklist 13-15)

## 1. Goal

Close the leaf: the page/manifest contract test, the persona-to-sitemap boundary and pool-free tests,
the seven negatives, the vocabulary enum-drift check, and the `package.json` wiring (plan D14, D16, A6-A9,
A11). Depends on briefs 1-5.

## 2. Numbered acceptance criteria

1. The contract test validates every recorded page and manifest against the plan contract and is green;
   the body-mutation negative fails naming the page.
2. Unmodified real persona output passes into sitemap green; `requiredPoolCounts(input,
   assignPersonaCell(inputs))` runs pool-free with needs matching a real sitemap's per-kind counts.
3. Each of the seven D14 negatives fails naming step and reason; the full runner (all phases) is green.
4. The enum-drift check is green and fails on a temp drifted copy; `test:satellite-fixture-network` and
   the enum check are part of `framework:verify:core`; the A11 set
   (`test:satellite-network-blueprint`, `test:audit-satellite-network`, `hooks:typecheck`,
   `framework:verify`) is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D7, D8, D14, D16, A6-A9, A11 plus Implementation notes:
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- Brief-5 runner: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (beside the
  fixture tree, per the design) with exports `FixtureStep`, `Ctx`, `buildSteps()`, `executeSteps()`,
  one executor per real step, `seedRun`, `trap`, and the recorded tree it reads. Phase convention
  (landed): `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phases.ts` holds an
  editable `PHASES: string[]` list (currently `[]`); each listed module must export `runPhase()` and runs
  once in the parent after both runs finish.
- An existing wired check for the packaging pattern (e.g. a `validators:verify-*` script plus its
  `package.json` entry).
- The owner exports (brief-1 vocabulary, brief-2 persona/sitemap) and every satellite JSON schema enum
  found by grep (enumerate, do not assume).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

New modules under `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/`
(`contract-test.ts`, `negative-suite.ts`, `boundary-test.ts`), each directly runnable via `bun`
(`import.meta.main` prints PASS/FAIL) exporting `runPhase()`, and each wired by adding it to the `PHASES`
list in `phases/phases.ts`; new enum-check script; `package.json` edits. Targeted runner command (note
the beside-tree path): `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`.

Contract test: for every site, for every sitemap page: front matter validates against
`page-frontmatter.schema.json` 2.0.0 with `url_path` equal to the sitemap route for the slug; body links
are Markdown links with only the single trailing `<footer><a href="URL">ANCHOR</a></footer>` raw HTML
form allowed; manifest `site_id` equals the config's `site_id` (mismatch halts typed
`MANIFEST_SITE_MISMATCH` naming both ids); every sitemap slug has a manifest page;
`generation.body_sha256` and `anchor_judgments_body_sha256` both equal sha256 of the final body. Negative:
copy one page to temp, mutate one body byte, recompute `generation.body_sha256`, keep the old anchor
hash -> validator fails naming the slug.

Boundary tests: (a) generate a real persona via `generatePersona` with `skillPoolPaths` handoff, pass the
output file unmodified to `generateSitemap` -> green; (b) `requiredPoolCounts(input,
assignPersonaCell(inputs))` with bogus pool paths and no pool files on disk returns needs whose per-kind
counts equal a real sitemap's per-kind page counts for the same inputs.

Negative suite (each an isolated temp sub-run composing the brief-5 runner exports, asserting failure
names step + reason): (1) `script` step flipped to `recorded`; (2) schema violation corrupted into one
real step's output between steps; (3) one sitemap page's dist file deleted; (4) persona with
`brand_archetype` outside the owner list; (5) manifest `site_id` != config's (typed halt naming both ids,
via the contract test on a tampered copy); (6) nonexistent pool path in a handoff; (7) real persona with
`persona_id` renamed to `id`.

Enum check: script comparing every `enum` in the satellite schema set against its D3 owner export, failing
on any difference and on any enum without a mapping-table entry (closed world; enumerate by grep over the
workspace schemas plus the touched skill `data/*.schema.json`). Packaging follows the existing
`validators:verify-*` pattern; wire as `test:satellite-vocabulary-enums` (name negotiable to match repo
convention; record the final name).

`package.json`: add `test:satellite-fixture-network` running the runner; append both new scripts to the
`framework:verify:core` chain.

## 5. Do-not, reasons and exceptions

- Do not change producer, audit, writer, or runner behavior to make tests pass. Reason: tests prove the
  units; a red test on correct code is a mismatch, not a code change. Exception: the runner phase-list
  extension that wires the new phases.
- Do not weaken any plan criterion or skip a negative. Reason: every criterion blocks. Exception: none.
- Do not widen the enum check beyond the satellite schema set. Reason: repo-wide enum policing is out of
  scope. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: the plan is
  the contract. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: tests prove units, every criterion blocks, satellite scope only, the plan is the
contract, code-only branch, no credentials. Exceptions: the runner phase-list wiring edit, a revised
brief from B for scope/interface conflicts; nothing else has an exception.

## 6. Ordered steps

1. Write the contract test module + its body-mutation negative; run directly green/red-naming-slug
   (criterion 1).
2. Write the boundary tests; run directly green (criterion 2).
3. Write the negative suite composing runner exports; run directly, all seven failing as specified
   (criterion 3).
4. Wire the three modules as runner phases; run the full runner green (criterion 3).
5. Write the enum check; prove it green and prove it fails on a temp drifted schema copy (criterion 4).
6. Edit `package.json`; run the A11 set green (`framework:verify` with a raised timeout, in background
   with log polling if needed) plus the section 7 changed-test command (criterion 4).

Advisory size: about 5 files, under 24 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: direct `bun` runs of the three phase modules, the full runner (`bun
.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`), `bun run test:<name>` for the
new scripts, and the A11 set. Do not run any other suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted outputs (contract + boundary + seven negatives + enum green/red
proof + A11 results). Record the final enum-check script name and the schema-to-owner mapping table.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

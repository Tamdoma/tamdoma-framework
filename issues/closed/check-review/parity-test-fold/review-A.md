# Review A: parity-test-fold

Base `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`, reviewed head `7f3397faca4aaa8c03b08188285e4164d5050610`. Diff: 2 files, +6/−246 — one strengthened test, one deletion.

## Criterion check

- **Criterion 1** — `implementation/report.md` names each plant, its red test and quoted output, and the kept logs back all six runs: plant (a) written body → `exits 0, prints ASSEMBLY_OK` red at `expect(page.body).toBe` (`check-impl-plant-a-…`, exit 1) then green; plant (b) old-URL restore → `a clean swap repair` red exit 1 then green; plant (c) sentinel-retaining placement → `body-position client link` red exit 1 then green. Verified against `implementation/check-impl-plant-*` logs.
- **Criterion 2** — the (c) survivor's draft now binds to the literal `'\nCold mornings strain old pipe joints.\n\nAsk [Client Home](https://client.example/) about shutoffs.\n'` and asserts `page.body).toBe(finalBody)`; no call to `expectedFinalBody`/`injectClientLink` feeds its expectation. The planning pair (`check-plant-c-old-test-…` exit 0 under the plant vs `check-impl-plant-c-…` exit 1) demonstrates the old version was blind to exactly this defect class. Byte-exactness confirmed by green runs; `serializeMarkdownDocument` writes `'…\n---\n\n' + body.trimStart()` and `parseMarkdownDocument` re-joins from the blank line, so `page.body` is `'\n' + trimmed body` — the literal shape.
- **Criterion 3** — post-delete `body-binding.test.ts` (429 lines) contains no `worktree`, `c13538d8c`, `parityInputs`, `writeParityContent`, `writeParityPage`, `spawnSync`, `os` or `REPO` (grep clean). `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` green: 202 pass / 0 fail, 37 files, 272.87 s (`check-impl-satellite-network-…`), with `the check accepts the page the real assemble just wrote` passing. Sibling `test:satellite-content` green 914/0.
- `akrogon verify` on head: `verify leaf 7f3397faca…: green` (checks `cheap` ran and passed).

## Test-Change trailers

Two trailers in `cafcde718c..HEAD`, both correctly formed (one line, exact path first):
- `body-binding.test.ts` — cites criterion 3 + three plant proofs; matches the −244 deletion.
- `assemble-page.test.ts` — cites the hand-written expected body reason; matches the +6/−2 rewrite.

## Design/plan conformance

D1–D6 all land as planned; only the named test and its exclusive helpers deleted (exclusion holds — every other test in both files untouched); plants never committed (tree clean, diff carries no script change); `expectedFinalBody` kept; report carries the required naming evidence; `cleared-….md` for the timed-out first suite run is non-blank and accurate (no process or temp residue, rerun green). No AREA.md in the diff; no doc names the deleted surface (fixture-network README's "byte-identical" is unrelated re-record wording). No grants on this leaf; log inventory matches the report. No doc behavior changed.

## Findings

**Nit 1** — `describe('assemble parity (criterion 4)')` in `body-binding.test.ts` is now a stale label: it wraps only the real-assemble acceptance test, the parity member being deleted. Deferred: zero behavioral consequence, describe names carry no contract, and renaming was outside the locked design. Would promote only if a future reader is observed misled; also a doubled blank line at EOF (lines 428–429).

**Verdict: nits**

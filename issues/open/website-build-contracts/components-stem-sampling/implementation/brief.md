# Implementation brief: components-stem-sampling

## 1. Goal

Sample component content shapes per template stem instead of per page (intake A58). Implements plan.md D1–D5: sampling rule lives in `phases/whole-skill-default` Step 4b (inline, leaf-static), `_sample-list.yaml` is the prep artifact, `prep/content-shape-extraction` gets the contract note, and a fixture + verifier script proves five samples from three stems + two CUSTOM pages.

## 2. Acceptance criteria

1. `whole-skill-default.md` Step 4b computes the stem sample set, writes `[output_path]/_sample-list.yaml`, and runs content-shape-extraction inline over sampled pages only; the rule is pinned by a `<!-- verifier-contract: stem-sampling -->` marker block.
2. `content-shape-extraction.md` states `page_paths` is the stem-sampled set from `_sample-list.yaml` (one representative per stem plus every CUSTOM page).
3. `bun run test:stem-sampling` passes: fixture with three stems + two CUSTOM pages yields exactly five samples.
4. `bun run hooks:parity && bun run contracts:verify` pass; existing `test:local-business-coverage` and `test:markdown-field-coverage` still pass.

## 3. Units

- `brief-1.md` — doc edits: `whole-skill-default.md` Step 4b rewrite + `content-shape-extraction.md` contract note.
- `brief-2.md` — `kit/fixtures/stem-sampling/`, `scripts/verify-stem-sampling.ts`, `package.json` script. Depends on brief-1's marker block.

## 4. Pinned marker block (both briefs use verbatim)

```markdown
<!-- verifier-contract: stem-sampling -->
```yaml
custom_token: CUSTOM
stem_order:
  - handoff_pageType      # inputs.pages[i].pageType joined on contentPath == manifest unit path
  - frontmatter_pageType  # page file YAML frontmatter pageType
  - manifest_unit_type    # content manifest unit_type
representative: first-in-manifest-order
unstemmed: own-stem
```
```

## 5. Open limitation (recorded, not fixed)

The `prep` route (`prep/compute-batch-assignments`, still referenced by national-brand/ecommerce/landing blueprints) keeps batching all pages — outside this leaf's owned surface. Do not edit it or the blueprints.

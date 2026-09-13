# Report 2: three website blueprints

## Changed files and reasons

- `.claude/workspaces/website/blueprints/local-business-website.md` — frontmatter: four batch-backed phases split into prep/exec/finalize triples (`content-writing`→write-batch, `composition-maps`→design-compose-batch, `development-data-extraction`→dev-extract-batch, `development-page-assembly`→dev-assemble-batch); every `subroutines:` key converted to `route:` or dropped per the criterion-6 table; `repairs_with` added to the five D6 gate phases. Body: phase index renumbered 37→44, workflow diagram and phase sections updated to the triples, skill-assignments and handoff titles updated, contract rows repointed (producers→finalize, consumers→prep for handoff rows / finalize for gate rows; barrier rows keep exec names per the brief's barrier instruction).
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same conversion; `development-page-assembly` gained `parallelizable: true`; `development-render-verify` kept `parallelizable: true` (D2); routes `national-brand`, `planning-national`, `validation-national`, `design-components`→`prep`. Phase index 36→43.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same conversion with routes `ecommerce`, `planning-ecommerce`, `validation-ecommerce`, `design-components`→`prep`; `development-page-assembly` gained `parallelizable: true`; `development-render-verify` kept `parallelizable: true`. Phase index gained prep/finalize rows.
- All three files: added two rows to the `No Blocking Cross-Phase Contract` table for `composition-maps` and `development-page-assembly` exec phases — required by `checkUnclassifiedPhases` (every phase must appear in a contract table; the exec phases' boundaries are carried by their prep/finalize members). Not a new blocking row; classification only.

## Tests run

- `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf bun run hooks:parity` — 35 pass, 0 fail, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0. Pre-existing warnings on `test-audit-backlink-portfolio` `outputs_written` shape, untouched files.
- `grep -n '^    subroutines:' <three files>` — zero phase-level `subroutines:` keys.
- `grep content-writing-execution` — zero matches.

## Known limitations

- `local-business-consent-lifecycle-closure` / `national-brand-*` / `ecommerce-*` rows: `consumed_by` repointed to `development-page-assembly-finalize` (was `development-data-extraction`). The gate script checks dist HTML, which only exists after page assembly; the old target was already stale. Not a mismatch, but the row's semantics shifted.
- `local-business-site-annotation-proof`: `produced_by` repointed to `development-page-assembly-finalize` per the finalize-for-consumers rule. Note the site-review fix loop dispatches `dev-build-astro` with `targeted/apply-site-annotations`; post-split no blueprint phase pairs `dev-build-astro` with a `site-annotations` route, so that dispatch path needs a later leaf (phase-skill check would reject it today).
- Body prose in all three files still describes loop dispatches as carrying `subroutines: [connectors/pull]` / `[connectors/resolve]` — stale under the route model (handoffs carry no subroutines). Left as-is; rewriting it correctly requires a mechanism decision outside this brief.
- `dev-build-astro/verification-gates.json` gates use `phases: ["development"]`, which matches no blueprint phase name; gate rows' `blocks_at_target` were repointed to `*-finalize` as the honest member, but the gates do not currently fire in blueprint mode. Pre-existing condition, unchanged.

## Unverified criteria

- None. All nine criteria verified by the commands above plus grep sweeps.

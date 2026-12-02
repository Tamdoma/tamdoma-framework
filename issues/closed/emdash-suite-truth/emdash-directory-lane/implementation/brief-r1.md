# Worker brief R1 — label-expectations derivation fix (check.fix F1/F2 product half)

## 1. Task

Repair `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` so `deriveExpectedLabels` replicates the producer's catalog lookups exactly. Two defects, both proven red on the current head by the committed test `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` (do not edit that file or any test):

1. **Grouped-offer block labels.** Conversion writes an offer block's label from the UNPREFIXED block type/role: `block-mapping.ts:283` — `labels[row.role] ?? labels[row.blockType] ?? humanizeLabel(row.role)` — while the block's slug is prefixed `<offerCollectionSlug>_<base>` (`block-mapping.ts:280`). Offer collections are identifiable in the seed by `group: "Offers"` on the collection (`build-seed.ts:345`). The derivation currently runs the catalog chain on the prefixed slug, misses, and humanizes it — `spring_sale_body_prose` becomes `Spring Sale Body Prose` where conversion seeds `Glavni tekst`. Fix: for a block slug that starts with `<slug>_` of a seed collection carrying `group: "Offers"` (longest matching prefix wins), strip that prefix first and resolve the catalog chain on the base slug; the fallback humanize applies to the stripped base, never to the prefixed slug. Non-prefixed blocks keep the existing chain behavior.
2. **Select options circular.** Conversion writes kind options as the two catalog values `[labelFor(labels, "kind-standard"), labelFor(labels, "kind-landing")]` (`build-seed.ts:327`, where `labelFor` = `catalog[key] ?? humanizeLabel(key)`), appending any custom `kind` strings found in page data after them. The derivation currently echoes `kind.validation.options` from the seed — circular: a wrong seed would satisfy the checker. Fix: `selectOptions` derives `[catalog["kind-standard"] ?? humanizeLabel("kind-standard"), catalog["kind-landing"] ?? humanizeLabel("kind-landing")]`. The zero/empty-options seed validations (`LABEL_EXPECTATIONS_NO_OPTIONS`) stay — a missing or empty options array in the seed is still a malformed conversion. Do NOT replicate the custom-kind page-data scan: projects with custom kind values are a recorded limitation, not this repair.

## 2. Owned paths

- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` — the only file you edit.

## 3. Read first

- The current file itself; `scripts/lib/labels.ts` (`humanizeLabel`, `loadLabelCatalog`); `scripts/lib/block-mapping.ts:248–320` (producer label logic); `scripts/build-seed.ts:320–350` (options + group emission).
- The red test: `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` (read-only).
- B's findings: `issues/open/emdash-suite-truth/emdash-directory-lane/review-B.md` F1/F2 (in the registered checkout `/home/ivan/Work/infra/tamdoma/framework/`).

## 4. Constraints

- Do not edit any test file. Do not edit any other script.
- No git stash. One returned commit. No `akrogon verify`. No retries of a red test more than twice without a code change.
- The smaller-schema synthetic case builds a seed with options `["standardna","odredišna"]` in an EN project and does not assert options — your options change must not break it (it doesn't read selectOptions there).
- Keep the doc comment at the top of the file accurate.

## 5. Verify (targeted, via akrogon run-check)

Run from your worktree root after `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --name r1-acceptance-labels -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

All 4 cases green, including the grouped-offer case that is red before your fix. Cite the printed `check r1-acceptance-labels: <exit> <path>` line. If it stays red once you believe the derivation is correct, return a mismatch with the exact output — do not edit the test.

## 6. Report

Fill section 8 of this brief in place before returning: changed files/reasons, the check line, the derivation behavior before/after for `spring_sale_body_prose`, known limitations (custom-kind page-data scan not replicated), commit id.

## 7. Commit

One commit on the worktree HEAD, message naming the fix and citing review-B F1/F2. No Test-Change trailer needed (no test file touched).

## 8. Worker report (fill before returning)

- **Changed files**: `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` only — the two derivations plus the doc comment; no test or other script touched. One commit.
- **Check line**: `check r1-acceptance-labels: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r1-acceptance-labels-1796178259143-3862183.log` — all 4 cases green including the grouped-offer case. Red before the fix: `check r1-acceptance-labels: 1` in `check-r1-acceptance-labels-1796178196300-3860067.log` (grouped-offer case failed on the humanized prefixed label). Run used `--leaf` pointing at the leaf issue directory because the `-r1` round worktree is not the inventory-registered leaf worktree; target and log landed in the leaf implementation folder as normal.
- **`spring_sale_body_prose` before/after**: before, the catalog chain ran on the full prefixed slug, found no `spring_sale_body_prose`/`spring-sale-body-prose`/`springSaleBodyProse` key and fell back to `humanizeLabel("spring_sale_body_prose")` = `Spring Sale Body Prose`, where conversion seeds the hr catalog value `Glavni tekst` (`body-prose`). After, the slug starts with the Offers-group collection prefix `spring_sale_`, the prefix is stripped (longest matching offer prefix wins) and the chain runs on the base `body_prose` — the hyphen key `body-prose` hits and yields `Glavni tekst`, matching conversion. The humanize fallback, when no catalog key exists, now applies to the stripped base, never to the prefixed slug.
- **Select options**: now derived as `[catalog["kind-standard"] ?? humanizeLabel("kind-standard"), catalog["kind-landing"] ?? humanizeLabel("kind-landing")]` instead of echoing `kind.validation.options` from the seed. The `LABEL_EXPECTATIONS_NO_OPTIONS` validations for a missing or empty seed options array are unchanged. The smaller-schema synthetic case passes unchanged — it never reads selectOptions.
- **Known limitations**: the custom-kind page-data scan is not replicated, so projects whose page data introduces kind values beyond the two catalog values derive only the two catalog options — recorded limitation, per the brief.
- **Commit**: `067eadd3778f045546b23695abc508e4812907a8` on the worktree HEAD (detached), message cites review-B F1/F2. No test file touched, no Test-Change trailer.

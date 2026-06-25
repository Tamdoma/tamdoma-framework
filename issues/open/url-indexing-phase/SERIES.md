# url-indexing-phase - Series Index

Parent seed: `issues/open/implement-seo-indexing.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-foundations

- Parallelization claim:
  - files_disjoint: leaf 01 creates a brand-new skill folder; leaf 02 edits dev-build-astro config/deploy surfaces; no shared file.
  - runtime_independent: the skill leaf and the sitemap-canonicalization leaf build and verify in isolation from each other.
  - acceptance_independent: the skill passes the skill-shape scan and Direct Mode on its own; the sitemap leaf is provable by inspecting a build's emitted sitemap host.
- Dependency barrier before next phase: leaf 01 (`index-urls-skill`) and its `phases/index-from-sitemap` subroutine exist and pass the skill-shape scan. Leaf 02 is NOT a barrier for phase 02 wiring; it is a barrier for phase 03 integration.

| Order | Mode | Leaf                     | File                                            |
|-------|------|--------------------------|-------------------------------------------------|
| 01    | p    | index-urls-skill         | `01-foundations/01p-index-urls-skill/`          |
| 02    | p    | astro-sitemap-canonical  | `01-foundations/02p-astro-sitemap-canonical/`   |

### 02-blueprint-wiring

- Parallelization claim:
  - files_disjoint: each leaf edits exactly one distinct blueprint markdown file with its own per-blueprint PCC id namespace.
  - runtime_independent: each blueprint wiring references the already-built skill without editing it; no leaf edits a shared validator.
  - acceptance_independent: each blueprint's new phase, handoff, and Phase Contract rows validate on their own.
- Dependency barrier before next phase: all three blueprint files carry the `url-indexing` phase, its blocking handoff-schema PCC rows, and the re-pointed go-live -> seo-offer handoff.

| Order | Mode | Leaf                  | File                                                   |
|-------|------|-----------------------|--------------------------------------------------------|
| 03    | p    | local-business-wiring | `02-blueprint-wiring/03p-local-business-wiring/`       |
| 04    | p    | ecommerce-wiring      | `02-blueprint-wiring/04p-ecommerce-wiring/`            |
| 05    | p    | national-brand-wiring | `02-blueprint-wiring/05p-national-brand-wiring/`       |

### 03-integration-verify

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase.
  - runtime_independent: sequential single-leaf integration phase.
  - acceptance_independent: sequential single-leaf integration phase.
- Dependency barrier before next phase: none (terminal phase).

| Order | Mode | Leaf             | File                                              |
|-------|------|------------------|---------------------------------------------------|
| 06    | s    | framework-verify | `03-integration-verify/06s-framework-verify/`     |

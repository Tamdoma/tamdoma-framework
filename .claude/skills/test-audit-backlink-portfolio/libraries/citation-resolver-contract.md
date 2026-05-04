# Citation Resolver Contract

## Purpose

Define the shared render-time citation resolver used by `report/render-team-report` and `report/render-client-report`. The renderers never print free-text citation strings from upstream findings. They resolve every inline citation key against kit indexes before writing a report.

## Inputs

The resolver receives:

- `citation_key`: the key referenced by a report section, finding, table row, or banner.
- `target_report`: `report-team.md` or `report-client.md`.
- `source`: the report element requesting the citation, including its source subroutine.
- `kit_roots`: live kit indexes plus fixture-local mock indexes when [15]/[16] kits are absent.

Resolve kits in this declaration order:

| namespace | index | citation-key prefix |
|---|---|---|
| `patent-reference` | `kit/patent-reference/INDEX.md` | `us-` |
| `data-studies` | `kit/data-studies/INDEX.md` | `ahrefs-anchor-study-` |
| `ahrefs-signal-reference` | `kit/ahrefs-signal-reference/INDEX.md` or fixture-local mock | `ahrefs-signal-` |
| `toxicity-rules` | `kit/toxicity-rules/INDEX.md` or fixture-local mock | `toxicity-` |
| `spam-signals` | `kit/spam-signals/INDEX.md` or fixture-local mock | `spam-signal-` |
| `disavow-rules` | `kit/disavow-rules/INDEX.md` | `disavow-` |

`kit/disavow-rules/INDEX.md` uses its `## Citation resolver entries` table for report-time citation lookup. The existing `| file | purpose |` table remains the disavow-tail runtime inventory and is not a citation table.

## Resolve Function

For one `citation_key`:

1. Read each declared index in order.
2. Extract resolver rows with `citation_key`, `citation_string`, and `file`. `disavow-rules` also reads `required_caveat_field`.
3. Match rows where `citation_key` equals the requested key.
4. HALT on zero matches.
5. HALT on more than one match across all searched kits.
6. Read the referenced file.
7. Confirm the file's `## Citation string` value matches the index row byte-for-byte.
8. When `required_caveat_field` is populated, confirm the referenced file includes the named required field.
9. Return a resolved citation row.

Return shape:

```typescript
interface ResolvedCitation {
  citation_key: string;
  citation_string: string;
  kit_namespace: "patent-reference" | "data-studies" | "ahrefs-signal-reference" | "toxicity-rules" | "spam-signals" | "disavow-rules";
  file: string;
}
```

## Hard-fail Cases

Every hard fail uses this diagnostic shape:

```typescript
interface RenderError {
  case: "MISSING_KEY" | "DUPLICATE_KEY" | "INDEX_ROW_MISSING_FILE" | "CITATION_STRING_MISMATCH" | "MISSING_CAVEAT_FIELD";
  citation_key: string;
  kits_searched: string[];
  source: {
    kind: string;
    id: string;
    source_subroutine: string;
  };
  target_report: "report-team.md" | "report-client.md";
  detail: string;
}
```

The five required cases are:

| case | trigger |
|---|---|
| `MISSING_KEY` | No resolver row exists for `citation_key`. |
| `DUPLICATE_KEY` | More than one kit row resolves the same `citation_key`. |
| `INDEX_ROW_MISSING_FILE` | The row points at a file that does not exist. |
| `CITATION_STRING_MISMATCH` | The file's `## Citation string` differs from the index row. |
| `MISSING_CAVEAT_FIELD` | A row declares `required_caveat_field`, but the file does not expose that field. |

Renderers halt before final report write on every `RenderError`.

## Sources Section

Each report renders one `## Sources` section. The source list deduplicates by `citation_key`, groups rows by `kit_namespace` in declaration order, and preserves the exact `citation_string` returned by the resolver.

## Kit-naming Convention

The three [15]/[16] kit namespaces are not live in this issue. During [12] verification, fixture-local mock indexes live only under:

`kit/fixtures/render-*/<case>/mock-kits/<namespace>/INDEX.md`

Mock kits never sit at live `kit/<namespace>/` paths. Live six-kit verification is deferred until [15] and [16] land their kit directories.

## Verification Cases

`kit/fixtures/render-team-report/` and `kit/fixtures/render-client-report/` each contain:

- Cases 01-03: successful render outputs.
- Cases 04-08: the five structured `RenderError` diagnostics.
- `mock-kits/` directories for `ahrefs-signal-reference`, `toxicity-rules`, and `spam-signals`.

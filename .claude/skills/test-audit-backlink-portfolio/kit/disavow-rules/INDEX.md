# Disavow Rules Kit

Runtime consumers read `rules-adopted.yaml`. The markdown files explain the research trail and analyst-facing rationale.

| file | purpose |
|---|---|
| `sources-considered.md` | Source inventory, admissibility verdicts, and retrieval dates. |
| `rules-adopted.md` | Human-readable inclusion and file-format rules. |
| `rules-adopted.yaml` | Machine-readable adopted-rule contract. |
| `rules-rejected.md` | Considered rules rejected from runtime use. |

## Runtime contract

- Machine source: `rules-adopted.yaml`.
- Human narrative: `rules-adopted.md`.
- Both files use the same rule IDs.
- File-format rules are sourced only from Google Search Console documentation.

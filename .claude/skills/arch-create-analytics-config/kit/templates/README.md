# Template Reference Files

These files are **reference templates** showing the expected output structure. They use simple `{placeholder}` syntax, NOT Jinja2.

## Usage

The skill's `output/write-deliverables.md` subroutine generates actual output based on these patterns. The templates are documentation, not engine input.

## Placeholder Syntax

- `{variable_name}` - Simple substitution
- Comments like `# IF condition:` indicate conditional sections the skill should handle

## Files

| Template | Output | Notes |
|----------|--------|-------|
| `analytics-config.yaml.j2` | `analytics-config.yaml` | Main config |
| `client-side-tracking.md.j2` | `client-side-tracking.md` | Developer guide |
| `implementation-guide.md.j2` | `implementation-guide.md` | Implementation docs |
| `api-log.md.j2` | `api-log.md` | API call log |

## Note on `.j2` Extension

The `.j2` extension is a convention for template files but these do NOT use Jinja2. They use simple placeholder patterns. This naming was kept for familiarity but no template engine is involved.

# Shared Pattern Library

Reusable TypeScript/JavaScript patterns for skill kits.

## Available Patterns

| Pattern | Description | Use Case |
|---------|-------------|----------|
| `shadow-dom-shell.ts` | Shadow DOM encapsulation | Embeddable widgets |
| `config-defaults-merger.ts` | Deep merge with defaults | Configuration handling |
| `css-base-reset.ts` | Cross-browser reset | Any CSS output |
| `a11y-utilities.ts` | Accessibility helpers | Interactive components |

## Usage in Skills

Reference patterns in kit frontmatter:

```yaml
kit:
  patterns:
    - path: /_shared/patterns/shadow-dom-shell.ts
```

## Pattern Requirements

1. **Self-contained** - No external dependencies beyond standard lib
2. **Well-documented** - JSDoc comments with examples
3. **Tested** - Include inline test cases or test file
4. **Versioned** - Semver in header comment

## Adding New Patterns

1. Create file in `_shared/patterns/`
2. Add header with version and description
3. Update this index

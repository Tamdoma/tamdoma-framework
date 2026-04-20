# Subroutine: validation/placeholder-scanning

## Purpose

Scan output for remaining placeholder text before finalization.

## When to Use

Invoke during Step 10 of meta-create-skill, before final write.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `content` | string | Yes | Content to scan for placeholders |

## Process

### Scan for Placeholder Patterns

Check for ANY of these patterns:
- `[name]`, `[agent]`, `[skill]`
- `[TBD]`, `[TODO]`
- Any `[...]` pattern with text inside
- `{placeholder}` style
- `<PLACEHOLDER>` style

### Detection Regex

```javascript
const placeholderPatterns = [
  /\[name\]/gi,
  /\[agent\]/gi,
  /\[skill\]/gi,
  /\[TBD\]/gi,
  /\[TODO\]/gi,
  /\[[A-Z][^\]]+\]/g,  // [UPPERCASE...]
  /\{[a-z_]+\}/gi,     // {placeholder}
  /<[A-Z_]+>/g         // <PLACEHOLDER>
];
```

### Action on Detection

If placeholder found:
1. List all detected placeholders with line numbers
2. Attempt to replace with actual values from context
3. If no replacement possible, FAIL with specific placeholder list

## Output

Returns:
- `clean: true` if no placeholders found
- `clean: false` with `placeholders: [list]` if found

## Validation

- [ ] All placeholder patterns checked
- [ ] Line numbers provided for each finding
- [ ] Replacement attempted before failing
- [ ] Clear error message if placeholders remain

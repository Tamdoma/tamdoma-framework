# Hook System Documentation

This directory contains the validation hooks for the tamdoma-framework.

## Runtime State Layout

Workspace runtime state is root-owned and lives under:

```text
.spec/workspaces/<workspace>/
  orchestrator/
  deliverables/
  logs/
  browser-automation/
```

The root control plane remains under `/.spec/` (for example `/.spec/orchestrator/state.md`).
Hooks should not treat `<workspace>/.spec/` as a canonical runtime destination.
Workspace-local browser recipes, overrides, and dry-run manifests also
live under `/.spec/workspaces/<workspace>/browser-automation/`.

## Directory Structure

```
hooks/
├── index.ts                 # Main orchestrator hook (Write validation)
├── infrastructure/          # Core utilities
│   ├── safe-require.ts      # Error-classified module loading
│   ├── hook-state.ts        # Persistent state management
│   ├── skill-registry.ts    # Skill discovery and contract loading
│   ├── checksum-utils.ts    # File integrity tracking
│   └── ...
├── validation/              # Validation modules
│   ├── validate-placeholders.ts
│   ├── validate-phase-sequence.ts
│   ├── validate-orchestrator-work.ts
│   └── ...
├── pretool/                 # PreToolUse hooks
│   ├── pretool-agent.ts     # Agent validation
│   ├── pretool-read.ts      # Read validation
│   ├── pretool-bash-astro-init.ts  # Scaffolding command guard
│   └── ...
├── posttool/                # PostToolUse hooks
├── scripts/                 # Utility scripts
│   ├── generate-checksums.ts
│   ├── verify-astro-checksums.ts
│   ├── validate-wireframe-contract.ts
│   └── ...
├── tests/                   # Test scripts
│   └── hook-syntax.test.ts
└── checksums.json           # Hook file integrity registry
```

## Running Tests

```bash
# Test all hooks for syntax and module loading
bun test ./.claude/hooks/tests/hook-syntax.test.ts

# Verify hook file integrity
bun .claude/hooks/infrastructure/checksum-utils.ts verify
```

## Skill Shape Scan

`bun run skills:scan` runs the read-only skill shape scanner that backs `framework:verify`. The scanner is the durable enforcement surface for skill shape. Optional temporary size exemptions are operator-supplied via `--tracker <path>`; with no tracker configured, the scanner enforces only the size threshold and emits report-only legacy shape findings. When a tracker is supplied, the scanner enforces no-growth past each `line-budget` and promotes shape findings to regressions for any row marked `migrated`. Run `bun .claude/hooks/scripts/scan-skill-shape.ts --help` for canonical commands, exit codes, marker formats, stability contracts, and tracker exception-row rules.

---

## DOC1: JavaScript Comment Anti-Patterns

**Source:** 2025-12-18-hook-comment-syntax-review.md

### The Problem

JavaScript block comments (`/* ... */`) can be broken by content containing `*/`:

```javascript
/**
 * BLOCKED (skill output paths):
 * - /.spec/*/deliverables/*  ← This `*/` closes the comment early!
 */
```

The above appears to be a valid JSDoc comment, but the `*/` in the glob pattern prematurely closes the comment block, causing a **ReferenceError** when the file is loaded.

### Why Syntax-Only Checks Don't Catch This

```bash
bun -e "await Bun.build({ entrypoints: ['file.ts'], target: 'bun', write: false })"  # ✓ Passes syntax check
bun -e "require('./file.ts')"  # ✗ Fails with ReferenceError
```

A syntax-only parse check validates syntax, but it doesn't catch:
- Undefined variable references
- Missing module dependencies
- Premature comment termination (appears syntactically valid)

### Anti-Patterns to Avoid

| Anti-Pattern | Example | Problem |
|--------------|---------|---------|
| Glob patterns in comments | `/* /.spec/*/files/* */` | `*/` closes comment |
| Regex in comments | `/* match /.*/ pattern */` | `*/` closes comment |
| Path patterns | `/* see /path/*/to/*/file */` | `*/` closes comment |
| Multiplication | `/* ratio = x * y / z */` | Safe, but confusing |

### Safe Alternatives

**Option 1: Use description instead of literal pattern**
```javascript
/**
 * BLOCKED (skill output paths):
 * - /.spec/{workspace}/deliverables/{...}  ✓ Safe
 * - /.spec/{workspace}/logs/{...}          ✓ Safe
 */
```

**Option 2: Use single-line comments for patterns**
```javascript
// Glob pattern: /.spec/*/deliverables/*
// Regex pattern: /.*\/files\/.*/
```

**Option 3: Escape the asterisks**
```javascript
/**
 * Pattern: /.spec/\*\/deliverables/\*
 */
```

**Option 4: Use template literals in code, not comments**
```javascript
const PATTERN = '/.spec/*/deliverables/*';  // Document via variable
```

### Testing for This Issue

Always run BOTH tests when modifying hooks:

```bash
# Test 1: Syntax check (catches obvious errors)
# Replace this path with the hook you edited (example below)
bun -e "await Bun.build({ entrypoints: ['.claude/hooks/validation/validate-orchestrator-work.ts'], target: 'bun', write: false })"

# Test 2: Module loading (catches reference errors)
bun -e "require('./.claude/hooks/validation/validate-orchestrator-work.ts')"

# Or use the comprehensive test:
bun test ./.claude/hooks/tests/hook-syntax.test.ts
```

### Real Incident

On 2025-12-18, the `validate-orchestrator-work.ts` hook failed to load because of this pattern:

```javascript
// Before (BROKEN):
/**
 * - /.spec/*/deliverables/* - Artifact content
 * - /.spec/*/logs/* - Skill execution logs
 */

// After (FIXED):
/**
 * - /.spec/{workspace}/deliverables/{...} - Artifact content
 * - /.spec/{workspace}/logs/{...} - Skill execution logs
 */
```

The fix was discovered by running `hook-syntax.test.ts`, which tests module loading with `require()`, not just syntax-only parse checks.

---

## Hook Registration

Hooks are registered in `.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [...] }
    ],
    "PreToolUse": [
      { "matcher": "Write", "hooks": [...] },
      { "matcher": "Agent", "hooks": [...] },
      { "matcher": "Bash", "hooks": [...] }
    ],
    "PostToolUse": [
      { "matcher": "Agent", "hooks": [...] }
    ]
  }
}
```

## Adding New Hooks

1. Create hook file in appropriate directory
2. Export main function or use CLI entry point
3. Add to `CRITICAL_HOOKS` in `tests/hook-syntax.test.ts`
4. Add to `settings.json` with appropriate matcher
5. Run test suite to verify
6. Update `checksums.json` with: `bun .claude/hooks/scripts/generate-checksums.ts`

---
name: phases/plugin-dependency-setup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Install and register catalogued Tailwind plugins required by class prefixes
  declared in the component map or targeted template changes before page
  assembly begins.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root directory"
    - key: project_name
      type: string
      description: "Project identifier"
  optional:
    - key: component_map
      type: object
      description: "Parsed _component-map.json"
    - key: matched_template_classes
      type: array
      description: "Literal .astro/.svelte classes from targeted changes that matched the plugin catalogue"
outputs:
  - key: affected_files
    type: array
    description: "Files modified by plugin dependency setup"
---

# Subroutine: phases/plugin-dependency-setup

## Purpose

Install and register Tailwind plugins required by catalogued class prefixes in the component map or targeted template changes. This subroutine is the single-writer barrier between component build and page assembly.

## Process

### Step 1: Read Catalogue

Load `/.claude/skills/_shared/constants/plugin-class-catalogue.json`.

If the catalogue cannot be read: `HALT: MISSING_INPUT: plugin-class-catalogue.json`.

### Step 2: Derive Needed Plugins

Build the set of catalogue keys whose `class_prefixes` are referenced by either:

- any value in `component_map.*.contentArea.proseClasses`
- any class in `matched_template_classes` passed by `targeted/apply-change` after a literal `.astro` or `.svelte` class-string edit

Use the shared word-boundary prefix matcher: a class string `c` matches catalogue prefix `p` only when `c === p` or `c.startsWith(p + '-')`.

If no catalogue entries match, return `PASS` with:

```text
affected_files: []
```

### Step 3: Detect Package Manager

Resolve the package manager from lockfile presence at `output_path`, in this precedence order:

| lockfile | command |
|---|---|
| `bun.lock` | `bun add` |
| `pnpm-lock.yaml` | `pnpm add` |
| `package-lock.json` | `npm install` |
| `yarn.lock` | `yarn add` |

If no supported lockfile exists: `HALT: MISSING_INPUT: lockfile`.

### Step 4: Detect Tailwind Major Version

Read `<output_path>/src/styles/app.css`.

- Literal substring `@import "tailwindcss"` means Tailwind v4.
- Absence of that substring with `tailwind.config.{mjs,js,ts}` present means Tailwind v3.
- Neither condition means `HALT: MISSING_INPUT: tailwind-config`.

### Step 5: Install Missing Packages

For each needed plugin, read `<output_path>/package.json` and check `dependencies` plus `devDependencies`.

If a plugin is absent, run the package-manager install command with the catalogue's `dependency_kind` flag:

| dependency_kind | bun | pnpm | npm | yarn |
|---|---|---|---|---|
| `devDependencies` | `--dev` | `--save-dev` | `--save-dev` | `-D` |

If install exits non-zero: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`.

Installing a catalogue plugin is the `dependency-selection` boundary: before installing, when preloaded evidence does not cover the plugin's install/registration contract for the detected Tailwind major, invoke `connectors/context7` once at the `dependency-selection` boundary with `library: <plugin package>`, `query: <install/register question>`, `version: <catalogue or installed version>`, `boundary: dependency-selection`. The execution log records the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup (`proof: yes` only when `served_version` equals `requested_version` verbatim; rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`), never the excerpt.

### Step 6: Register Plugins

Registration is idempotent.

For Tailwind v4:
- Read `<output_path>/src/styles/app.css`.
- If the catalogue's `v4_registration` literal is already present, no-op.
- Otherwise insert the registration line immediately after the line containing `@import "tailwindcss"`.
- If the insertion anchor is not available: `HALT: INVALID_INPUT: app.css`.

For Tailwind v3:
- Read the first existing `tailwind.config.{mjs,js,ts}` file.
- If the catalogue's `v3_plugins_entry` literal is already present, no-op.
- Otherwise insert the entry before the closing `]` of the `plugins:` array.
- If the plugins array cannot be edited: `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`.

### Step 7: Return Affected Files

Write the standard execution log and include:

```markdown
## Affected Files
```

List every touched path relative to `output_path`, one per line. Include `package.json`, the lockfile, `src/styles/app.css`, and `tailwind.config.*` when they were changed.

## Constraints

- Single-writer: never invoke from inside a parallel fan-out subroutine.
- Runs after DAG node 5.2 component build and before DAG node 5.3 page assembly.
- Idempotent across re-runs; read project state before each write.
- Do not modify files outside `output_path/package.json`, the lockfile, `output_path/src/styles/app.css`, and `output_path/tailwind.config.{mjs,js,ts}`.

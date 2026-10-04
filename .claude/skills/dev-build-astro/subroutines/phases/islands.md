---
name: phases/islands
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Build Svelte islands for interactive components: .svelte files in
  src/components/islands/ with client:visible hydration and assetUrl()
  for browser-emitted local asset URLs.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where to build the Astro project under the active workspace artifact root"
outputs:
  - key: island_files
    type: array
    description: "Svelte component files in src/components/islands/"
---

# Subroutine: phases/islands

## Purpose

Create interactive islands with Svelte.

## When to Use

Invoke on the component-build route after phases/component-build, before phases/fidelity-gate.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |

## Process


For interactive components requiring client-side JavaScript:

1. Create `.svelte` component in `src/components/islands/`
2. Use `client:visible` directive (default)
3. Keep bundle minimal
4. Copy `../../kit/pattern-asset-base.js` to `src/scripts/asset-base.js` when browser JavaScript emits local asset URLs. Route each URL through `assetUrl()` with a site-root-relative path that has no leading slash; never derive a mockup prefix inside a component.

**Svelte Island Pattern:**
```svelte
<script lang="ts">
  export let items: Array<{ title: string }>;
  let activeIndex = 0;
</script>

<div class="...">
  {#each items as item, i}
    <button
      class:active={i === activeIndex}
      on:click={() => activeIndex = i}
    >
      {item.title}
    </button>
  {/each}
</div>
```

**Usage in Astro:**
```astro
---
import Tabs from './islands/Tabs.svelte';
const tabData = await import('../data/tabs.json');
---
<Tabs client:visible items={tabData.items} />
```

**Reference:** `../../libraries/islands-patterns.md`


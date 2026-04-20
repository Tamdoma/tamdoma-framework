<!--
  Svelte Island Component Template

  Interactive components that require client-side JavaScript.
  Use with client:visible directive for lazy loading.

  Usage:
  1. Copy to src/components/islands/[ComponentName].svelte
  2. Import in Astro component with client:visible
  3. Pass data via props

  Reference: libraries/islands-patterns.md
-->

<script lang="ts">
  /**
   * Props interface
   * Define all props the component receives
   */
  interface Item {
    id: string;
    title: string;
    content: string;
  }

  // Props from parent
  export let items: Item[] = [];
  export let defaultActiveId: string | null = null;

  // Reactive state
  let activeId: string | null = defaultActiveId;

  // Methods
  function handleSelect(id: string) {
    activeId = activeId === id ? null : id;
  }

  // Computed values
  $: activeItem = items.find((item) => item.id === activeId);
</script>

<div class="island-component">
  <!-- Tab buttons -->
  <div class="tabs" role="tablist">
    {#each items as item (item.id)}
      <button
        role="tab"
        aria-selected={activeId === item.id}
        aria-controls={`panel-${item.id}`}
        class="tab"
        class:active={activeId === item.id}
        on:click={() => handleSelect(item.id)}
      >
        {item.title}
      </button>
    {/each}
  </div>

  <!-- Tab panels -->
  <div class="panels">
    {#each items as item (item.id)}
      <div
        id={`panel-${item.id}`}
        role="tabpanel"
        class="panel"
        class:active={activeId === item.id}
        hidden={activeId !== item.id}
      >
        <h3>{item.title}</h3>
        <p>{item.content}</p>
      </div>
    {/each}
  </div>
</div>

<style>
  .island-component {
    width: 100%;
  }

  .tabs {
    display: flex;
    gap: 0.5rem;
    border-bottom: 1px solid #e5e7eb;
    margin-bottom: 1rem;
  }

  .tab {
    padding: 0.75rem 1.5rem;
    border: none;
    background: transparent;
    cursor: pointer;
    font-size: 1rem;
    color: #6b7280;
    border-bottom: 2px solid transparent;
    transition: all 0.2s ease;
  }

  .tab:hover {
    color: #374151;
  }

  .tab.active {
    color: #2563eb;
    border-bottom-color: #2563eb;
  }

  .panel {
    padding: 1rem;
  }

  .panel h3 {
    margin-bottom: 0.5rem;
    font-size: 1.25rem;
    font-weight: 600;
  }

  .panel p {
    color: #6b7280;
  }
</style>

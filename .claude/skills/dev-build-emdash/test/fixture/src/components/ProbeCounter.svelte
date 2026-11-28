<script lang="ts">
  let count = $state(0);
</script>

<button class="probe-counter" onclick={() => (count += 1)}>count {count}</button>

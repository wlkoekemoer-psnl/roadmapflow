<script lang="ts">
  import "bootstrap/dist/css/bootstrap.min.css";
  import { onMount } from 'svelte';

	onMount(async () => {
	// @ts-ignore
	await import('bootstrap/dist/js/bootstrap.bundle.min.js');
	});
</script>

<svelte:head>
  <title>🚀 Roadmap Flow</title>
</svelte:head>

<style>
  :global(body) {
    background-color: #212529;
    color-scheme: dark;
  }
</style>

<div data-bs-theme="dark">
  <slot />
</div>
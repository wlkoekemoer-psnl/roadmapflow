<script lang="ts">
  export let data;
  export let form; // This holds the results from our actions

  // This variable will track which item ID is currently being edited
  let editingId: number | null = null;

  // After a successful action, reset the editing state
  $: if (form?.success) {
    editingId = null;
  }
</script>

<div class="container mt-5" style="max-width: 800px;">
  <h1 class="mb-4">Settings</h1>
  <a href="/" class="btn btn-outline-secondary mb-4">← Back to Roadmap</a>

  <div class="card bg-dark text-white">
    <div class="card-header">
      <h3>Manage Definition of Ready (DoR)</h3>
    </div>
    <div class="card-body">
      <p class="text-body-secondary">
        Add or remove the checklist items for your DoR.
      </p>

      <form method="POST" action="?/add" class="d-flex mb-4">
        <input
          type="text"
          name="itemText"
          class="form-control me-2"
          placeholder="e.g., 'Business case defined'"
          required
        />
        <button type="submit" class="btn btn-primary">Add</button>
      </form>

      {#if form?.message}
        <div class="alert alert-danger">{form.message}</div>
      {/if}

<ul class="list-group">
  {#each data.dorItems as item, i (item.id)}
    <li class="list-group-item bg-dark text-white d-flex justify-content-between align-items-center">
      
      {#if editingId === item.id}
        <form method="POST" action="?/edit" class="d-flex w-100">
          <input type="hidden" name="id" value={item.id} />
          <input
            type="text"
            name="itemText"
            class="form-control me-2"
            value={item.itemText}
            autofocus
          />
          <button type="submit" class="btn btn-sm btn-success me-2">Save</button>
          <button 
            type="button" 
            class="btn btn-sm btn-secondary" 
            on:click={() => (editingId = null)}>
            Cancel
          </button>
        </form>
      {:else}
        <div class="d-flex align-items-center">
          <div class="d-flex flex-column me-2">
            <form method="POST" action="?/moveUp" class="m-0 p-0">
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" class="btn btn-sm btn-outline-secondary border-0" title="Move Up" disabled={i === 0}>↑</button>
            </form>
            <form method="POST" action="?/moveDown" class="m-0 p-0">
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" class="btn btn-sm btn-outline-secondary border-0" title="Move Down" disabled={i === data.dorItems.length - 1}>↓</button>
            </form>
          </div>
          <span>{item.itemText}</span>
        </div>

        <div class="d-flex">
          <button 
            type="button" 
            class="btn btn-sm btn-outline-secondary border-0 me-2" 
            title="Edit item"
            on:click={() => (editingId = item.id)}>
            Edit
          </button>

          <form method="POST" action="?/delete" style="margin-block-end: 0;">
            <input type="hidden" name="id" value={item.id} />
            <button type="submit" class="btn btn-sm btn-outline-danger border-0 btn-remove-dor" title="Delete item">
              ×
            </button>
          </form>
        </div>
      {/if}
    </li>
  {:else}
    <li class="list-group-item bg-dark text-body-secondary">
      No DoR items defined yet.
    </li>
  {/each}
</ul>

    </div>
  </div>
</div>

<style>
  .btn-remove-dor {
    font-size: 1.2rem;
    line-height: 1;
    opacity: 0.5;
  }
  .btn-remove-dor:hover {
    opacity: 1;
    color: var(--bs-danger);
  }
</style>
<script lang="ts">
  export let data;
  
  import { onMount } from 'svelte';
  
  let editModal: any;

  onMount(() => {
    const modalEl = document.getElementById('editModal');
    if (modalEl) {
      // @ts-ignore
      import('bootstrap/dist/js/bootstrap.bundle.min.js').then(bootstrap => {
        editModal = new bootstrap.default.Modal(modalEl);
      });
    }
  });

  /**
   * Helper function to format dates for the input[type="date"]
   * (which requires YYYY-MM-DD)
   */
  function formatDateForInput(dateString: string | null): string {
    if (!dateString) return '';
    try {
      // Create date object from 'YYYY-MM-DD HH:MM:SS' or 'YYYY-MM-DD'
      const date = new Date(dateString.split(' ')[0]);
      // return date.toISOString().split('T')[0]; // This can be off by one day due to timezone
      
      // A more reliable way to get local YYYY-MM-DD
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
      
    } catch (e) {
      return '';
    }
  }


  async function openEditModal(itemId: number) {
    if (!editModal) return;

    try {
      // 1. Fetch all data for this item
      const response = await fetch(`/api/item/${itemId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch item data');
      }
      const d = await response.json();

      // 2. Populate the simple form fields
      (document.getElementById('edit-item-id') as HTMLInputElement).value = d.item.id;
      (document.getElementById('edit-title') as HTMLInputElement).value = d.item.title;
      (document.getElementById('edit-bakkie') as HTMLInputElement).value = d.theme;
      (document.getElementById('edit-capturePoint') as HTMLSelectElement).value = d.item.origin;
      (document.getElementById('edit-status') as HTMLSelectElement).value = d.item.status;
      
      // 2b. *** POPULATE NEW DATE FIELDS ***
      (document.getElementById('edit-startDate') as HTMLInputElement).value = formatDateForInput(d.item.startDate);
      (document.getElementById('edit-endDate') as HTMLInputElement).value = formatDateForInput(d.item.endDate);


        // 3. Build the DoR List HTML
          const dorListEl = document.getElementById('edit-dor-list');
          if (dorListEl) {
            dorListEl.innerHTML = ''; // Clear old list
            d.dorList.forEach((dorItem: any) => {
              const checked = dorItem.isChecked ? 'checked' : '';
              
              // *** THIS IS THE FIX ***
              // The 'name' and 'id' now use 'templateId', not 'statusId'
              dorListEl.innerHTML += `
                <div class="list-group-item bg-transparent text-white px-0">
                  <div class="form-check">
                    <input 
                      class="form-check-input" 
                      type="checkbox" 
                      name="dor_template_${dorItem.templateId}" 
                      id="dor_template_${dorItem.templateId}" 
                      ${checked} 
                    />
                    <label class="form-check-label" for="dor_template_${dorItem.templateId}">
                      ${dorItem.itemText}
                    </label>
                  </div>
                </div>
              `;
            });
          }

      // 4. Build the Audit Log HTML
      const auditLogEl = document.getElementById('edit-audit-log');
      if (auditLogEl) {
        auditLogEl.innerHTML = ''; // Clear old log
        d.auditLog.forEach((log: any) => {
          auditLogEl.innerHTML += `
            <li class="list-group-item bg-transparent text-white px-0 py-2">
              <strong>${new Date(log.timestamp).toLocaleString()}</strong>
              <div class="text-body-secondary">${log.message}</div>
              ${log.comment ? `<div class="text-body-secondary fst-italic">"${log.comment}"</div>` : ''}
            </li>
          `;
        });
      }

      // 5. Finally, show the modal
      editModal.show();

    } catch (err) {
      console.error(err);
      alert('Error opening item. See console for details.');
    }
  }

/**
   * Formats dates for display on the cards
   */
  function formatCardDate(isoDate: string | null): string {
    if (!isoDate) return '';
    try {
      const date = new Date(isoDate);
      // Format as "30 Oct"
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    } catch (e) {
      return '';
    }
  }
</script>

<nav class="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-secondary-subtle">
  <div class="container-fluid">
    <a class="navbar-brand" href="#">🚀 Roadmap Flow</a>
    <div class="collapse navbar-collapse">
      <ul class="navbar-nav me-auto mb-2 mb-lg-0">
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">
            2025 Annual Plan
          </a>
          <ul class="dropdown-menu">
            <li><a class="dropdown-item" href="#">2025 Annual Plan (Active)</a></li>
            <li><a class="dropdown-item" href="#">2024 (Archived)</a></li>
            <li><hr class="dropdown-divider" /></li>
            <li><a class="dropdown-item" href="#">Manage Roadmaps...</a></li>
          </ul>
        </li>
      </ul>
      <button class="btn btn-primary me-2" data-bs-toggle="modal" data-bs-target="#itemModal">
        + Add New Item
      </button>
      <button class="btn btn-outline-secondary me-2">View Timeline</button>
      <button
        class="btn btn-outline-success me-2"
        data-bs-toggle="modal"
        data-bs-target="#completedModal"
      >
        View Completed
      </button>
      <a href="/settings" class="btn btn-outline-secondary me-2">Settings</a>
      <button class="btn btn-outline-secondary">Export to PDF</button>
    </div>
  </div>
</nav>

<div class="container-fluid mt-4">
  <div class="row g-4">
      <div class="col-lg-4">
        <div class="swimlane">
          <div class="swimlane-title text-success d-flex justify-content-between align-items-center">
            <span>NOW (Working On)</span>
            
            <span class="text-body-secondary fw-bold" style="font-size: 1rem;">
              {data.items.filter(item => item.status === 'NOW').length}
            </span>
          </div>
          {#each data.items.filter(item => item.status === 'NOW') as item}
            <div class="card bg-dark text-white mb-3 item-card" on:click={() => openEditModal(item.id)}>
              <div class="card-body">
                <h6 class="card-title">{item.title}</h6>
                <div class="d-flex justify-content-between small mt-2 pt-3">
                  <span class="text-body-secondary">Bakkie: {item.bakkieName || 'N/A'}</span>
                  <span class="fw-bold text-success-emphasis">
                    {formatCardDate(item.startDate)} - {formatCardDate(item.endDate)}
                  </span>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </div>


<div class="col-lg-4">
        <div class="swimlane">
          <div class="swimlane-title text-warning d-flex justify-content-between align-items-center">
            <span>NEXT (Staging)</span>
            <span class="text-body-secondary fw-bold" style="font-size: 1rem;">
              {data.items.filter(item => item.status === 'NEXT').length}
            </span>
          </div>

          {#each data.items.filter(item => item.status === 'NEXT') as item}
            {@const dorTotal = item.dorTotal || 0}
            {@const dorChecked = item.dorChecked || 0}
            {@const dorPercent = dorTotal > 0 ? (dorChecked / dorTotal) * 100 : 0}

            {@const isReady = dorTotal > 0 && dorChecked === dorTotal}
            {@const isStarted = dorTotal > 0 && dorChecked > 0}
            {@const isNotStarted = dorTotal > 0 && dorChecked === 0}
            {@const isNA = dorTotal === 0}

            {@const dorStatusText = 
              isNA ? 'DoR: N/A' :
              isNotStarted ? 'DoR: Not started' :
              isReady ? 'DoR: Ready for dev' :
              `DoR: ${dorChecked} of ${dorTotal}`
            }
            {@const dorStatusColor =
              isNA ? 'text-body-secondary' :
              isNotStarted ? 'text-danger' :
              isReady ? 'text-success-emphasis' :
              'text-warning-emphasis'
            }
            {@const dorBarColor =
              isNA ? 'bg-secondary' :
              isNotStarted ? 'bg-danger' :
              isReady ? 'bg-success' :
              'bg-warning'
            }

            <div class="card bg-dark text-white mb-3 item-card" on:click={() => openEditModal(item.id)}>
              <div class="card-body">
                <h6 class="card-title">{item.title}</h6>
                <p class="card-text small">Bakkie: {item.bakkieName || 'N/A'}</p>
                
                <div class="progress" role="progressbar" style="height: 10px;">
                  <div class="progress-bar {dorBarColor}" style="width: {dorPercent}%;"></div>
                </div>
                <div class="d-flex justify-content-between small mt-1">
                  <span class={dorStatusColor}>{dorStatusText}</span>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </div>

<div class="col-lg-4">
        <div class="swimlane">
          <div class="swimlane-title text-info d-flex justify-content-between align-items-center">
            <span>LATER (Wishlist)</span>
            <span class="text-body-secondary fw-bold" style="font-size: 1rem;">
              {data.items.filter(item => item.status === 'LATER').length}
            </span>
          </div>

          {#each data.items.filter(item => item.status === 'LATER') as item}
            {@const dorTotal = item.dorTotal || 0}
            {@const dorChecked = item.dorChecked || 0}
            {@const dorPercent = dorTotal > 0 ? (dorChecked / dorTotal) * 100 : 0}

            {@const isReady = dorTotal > 0 && dorChecked === dorTotal}
            {@const isStarted = dorTotal > 0 && dorChecked > 0}
            {@const isNotStarted = dorTotal > 0 && dorChecked === 0}
            {@const isNA = dorTotal === 0}

            {@const dorStatusText = 
              isNA ? 'DoR: N/A' :
              isNotStarted ? 'DoR: Not started' :
              isReady ? 'DoR: Ready for dev' :
              `DoR: ${dorChecked} of ${dorTotal}`
            }
            {@const dorStatusColor =
              isNA ? 'text-body-secondary' :
              isNotStarted ? 'text-danger' :
              isReady ? 'text-success-emphasis' :
              'text-warning-emphasis'
            }
            {@const dorBarColor =
              isNA ? 'bg-secondary' :
              isNotStarted ? 'bg-danger' :
              isReady ? 'bg-success' :
              'bg-warning'
            }

            <div class="card bg-dark text-white mb-3 item-card" on:click={() => openEditModal(item.id)}>
              <div class="card-body">
                <h6 class="card-title">{item.title}</h6>
                <p class="card-text small">Bakkie: {item.bakkieName || 'N/A'}</p>
                
                <div class="progress" role="progressbar" style="height: 10px;">
                  <div class="progress-bar {dorBarColor}" style="width: {dorPercent}%;"></div>
                </div>
                <div class="d-flex justify-content-between small mt-1">
                  <span class={dorStatusColor}>{dorStatusText}</span>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </div>
  </div>
</div>

<div class="modal fade" id="itemModal" tabindex="-1">
  <div class="modal-dialog modal-lg">
    <div class="modal-content bg-dark text-white">
      
      <form method="POST" action="?/addItem">
        <div class="modal-header">
          <h5 class="modal-title">Add New Roadmap Item</h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <div class="row">
            <div class="col-md-12">
              
              <div class="mb-3">
                <label class="form-label">Roadmap item</label>
                <input type="text" name="title" class="form-control" placeholder="e.g., 'User Login v2'" required />
              </div>

              <div class="row">
                <div class="col-md-4 mb-3">
                  <label class="form-label">Bakkie (Theme)</label>
                  <input type="text" name="bakkie" class="form-control" placeholder="e.g., 'Core Auth'" />
                </div>
                
                <div class="col-md-4 mb-3">
                  <label class="form-label">Capture Point</label>
                  <select name="capturePoint" class="form-select" required>
                    <option value="" disabled selected>Select when...</option>
                    <option value="planned">Planned Item (Strategy)</option>
                    <option value="in-year">In-Year Addition</option>
                  </select>
                </div>
                
                <div class="col-md-4 mb-3">
                  <label class="form-label">Swimlane</label>
                  <select name="status" class="form-select" required>
                    <option value="LATER" selected>Later (Default)</option>
                    <option value="NEXT">Next</option>
                    <option value="NOW">Now</option>
                  </select>
                </div>
              </div>
              <hr />

              <h5>Definition of Ready (DoR) Checklist</h5>
              <p class="small text-body-secondary">
                This item will be created with the following DoR checklist.
              </p>
              
              <div class="list-group list-group-flush mb-2" style="max-height: 250px; overflow-y: auto;">
                {#each data.dorTemplateItems as item (item.id)}
                  <div class="list-group-item bg-transparent text-white px-0">
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="dor-template-{item.id}" disabled />
                      <label class="form-check-label text-body-secondary" for="dor-template-{item.id}">
                        {item.itemText}
                      </label>
                    </div>
                  </div>
                {:else}
                  <div class="list-group-item bg-transparent text-body-secondary px-0">
                    No DoR items defined. <a href="/settings">Go to settings to add some.</a>
                  </div>
                {/each}
              </div>

            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary me-auto" data-bs-dismiss="modal">Close</button>
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </div>
      </form>

    </div>
  </div>
</div>

<div class="modal fade" id="completedModal" tabindex="-1">
  <div class="modal-dialog modal-lg">
    <div class="modal-content bg-dark text-white">
      <div class="modal-header">
        <h5 class="modal-title">Completed Items (2025)</h5>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <p>Click an item to view its read-only details.</p>
        <div class="list-group">
          <a
            href="#"
            class="list-group-item list-group-item-action bg-dark text-white completed-item-list-group-item"
            data-bs-toggle="modal"
            data-bs-target="#itemModal"
          >
            <div class="d-flex w-100 justify-content-between">
              <h6 class="mb-1">[P-000] Setup Project</h6>
              <small>Completed: Oct 28, 2025</small>
            </div>
            <p class="mb-1 small text-body-secondary">Theme: Infrastructure</p>
          </a>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
      </div>
    </div>
  </div>
</div>

<div class="modal fade" id="editModal" tabindex="-1">
  <div class="modal-dialog modal-lg">
    <div class="modal-content bg-dark text-white">
      
      <form method="POST" action="?/editItem">
        <input type="hidden" name="id" id="edit-item-id" />

        <div class="modal-header">
          <h5 class="modal-title">Edit Roadmap Item</h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <div class="row">
            <div class="col-md-7">
              <div class="mb-3">
                <label class="form-label">Roadmap item</label>
                <input type="text" name="title" id="edit-title" class="form-control" required />
              </div>

              <div class="row">
                <div class="col-md-4 mb-3">
                  <label class="form-label">Bakkie (Theme)</label>
                  <input type="text" name="bakkie" id="edit-bakkie" class="form-control" />
                </div>
                <div class="col-md-4 mb-3">
                  <label class="form-label">Capture Point</label>
                  <select name="capturePoint" id="edit-capturePoint" class="form-select" required>
                    <option value="planned">Planned Item (Strategy)</option>
                    <option value="in-year">In-Year Addition</option>
                  </select>
                </div>
                <div class="col-md-4 mb-3">
                  <label class="form-label">Swimlane</label>
                  <select name="status" id="edit-status" class="form-select" required>
                    <option value="LATER">Later</option>
                    <option value="NEXT">Next</option>
                    <option value="NOW">Now</option>
                  </select>
                </div>
              </div>
              
              <div class="row">
                <div class="col-6 mb-3">
                  <label class="form-label">Start Date</label>
                  <input type="date" name="startDate" id="edit-startDate" class="form-control" />
                </div>
                <div class="col-6 mb-3">
                  <label class="form-label">End Date</label>
                  <input type="date" name="endDate" id="edit-endDate" class="form-control" />
                </div>
              </div>
              <hr />

              <h5>Definition of Ready (DoR) Checklist</h5>
              <div class="list-group list-group-flush mb-2" id="edit-dor-list" style="max-height: 250px; overflow-y: auto;">
                </div>
            </div>

            <div class="col-md-5" style="border-left: 1px solid #495057;">
              <h5>Audit Log & Comments</h5>
              <textarea class="form-control mb-2" name="newComment" rows="2" placeholder="Add a comment..."></textarea>
              
              <ul class="list-group list-group-flush small" id="edit-audit-log" style="max-height: 300px; overflow-y: auto;">
                </ul>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary me-auto" data-bs-dismiss="modal">Close</button>
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </div>
      </form>

    </div>
  </div>
</div>

<style>
  .swimlane {
    min-height: 80vh;
    background-color: #343a40;
    border-radius: 8px;
    padding: 16px;
  }
  .swimlane-title {
    font-size: 1.2rem;
    font-weight: bold;
    border-bottom: 2px solid #495057;
    padding-bottom: 8px;
    margin-bottom: 16px;
  }
  .item-card {
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .item-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }
  .origin-icon {
    font-size: 0.8em;
    font-weight: bold;
    display: inline-block;
    width: 1.2em;
    height: 1.2em;
    text-align: center;
    border-radius: 50%;
    background-color: #6c757d;
    color: white;
    margin-right: 5px;
    line-height: 1.2em;
  }
  .origin-strategy {
    background-color: #0d6efd;
  }
  .btn-remove-dor {
    font-size: 1.2rem;
    line-height: 1;
    opacity: 0.5;
  }
  .btn-remove-dor:hover {
    opacity: 1;
    color: var(--bs-danger);
  }
  .completed-item-list-group-item {
    cursor: pointer;
  }
  .completed-item-list-group-item:hover {
    background-color: #343a40 !important;
  }
</style>
let state = loadState();
let activeCategory = "common";
let statusFilter = "all";

const summaryCards = document.getElementById("summaryCards");
const categoryBars = document.getElementById("categoryBars");
const statusChart = document.getElementById("statusChart");
const statusLegend = document.getElementById("statusLegend");
const categoryTabs = document.getElementById("categoryTabs");
const checkTableBody = document.getElementById("checkTableBody");
const filterStatus = document.getElementById("filterStatus");
const itemModal = document.getElementById("itemModal");
const itemForm = document.getElementById("itemForm");
const editItemId = document.getElementById("editItemId");
const itemCategory = document.getElementById("itemCategory");
const itemName = document.getElementById("itemName");
const itemOwner = document.getElementById("itemOwner");
const itemNote = document.getElementById("itemNote");
const modalTitle = document.getElementById("modalTitle");

function persist() {
  saveState(state);
  render();
}

function getStats(items = state.items) {
  const total = items.length;
  const ok = items.filter((item) => item.status === "ok").length;
  const ng = items.filter((item) => item.status === "ng").length;
  const pending = items.filter((item) => item.status === "pending").length;
  const checked = ok + ng;
  const rate = total === 0 ? 0 : Math.round((ok / total) * 100);

  return { total, ok, ng, pending, checked, rate };
}

function getCategoryStats(categoryId) {
  const items = state.items.filter((item) => item.category === categoryId);
  return { ...getStats(items), items };
}

function renderSummary() {
  const stats = getStats();
  const cards = [
    { label: "전체 항목", value: stats.total, tone: "neutral" },
    { label: "적정", value: stats.ok, tone: "ok" },
    { label: "미흡", value: stats.ng, tone: "ng" },
    { label: "미점검", value: stats.pending, tone: "pending" },
    { label: "적정률", value: `${stats.rate}%`, tone: "rate" },
  ];

  summaryCards.innerHTML = cards
    .map(
      (card) => `
        <article class="summary-card summary-card--${card.tone}">
          <span class="summary-card__label">${card.label}</span>
          <strong class="summary-card__value">${card.value}</strong>
        </article>
      `
    )
    .join("");
}

function renderCategoryBars() {
  categoryBars.innerHTML = CATEGORIES.map((category) => {
    const stats = getCategoryStats(category.id);
    const progress = stats.total === 0 ? 0 : Math.round((stats.ok / stats.total) * 100);

    return `
      <div class="category-bar">
        <div class="category-bar__head">
          <span class="category-bar__label">${category.label}</span>
          <span class="category-bar__meta">적정 ${stats.ok} / 미흡 ${stats.ng} / 미점검 ${stats.pending}</span>
        </div>
        <div class="category-bar__track">
          <div class="category-bar__fill" style="width:${progress}%; background:${category.color}"></div>
        </div>
        <span class="category-bar__rate">${progress}%</span>
      </div>
    `;
  }).join("");
}

function renderStatusChart() {
  const stats = getStats();
  const segments = [
    { key: "ok", label: "적정", value: stats.ok, color: "#16a34a" },
    { key: "ng", label: "미흡", value: stats.ng, color: "#dc2626" },
    { key: "pending", label: "미점검", value: stats.pending, color: "#94a3b8" },
  ];

  if (stats.total === 0) {
    statusChart.innerHTML = `<div class="status-chart__empty">등록된 항목이 없습니다.</div>`;
    statusLegend.innerHTML = "";
    return;
  }

  statusChart.innerHTML = segments
    .map((segment) => {
      const width = (segment.value / stats.total) * 100;
      return `
        <div
          class="status-chart__segment"
          style="width:${width}%; background:${segment.color}"
          title="${segment.label} ${segment.value}건"
        ></div>
      `;
    })
    .join("");

  statusLegend.innerHTML = segments
    .map(
      (segment) => `
        <li>
          <span class="legend__dot" style="background:${segment.color}"></span>
          ${segment.label} ${segment.value}건
        </li>
      `
    )
    .join("");
}

function renderTabs() {
  categoryTabs.innerHTML = CATEGORIES.map((category) => {
    const stats = getCategoryStats(category.id);
    const active = category.id === activeCategory ? " is-active" : "";
    return `
      <button
        type="button"
        class="tab${active}"
        data-category="${category.id}"
        role="tab"
        aria-selected="${category.id === activeCategory}"
      >
        ${category.label}
        <span class="tab__count">${stats.total}</span>
      </button>
    `;
  }).join("");
}

function renderTable() {
  const filtered = state.items
    .filter((item) => item.category === activeCategory)
    .filter((item) => (statusFilter === "all" ? true : item.status === statusFilter));

  if (filtered.length === 0) {
    checkTableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-row">표시할 항목이 없습니다.</td>
      </tr>
    `;
    return;
  }

  checkTableBody.innerHTML = filtered
    .map((item, index) => {
      const statusButtons = ["ok", "ng", "pending"].map((status) => {
        const labels = { ok: "적정", ng: "미흡", pending: "미점검" };
        const active = item.status === status ? " is-active" : "";
        return `
          <button
            type="button"
            class="status-btn status-btn--${status}${active}"
            data-action="status"
            data-id="${item.id}"
            data-status="${status}"
          >
            ${labels[status]}
          </button>
        `;
      }).join("");

      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(item.name)}</td>
          <td>
            <input
              type="text"
              class="inline-input"
              value="${escapeAttr(item.owner)}"
              data-action="owner"
              data-id="${item.id}"
              placeholder="담당자"
            >
          </td>
          <td><div class="status-group">${statusButtons}</div></td>
          <td>
            <input
              type="text"
              class="inline-input inline-input--wide"
              value="${escapeAttr(item.note)}"
              data-action="note"
              data-id="${item.id}"
              placeholder="비고 입력"
            >
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn--small btn--ghost" data-action="edit" data-id="${item.id}">수정</button>
              <button type="button" class="btn btn--small btn--danger" data-action="delete" data-id="${item.id}">삭제</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderCategoryOptions(selected = activeCategory) {
  itemCategory.innerHTML = CATEGORIES.map((category) => {
    const selectedAttr = category.id === selected ? " selected" : "";
    return `<option value="${category.id}"${selectedAttr}>${category.label}</option>`;
  }).join("");
}

function render() {
  renderSummary();
  renderCategoryBars();
  renderStatusChart();
  renderTabs();
  renderTable();
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(text) {
  return escapeHtml(text).replaceAll("'", "&#39;");
}

function findItem(itemId) {
  return state.items.find((item) => item.id === itemId);
}

function updateItem(itemId, patch) {
  const item = findItem(itemId);
  if (!item) {
    return;
  }

  Object.assign(item, patch, { updatedAt: new Date().toISOString() });
  persist();
}

function openModal(mode, item = null) {
  renderCategoryOptions(item ? item.category : activeCategory);
  editItemId.value = item ? item.id : "";
  itemName.value = item ? item.name : "";
  itemOwner.value = item ? item.owner : "";
  itemNote.value = item ? item.note : "";
  modalTitle.textContent = mode === "edit" ? "항목 수정" : "항목 추가";
  itemModal.showModal();
}

function closeModal() {
  itemModal.close();
  itemForm.reset();
  editItemId.value = "";
}

function handleFormSubmit(event) {
  event.preventDefault();

  const payload = {
    category: itemCategory.value,
    name: itemName.value.trim(),
    owner: itemOwner.value.trim(),
    note: itemNote.value.trim(),
    updatedAt: new Date().toISOString(),
  };

  if (!payload.name) {
    return;
  }

  if (editItemId.value) {
    updateItem(editItemId.value, payload);
  } else {
    state.items.push({
      id: `item-${Date.now()}`,
      status: "pending",
      ...payload,
    });
    persist();
  }

  closeModal();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `quality-dashboard-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function resetData() {
  if (!confirm("모든 데이터를 초기값으로 되돌릴까요?")) {
    return;
  }

  state = createDefaultState();
  persist();
}

categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) {
    return;
  }

  activeCategory = button.dataset.category;
  render();
});

checkTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }

  const { action, id } = button.dataset;
  const item = findItem(id);
  if (!item) {
    return;
  }

  if (action === "status") {
    updateItem(id, { status: button.dataset.status });
  }

  if (action === "edit") {
    openModal("edit", item);
  }

  if (action === "delete") {
    if (!confirm(`"${item.name}" 항목을 삭제할까요?`)) {
      return;
    }
    state.items = state.items.filter((entry) => entry.id !== id);
    persist();
  }
});

checkTableBody.addEventListener("change", (event) => {
  const input = event.target.closest("[data-action='owner'], [data-action='note']");
  if (!input) {
    return;
  }

  updateItem(input.dataset.id, {
    [input.dataset.action]: input.value.trim(),
  });
});

filterStatus.addEventListener("change", () => {
  statusFilter = filterStatus.value;
  renderTable();
});

document.getElementById("addItemBtn").addEventListener("click", () => openModal("add"));
document.getElementById("cancelModalBtn").addEventListener("click", closeModal);
document.getElementById("exportBtn").addEventListener("click", exportData);
document.getElementById("resetBtn").addEventListener("click", resetData);
itemForm.addEventListener("submit", handleFormSubmit);

const todoRoot = document.querySelector("[data-todo-root]");
if (todoRoot) {
  initTodoWidget(todoRoot, { compact: true });
}

render();

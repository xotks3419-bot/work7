let state = loadWordDictState();
let currentPage = 1;
let pageSize = 20;
let searchQuery = "";
let filterFormat = "all";
let filterGov = "all";
let filterDomain = "";
let detailWordId = null;
let searchDebounce = null;

const summaryCards = document.getElementById("summaryCards");
const wordTableBody = document.getElementById("wordTableBody");
const resultInfo = document.getElementById("resultInfo");
const paginationEl = document.getElementById("pagination");
const searchInput = document.getElementById("searchInput");
const filterFormatEl = document.getElementById("filterFormat");
const filterGovEl = document.getElementById("filterGov");
const filterDomainEl = document.getElementById("filterDomain");
const pageSizeSelect = document.getElementById("pageSizeSelect");
const wordModal = document.getElementById("wordModal");
const wordForm = document.getElementById("wordForm");
const detailModal = document.getElementById("detailModal");
const formError = document.getElementById("formError");
const editWordId = document.getElementById("editWordId");
const modalTitle = document.getElementById("modalTitle");

const fields = {
  wordName: document.getElementById("fieldWordName"),
  engAbbr: document.getElementById("fieldEngAbbr"),
  engName: document.getElementById("fieldEngName"),
  description: document.getElementById("fieldDescription"),
  formatWordYn: document.getElementById("fieldFormatYn"),
  govReflectYn: document.getElementById("fieldGovYn"),
  domainClass: document.getElementById("fieldDomain"),
  remark: document.getElementById("fieldRemark"),
};

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFilteredWords() {
  return filterWords(state.words, {
    query: searchQuery,
    formatYn: filterFormat,
    govYn: filterGov,
    domain: filterDomain,
  });
}

function renderSummary() {
  const stats = getWordDictStats(state.words);
  const cards = [
    { label: "전체 단어", value: stats.total.toLocaleString("ko-KR"), tone: "neutral" },
    { label: "형식단어", value: stats.formatCount.toLocaleString("ko-KR"), tone: "rate" },
    { label: "범정부 반영", value: stats.govCount.toLocaleString("ko-KR"), tone: "ok" },
    { label: "사용자 등록", value: stats.userAdded.toLocaleString("ko-KR"), tone: "pending" },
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

function fillDomainFilter() {
  const current = filterDomainEl.value;
  const domains = getDomainOptions(state.words);
  filterDomainEl.innerHTML =
    '<option value="">출처 전체</option>' +
    domains
      .map(
        (d) =>
          `<option value="${escapeHtml(d)}"${d === current ? " selected" : ""}>${escapeHtml(d)}</option>`
      )
      .join("");
}

function renderTable() {
  const filtered = getFilteredWords();
  const pageData = paginate(filtered, currentPage, pageSize);
  currentPage = pageData.page;

  resultInfo.textContent = `검색 결과 ${pageData.total.toLocaleString("ko-KR")}건 · ${pageData.page}/${pageData.totalPages} 페이지`;

  if (pageData.items.length === 0) {
    wordTableBody.innerHTML =
      '<tr><td colspan="9" class="empty-row">조건에 맞는 단어가 없습니다.</td></tr>';
  } else {
    const offset = (pageData.page - 1) * pageData.pageSize;
    wordTableBody.innerHTML = pageData.items
      .map((word, i) => {
        const no = pageData.total - (offset + i);
        return `
          <tr data-id="${word.id}">
            <td>${no}</td>
            <td><strong>${escapeHtml(word.wordName)}</strong></td>
            <td><code>${escapeHtml(word.engAbbr)}</code></td>
            <td>${escapeHtml(word.engName)}</td>
            <td class="cell-desc" title="${escapeHtml(word.description)}">${escapeHtml(word.description)}</td>
            <td><span class="badge ${word.formatWordYn === "Y" ? "badge--y" : "badge--muted"}">${word.formatWordYn}</span></td>
            <td>${escapeHtml(word.domainClass)}</td>
            <td><span class="badge ${word.govReflectYn === "Y" ? "badge--y" : "badge--muted"}">${word.govReflectYn}</span></td>
            <td>
              <div class="row-actions" data-stop-row>
                <button type="button" class="btn btn--small btn--ghost" data-action="edit">수정</button>
                <button type="button" class="btn btn--small btn--danger" data-action="delete">삭제</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  renderPagination(pageData);
}

function renderPagination(pageData) {
  const { page, totalPages } = pageData;
  if (totalPages <= 1) {
    paginationEl.innerHTML = "";
    return;
  }

  const buttons = [];
  buttons.push(
    `<button type="button" class="page-btn" data-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>이전</button>`
  );

  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  let end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);

  if (start > 1) {
    buttons.push(`<button type="button" class="page-btn" data-page="1">1</button>`);
    if (start > 2) buttons.push('<span class="page-ellipsis">…</span>');
  }

  for (let p = start; p <= end; p += 1) {
    buttons.push(
      `<button type="button" class="page-btn${p === page ? " is-active" : ""}" data-page="${p}">${p}</button>`
    );
  }

  if (end < totalPages) {
    if (end < totalPages - 1) buttons.push('<span class="page-ellipsis">…</span>');
    buttons.push(
      `<button type="button" class="page-btn" data-page="${totalPages}">${totalPages}</button>`
    );
  }

  buttons.push(
    `<button type="button" class="page-btn" data-page="${page + 1}" ${page >= totalPages ? "disabled" : ""}>다음</button>`
  );

  paginationEl.innerHTML = buttons.join("");
}

function render() {
  renderSummary();
  fillDomainFilter();
  renderTable();
}

function readFormFields() {
  return {
    wordName: fields.wordName.value,
    engAbbr: fields.engAbbr.value,
    engName: fields.engName.value,
    description: fields.description.value,
    formatWordYn: fields.formatWordYn.value,
    govReflectYn: fields.govReflectYn.value,
    domainClass: fields.domainClass.value,
    remark: fields.remark.value,
  };
}

function setFormFields(word) {
  fields.wordName.value = word.wordName;
  fields.engAbbr.value = word.engAbbr;
  fields.engName.value = word.engName;
  fields.description.value = word.description;
  fields.formatWordYn.value = word.formatWordYn;
  fields.govReflectYn.value = word.govReflectYn;
  fields.domainClass.value = word.domainClass;
  fields.remark.value = word.remark;
}

function clearFormError() {
  formError.hidden = true;
  formError.textContent = "";
}

function showFormError(message) {
  formError.hidden = false;
  formError.textContent = message;
}

function openAddModal() {
  editWordId.value = "";
  modalTitle.textContent = "단어 등록";
  wordForm.reset();
  fields.formatWordYn.value = "N";
  fields.govReflectYn.value = "N";
  clearFormError();
  wordModal.showModal();
  fields.wordName.focus();
}

function openEditModal(id) {
  const word = state.words.find((w) => w.id === id);
  if (!word) return;
  editWordId.value = id;
  modalTitle.textContent = "단어 수정";
  setFormFields(word);
  clearFormError();
  wordModal.showModal();
  fields.wordName.focus();
}

function openDetailModal(id) {
  const word = state.words.find((w) => w.id === id);
  if (!word) return;
  detailWordId = id;
  document.getElementById("detailTitle").textContent = word.wordName;
  const rows = [
    "wordName",
    "engAbbr",
    "engName",
    "description",
    "formatWordYn",
    "domainClass",
    "govReflectYn",
    "remark",
  ];
  document.getElementById("detailBody").innerHTML = rows
    .map(
      (key) =>
        `<dt>${WORD_FIELD_LABELS[key]}</dt><dd>${escapeHtml(word[key]) || "—"}</dd>`
    )
    .join("");
  detailModal.showModal();
}

function downloadExport() {
  const blob = new Blob([exportWordDictJson(state)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `standard-words-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById("addWordBtn").addEventListener("click", openAddModal);
document.getElementById("exportBtn").addEventListener("click", downloadExport);
document.getElementById("resetSeedBtn").addEventListener("click", () => {
  if (
    !confirm(
      "로컬 변경 사항을 모두 버리고 엑셀(C-03-08-01) 기준 3,008건으로 되돌릴까요?"
    )
  ) {
    return;
  }
  state = resetWordDictToSeed();
  currentPage = 1;
  render();
});

document.getElementById("cancelModalBtn").addEventListener("click", () => {
  wordModal.close();
});

document.getElementById("closeDetailBtn").addEventListener("click", () => {
  detailModal.close();
});

document.getElementById("editFromDetailBtn").addEventListener("click", () => {
  detailModal.close();
  if (detailWordId) openEditModal(detailWordId);
});

wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearFormError();
  const payload = readFormFields();
  const id = editWordId.value;
  const result = id
    ? updateWord(state, id, payload)
    : addWord(state, payload);

  if (!result.ok) {
    showFormError(result.error);
    return;
  }

  wordModal.close();
  currentPage = 1;
  render();
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    searchQuery = searchInput.value;
    currentPage = 1;
    renderTable();
  }, 200);
});

filterFormatEl.addEventListener("change", () => {
  filterFormat = filterFormatEl.value;
  currentPage = 1;
  renderTable();
});

filterGovEl.addEventListener("change", () => {
  filterGov = filterGovEl.value;
  currentPage = 1;
  renderTable();
});

filterDomainEl.addEventListener("change", () => {
  filterDomain = filterDomainEl.value;
  currentPage = 1;
  renderTable();
});

pageSizeSelect.addEventListener("change", () => {
  pageSize = Number(pageSizeSelect.value) || 20;
  currentPage = 1;
  renderTable();
});

wordTableBody.addEventListener("click", (event) => {
  const actionBtn = event.target.closest("[data-action]");
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  const id = row.dataset.id;

  if (actionBtn) {
    event.stopPropagation();
    const action = actionBtn.dataset.action;
    if (action === "edit") {
      openEditModal(id);
    } else if (action === "delete") {
      const word = state.words.find((w) => w.id === id);
      const label = word ? word.wordName : "항목";
      if (!confirm(`「${label}」 단어를 삭제할까요?`)) return;
      deleteWord(state, id);
      render();
    }
    return;
  }

  if (event.target.closest("[data-stop-row]")) return;
  openDetailModal(id);
});

paginationEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-page]");
  if (!btn || btn.disabled) return;
  currentPage = Number(btn.dataset.page);
  renderTable();
});

render();

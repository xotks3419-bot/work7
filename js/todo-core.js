const TODO_STORAGE_PREFIX = "todo-daily-";

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTodayLabel() {
  const now = new Date();
  const weekday = ["일", "월", "화", "수", "목", "금", "토"][now.getDay()];
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return `${y}년 ${m}월 ${d}일 (${weekday})`;
}

function loadTodoTasks() {
  try {
    const raw = localStorage.getItem(TODO_STORAGE_PREFIX + getTodayKey());
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTodoTasks(tasks) {
  localStorage.setItem(TODO_STORAGE_PREFIX + getTodayKey(), JSON.stringify(tasks));
}

function getTodoStats(tasks) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const left = total - done;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, left, pct };
}

function createTodoTask(text) {
  return {
    id: crypto.randomUUID(),
    text: text.trim(),
    done: false,
    createdAt: Date.now(),
  };
}

function filterTodoTasks(tasks, filter) {
  if (filter === "active") return tasks.filter((t) => !t.done);
  if (filter === "done") return tasks.filter((t) => t.done);
  return tasks;
}

function initTodoWidget(root, options = {}) {
  const compact = options.compact === true;
  let tasks = loadTodoTasks();
  let currentFilter = "all";

  const todayDateEl = root.querySelector("[data-todo-date]");
  const statTotalEl = root.querySelector("[data-todo-stat-total]");
  const statDoneEl = root.querySelector("[data-todo-stat-done]");
  const statLeftEl = root.querySelector("[data-todo-stat-left]");
  const progressBarEl = root.querySelector("[data-todo-progress-bar]");
  const progressFillEl = root.querySelector("[data-todo-progress-fill]");
  const progressLabelEl = root.querySelector("[data-todo-progress-label]");
  const addFormEl = root.querySelector("[data-todo-form]");
  const taskInputEl = root.querySelector("[data-todo-input]");
  const taskListEl = root.querySelector("[data-todo-list]");
  const emptyStateEl = root.querySelector("[data-todo-empty]");
  const clearDoneBtnEl = root.querySelector("[data-todo-clear-done]");
  const filterBtns = root.querySelectorAll("[data-todo-filter]");

  function updateStats() {
    const { total, done, left, pct } = getTodoStats(tasks);

    if (statTotalEl) statTotalEl.textContent = total;
    if (statDoneEl) statDoneEl.textContent = done;
    if (statLeftEl) statLeftEl.textContent = left;
    if (progressFillEl) progressFillEl.style.width = pct + "%";
    if (progressLabelEl) progressLabelEl.textContent = pct + "% 완료";
    if (progressBarEl) progressBarEl.setAttribute("aria-valuenow", String(pct));
  }

  function render() {
    const filtered = filterTodoTasks(tasks, currentFilter);
    if (!taskListEl) return;

    taskListEl.innerHTML = "";

    filtered.forEach((task) => {
      const li = document.createElement("li");
      li.className = "todo-item" + (task.done ? " todo-item--done" : "");
      li.dataset.id = task.id;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "todo-item__check";
      checkbox.checked = task.done;
      checkbox.setAttribute("aria-label", "완료 표시");
      checkbox.addEventListener("change", () => toggleTask(task.id));

      const text = document.createElement("span");
      text.className = "todo-item__text";
      text.textContent = task.text;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "todo-item__delete";
      deleteBtn.textContent = "×";
      deleteBtn.setAttribute("aria-label", "삭제");
      deleteBtn.addEventListener("click", () => deleteTask(task.id));

      li.append(checkbox, text, deleteBtn);
      taskListEl.appendChild(li);
    });

    if (emptyStateEl) {
      const hasVisible = filtered.length > 0;
      emptyStateEl.hidden = hasVisible;
      if (!hasVisible) {
        if (tasks.length === 0) {
          emptyStateEl.textContent = "할일이 없습니다. 새 할일을 추가해 보세요.";
        } else if (currentFilter === "active") {
          emptyStateEl.textContent = "진행 중인 할일이 없습니다. 모두 완료했어요!";
        } else if (currentFilter === "done") {
          emptyStateEl.textContent = "완료된 할일이 없습니다.";
        }
      }
    }

    updateStats();
  }

  function persist() {
    saveTodoTasks(tasks);
    render();
  }

  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    tasks.unshift(createTodoTask(trimmed));
    persist();
  }

  function toggleTask(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.done = !task.done;
    persist();
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    persist();
  }

  function clearDone() {
    const before = tasks.length;
    tasks = tasks.filter((t) => !t.done);
    if (tasks.length === before) return;
    persist();
  }

  if (addFormEl && taskInputEl) {
    addFormEl.addEventListener("submit", (e) => {
      e.preventDefault();
      addTask(taskInputEl.value);
      taskInputEl.value = "";
      taskInputEl.focus();
    });
  }

  if (clearDoneBtnEl) {
    clearDoneBtnEl.addEventListener("click", clearDone);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.todoFilter;
      filterBtns.forEach((b) => b.classList.toggle("todo-filter-btn--active", b === btn));
      render();
    });
  });

  if (todayDateEl) {
    todayDateEl.textContent = formatTodayLabel();
  }

  render();

  if (!compact && taskInputEl) {
    taskInputEl.focus();
  }

  return { refresh: () => { tasks = loadTodoTasks(); render(); } };
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector("[data-todo-root]");
  if (root) initTodoWidget(root);
});

const store = {
  tasks: "studypilot_tasks_v2",
  blocks: "studypilot_blocks_v2",
  notes: "studypilot_notes_v2",
  flash: "studypilot_flash_v2",
  theme: "studypilot_theme"
};

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function seedData() {
  if (!localStorage.getItem(store.tasks)) {
    write(store.tasks, [
      { id: uid(), title: "Database assignment final review", module: "Database Systems", due: addDays(1), priority: "high", type: "Assignment", hours: 2, notes: "Check ERD, normalization notes and references.", done: false },
      { id: uid(), title: "JavaScript practical exercises", module: "Web Development", due: addDays(3), priority: "medium", type: "Practice", hours: 1.5, notes: "DOM events, localStorage and form validation.", done: false },
      { id: uid(), title: "Read chapter 4 summary", module: "Project Management", due: addDays(-1), priority: "low", type: "Reading", hours: 1, notes: "Prepare short notes before class.", done: true }
    ]);
  }
  if (!localStorage.getItem(store.blocks)) {
    write(store.blocks, [
      { id: uid(), day: "Monday", time: "18:00", subject: "Database Systems", topic: "SQL joins" },
      { id: uid(), day: "Wednesday", time: "20:00", subject: "Web Development", topic: "Task app testing" },
      { id: uid(), day: "Friday", time: "17:30", subject: "English", topic: "Presentation practice" }
    ]);
  }
  if (!localStorage.getItem(store.notes)) {
    write(store.notes, [
      { id: uid(), title: "Exam formula list", tag: "Revision", body: "Keep key equations, short definitions and examples in one place.", updated: todayISO() },
      { id: uid(), title: "Project checklist", tag: "Coursework", body: "Finalize pages, validate forms, test responsive layout and prepare report screenshots.", updated: todayISO() }
    ]);
  }
  if (!localStorage.getItem(store.flash)) {
    write(store.flash, [
      { id: uid(), q: "What is localStorage used for?", a: "It stores small amounts of data in the browser, so the data remains after refreshing the page." },
      { id: uid(), q: "What is responsive design?", a: "A layout method that adapts a website for phones, tablets and desktop screens." }
    ]);
  }
}

function applyTheme() {
  const theme = localStorage.getItem(store.theme) || "light";
  document.body.classList.toggle("dark", theme === "dark");
  const icon = $("#themeIcon");
  if (icon) icon.textContent = theme === "dark" ? "☀" : "☾";
}

function initNavigation() {
  const page = document.body.dataset.page;
  $$(`[data-nav]`).forEach(a => a.classList.toggle("active", a.dataset.nav === page));
  const menuBtn = $("#menuBtn");
  const navLinks = $("#navLinks");
  if (menuBtn && navLinks) menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
  const themeBtn = $("#themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.body.classList.contains("dark") ? "light" : "dark";
      localStorage.setItem(store.theme, next);
      applyTheme();
    });
  }
}

function priorityClass(priority) { return priority === "high" ? "high" : priority === "medium" ? "medium" : "low"; }
function formatDate(value) {
  if (!value) return "No due date";
  const d = new Date(value + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
function daysLeft(value) {
  if (!value) return "Anytime";
  const start = new Date(todayISO() + "T00:00:00");
  const due = new Date(value + "T00:00:00");
  const diff = Math.round((due - start) / 86400000);
  if (diff < 0) return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"} late`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  return `${diff} days left`;
}

function getTasks() { return read(store.tasks, []); }
function setTasks(tasks) { write(store.tasks, tasks); }

function calculateStats() {
  const tasks = getTasks();
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const open = total - done;
  const progress = total ? Math.round((done / total) * 100) : 0;
  const upcoming = tasks
    .filter(t => !t.done && t.due)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  return { total, done, open, progress, upcoming };
}

function initHome() {
  const stats = calculateStats();
  const progressRing = $("#homeProgress");
  if (progressRing) {
    progressRing.style.setProperty("--progress", `${stats.progress}%`);
    progressRing.innerHTML = `<strong>${stats.progress}%</strong>`;
  }
  const map = {
    homeTotal: stats.total,
    homeDone: stats.done,
    homeOpen: stats.open,
    homeNext: stats.upcoming ? formatDate(stats.upcoming.due) : "Clear"
  };
  Object.entries(map).forEach(([id, value]) => { const el = $("#" + id); if (el) el.textContent = value; });
  const nextBox = $("#nextTaskBox");
  if (nextBox) {
    nextBox.innerHTML = stats.upcoming
      ? `<strong>${stats.upcoming.title}</strong><span>${stats.upcoming.module} · ${daysLeft(stats.upcoming.due)}</span>`
      : `<strong>No urgent task</strong><span>Add your next assignment from the Tasks page.</span>`;
  }
  const quickForm = $("#quickTaskForm");
  if (quickForm) {
    quickForm.addEventListener("submit", e => {
      e.preventDefault();
      const title = $("#quickTitle").value.trim();
      if (!title) return;
      const tasks = getTasks();
      tasks.unshift({ id: uid(), title, module: "General", due: $("#quickDue").value || addDays(2), priority: "medium", type: "Task", hours: 1, notes: "", done: false });
      setTasks(tasks);
      quickForm.reset();
      initHome();
    });
  }
}

function renderTasks() {
  const list = $("#taskList");
  if (!list) return;
  const q = ($("#taskSearch")?.value || "").toLowerCase();
  const status = $("#statusFilter")?.value || "all";
  const priority = $("#priorityFilter")?.value || "all";
  let tasks = getTasks();
  tasks.sort((a, b) => (a.done - b.done) || (a.due || "9999").localeCompare(b.due || "9999"));
  tasks = tasks.filter(t => {
    const text = `${t.title} ${t.module} ${t.type} ${t.notes}`.toLowerCase();
    const statusOk = status === "all" || (status === "done" ? t.done : !t.done);
    const priorityOk = priority === "all" || t.priority === priority;
    return text.includes(q) && statusOk && priorityOk;
  });
  const stats = calculateStats();
  const progress = $("#taskProgress");
  if (progress) progress.textContent = `${stats.progress}%`;
  const openCount = $("#openCount");
  if (openCount) openCount.textContent = stats.open;
  const doneCount = $("#doneCount");
  if (doneCount) doneCount.textContent = stats.done;
  if (!tasks.length) {
    list.innerHTML = `<div class="empty-state">No tasks match your current view.</div>`;
    return;
  }
  list.innerHTML = tasks.map(t => `
    <article class="task-item ${t.done ? "done" : ""}">
      <div class="task-top">
        <button class="check-btn ${t.done ? "checked" : ""}" data-toggle-task="${t.id}" aria-label="Mark task">${t.done ? "✓" : ""}</button>
        <div style="flex:1">
          <h3>${escapeHTML(t.title)}</h3>
          <div class="task-meta">
            <span class="chip">${escapeHTML(t.module || "General")}</span>
            <span class="chip ${priorityClass(t.priority)}">${t.priority}</span>
            <span class="chip">${escapeHTML(t.type || "Task")}</span>
            <span class="chip">${formatDate(t.due)}</span>
            <span class="chip">${daysLeft(t.due)}</span>
          </div>
        </div>
      </div>
      ${t.notes ? `<p class="hint">${escapeHTML(t.notes)}</p>` : ""}
      <div class="task-actions">
        <button class="btn btn-soft btn-small" data-edit-task="${t.id}">Edit</button>
        <button class="btn btn-danger btn-small" data-delete-task="${t.id}">Delete</button>
      </div>
    </article>
  `).join("");
}

function initTasks() {
  const form = $("#taskForm");
  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const id = $("#taskId").value;
      const task = {
        id: id || uid(),
        title: $("#taskTitle").value.trim(),
        module: $("#taskModule").value.trim() || "General",
        due: $("#taskDue").value,
        priority: $("#taskPriority").value,
        type: $("#taskType").value,
        hours: Number($("#taskHours").value || 1),
        notes: $("#taskNotes").value.trim(),
        done: id ? getTasks().find(t => t.id === id)?.done || false : false
      };
      if (!task.title) return;
      const tasks = getTasks();
      const index = tasks.findIndex(t => t.id === id);
      if (index >= 0) tasks[index] = task;
      else tasks.unshift(task);
      setTasks(tasks);
      form.reset();
      $("#taskId").value = "";
      $("#taskSubmit").textContent = "Add task";
      renderTasks();
    });
  }
  ["taskSearch", "statusFilter", "priorityFilter"].forEach(id => $("#" + id)?.addEventListener("input", renderTasks));
  $("#taskList")?.addEventListener("click", e => {
    const toggle = e.target.closest("[data-toggle-task]");
    const edit = e.target.closest("[data-edit-task]");
    const del = e.target.closest("[data-delete-task]");
    let tasks = getTasks();
    if (toggle) {
      const id = toggle.dataset.toggleTask;
      tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
      setTasks(tasks); renderTasks();
    }
    if (edit) {
      const task = tasks.find(t => t.id === edit.dataset.editTask);
      if (!task) return;
      $("#taskId").value = task.id;
      $("#taskTitle").value = task.title;
      $("#taskModule").value = task.module;
      $("#taskDue").value = task.due;
      $("#taskPriority").value = task.priority;
      $("#taskType").value = task.type;
      $("#taskHours").value = task.hours;
      $("#taskNotes").value = task.notes;
      $("#taskSubmit").textContent = "Update task";
      window.scrollTo({ top: 110, behavior: "smooth" });
    }
    if (del) {
      setTasks(tasks.filter(t => t.id !== del.dataset.deleteTask));
      renderTasks();
    }
  });
  $("#clearDone")?.addEventListener("click", () => { setTasks(getTasks().filter(t => !t.done)); renderTasks(); });
  $("#exportTasks")?.addEventListener("click", () => downloadText("tasks-backup.json", JSON.stringify(getTasks(), null, 2)));
  renderTasks();
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function getBlocks() { return read(store.blocks, []); }
function setBlocks(blocks) { write(store.blocks, blocks); }
function renderPlanner() {
  const board = $("#weekBoard");
  if (!board) return;
  const blocks = getBlocks().sort((a, b) => a.time.localeCompare(b.time));
  board.innerHTML = days.map(day => {
    const dayBlocks = blocks.filter(b => b.day === day);
    return `<section class="day-card"><h3>${day}</h3>${dayBlocks.length ? dayBlocks.map(b => `
      <div class="plan-block">
        <strong>${escapeHTML(b.subject)}</strong>
        <span>${escapeHTML(b.time)} · ${escapeHTML(b.topic)}</span>
        <button class="btn btn-danger btn-small" style="margin-top:8px" data-delete-block="${b.id}">Remove</button>
      </div>`).join("") : `<p class="hint">No study block</p>`}</section>`;
  }).join("");
  const total = blocks.length;
  const summary = $("#plannerSummary");
  if (summary) summary.textContent = `${total} planned session${total === 1 ? "" : "s"} this week`;
}
function initPlanner() {
  const daySelect = $("#blockDay");
  if (daySelect) daySelect.innerHTML = days.map(d => `<option>${d}</option>`).join("");
  $("#blockForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const block = {
      id: uid(),
      day: $("#blockDay").value,
      time: $("#blockTime").value || "18:00",
      subject: $("#blockSubject").value.trim(),
      topic: $("#blockTopic").value.trim() || "Study session"
    };
    if (!block.subject) return;
    const blocks = getBlocks(); blocks.push(block); setBlocks(blocks);
    e.target.reset(); renderPlanner();
  });
  $("#weekBoard")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-delete-block]");
    if (!btn) return;
    setBlocks(getBlocks().filter(b => b.id !== btn.dataset.deleteBlock));
    renderPlanner();
  });
  initTimer(); renderPlanner();
}

let timer = { seconds: 25 * 60, running: false, id: null };
function paintTimer() {
  const display = $("#timerDisplay");
  if (!display) return;
  const min = String(Math.floor(timer.seconds / 60)).padStart(2, "0");
  const sec = String(timer.seconds % 60).padStart(2, "0");
  display.textContent = `${min}:${sec}`;
}
function initTimer() {
  paintTimer();
  $("#startTimer")?.addEventListener("click", () => {
    if (timer.running) return;
    timer.running = true;
    timer.id = setInterval(() => {
      timer.seconds--;
      if (timer.seconds <= 0) { clearInterval(timer.id); timer.running = false; timer.seconds = 5 * 60; }
      paintTimer();
    }, 1000);
  });
  $("#pauseTimer")?.addEventListener("click", () => { clearInterval(timer.id); timer.running = false; });
  $("#resetTimer")?.addEventListener("click", () => { clearInterval(timer.id); timer.running = false; timer.seconds = 25 * 60; paintTimer(); });
}

function getNotes() { return read(store.notes, []); }
function setNotes(notes) { write(store.notes, notes); }
function getFlash() { return read(store.flash, []); }
function setFlash(cards) { write(store.flash, cards); }
function renderNotes() {
  const list = $("#noteList");
  if (!list) return;
  const q = ($("#noteSearch")?.value || "").toLowerCase();
  const notes = getNotes().filter(n => `${n.title} ${n.tag} ${n.body}`.toLowerCase().includes(q));
  list.innerHTML = notes.length ? notes.map(n => `
    <article class="note-item">
      <div class="item-top"><h3>${escapeHTML(n.title)}</h3><button class="btn btn-danger btn-small" data-delete-note="${n.id}">Delete</button></div>
      <div class="chips"><span class="chip">${escapeHTML(n.tag || "Note")}</span><span class="chip">Updated ${formatDate(n.updated)}</span></div>
      <p class="hint">${escapeHTML(n.body)}</p>
    </article>`).join("") : `<div class="empty-state">No notes found.</div>`;
}
let flashIndex = 0, answerShown = false;
function renderFlash() {
  const cards = getFlash();
  const box = $("#flashBox");
  if (!box) return;
  if (!cards.length) { box.innerHTML = `<div class="empty-state">Add your first flashcard.</div>`; return; }
  const card = cards[flashIndex % cards.length];
  box.innerHTML = `<div class="flash-card"><span class="label">${answerShown ? "Answer" : "Question"}</span><p>${escapeHTML(answerShown ? card.a : card.q)}</p><div class="chips"><span class="chip">${flashIndex + 1} of ${cards.length}</span></div></div>`;
}
function initResources() {
  $("#noteForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const note = { id: uid(), title: $("#noteTitle").value.trim(), tag: $("#noteTag").value.trim() || "General", body: $("#noteBody").value.trim(), updated: todayISO() };
    if (!note.title || !note.body) return;
    const notes = getNotes(); notes.unshift(note); setNotes(notes); e.target.reset(); renderNotes();
  });
  $("#noteSearch")?.addEventListener("input", renderNotes);
  $("#noteList")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-delete-note]");
    if (!btn) return;
    setNotes(getNotes().filter(n => n.id !== btn.dataset.deleteNote)); renderNotes();
  });
  $("#flashForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const card = { id: uid(), q: $("#flashQuestion").value.trim(), a: $("#flashAnswer").value.trim() };
    if (!card.q || !card.a) return;
    const cards = getFlash(); cards.push(card); setFlash(cards); e.target.reset(); answerShown = false; renderFlash();
  });
  $("#showAnswer")?.addEventListener("click", () => { answerShown = !answerShown; renderFlash(); });
  $("#nextFlash")?.addEventListener("click", () => { const cards = getFlash(); if (cards.length) flashIndex = (flashIndex + 1) % cards.length; answerShown = false; renderFlash(); });
  $("#deleteFlash")?.addEventListener("click", () => {
    const cards = getFlash(); if (!cards.length) return;
    cards.splice(flashIndex, 1); flashIndex = 0; answerShown = false; setFlash(cards); renderFlash();
  });
  renderNotes(); renderFlash();
}

function initContact() {
  const form = $("#contactForm");
  if (!form) return;
  form.addEventListener("submit", e => {
    e.preventDefault();
    let ok = true;
    ["name", "email", "message"].forEach(id => {
      const input = $("#" + id);
      const error = $(`[data-error="${id}"]`);
      const empty = !input.value.trim();
      const invalidEmail = id === "email" && !/^\S+@\S+\.\S+$/.test(input.value.trim());
      if (empty || invalidEmail) { ok = false; error?.classList.add("show"); }
      else error?.classList.remove("show");
    });
    if (!ok) return;
    $("#contactSuccess").classList.add("show");
    form.reset();
  });
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
}

document.addEventListener("DOMContentLoaded", () => {
  seedData(); applyTheme(); initNavigation();
  const page = document.body.dataset.page;
  if (page === "home") initHome();
  if (page === "tasks") initTasks();
  if (page === "planner") initPlanner();
  if (page === "resources") initResources();
  if (page === "contact") initContact();
});

/**
 * TaskFlow — Dark Dashboard To-Do List
 * PRD v1.0 • Robust Architecture & Complete Logic
 *
 * Requirements & Logic implemented:
 * - FR-01: Add task (form toggle, whitespace validation, max 120 chars, cancel closes)
 * - FR-02: Complete/Reopen tasks with custom checkbox & strikethrough styling
 * - FR-03: Delete task with smooth slide-out transition
 * - FR-04: Reorder with Move Up & Move Down (boundary disabling properly evaluated on filtered views)
 * - FR-05: Real-time search by title (case-insensitive) + All/Pending/Completed filters simultaneously
 * - FR-06: Accurate summary counters & persistent LocalStorage sync under 'taskflow.tasks.v1'
 * - Interactive sidebar navigation + clear completed shortcut
 * - Dynamic calendar generation with previous/next month navigation
 * - Circular SVG progress ring & toast notification system
 */

(function () {
  'use strict';

  // ═══════════════════════════════════════════════════════════
  // 1. CONSTANTS & DEFAULT STORAGE
  // ═══════════════════════════════════════════════════════════
  const STORAGE_KEY = 'taskflow.tasks.v1';

  const DEFAULT_TASKS = [
    { id: 'tf-1', title: 'Complete HTML & CSS dashboard layout', completed: true },
    { id: 'tf-2', title: 'Implement JavaScript DOM manipulation & event handlers', completed: false },
    { id: 'tf-3', title: 'Revise Flexbox, CSS Grid and LocalStorage persistence', completed: false },
    { id: 'tf-4', title: 'Review accessibility guidelines and keyboard navigation', completed: false },
  ];

  // ═══════════════════════════════════════════════════════════
  // 2. STATE
  // ═══════════════════════════════════════════════════════════
  let tasks = [];
  let activeFilter = 'all'; // 'all' | 'pending' | 'completed'
  let searchQuery = '';
  let calMonth, calYear;

  // ═══════════════════════════════════════════════════════════
  // 3. DOM ELEMENT REFERENCES
  // ═══════════════════════════════════════════════════════════
  const $ = (id) => document.getElementById(id);

  const dateDisplay = $('dateDisplay');
  const activeBreadcrumb = $('activeBreadcrumb');
  const toastContainer = $('toastContainer');

  // Stats Counters
  const totalCountEl = $('totalCount');
  const pendingCountEl = $('pendingCount');
  const completedCountEl = $('completedCount');
  const progressRing = $('progressRing');
  const progressPctEl = $('progressPct');
  const overviewStatusText = $('overviewStatusText');
  const storagePercentText = $('storagePercentText');
  const storagePercentBar = $('storagePercentBar');

  // Nav badges
  const navAllBadge = $('navAllBadge');
  const navPendingBadge = $('navPendingBadge');
  const navDoneBadge = $('navDoneBadge');
  const navClearCompleted = $('navClearCompleted');

  // Search & Filters
  const searchInput = $('searchInput');
  const clearSearchBtn = $('clearSearchBtn');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item[data-nav]');
  const statCards = document.querySelectorAll('.stat-card[data-filter-trigger]');
  const resultsCountText = $('resultsCountText');

  // Add Task Form Elements
  const showAddFormBtn = $('showAddFormBtn');
  const quickAddHeaderBtn = $('quickAddHeaderBtn');
  const addTaskFormCard = $('addTaskFormCard');
  const addTaskForm = $('addTaskForm');
  const taskTitleInput = $('taskTitleInput');
  const cancelAddBtn = $('cancelAddBtn');
  const formError = $('formError');
  const charCountDisplay = $('charCountDisplay');

  // Task List
  const taskListEl = $('taskList');

  // Calendar Elements
  const calTitle = $('calTitle');
  const calGrid = $('calGrid');
  const calPrev = $('calPrev');
  const calNext = $('calNext');

  // Mobile Navigation
  const sidebar = $('sidebar');
  const mobileMenuBtn = $('mobileMenuBtn');
  const sidebarOverlay = $('sidebarOverlay');

  // ═══════════════════════════════════════════════════════════
  // 4. TOAST NOTIFICATION UTILITY
  // ═══════════════════════════════════════════════════════════
  function showToast(message, type = 'info', duration = 2600) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '⚡';
    if (type === 'success') icon = '✅';
    if (type === 'warning') icon = '⚠️';
    if (type === 'danger')  icon = '🗑️';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, duration);
  }

  // ═══════════════════════════════════════════════════════════
  // 5. DATE & CLOCK INITIALIZATION
  // ═══════════════════════════════════════════════════════════
  function initDate() {
    try {
      const now = new Date();
      const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
      dateDisplay.textContent = now.toLocaleDateString('en-US', options);

      calMonth = now.getMonth();
      calYear = now.getFullYear();
    } catch (_) {
      dateDisplay.textContent = "Today's Agenda";
    }
  }

  // ═══════════════════════════════════════════════════════════
  // 6. LOCAL STORAGE SYNC (FR-06)
  // ═══════════════════════════════════════════════════════════
  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        tasks = JSON.parse(saved);
        // Fallback validation: ensure array of valid objects
        if (!Array.isArray(tasks)) {
          tasks = [...DEFAULT_TASKS];
          saveTasks();
        }
      } else {
        tasks = DEFAULT_TASKS.map(t => ({ ...t }));
        saveTasks();
      }
    } catch (e) {
      console.warn('LocalStorage load error, using default tasks:', e);
      tasks = DEFAULT_TASKS.map(t => ({ ...t }));
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
      showToast('Could not save to LocalStorage', 'warning');
    }
  }

  // ═══════════════════════════════════════════════════════════
  // 7. STATS & PROGRESS RING UPDATE
  // ═══════════════════════════════════════════════════════════
  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

    // Update Counter Numbers
    totalCountEl.textContent = total;
    pendingCountEl.textContent = pending;
    completedCountEl.textContent = completed;

    // Sidebar Badges
    if (navAllBadge) navAllBadge.textContent = total;
    if (navPendingBadge) navPendingBadge.textContent = pending;
    if (navDoneBadge) navDoneBadge.textContent = completed;

    // Progress Ring (Circumference for r=34 is 2 * PI * 34 ≈ 213.628)
    const circumference = 213.628;
    const offset = circumference - (pct / 100) * circumference;
    progressRing.style.stroke = pct === 100 ? '#35C98A' : '#4389F5';
    progressRing.style.strokeDashoffset = offset;
    progressPctEl.textContent = `${pct}%`;
    overviewStatusText.textContent = `${completed} of ${total} tasks completed`;

    // LocalStorage estimate widget
    if (storagePercentText && storagePercentBar) {
      storagePercentText.textContent = `${pct}%`;
      storagePercentBar.style.width = `${pct}%`;
    }
  }

  // ═══════════════════════════════════════════════════════════
  // 8. FILTER & SEARCH COMPOSER
  // ═══════════════════════════════════════════════════════════
  function getVisibleTasks() {
    const query = searchQuery.trim().toLowerCase();

    return tasks.filter(task => {
      // 1. Status Filter
      if (activeFilter === 'pending' && task.completed) return false;
      if (activeFilter === 'completed' && !task.completed) return false;

      // 2. Search Query Matching (Case-insensitive)
      if (query && !task.title.toLowerCase().includes(query)) {
        return false;
      }

      return true;
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 9. RENDER TASK LIST (FR-01 through FR-05)
  // ═══════════════════════════════════════════════════════════
  function renderTasks() {
    taskListEl.innerHTML = '';
    const visible = getVisibleTasks();

    // Update results indicator text
    if (searchQuery.trim()) {
      resultsCountText.textContent = `Found ${visible.length} of ${tasks.length} tasks`;
    } else if (activeFilter === 'pending') {
      resultsCountText.textContent = `Showing ${visible.length} pending tasks`;
    } else if (activeFilter === 'completed') {
      resultsCountText.textContent = `Showing ${visible.length} completed tasks`;
    } else {
      resultsCountText.textContent = `Showing all ${tasks.length} tasks`;
    }

    // Empty state handling
    if (visible.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-state';

      if (tasks.length === 0) {
        li.innerHTML = `
          <span class="empty-icon">🎉</span>
          <h4>You have no tasks yet</h4>
          <p>Click the <strong>+ New Task</strong> button above to add your first objective and get started.</p>
        `;
      } else if (searchQuery.trim()) {
        li.innerHTML = `
          <span class="empty-icon">🔍</span>
          <h4>No matching tasks found</h4>
          <p>No task matches "<strong>${escapeHtml(searchQuery)}</strong>". Try checking your spelling or clear the search.</p>
        `;
      } else if (activeFilter === 'pending') {
        li.innerHTML = `
          <span class="empty-icon">✨</span>
          <h4>No pending tasks</h4>
          <p>Awesome work! All your active tasks are completed. Take a break or add new goals!</p>
        `;
      } else {
        li.innerHTML = `
          <span class="empty-icon">📋</span>
          <h4>No completed tasks yet</h4>
          <p>Check off tasks from your pending list as you accomplish them to see them here.</p>
        `;
      }

      taskListEl.appendChild(li);
      updateStats();
      return;
    }

    // Render list items
    visible.forEach(task => {
      // Find actual index in primary array for reliable reordering
      const realIndex = tasks.findIndex(t => t.id === task.id);

      const li = document.createElement('li');
      li.className = 'task-item' + (task.completed ? ' completed' : '');
      li.dataset.id = task.id;

      // 1. Checkbox Component (FR-02)
      const cbWrap = document.createElement('div');
      cbWrap.className = 'task-checkbox-wrap';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'task-checkbox';
      cb.checked = task.completed;
      cb.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`);
      
      cb.addEventListener('change', () => {
        toggleComplete(task.id);
      });
      cbWrap.appendChild(cb);

      // 2. Title Span
      const titleSpan = document.createElement('span');
      titleSpan.className = 'task-title';
      titleSpan.textContent = task.title;

      // 3. Actions Toolbar
      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'task-actions';

      // Move Up (FR-04) - disabled if already at top of tasks array
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'task-action-btn btn-up';
      upBtn.innerHTML = '▲';
      upBtn.title = 'Move Up';
      upBtn.setAttribute('aria-label', `Move "${task.title}" up`);
      upBtn.disabled = (realIndex <= 0);
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveTask(realIndex, -1);
      });

      // Move Down (FR-04) - disabled if already at bottom of tasks array
      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'task-action-btn btn-down';
      downBtn.innerHTML = '▼';
      downBtn.title = 'Move Down';
      downBtn.setAttribute('aria-label', `Move "${task.title}" down`);
      downBtn.disabled = (realIndex >= tasks.length - 1);
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveTask(realIndex, 1);
      });

      // Delete (FR-03)
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'task-action-btn btn-delete';
      delBtn.innerHTML = '✕';
      delBtn.title = 'Delete Task';
      delBtn.setAttribute('aria-label', `Delete "${task.title}"`);
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id, li);
      });

      actionsDiv.appendChild(upBtn);
      actionsDiv.appendChild(downBtn);
      actionsDiv.appendChild(delBtn);

      li.appendChild(cbWrap);
      li.appendChild(titleSpan);
      li.appendChild(actionsDiv);

      taskListEl.appendChild(li);
    });

    updateStats();
  }

  // ═══════════════════════════════════════════════════════════
  // 10. TASK ACTION HANDLERS
  // ═══════════════════════════════════════════════════════════

  /** FR-01: Add task */
  function addTask(title) {
    const trimmed = title.trim();
    if (!trimmed) return;

    const newTask = {
      id: 'tf-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
      title: trimmed,
      completed: false
    };

    tasks.push(newTask);
    saveTasks();
    renderTasks();
    showToast('Task added successfully!', 'success');
  }

  /** FR-02: Complete / Reopen task */
  function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    saveTasks();
    renderTasks();

    if (task.completed) {
      showToast('Task marked as completed! 🎯', 'success');
    } else {
      showToast('Task moved back to pending', 'info');
    }
  }

  /** FR-03: Delete individual task */
  function deleteTask(id, element) {
    const targetTask = tasks.find(t => t.id === id);
    const titleSnippet = targetTask ? targetTask.title.substring(0, 24) + '...' : 'Task';

    if (element) {
      element.style.transform = 'translateX(24px)';
      element.style.opacity = '0';
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        showToast(`Deleted: "${titleSnippet}"`, 'danger');
      }, 180);
    } else {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
      showToast(`Deleted: "${titleSnippet}"`, 'danger');
    }
  }

  /** FR-04: Reorder task up / down */
  function moveTask(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= tasks.length) return;

    const temp = tasks[index];
    tasks[index] = tasks[targetIndex];
    tasks[targetIndex] = temp;

    saveTasks();
    renderTasks();
  }

  // ═══════════════════════════════════════════════════════════
  // 11. ADD TASK FORM CONTROLS & SHORTCUTS
  // ═══════════════════════════════════════════════════════════
  function openAddForm() {
    addTaskFormCard.classList.remove('hidden');
    taskTitleInput.value = '';
    taskTitleInput.classList.remove('error');
    formError.classList.add('hidden');
    updateCharCounter();
    taskTitleInput.focus();
    addTaskFormCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function closeAddForm() {
    addTaskFormCard.classList.add('hidden');
    taskTitleInput.value = '';
    taskTitleInput.classList.remove('error');
    formError.classList.add('hidden');
  }

  function updateCharCounter() {
    const count = taskTitleInput.value.length;
    charCountDisplay.textContent = `${count} / 120`;
    if (count >= 120) {
      charCountDisplay.classList.add('limit-reached');
    } else {
      charCountDisplay.classList.remove('limit-reached');
    }
  }

  showAddFormBtn.addEventListener('click', openAddForm);
  if (quickAddHeaderBtn) quickAddHeaderBtn.addEventListener('click', openAddForm);
  cancelAddBtn.addEventListener('click', closeAddForm);

  taskTitleInput.addEventListener('input', () => {
    updateCharCounter();
    if (taskTitleInput.value.trim().length > 0) {
      taskTitleInput.classList.remove('error');
      formError.classList.add('hidden');
    }
  });

  addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = taskTitleInput.value;
    const trimmed = raw.trim();

    if (!trimmed) {
      taskTitleInput.classList.add('error');
      formError.classList.remove('hidden');
      formError.textContent = 'Please enter a task title before submitting.';
      taskTitleInput.focus();
      return;
    }

    if (trimmed.length > 120) {
      taskTitleInput.classList.add('error');
      formError.classList.remove('hidden');
      formError.textContent = 'Task title cannot exceed 120 characters.';
      taskTitleInput.focus();
      return;
    }

    addTask(trimmed);
    closeAddForm();
  });

  // ═══════════════════════════════════════════════════════════
  // 12. SEARCH & FILTER CONTROLS (FR-05)
  // ═══════════════════════════════════════════════════════════
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    if (searchQuery.length > 0) {
      clearSearchBtn.classList.remove('hidden');
    } else {
      clearSearchBtn.classList.add('hidden');
    }
    renderTasks();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    searchInput.focus();
    renderTasks();
  });

  function setFilter(filterName) {
    activeFilter = filterName;

    // Synchronize Filter Tabs
    filterTabs.forEach(tab => {
      const isMatch = tab.dataset.filter === filterName;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    // Synchronize Sidebar Nav Items
    navItems.forEach(item => {
      const isMatch = item.dataset.nav === filterName;
      item.classList.toggle('active', isMatch);
    });

    // Update active breadcrumb text
    if (activeBreadcrumb) {
      if (filterName === 'pending') activeBreadcrumb.textContent = 'Pending Tasks';
      else if (filterName === 'completed') activeBreadcrumb.textContent = 'Completed Tasks';
      else activeBreadcrumb.textContent = 'Dashboard Overview';
    }

    renderTasks();
  }

  // Bind Filter Tab clicks
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      setFilter(tab.dataset.filter);
    });
  });

  // Bind Sidebar Nav clicks
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      setFilter(item.dataset.nav);
      // Close sidebar on mobile after clicking
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
        sidebarOverlay.classList.remove('show');
      }
    });
  });

  // Bind Stat Card clicks to filter directly
  statCards.forEach(card => {
    card.addEventListener('click', () => {
      const target = card.getAttribute('data-filter-trigger');
      if (target) setFilter(target);
    });
  });

  // Clear completed shortcut in sidebar
  if (navClearCompleted) {
    navClearCompleted.addEventListener('click', () => {
      const completedCount = tasks.filter(t => t.completed).length;
      if (completedCount === 0) {
        showToast('No completed tasks to clear', 'info');
        return;
      }

      if (confirm(`Clear all ${completedCount} completed task(s)?`)) {
        tasks = tasks.filter(t => !t.completed);
        saveTasks();
        renderTasks();
        showToast(`Cleared ${completedCount} completed task(s)`, 'success');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 13. CALENDAR GENERATION (Interactive Right Panel)
  // ═══════════════════════════════════════════════════════════
  function renderCalendar() {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    calTitle.textContent = `${monthNames[calMonth]} ${calYear}`;

    // Remove existing day cells while preserving DOW headers
    calGrid.querySelectorAll('.cal-day').forEach(el => el.remove());

    const firstDayIndex = new Date(calYear, calMonth, 1).getDay(); // 0 = Sun
    const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const today = new Date();

    // Leading empty spacer cells
    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('span');
      emptyCell.className = 'cal-day empty';
      calGrid.appendChild(emptyCell);
    }

    // Days of current month
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const dayCell = document.createElement('span');
      dayCell.className = 'cal-day';
      dayCell.textContent = day;

      const isToday = (
        day === today.getDate() &&
        calMonth === today.getMonth() &&
        calYear === today.getFullYear()
      );

      if (isToday) {
        dayCell.classList.add('today');
        dayCell.title = "Today";
      }

      calGrid.appendChild(dayCell);
    }
  }

  calPrev.addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) {
      calMonth = 11;
      calYear--;
    }
    renderCalendar();
  });

  calNext.addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) {
      calMonth = 0;
      calYear++;
    }
    renderCalendar();
  });

  // ═══════════════════════════════════════════════════════════
  // 14. MOBILE SIDEBAR TOGGLE
  // ═══════════════════════════════════════════════════════════
  mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('show');
  });

  sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
  });

  // ═══════════════════════════════════════════════════════════
  // 15. KEYBOARD SHORTCUTS
  // ═══════════════════════════════════════════════════════════
  document.addEventListener('keydown', (e) => {
    const isTyping = ['input', 'textarea'].includes(document.activeElement.tagName.toLowerCase());

    // Escape closes Add Form or clears search
    if (e.key === 'Escape') {
      if (!addTaskFormCard.classList.contains('hidden')) {
        closeAddForm();
      } else if (searchInput.value) {
        clearSearchBtn.click();
      }
    }

    // 'N' key when not typing opens Add Form
    if ((e.key === 'n' || e.key === 'N') && !isTyping) {
      e.preventDefault();
      openAddForm();
    }
  });

  // ═══════════════════════════════════════════════════════════
  // 16. UTILITIES
  // ═══════════════════════════════════════════════════════════
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ═══════════════════════════════════════════════════════════
  // 17. BOOTSTRAP INITIALIZATION
  // ═══════════════════════════════════════════════════════════
  function init() {
    initDate();
    loadTasks();
    renderTasks();
    renderCalendar();
  }

  init();

})();

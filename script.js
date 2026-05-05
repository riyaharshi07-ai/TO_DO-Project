

let tasks = []; //array to store all task//
let currentFilter = 'all'; //all,pending, completed//
let currentUser = null; //loged in user name//

//keys used for storing data in browser local storage//
const STORAGE_TASKS = 'lw_tasks'; 
const STORAGE_USER  = 'lw_user';
const DEMO_PASS = 'wins2026';

  
  // LOGIN section
  
  const loginScreen = document.getElementById('login-screen');
  const appEl       = document.getElementById('app');
  const loginBtn    = document.getElementById('login-btn');
  const loginError  = document.getElementById('login-error');

  function tryLogin() {
    const name = document.getElementById('login-name').value.trim();
    const pass = document.getElementById('login-pass').value;

    if (!name) { loginError.textContent = 'Please enter your name.'; return; }
    if (pass !== DEMO_PASS) { loginError.textContent = 'Incorrect password. Hint: wins2026'; return; }

    currentUser = name;
    localStorage.setItem(STORAGE_USER, name);
    loginError.textContent = '';
    doEnterApp();
  }

  function doEnterApp() {
    loginScreen.classList.add('hiding');
    setTimeout(() => { loginScreen.style.display = 'none'; }, 700);
    initApp();
    setTimeout(() => appEl.classList.add('visible'), 50);
  }

  loginBtn.addEventListener('click', tryLogin);
  document.getElementById('login-pass').addEventListener('keydown', e => {
    if (e.key === 'Enter') tryLogin();
  });
  document.getElementById('login-name').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-pass').focus();
  });

  // Auto-login if session saved
  window.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem(STORAGE_USER);
    if (saved) {
      currentUser = saved;
      loginScreen.style.display = 'none';
      initApp();
      appEl.classList.add('visible');
    }
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_USER);
    location.reload();
  });

  
  // INIT APP
  
  function initApp() {
    // User display
    document.getElementById('user-name-display').textContent = currentUser;
    document.getElementById('user-avatar').textContent = currentUser.charAt(0).toUpperCase();

    // Date
    const now = new Date();
    document.getElementById('date-line').textContent = now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    // Load tasks
    const raw = localStorage.getItem(STORAGE_TASKS);
    tasks = raw ? JSON.parse(raw) : [];
    renderAll();
    setupListeners();
  }

  
  // STORAGE
  
  function saveTasks() {
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks));
  }

  
  // RENDER
  
  function renderAll() {
    renderStats();
    renderProgress();
    renderFilterCounts();
    renderTasks();
  }

  function renderStats() {
    const total   = tasks.length;
    const done    = tasks.filter(t => t.completed).length;
    const pending = total - done;
    document.getElementById('stat-total').textContent   = total;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-done').textContent    = done;
  }

  function renderProgress() {
    const total = tasks.length;
    const done  = tasks.filter(t => t.completed).length;
    const pct   = total === 0 ? 0 : Math.round((done / total) * 100);
    document.getElementById('progress-pct').textContent  = pct + '%';
    document.getElementById('progress-fill').style.width = pct + '%';
  }

  function renderFilterCounts() {
    const total   = tasks.length;
    const done    = tasks.filter(t => t.completed).length;
    const pending = total - done;
    document.getElementById('fc-all').textContent     = total;
    document.getElementById('fc-pending').textContent = pending;
    document.getElementById('fc-done').textContent    = done;
  }

  function getFilteredTasks() {
    if (currentFilter === 'pending')   return tasks.filter(t => !t.completed);
    if (currentFilter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  }

  function renderTasks() {
    const list     = document.getElementById('task-list');
    const filtered = getFilteredTasks();
    list.innerHTML = '';

    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state">
        <span class="emoji">${currentFilter === 'completed' ? '🎉' : currentFilter === 'pending' ? '✨' : '📋'}</span>
        <h3>${currentFilter === 'completed' ? 'No completed tasks yet' : currentFilter === 'pending' ? 'No pending tasks!' : 'Your list is empty'}</h3>
        <p>${currentFilter === 'completed' ? 'Start checking things off!' : currentFilter === 'pending' ? 'You\'re all caught up 🎊' : 'Add your first task above and start winning.'}</p>
      </div>`;
      return;
    }

    filtered.forEach(task => {
      const item = document.createElement('div');
      item.className = 'task-item' + (task.completed ? ' completed' : '');
      item.dataset.id = task.id;

      const added = new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      item.innerHTML = `
        <label class="check-wrap">
          <input type="checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
          <div class="check-visual">
            <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
              <path d="M1 4L4.5 7.5L11 1" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </label>
        <div style="flex:1; min-width:0;">
          <div class="task-text">${escHtml(task.text)}</div>
          <div class="task-meta">Added ${added}</div>
        </div>
        <span class="task-status-badge">${task.completed ? 'Done' : 'Pending'}</span>
        <button class="delete-btn" data-id="${task.id}" title="Delete task">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>`;
      list.appendChild(item);
    });

    // Bind checkbox events
    list.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => toggleTask(cb.dataset.id));
    });

    // Bind delete events
    list.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteTask(btn.dataset.id));
    });
  }

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  
  // ACTIONS

  function addTask(text) {
    if (!text.trim()) return;
    const task = {
      id: Date.now().toString(),
      text: text.trim(),
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.unshift(task);
    saveTasks();
    renderAll();
    showToast('Task added! Keep going 💪');
  }

  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    renderAll();
    if (task.completed) showToast('Win unlocked! 🏆');
  }

  function deleteTask(id) {
    const item = document.querySelector(`.task-item[data-id="${id}"]`);
    if (item) {
      item.classList.add('removing');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderAll();
      }, 300);
    }
    showToast('Task removed.');
  }

  
  // FILTERS
  
  function setupListeners() {
    // Add task
    document.getElementById('add-btn').addEventListener('click', () => {
      const inp = document.getElementById('task-input');
      addTask(inp.value);
      inp.value = '';
      inp.focus();
    });

    document.getElementById('task-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        addTask(e.target.value);
        e.target.value = '';
      }
    });

    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
      });
    });
  }

  
  // TOAST
  
  let toastTimer;
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
  }
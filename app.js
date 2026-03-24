// Student Productivity Hub - Main Application Logic

const STORAGE_KEYS = {
    TASKS: 'sph_tasks',
    HABITS: 'sph_habits',
    EXPENSES: 'sph_expenses',
    NOTES: 'sph_notes',
    SETTINGS: 'sph_settings'
};

// Initial state
const defaultSettings = {
    darkMode: false,
    name: 'Student User'
};

const quotes = [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" }
];

class App {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.TASKS)) || [];
        this.habits = JSON.parse(localStorage.getItem(STORAGE_KEYS.HABITS)) || [];
        this.expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES)) || [];
        this.notes = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTES)) || [];
        this.settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)) || defaultSettings;

        this.charts = {
            taskChart: null,
            expenseDashChart: null,
            expenseCatChart: null
        };

        this.init();
    }

    init() {
        this.initTheme();
        this.initQuote();
        this.initSidebar();
        this.initNavigation();
        this.initPlanner();
        this.initHabits();
        this.initExpenses();
        this.initNotes();
        this.initSettings();
        this.initSearch();
        this.updateDashboard();

        // Notifications check every minute
        this.checkDeadlines();
        setInterval(() => this.checkDeadlines(), 60000);

        // Global notification toggle logic
        document.querySelector('.notifications').addEventListener('click', (e) => {
            const dropdown = document.getElementById('notificationDropdown');
            dropdown.classList.toggle('show');
            e.stopPropagation();
        });
        document.addEventListener('click', () => {
            document.getElementById('notificationDropdown').classList.remove('show');
        });

        // Home page buttons
        document.getElementById('btnGetStarted').addEventListener('click', () => this.navigateTo('dashboard'));
        document.getElementById('btnExplore').addEventListener('click', () => this.navigateTo('planner'));
    }

    // --- UTILS ---
    saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
        this.updateDashboard();
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // --- THEME & SETUP ---
    initTheme() {
        if (this.settings.darkMode) {
            document.body.classList.add('dark-theme');
            document.getElementById('settingDarkMode').checked = true;
        }

        document.getElementById('themeToggleBtn').addEventListener('click', () => {
            this.toggleDarkMode();
        });

        this.updateProfileName();
    }

    updateProfileName() {
        const nameEls = document.querySelectorAll('.profile .name');
        nameEls.forEach(el => el.textContent = this.settings.name);
        document.getElementById('settingName').value = this.settings.name;

        // Update avatars
        const encodedName = encodeURIComponent(this.settings.name);
        document.getElementById('profileImg').src = `https://ui-avatars.com/api/?name=${encodedName}&background=random`;
        document.getElementById('headerProfileImg').src = `https://ui-avatars.com/api/?name=${encodedName}&background=6c5ce7&color=fff`;
    }

    toggleDarkMode() {
        this.settings.darkMode = !this.settings.darkMode;
        document.body.classList.toggle('dark-theme');
        document.getElementById('settingDarkMode').checked = this.settings.darkMode;
        this.saveData(STORAGE_KEYS.SETTINGS, this.settings);
        this.updateCharts(); // Redraw charts with new theme colors
    }

    initQuote() {
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        document.getElementById('quoteText').textContent = `"${randomQuote.text}"`;
        document.getElementById('quoteAuthor').textContent = `- ${randomQuote.author}`;
    }

    // --- NAVIGATION ---
    initSidebar() {
        const sidebar = document.querySelector(".sidebar");
        const closeBtn = document.querySelector("#btn");

        closeBtn.addEventListener("click", () => {
            sidebar.classList.toggle("close");
        });
    }

    initNavigation() {
        const links = document.querySelectorAll('.nav-list a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = link.getAttribute('data-target');
                this.navigateTo(target);

                // Update active class
                links.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });
    }

    navigateTo(sectionId) {
        const sections = document.querySelectorAll('.page-section');
        sections.forEach(sec => sec.classList.add('d-none'));

        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.remove('d-none');
        }

        const banner = document.getElementById('motivationBanner');
        if (sectionId === 'home' || sectionId === 'settings') {
            banner.classList.add('d-none');
        } else {
            banner.classList.remove('d-none');
        }

        const links = document.querySelectorAll('.nav-list a');
        links.forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-list a[data-target="${sectionId}"]`);
        if (activeLink) activeLink.classList.add('active');

        if (sectionId === 'dashboard') {
            this.updateCharts();
        } else if (sectionId === 'expenses') {
            this.renderExpenseCategoryChart();
        }
    }

    // --- SEARCH ---
    initSearch() {
        const searchInput = document.getElementById('globalSearch');
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            if (val) {
                // Determine current section and filter
                const activeSection = document.querySelector('.page-section:not(.d-none)').id;
                if (activeSection === 'planner') this.renderTasks(val);
                if (activeSection === 'notes') this.renderNotes(val);
            } else {
                this.renderTasks();
                this.renderNotes();
            }
        });
    }

    // --- NOTIFICATIONS ---
    checkDeadlines() {
        const now = new Date();
        const upcoming = this.tasks.filter(t => !t.completed && new Date(t.deadline) > now && (new Date(t.deadline) - now) < 24 * 60 * 60 * 1000);

        const badge = document.getElementById('notificationBadge');
        const dropdown = document.getElementById('notificationDropdown');

        badge.textContent = upcoming.length;
        if (upcoming.length > 0) {
            dropdown.innerHTML = upcoming.map(t => `
                <div class="notif-item">
                    <strong>${t.title}</strong> is due soon!
                </div>
            `).join('');
        } else {
            dropdown.innerHTML = '<p class="text-muted p-3">No new notifications</p>';
        }
    }

    // --- PLANNER ---
    initPlanner() {
        const btnAdd = document.getElementById('btnAddTask');
        const formContainer = document.getElementById('addTaskForm');
        const btnCancel = document.getElementById('btnCancelTask');
        const form = document.getElementById('taskForm');

        btnAdd.addEventListener('click', () => formContainer.classList.remove('d-none'));
        btnCancel.addEventListener('click', () => {
            formContainer.classList.add('d-none');
            form.reset();
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const newTask = {
                id: this.generateId(),
                title: document.getElementById('taskName').value,
                subject: document.getElementById('taskSubject').value,
                deadline: document.getElementById('taskDeadline').value,
                completed: false,
                createdAt: new Date().toISOString()
            };
            this.tasks.push(newTask);
            this.saveData(STORAGE_KEYS.TASKS, this.tasks);
            form.reset();
            formContainer.classList.add('d-none');
            this.renderTasks();
            this.checkDeadlines();
        });

        this.renderTasks();
    }

    renderTasks(filterText = '') {
        const list = document.getElementById('tasksList');
        list.innerHTML = '';

        let filteredTasks = this.tasks;
        if (filterText) {
            filteredTasks = this.tasks.filter(t => t.title.toLowerCase().includes(filterText) || t.subject.toLowerCase().includes(filterText));
        }

        // Sort: pending first, then by nearest deadline
        filteredTasks.sort((a, b) => {
            if (a.completed === b.completed) {
                return new Date(a.deadline) - new Date(b.deadline);
            }
            return a.completed ? 1 : -1;
        });

        filteredTasks.forEach(task => {
            const isNear = !task.completed && (new Date(task.deadline) - new Date()) < 24 * 60 * 60 * 1000 && (new Date(task.deadline) - new Date()) > 0;
            const card = document.createElement('div');
            card.className = `item-card ${task.completed ? 'completed' : ''}`;
            card.innerHTML = `
                <div class="item-info">
                    <div class="item-title">${task.title}</div>
                    <div class="item-meta">
                        <span><i class='bx bx-book'></i> ${task.subject}</span>
                        <span><i class='bx bx-time ${isNear ? 'near-deadline' : ''}'></i> ${new Date(task.deadline).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="btn-icon btn-check" onclick="app.toggleTask('${task.id}')">
                        <i class='bx ${task.completed ? 'bx-check-square' : 'bx-square'}'></i>
                    </button>
                    <button class="btn-icon btn-delete" onclick="app.deleteTask('${task.id}')">
                        <i class='bx bx-trash'></i>
                    </button>
                </div>
            `;
            list.appendChild(card);
        });

        this.updateTaskProgress();
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveData(STORAGE_KEYS.TASKS, this.tasks);
            this.renderTasks();
        }
    }

    deleteTask(id) {
        if (confirm("Delete this task?")) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveData(STORAGE_KEYS.TASKS, this.tasks);
            this.renderTasks();
            this.checkDeadlines();
        }
    }

    updateTaskProgress() {
        const total = this.tasks.length;
        const comp = this.tasks.filter(t => t.completed).length;
        const pct = total === 0 ? 0 : Math.round((comp / total) * 100);

        document.getElementById('taskProgressText').textContent = `${pct}%`;
        document.getElementById('taskProgressBar').style.width = `${pct}%`;
    }

    // --- HABITS ---
    initHabits() {
        const btnAdd = document.getElementById('btnAddHabit');
        const formContainer = document.getElementById('addHabitForm');
        const btnCancel = document.getElementById('btnCancelHabit');
        const form = document.getElementById('habitForm');

        btnAdd.addEventListener('click', () => formContainer.classList.remove('d-none'));
        btnCancel.addEventListener('click', () => {
            formContainer.classList.add('d-none');
            form.reset();
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const newHabit = {
                id: this.generateId(),
                name: document.getElementById('habitName').value,
                history: {}, // Format: "YYYY-MM-DD": boolean
                createdAt: new Date().toISOString()
            };
            this.habits.push(newHabit);
            this.saveData(STORAGE_KEYS.HABITS, this.habits);
            form.reset();
            formContainer.classList.add('d-none');
            this.renderHabits();
        });

        this.renderHabits();
    }

    getTodayStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    calculateStreak(history) {
        let streak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Count backwards from yesterday (allow leniency for today)
        let d = new Date(today);
        let todayStr = this.getTodayStr();

        if (history[todayStr]) streak++;

        d.setDate(d.getDate() - 1);
        while (true) {
            let dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            if (history[dStr]) {
                streak++;
                d.setDate(d.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    }

    renderHabits() {
        const list = document.getElementById('habitsList');
        list.innerHTML = '';
        const todayStr = this.getTodayStr();

        this.habits.forEach(habit => {
            const streak = this.calculateStreak(habit.history);
            const doneToday = !!habit.history[todayStr];

            const card = document.createElement('div');
            card.className = 'habit-card';
            card.innerHTML = `
                <div class="habit-header">
                    <h3>${habit.name}</h3>
                    <div class="streak-badge"><i class='bx bxs-hot'></i> ${streak} Day Streak</div>
                    <button class="btn-del-habit" onclick="app.deleteHabit('${habit.id}')" title="Delete Habit"><i class='bx bx-x'></i></button>
                </div>
                <div class="habit-action">
                    <button class="habit-mark-btn ${doneToday ? 'done' : ''}" onclick="app.toggleHabit('${habit.id}')">
                        ${doneToday ? '<i class="bx bx-check"></i> Completed Today' : 'Mark Complete'}
                    </button>
                </div>
            `;
            list.appendChild(card);
        });
    }

    toggleHabit(id) {
        const habit = this.habits.find(h => h.id === id);
        if (habit) {
            const todayStr = this.getTodayStr();
            if (habit.history[todayStr]) {
                delete habit.history[todayStr];
            } else {
                habit.history[todayStr] = true;
            }
            this.saveData(STORAGE_KEYS.HABITS, this.habits);
            this.renderHabits();
        }
    }

    deleteHabit(id) {
        if (confirm("Delete this habit?")) {
            this.habits = this.habits.filter(h => h.id !== id);
            this.saveData(STORAGE_KEYS.HABITS, this.habits);
            this.renderHabits();
        }
    }

    // --- EXPENSES ---
    initExpenses() {
        const btnAdd = document.getElementById('btnAddTransaction');
        const formContainer = document.getElementById('addTransForm');
        const btnCancel = document.getElementById('btnCancelTrans');
        const form = document.getElementById('transactionForm');

        btnAdd.addEventListener('click', () => formContainer.classList.remove('d-none'));
        btnCancel.addEventListener('click', () => {
            formContainer.classList.add('d-none');
            form.reset();
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const newTrans = {
                id: this.generateId(),
                type: document.getElementById('transType').value,
                amount: parseFloat(document.getElementById('transAmount').value),
                category: document.getElementById('transCategory').value,
                description: document.getElementById('transDesc').value,
                date: new Date().toISOString()
            };
            this.expenses.push(newTrans);
            this.saveData(STORAGE_KEYS.EXPENSES, this.expenses);
            form.reset();
            formContainer.classList.add('d-none');
            this.renderExpenses();
        });

        this.renderExpenses();
    }

    renderExpenses() {
        const list = document.getElementById('transactionsListContainer');
        list.innerHTML = '';

        let income = 0;
        let expense = 0;

        // Sort by newest first
        const sorted = [...this.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

        sorted.forEach(t => {
            if (t.type === 'income') income += t.amount;
            else expense += t.amount;

            const iconMap = {
                'Food': 'bx-restaurant', 'Travel': 'bx-car', 'Shopping': 'bx-shopping-bag', 'Entertainment': 'bx-movie', 'Bills': 'bx-receipt', 'Salary': 'bx-money', 'Other': 'bx-wallet-alt'
            };
            const icon = iconMap[t.category] || 'bx-wallet';

            const item = document.createElement('div');
            item.className = 'trans-item';
            item.innerHTML = `
                <div class="trans-details">
                    <div class="trans-icon"><i class='bx ${icon}'></i></div>
                    <div class="trans-info">
                        <h4>${t.description}</h4>
                        <p>${t.category} • ${new Date(t.date).toLocaleDateString()}</p>
                    </div>
                </div>
                <div class="trans-amount ${t.type}">${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}</div>
                <button class="btn-icon text-muted" style="border:none;background:none;cursor:pointer" onclick="app.deleteExpense('${t.id}')"><i class='bx bx-trash'></i></button>
            `;
            list.appendChild(item);
        });

        document.getElementById('expIncome').textContent = `$${income.toFixed(2)}`;
        document.getElementById('expExpense').textContent = `$${expense.toFixed(2)}`;
        document.getElementById('expBalance').textContent = `$${(income - expense).toFixed(2)}`;

        // Only render if currently active to avoid canvas rendering issues
        if (!document.getElementById('expenses').classList.contains('d-none')) {
            this.renderExpenseCategoryChart();
        }
    }

    deleteExpense(id) {
        if (confirm("Delete this transaction?")) {
            this.expenses = this.expenses.filter(e => e.id !== id);
            this.saveData(STORAGE_KEYS.EXPENSES, this.expenses);
            this.renderExpenses();
        }
    }

    // --- NOTES ---
    initNotes() {
        const btnAdd = document.getElementById('btnAddNote');
        const formContainer = document.getElementById('addNoteForm');
        const btnCancel = document.getElementById('btnCancelNote');
        const form = document.getElementById('noteForm');

        btnAdd.addEventListener('click', () => {
            document.getElementById('noteFormTitle').textContent = "New Note";
            form.reset();
            document.getElementById('noteId').value = '';
            formContainer.classList.remove('d-none');
        });

        btnCancel.addEventListener('click', () => {
            formContainer.classList.add('d-none');
            form.reset();
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const idVal = document.getElementById('noteId').value;
            const updatedNote = {
                title: document.getElementById('noteTitle').value,
                content: document.getElementById('noteContent').value,
                updatedAt: new Date().toISOString()
            };

            if (idVal) {
                const idx = this.notes.findIndex(n => n.id === idVal);
                if (idx > -1) {
                    this.notes[idx] = { ...this.notes[idx], ...updatedNote };
                }
            } else {
                updatedNote.id = this.generateId();
                updatedNote.createdAt = new Date().toISOString();
                this.notes.push(updatedNote);
            }

            this.saveData(STORAGE_KEYS.NOTES, this.notes);
            formContainer.classList.add('d-none');
            this.renderNotes();
        });

        this.renderNotes();
    }

    renderNotes(filterText = '') {
        const list = document.getElementById('notesList');
        list.innerHTML = '';

        let filteredNotes = [...this.notes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        if (filterText) {
            filteredNotes = filteredNotes.filter(n => n.title.toLowerCase().includes(filterText) || n.content.toLowerCase().includes(filterText));
        }

        filteredNotes.forEach(note => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.innerHTML = `
                <h3>${note.title}</h3>
                <p>${note.content}</p>
                <div class="note-footer">
                    <span class="note-date">${new Date(note.updatedAt).toLocaleDateString()}</span>
                    <div>
                        <button class="btn-edit-note" onclick="app.editNote('${note.id}')"><i class='bx bx-edit'></i></button>
                        <button class="btn-del-note" onclick="app.deleteNote('${note.id}')"><i class='bx bx-trash'></i></button>
                    </div>
                </div>
            `;
            list.appendChild(card);
        });
    }

    editNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (note) {
            document.getElementById('noteFormTitle').textContent = "Edit Note";
            document.getElementById('noteId').value = note.id;
            document.getElementById('noteTitle').value = note.title;
            document.getElementById('noteContent').value = note.content;
            document.getElementById('addNoteForm').classList.remove('d-none');
            this.navigateTo('notes'); // Ensure section is active
        }
    }

    deleteNote(id) {
        if (confirm("Delete this note?")) {
            this.notes = this.notes.filter(n => n.id !== id);
            this.saveData(STORAGE_KEYS.NOTES, this.notes);
            this.renderNotes();
        }
    }

    // --- SETTINGS ---
    initSettings() {
        document.getElementById('btnSaveProfile').addEventListener('click', () => {
            const newName = document.getElementById('settingName').value;
            if (newName.trim()) {
                this.settings.name = newName.trim();
                this.saveData(STORAGE_KEYS.SETTINGS, this.settings);
                this.updateProfileName();
                alert("Profile saved successfully.");
            }
        });

        document.getElementById('settingDarkMode').addEventListener('change', (e) => {
            this.settings.darkMode = e.target.checked;
            document.body.classList.toggle('dark-theme', this.settings.darkMode);
            this.saveData(STORAGE_KEYS.SETTINGS, this.settings);
            this.updateCharts();
        });

        document.getElementById('btnFactoryReset').addEventListener('click', () => {
            if (confirm("Are you sure? This will delete ALL your tasks, habits, expenses, and notes permanently!")) {
                localStorage.clear();
                window.location.reload();
            }
        });
    }

    // --- DASHBOARD & CHARTS ---
    updateDashboard() {
        // Tasks
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tom = new Date(today);
        tom.setDate(tom.getDate() + 1);

        const todaysTasks = this.tasks.filter(t => new Date(t.deadline) >= today && new Date(t.deadline) < tom);
        const todaysComp = todaysTasks.filter(t => t.completed).length;
        document.getElementById('dashTaskCount').textContent = `${todaysComp}/${todaysTasks.length}`;

        // Habits
        const todayStr = this.getTodayStr();
        const habitsDone = this.habits.filter(h => h.history[todayStr]).length;
        document.getElementById('dashHabitCount').textContent = `${habitsDone}/${this.habits.length}`;

        // Expenses (Current Month)
        let currMonthExp = 0;
        this.expenses.forEach(e => {
            const d = new Date(e.date);
            if (e.type === 'expense' && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()) {
                currMonthExp += e.amount;
            }
        });
        document.getElementById('dashExpenseTotal').textContent = `$${currMonthExp.toFixed(2)}`;

        // Only redraw charts if dashboard is active
        if (!document.getElementById('dashboard').classList.contains('d-none')) {
            this.updateCharts();
        }
    }

    getChartColors() {
        const isDark = this.settings.darkMode;
        return {
            textColor: isDark ? '#F8FAFC' : '#2D3748',
            gridColor: isDark ? '#334155' : '#E2E8F0',
            primary: '#6C5CE7',
            secondary: '#00CEC9',
            danger: '#D63031',
            warning: '#FDCB6E'
        };
    }

    updateCharts() {
        const colors = this.getChartColors();

        // 1. Task Chart (Past 7 days)
        const taskCtx = document.getElementById('dashboardTaskChart');
        if (taskCtx) {
            if (this.charts.taskChart) this.charts.taskChart.destroy();

            const labels = [];
            const dataComp = [];
            const dataTotal = [];

            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                labels.push(d.toLocaleDateString([], { weekday: 'short' }));

                const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0);
                const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59, 999);

                const tForDay = this.tasks.filter(t => new Date(t.deadline) >= dayStart && new Date(t.deadline) <= dayEnd);
                dataTotal.push(tForDay.length);
                dataComp.push(tForDay.filter(t => t.completed).length);
            }

            this.charts.taskChart = new Chart(taskCtx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        { label: 'Completed', data: dataComp, backgroundColor: colors.secondary },
                        { label: 'Total', data: dataTotal, backgroundColor: colors.gridColor }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, ticks: { color: colors.textColor }, grid: { color: colors.gridColor } },
                        x: { ticks: { color: colors.textColor }, grid: { display: false } }
                    },
                    plugins: { legend: { labels: { color: colors.textColor } } }
                }
            });
        }

        // 2. Expense Dashboard Chart (Income vs Expense - 6 months)
        const expDashCtx = document.getElementById('dashboardExpenseChart');
        if (expDashCtx) {
            if (this.charts.expenseDashChart) this.charts.expenseDashChart.destroy();

            const labels = [];
            const incData = [];
            const expData = [];

            for (let i = 5; i >= 0; i--) {
                const d = new Date();
                d.setMonth(d.getMonth() - i);
                labels.push(d.toLocaleDateString([], { month: 'short' }));

                let inc = 0, exp = 0;
                this.expenses.forEach(x => {
                    const xd = new Date(x.date);
                    if (xd.getMonth() === d.getMonth() && xd.getFullYear() === d.getFullYear()) {
                        if (x.type === 'income') inc += x.amount;
                        else exp += x.amount;
                    }
                });
                incData.push(inc);
                expData.push(exp);
            }

            this.charts.expenseDashChart = new Chart(expDashCtx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        { label: 'Income', data: incData, borderColor: '#00B894', tension: 0.4 },
                        { label: 'Expense', data: expData, borderColor: '#D63031', tension: 0.4 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, ticks: { color: colors.textColor }, grid: { color: colors.gridColor } },
                        x: { ticks: { color: colors.textColor }, grid: { display: false } }
                    },
                    plugins: { legend: { labels: { color: colors.textColor } } }
                }
            });
        }
    }

    renderExpenseCategoryChart() {
        const catCtx = document.getElementById('expenseCategoryChart');
        if (!catCtx) return;

        if (this.charts.expenseCatChart) this.charts.expenseCatChart.destroy();

        const colors = this.getChartColors();
        const catTotals = {};

        this.expenses.filter(e => e.type === 'expense').forEach(e => {
            if (!catTotals[e.category]) catTotals[e.category] = 0;
            catTotals[e.category] += e.amount;
        });

        const labels = Object.keys(catTotals);
        const data = Object.values(catTotals);

        this.charts.expenseCatChart = new Chart(catCtx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: ['#6C5CE7', '#00CEC9', '#FD79A8', '#FDCB6E', '#00B894', '#D63031', '#A29BFE'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: colors.textColor } }
                }
            }
        });
    }
}

// Initialize App
const app = new App();

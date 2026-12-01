// StudyDesk: a simple frontend student task manager.
// Task and profile changes are saved in this browser, not to a server.

const byId = (id) => document.getElementById(id);

function readStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem('studydesk-' + key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key, value) {
    localStorage.setItem('studydesk-' + key, JSON.stringify(value));
}

function dateString(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
    ].join('-');
}

function displayDate(date) {
    if (!date) return 'Not set';
    return new Date(date + 'T12:00:00').toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

const demoProfile = {
    name: 'Demo Student',
    email: 'student@studydesk.demo',
    course: 'Computer Science',
    year: '2nd year',
    bio: 'Learning a little every day.'
};

const demoTasks = [
    { id: 't1', title: 'Complete Java assignment', category: 'Programming', due: dateString(), priority: 'High', done: false },
    { id: 't2', title: 'Review digital electronics notes', category: 'Revision', due: dateString(1), priority: 'Medium', done: false },
    { id: 't3', title: 'Read chapter 4', category: 'Reading', due: dateString(2), priority: 'Low', done: false },
    { id: 't4', title: 'Submit Python lab record', category: 'Assignment', due: dateString(-1), priority: 'Medium', done: true }
];

let profile = readStorage('profile', demoProfile);
let tasks = readStorage('tasks', demoTasks);
let signedIn = sessionStorage.getItem('studydesk-signed') === 'yes';
let activePage = 'dashboard';
let editingId = null;
let deletingId = null;

function showLogin() {
    byId('login-page').hidden = false;
    byId('workspace').hidden = true;
    byId('navigation').hidden = true;
    byId('login-error').hidden = true;
    byId('login-form').reset();
}

function signIn() {
    signedIn = true;
    sessionStorage.setItem('studydesk-signed', 'yes');
    byId('login-page').hidden = true;
    byId('workspace').hidden = false;
    byId('navigation').hidden = false;
    showPage('dashboard');
}

function signOut() {
    signedIn = false;
    sessionStorage.removeItem('studydesk-signed');
    showLogin();
}

byId('login-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const email = byId('login-email').value.trim().toLowerCase();
    const password = byId('login-password').value;
    if (email === 'student@studydesk.demo' && password === 'study123') {
        signIn();
    } else {
        byId('login-error').hidden = false;
    }
});
byId('demo-login').addEventListener('click', signIn);
byId('logout').addEventListener('click', signOut);
byId('home-link').addEventListener('click', (event) => {
    event.preventDefault();
    if (signedIn) showPage('dashboard');
});

function showPage(page) {
    activePage = page;
    document.querySelectorAll('.page').forEach((section) => {
        section.hidden = section.id !== page;
    });
    document.querySelectorAll('nav [data-page]').forEach((button) => {
        button.classList.toggle('active', button.dataset.page === page);
        if (button.dataset.page === page) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });

    if (page === 'dashboard') renderDashboard();
    if (page === 'tasks') renderTasks();
    if (page === 'profile') renderProfile();
}

document.querySelectorAll('[data-page]').forEach((button) => {
    button.addEventListener('click', () => showPage(button.dataset.page));
});

// Dashboard
function renderDashboard() {
    const completed = tasks.filter((task) => task.done).length;
    const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    byId('welcome').textContent = 'Welcome, ' + profile.name + '.';
    byId('today').textContent = displayDate(dateString());
    byId('total-count').textContent = tasks.length;
    byId('pending-count').textContent = tasks.length - completed;
    byId('completed-count').textContent = completed;
    byId('progress').value = percent;
    byId('progress-percent').textContent = percent + '%';
    byId('progress-text').textContent = completed + ' of ' + tasks.length + ' tasks completed';

    const upcoming = tasks
        .filter((task) => !task.done)
        .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))
        .slice(0, 5);
    const list = byId('upcoming-list');
    list.replaceChildren();
    if (!upcoming.length) showEmpty(list, 5, 'No upcoming tasks.');
    upcoming.forEach((task) => {
        const row = document.createElement('tr');
        addCell(row, task.title);
        addCell(row, task.category);
        addCell(row, displayDate(task.due));
        addCell(row, task.priority, 'priority-' + task.priority.toLowerCase());
        const checkCell = row.insertCell();
        checkCell.appendChild(makeCheckbox(task));
        list.appendChild(row);
    });
}

// Task Manager
function addCell(row, value, className = '') {
    const cell = row.insertCell();
    cell.textContent = value;
    if (className) cell.className = className;
    return cell;
}

function showEmpty(list, columns, text) {
    const row = document.createElement('tr');
    const cell = addCell(row, text, 'empty-cell');
    cell.colSpan = columns;
    list.appendChild(row);
}

function makeCheckbox(task) {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', 'Mark ' + task.title + ' complete');
    checkbox.addEventListener('change', () => {
        task.done = checkbox.checked;
        saveStorage('tasks', tasks);
        refreshTasks();
    });
    return checkbox;
}

function makeAction(label, className, onClick) {
    const button = document.createElement('button');
    button.textContent = label;
    button.className = className;
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
}

function refreshTasks() {
    if (activePage === 'dashboard') renderDashboard();
    else if (activePage === 'tasks') renderTasks();
}

function renderTasks() {
    const status = byId('status-filter').value;
    const search = byId('task-search').value.toLowerCase();
    const matches = tasks.filter((task) => {
        const correctStatus = status === 'all' ||
            (status === 'pending' && !task.done) ||
            (status === 'completed' && task.done);
        return correctStatus && (task.title + ' ' + task.category).toLowerCase().includes(search);
    }).sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9999').localeCompare(b.due || '9999'));

    const list = byId('task-list');
    list.replaceChildren();
    if (!matches.length) showEmpty(list, 6, 'No tasks found.');
    matches.forEach((task) => {
        const row = document.createElement('tr');
        if (task.done) row.className = 'done';
        row.insertCell().appendChild(makeCheckbox(task));
        addCell(row, task.title, 'task-title');
        addCell(row, task.category);
        addCell(row, displayDate(task.due));
        addCell(row, task.priority, 'priority-' + task.priority.toLowerCase());
        const actions = row.insertCell();
        actions.className = 'actions';
        actions.appendChild(makeAction('Edit', 'secondary', () => openTask(task.id)));
        actions.appendChild(makeAction('Delete', 'secondary remove', () => openDelete(task.id)));
        list.appendChild(row);
    });
}

byId('status-filter').addEventListener('change', renderTasks);
byId('task-search').addEventListener('input', renderTasks);
byId('new-task').addEventListener('click', () => openTask());

function openTask(id = null) {
    editingId = id;
    const task = tasks.find((item) => item.id === id);
    byId('task-dialog-title').textContent = task ? 'Edit Task' : 'Add Task';
    byId('task-name').value = task?.title || '';
    byId('task-category').value = task?.category || 'Assignment';
    byId('task-due').value = task?.due ?? dateString();
    byId('task-priority').value = task?.priority || 'Medium';
    byId('task-dialog').showModal();
}

byId('cancel-task').addEventListener('click', () => byId('task-dialog').close());
byId('task-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    data.title = data.title.trim();
    if (!data.title) {
        byId('task-name').focus();
        return;
    }
    data.category = data.category.trim() || 'General';
    if (editingId) {
        tasks = tasks.map((task) => task.id === editingId ? { ...task, ...data } : task);
    } else {
        tasks.push({ ...data, id: 't' + Date.now() + Math.random().toString(36).slice(2), done: false });
    }
    saveStorage('tasks', tasks);
    byId('task-dialog').close();
    refreshTasks();
});

function openDelete(id) {
    deletingId = id;
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    byId('delete-message').textContent = 'Remove "' + task.title + '" from your list?';
    byId('delete-dialog').showModal();
}

byId('cancel-delete').addEventListener('click', () => byId('delete-dialog').close());
byId('confirm-delete').addEventListener('click', () => {
    tasks = tasks.filter((task) => task.id !== deletingId);
    saveStorage('tasks', tasks);
    byId('delete-dialog').close();
    refreshTasks();
});

// Profile
function renderProfile() {
    byId('profile-name').textContent = profile.name;
    byId('profile-course').textContent = [profile.course, profile.year].filter(Boolean).join(' | ');
    byId('initials').textContent = profile.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || 'S';
    for (const field of ['name', 'email', 'course', 'year', 'bio']) {
        byId(field).value = profile[field] || '';
    }
    byId('profile-status').textContent = '';
}

byId('profile-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    data.name = data.name.trim();
    if (!data.name) {
        byId('name').focus();
        return;
    }
    profile = data;
    saveStorage('profile', profile);
    renderProfile();
    byId('profile-status').textContent = 'Changes saved.';
});

// Restore the demo session after a page refresh.
if (signedIn) signIn();
else showLogin();

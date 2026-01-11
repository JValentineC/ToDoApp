/**
 * Todo App - Main JavaScript Entry Point
 * A production-ready todo application with reminders and offline support
 */

// ===================================
// Configuration and Constants
// ===================================

const APP_CONFIG = {
    SCHEMA_VERSION: 1,
    STORAGE_KEY: 'todos_v1',
    PREFERENCES_KEY: 'todoPreferences_v1',
    BATCH_RENDER_SIZE: 50, // Render items in batches for performance
    REMINDER_CHECK_INTERVAL: 60000 // Check reminders every minute
};

// ===================================
// State Management
// ===================================

let appState = {
    todos: [],
    filter: 'all',
    sort: 'dateCreated',
    editingId: null,
    theme: 'auto'
};

// ===================================
// Utility Functions
// ===================================

/**
 * Generate a collision-resistant unique ID using crypto API
 * Falls back to timestamp + random for older browsers
 */
function generateId() {
    if (window.crypto && window.crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback: timestamp + random
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format date using Intl.DateTimeFormat with time zone support
 */
function formatDate(date, options = {}) {
    if (!date) {
        return '';
    }
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const defaultOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Intl.DateTimeFormat('default', {
        ...defaultOptions,
        ...options
    }).format(dateObj);
}

/**
 * Get relative time string (e.g., "in 3 hours", "2 days ago")
 */
function getRelativeTime(date) {
    if (!date) {
        return '';
    }
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffMs = dateObj - now;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMs < 0) {
        const absDays = Math.abs(diffDays);
        const absHours = Math.abs(diffHours);
        if (absDays >= 1) {
            return absDays === 1 ? '1 day ago' : `${absDays} days ago`;
        }
        if (absHours >= 1) {
            return absHours === 1 ? '1 hour ago' : `${absHours} hours ago`;
        }
        return 'recently';
    }

    if (diffDays >= 1) {
        return diffDays === 1 ? 'in 1 day' : `in ${diffDays} days`;
    }
    if (diffHours >= 1) {
        return diffHours === 1 ? 'in 1 hour' : `in ${diffHours} hours`;
    }
    if (diffMins >= 1) {
        return diffMins === 1 ? 'in 1 minute' : `in ${diffMins} minutes`;
    }
    return 'very soon';
}

/**
 * Validate due date and reminder
 */
function validateDateTime(dueDate, reminderOffset) {
    const errors = [];
    const now = new Date();

    if (!dueDate) {
        return { valid: true, errors: [] };
    }

    const dueDateObj = new Date(dueDate);

    // Check if date is in the past
    if (dueDateObj < now) {
        errors.push('Due date cannot be in the past');
    }

    // Check if reminder is valid
    if (reminderOffset && dueDateObj) {
        const reminderTime = dueDateObj - parseInt(reminderOffset);
        if (reminderTime < now.getTime()) {
            errors.push('Reminder time would be in the past');
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

// ===================================
// Storage Functions with Schema Versioning
// ===================================

function saveTodos() {
    try {
        const data = {
            schemaVersion: APP_CONFIG.SCHEMA_VERSION,
            todos: appState.todos,
            lastModified: new Date().toISOString()
        };
        localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        if (error.name === 'QuotaExceededError') {
            showError(
                'Storage quota exceeded. Please delete some todos to continue.'
            );
        } else {
            showError('Failed to save data. Please try again.');
        }
        console.error('Storage error:', error);
        return false;
    }
}

function loadTodos() {
    try {
        const stored = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
        if (!stored) {
            return [];
        }

        const data = JSON.parse(stored);

        // Handle schema migration
        if (data.schemaVersion !== APP_CONFIG.SCHEMA_VERSION) {
            return migrateTodos(data);
        }

        return Array.isArray(data.todos) ? data.todos : [];
    } catch (error) {
        console.error('Failed to load todos:', error);
        return [];
    }
}

function migrateTodos(data) {
    // Future: Handle schema migrations
    // For now, just return the todos array
    console.log('Migrating from schema version', data.schemaVersion);
    return Array.isArray(data.todos) ? data.todos : [];
}

function savePreferences() {
    try {
        localStorage.setItem(
            APP_CONFIG.PREFERENCES_KEY,
            JSON.stringify({
                theme: appState.theme,
                filter: appState.filter,
                sort: appState.sort
            })
        );
    } catch (error) {
        console.error('Failed to save preferences:', error);
    }
}

function loadPreferences() {
    try {
        const stored = localStorage.getItem(APP_CONFIG.PREFERENCES_KEY);
        if (stored) {
            const prefs = JSON.parse(stored);
            appState.theme = prefs.theme || 'auto';
            appState.filter = prefs.filter || 'all';
            appState.sort = prefs.sort || 'dateCreated';
        }
    } catch (error) {
        console.error('Failed to load preferences:', error);
    }
}

// ===================================
// CRUD Operations
// ===================================

function createTodo(title, description, dueDate, reminder) {
    const todo = {
        id: generateId(),
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate || null,
        reminder: reminder || null,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    appState.todos.push(todo);
    saveTodos();
    return todo;
}

function updateTodo(id, updates) {
    const index = appState.todos.findIndex(t => t.id === id);
    if (index === -1) {
        return false;
    }

    appState.todos[index] = {
        ...appState.todos[index],
        ...updates,
        updatedAt: new Date().toISOString()
    };

    saveTodos();
    return true;
}

function deleteTodo(id) {
    appState.todos = appState.todos.filter(t => t.id !== id);
    saveTodos();
}

function toggleComplete(id) {
    const todo = appState.todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        todo.updatedAt = new Date().toISOString();
        saveTodos();
    }
}

// ===================================
// Filtering and Sorting
// ===================================

function getFilteredTodos() {
    let filtered = [...appState.todos];

    // Apply filter
    if (appState.filter === 'active') {
        filtered = filtered.filter(t => !t.completed);
    } else if (appState.filter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }

    // Apply sort
    filtered.sort((a, b) => {
        switch (appState.sort) {
            case 'dueDate':
                if (!a.dueDate) {
                    return 1;
                }
                if (!b.dueDate) {
                    return -1;
                }
                return new Date(a.dueDate) - new Date(b.dueDate);
            case 'title':
                return a.title.localeCompare(b.title);
            case 'dateCreated':
            default:
                return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });

    return filtered;
}

// ===================================
// UI Rendering
// ===================================

function renderTodoItem(todo) {
    const li = document.createElement('li');
    li.className = `todo-item${todo.completed ? ' completed' : ''}`;
    li.dataset.id = todo.id;

    const now = new Date();
    const dueDate = todo.dueDate ? new Date(todo.dueDate) : null;
    let dueDateClass = '';
    let dueDateText = '';

    if (dueDate && !todo.completed) {
        const hoursUntilDue = (dueDate - now) / 3600000;
        dueDateText = `${formatDate(dueDate)} (${getRelativeTime(dueDate)})`;

        if (dueDate < now) {
            dueDateClass = 'overdue';
            dueDateText = `⚠️ ${dueDateText}`;
        } else if (hoursUntilDue < 24) {
            dueDateClass = 'due-soon';
            dueDateText = `⏰ ${dueDateText}`;
        } else {
            dueDateText = `📅 ${dueDateText}`;
        }
    } else if (dueDate) {
        dueDateText = `📅 ${formatDate(dueDate)}`;
    }

    li.innerHTML = `
        <div class="todo-item-header">
            <input 
                type="checkbox" 
                class="todo-checkbox" 
                ${todo.completed ? 'checked' : ''}
                aria-label="Mark as ${todo.completed ? 'incomplete' : 'complete'}"
            />
            <div class="todo-content">
                <h3 class="todo-title">${escapeHtml(todo.title)}</h3>
                ${
                    todo.description
                        ? `<p class="todo-description">${escapeHtml(todo.description)}</p>`
                        : ''
                }
                <div class="todo-meta">
                    ${
                        dueDateText
                            ? `<span class="todo-due-date ${dueDateClass}">${dueDateText}</span>`
                            : ''
                    }
                    ${todo.reminder ? '<span class="todo-meta-item">🔔 Reminder set</span>' : ''}
                </div>
                <div class="todo-actions">
                    <button class="btn-icon edit" aria-label="Edit todo">✏️</button>
                    <button class="btn-icon delete" aria-label="Delete todo">🗑️</button>
                </div>
            </div>
        </div>
    `;

    // Event listeners
    const checkbox = li.querySelector('.todo-checkbox');
    checkbox.addEventListener('change', () => {
        toggleComplete(todo.id);
        renderTodos();
    });

    const editBtn = li.querySelector('.edit');
    editBtn.addEventListener('click', () => {
        startEdit(todo.id);
    });

    const deleteBtn = li.querySelector('.delete');
    deleteBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this todo?')) {
            deleteTodo(todo.id);
            renderTodos();
        }
    });

    return li;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Lazy rendering for performance
function renderTodos() {
    const listEl = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    const filtered = getFilteredTodos();

    listEl.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    // Render in batches using requestIdleCallback for performance
    let currentIndex = 0;

    function renderBatch(deadline) {
        while (
            currentIndex < filtered.length &&
            (deadline.timeRemaining() > 0 || deadline.didTimeout)
        ) {
            const todo = filtered[currentIndex];
            const todoEl = renderTodoItem(todo);
            listEl.appendChild(todoEl);
            currentIndex++;
        }

        if (currentIndex < filtered.length) {
            requestIdleCallback(renderBatch);
        }
    }

    if ('requestIdleCallback' in window) {
        requestIdleCallback(renderBatch);
    } else {
        // Fallback for browsers without requestIdleCallback
        filtered.forEach(todo => {
            const todoEl = renderTodoItem(todo);
            listEl.appendChild(todoEl);
        });
    }
}

// ===================================
// Form Handling
// ===================================

function startEdit(id) {
    const todo = appState.todos.find(t => t.id === id);
    if (!todo) {
        return;
    }

    appState.editingId = id;

    document.getElementById('todo-title').value = todo.title;
    document.getElementById('todo-description').value = todo.description || '';
    document.getElementById('todo-due-date').value = todo.dueDate
        ? new Date(todo.dueDate).toISOString().slice(0, 16)
        : '';
    document.getElementById('todo-reminder').value = todo.reminder || '';

    document.querySelector('#todo-form button[type="submit"]').textContent =
        'Update Todo';
    document.getElementById('cancel-edit').style.display = 'inline-block';

    document.getElementById('todo-title').focus();
    document
        .getElementById('todo-title')
        .scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
    appState.editingId = null;
    document.getElementById('todo-form').reset();
    document.querySelector('#todo-form button[type="submit"]').textContent =
        'Add Todo';
    document.getElementById('cancel-edit').style.display = 'none';
    hideError();
}

function showError(message) {
    const errorEl = document.getElementById('form-error');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('visible');
    } else {
        // Create error element if it doesn't exist
        const errorDiv = document.createElement('div');
        errorDiv.id = 'form-error';
        errorDiv.className = 'error-message visible';
        errorDiv.textContent = message;
        const form = document.getElementById('todo-form');
        form.insertBefore(errorDiv, form.firstChild);
    }
}

function hideError() {
    const errorEl = document.getElementById('form-error');
    if (errorEl) {
        errorEl.classList.remove('visible');
    }
}

// ===================================
// Theme Management
// ===================================

function initTheme() {
    loadPreferences();

    if (appState.theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('theme-toggle').textContent = '☀️';
    } else if (appState.theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        document.getElementById('theme-toggle').textContent = '🌙';
    } else {
        // Auto mode
        const prefersDark = window.matchMedia(
            '(prefers-color-scheme: dark)'
        ).matches;
        document.getElementById('theme-toggle').textContent = prefersDark
            ? '☀️'
            : '🌙';
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');

    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        appState.theme = 'light';
        document.getElementById('theme-toggle').textContent = '🌙';
    } else if (currentTheme === 'light') {
        document.documentElement.removeAttribute('data-theme');
        appState.theme = 'auto';
        const prefersDark = window.matchMedia(
            '(prefers-color-scheme: dark)'
        ).matches;
        document.getElementById('theme-toggle').textContent = prefersDark
            ? '☀️'
            : '🌙';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        appState.theme = 'dark';
        document.getElementById('theme-toggle').textContent = '☀️';
    }

    savePreferences();
}

// ===================================
// Reminder System
// ===================================

function checkReminders() {
    const now = new Date();

    appState.todos.forEach(todo => {
        if (todo.completed || !todo.dueDate || !todo.reminder) {
            return;
        }

        const dueDate = new Date(todo.dueDate);
        const reminderTime = dueDate - parseInt(todo.reminder);
        const reminderDate = new Date(reminderTime);

        // Check if reminder should fire (within 1 minute window)
        if (
            reminderDate <= now &&
            reminderDate > new Date(now - APP_CONFIG.REMINDER_CHECK_INTERVAL)
        ) {
            showNotification(todo);
        }
    });
}

function showNotification(todo) {
    if (!('Notification' in window)) {
        return;
    }

    if (Notification.permission === 'granted') {
        new Notification('Todo Reminder', {
            body: `${todo.title}\nDue: ${formatDate(todo.dueDate)}`,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">✅</text></svg>',
            tag: todo.id,
            requireInteraction: false
        });
    }
}

function requestNotificationPermission() {
    if (!('Notification' in window)) {
        return;
    }

    if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                console.log('Notification permission granted');
            }
        });
    }
}

// ===================================
// Event Listeners
// ===================================

function initEventListeners() {
    // Form submission
    document.getElementById('todo-form').addEventListener('submit', e => {
        e.preventDefault();
        hideError();

        const title = document.getElementById('todo-title').value;
        const description = document.getElementById('todo-description').value;
        const dueDate = document.getElementById('todo-due-date').value;
        const reminder = document.getElementById('todo-reminder').value;

        // Validate
        const validation = validateDateTime(dueDate, reminder);
        if (!validation.valid) {
            showError(validation.errors.join('. '));
            return;
        }

        if (appState.editingId) {
            // Update existing todo
            updateTodo(appState.editingId, {
                title,
                description,
                dueDate: dueDate || null,
                reminder: reminder || null
            });
            cancelEdit();
        } else {
            // Create new todo
            createTodo(title, description, dueDate, reminder);
            document.getElementById('todo-form').reset();
        }

        renderTodos();
    });

    // Cancel edit
    document.getElementById('cancel-edit').addEventListener('click', () => {
        cancelEdit();
    });

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => {
        toggleTheme();
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');

            appState.filter = btn.dataset.filter;
            savePreferences();
            renderTodos();
        });
    });

    // Sort select
    document.getElementById('sort-select').addEventListener('change', e => {
        appState.sort = e.target.value;
        savePreferences();
        renderTodos();
    });

    // Listen for system theme changes
    window
        .matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', () => {
            if (appState.theme === 'auto') {
                initTheme();
            }
        });

    // Test runner button
    const runTestsBtn = document.getElementById('run-tests');
    if (runTestsBtn) {
        runTestsBtn.addEventListener('click', () => {
            const output = document.getElementById('test-output');
            output.style.display = 'block';
            output.textContent = '';

            // Capture console output
            const originalLog = console.log;
            const originalError = console.error;
            const logs = [];

            console.log = (...args) => {
                logs.push(args.join(' '));
                originalLog.apply(console, args);
            };
            console.error = (...args) => {
                logs.push('ERROR: ' + args.join(' '));
                originalError.apply(console, args);
            };

            try {
                runAllTests();
                output.textContent = logs.join('\n');
                output.style.color = 'var(--color-success)';
            } catch (error) {
                logs.push('\n❌ TEST SUITE FAILED: ' + error.message);
                output.textContent = logs.join('\n');
                output.style.color = 'var(--color-danger)';
            }

            // Restore console
            console.log = originalLog;
            console.error = originalError;
        });
    }
}

// ===================================
// Initialization
// ===================================

// Register service worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/service-worker.js')
            .then(registration => {
                console.log(
                    '[App] Service Worker registered:',
                    registration.scope
                );

                // Check for updates periodically
                setInterval(() => {
                    registration.update();
                }, 60000); // Check every minute
            })
            .catch(error => {
                console.error(
                    '[App] Service Worker registration failed:',
                    error
                );
            });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('Todo app initialized');

    // Load data
    appState.todos = loadTodos();

    // Initialize UI
    initTheme();
    initEventListeners();

    // Restore filter and sort state
    loadPreferences();
    document
        .querySelector(`.filter-btn[data-filter="${appState.filter}"]`)
        .click();
    document.getElementById('sort-select').value = appState.sort;

    // Initial render
    renderTodos();

    // Request notification permission
    requestNotificationPermission();

    // Start reminder checker
    setInterval(checkReminders, APP_CONFIG.REMINDER_CHECK_INTERVAL);

    console.log('Loaded', appState.todos.length, 'todos');
});

// ===================================
// Export for Testing
// ===================================

// Expose functions to window for testing purposes
if (typeof window !== 'undefined') {
    window.APP_CONFIG = APP_CONFIG;
    window.appState = appState;
    window.generateId = generateId;
    window.formatDate = formatDate;
    window.getRelativeTime = getRelativeTime;
    window.validateDateTime = validateDateTime;
    window.saveTodos = saveTodos;
    window.loadTodos = loadTodos;
    window.createTodo = createTodo;
    window.updateTodo = updateTodo;
    window.deleteTodo = deleteTodo;
    window.toggleComplete = toggleComplete;
    window.getFilteredTodos = getFilteredTodos;
}

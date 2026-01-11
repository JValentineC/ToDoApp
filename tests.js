/**
 * Unit Tests for Todo App
 * Run in browser console or with a test runner
 */

// Test utilities
const assert = {
    equals: (actual, expected, message) => {
        if (actual !== expected) {
            throw new Error(
                `${message || 'Assertion failed'}: expected ${expected}, got ${actual}`
            );
        }
        console.log(`✅ ${message || 'Test passed'}`);
    },
    truthy: (value, message) => {
        if (!value) {
            throw new Error(
                `${message || 'Assertion failed'}: expected truthy value`
            );
        }
        console.log(`✅ ${message || 'Test passed'}`);
    },
    falsy: (value, message) => {
        if (value) {
            throw new Error(
                `${message || 'Assertion failed'}: expected falsy value`
            );
        }
        console.log(`✅ ${message || 'Test passed'}`);
    }
};

// ===================================
// Test Suite: ID Generation
// ===================================

function testIdGeneration() {
    console.log('\n🧪 Testing ID Generation...');

    const id1 = generateId();
    const id2 = generateId();

    assert.truthy(id1, 'ID 1 should be generated');
    assert.truthy(id2, 'ID 2 should be generated');
    assert.truthy(id1 !== id2, 'IDs should be unique');
    assert.truthy(id1.length > 0 && id2.length > 0, 'IDs should have length');

    console.log('✅ ID Generation tests passed');
}

// ===================================
// Test Suite: Date Formatting
// ===================================

function testDateFormatting() {
    console.log('\n🧪 Testing Date Formatting...');

    const now = new Date('2026-01-10T12:00:00Z');
    const formatted = formatDate(now);

    assert.truthy(formatted, 'Date should be formatted');
    assert.truthy(formatted.includes('Jan'), 'Should include month');

    console.log('✅ Date Formatting tests passed');
}

// ===================================
// Test Suite: Relative Time
// ===================================

function testRelativeTime() {
    console.log('\n🧪 Testing Relative Time...');

    const future1Hour = new Date(Date.now() + 3600000);
    const future2Days = new Date(Date.now() + 172800000);
    const past1Hour = new Date(Date.now() - 3600000);

    const relative1 = getRelativeTime(future1Hour);
    const relative2 = getRelativeTime(future2Days);
    const relative3 = getRelativeTime(past1Hour);

    assert.truthy(relative1.includes('hour'), 'Should show hours');
    assert.truthy(relative2.includes('day'), 'Should show days');
    assert.truthy(relative3.includes('ago'), 'Should show "ago" for past');

    console.log('✅ Relative Time tests passed');
}

// ===================================
// Test Suite: Date Validation
// ===================================

function testDateValidation() {
    console.log('\n🧪 Testing Date Validation...');

    // Future date - should pass
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const validation1 = validateDateTime(futureDate, null);
    assert.truthy(validation1.valid, 'Future date should be valid');

    // Past date - should fail
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    const validation2 = validateDateTime(pastDate, null);
    assert.falsy(validation2.valid, 'Past date should be invalid');
    assert.truthy(validation2.errors.length > 0, 'Should have error messages');

    // Future date with valid reminder
    const validation3 = validateDateTime(futureDate, '3600000');
    assert.truthy(
        validation3.valid,
        'Future date with valid reminder should pass'
    );

    // Future date with reminder in past
    const nearFuture = new Date(Date.now() + 1800000).toISOString();
    const validation4 = validateDateTime(nearFuture, '3600000');
    assert.falsy(validation4.valid, 'Reminder in past should be invalid');

    console.log('✅ Date Validation tests passed');
}

// ===================================
// Test Suite: CRUD Operations
// ===================================

function testCRUDOperations() {
    console.log('\n🧪 Testing CRUD Operations...');

    // Backup current state
    const backup = [...appState.todos];

    // Clear todos
    appState.todos = [];

    // Create
    const todo = createTodo(
        'Test Todo',
        'Test Description',
        new Date(Date.now() + 86400000).toISOString(),
        '3600000'
    );
    assert.equals(appState.todos.length, 1, 'Should have 1 todo');
    assert.equals(todo.title, 'Test Todo', 'Title should match');
    assert.equals(todo.completed, false, 'New todo should not be completed');

    // Update
    const updated = updateTodo(todo.id, { title: 'Updated Title' });
    assert.truthy(updated, 'Update should succeed');
    assert.equals(
        appState.todos[0].title,
        'Updated Title',
        'Title should be updated'
    );

    // Toggle complete
    toggleComplete(todo.id);
    assert.equals(
        appState.todos[0].completed,
        true,
        'Todo should be completed'
    );

    // Delete
    deleteTodo(todo.id);
    assert.equals(appState.todos.length, 0, 'Should have 0 todos');

    // Restore state
    appState.todos = backup;

    console.log('✅ CRUD Operations tests passed');
}

// ===================================
// Test Suite: Filtering
// ===================================

function testFiltering() {
    console.log('\n🧪 Testing Filtering...');

    // Backup current state
    const backup = [...appState.todos];
    const backupFilter = appState.filter;

    // Create test data
    appState.todos = [
        {
            id: '1',
            title: 'Active 1',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: '2',
            title: 'Active 2',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: '3',
            title: 'Completed 1',
            completed: true,
            createdAt: new Date().toISOString()
        }
    ];

    // Test all filter
    appState.filter = 'all';
    let filtered = getFilteredTodos();
    assert.equals(filtered.length, 3, 'All filter should show 3 todos');

    // Test active filter
    appState.filter = 'active';
    filtered = getFilteredTodos();
    assert.equals(filtered.length, 2, 'Active filter should show 2 todos');
    assert.falsy(
        filtered.some(t => t.completed),
        'Should not include completed'
    );

    // Test completed filter
    appState.filter = 'completed';
    filtered = getFilteredTodos();
    assert.equals(filtered.length, 1, 'Completed filter should show 1 todo');
    assert.truthy(
        filtered.every(t => t.completed),
        'Should only include completed'
    );

    // Restore state
    appState.todos = backup;
    appState.filter = backupFilter;

    console.log('✅ Filtering tests passed');
}

// ===================================
// Test Suite: Sorting
// ===================================

function testSorting() {
    console.log('\n🧪 Testing Sorting...');

    // Backup current state
    const backup = [...appState.todos];
    const backupSort = appState.sort;

    // Create test data
    appState.todos = [
        {
            id: '1',
            title: 'Zebra',
            createdAt: '2026-01-10T10:00:00Z',
            dueDate: '2026-01-15T10:00:00Z'
        },
        {
            id: '2',
            title: 'Apple',
            createdAt: '2026-01-10T12:00:00Z',
            dueDate: '2026-01-12T10:00:00Z'
        },
        {
            id: '3',
            title: 'Banana',
            createdAt: '2026-01-10T11:00:00Z',
            dueDate: null
        }
    ];

    // Test sort by title
    appState.sort = 'title';
    appState.filter = 'all';
    let sorted = getFilteredTodos();
    assert.equals(sorted[0].title, 'Apple', 'First should be Apple');
    assert.equals(sorted[1].title, 'Banana', 'Second should be Banana');
    assert.equals(sorted[2].title, 'Zebra', 'Third should be Zebra');

    // Test sort by due date
    appState.sort = 'dueDate';
    sorted = getFilteredTodos();
    assert.equals(
        sorted[0].id,
        '2',
        'First should be todo with earliest due date'
    );
    assert.equals(sorted[2].id, '3', 'Last should be todo without due date');

    // Test sort by created date
    appState.sort = 'dateCreated';
    sorted = getFilteredTodos();
    assert.equals(sorted[0].id, '2', 'First should be most recently created');

    // Restore state
    appState.todos = backup;
    appState.sort = backupSort;

    console.log('✅ Sorting tests passed');
}

// ===================================
// Test Suite: Storage
// ===================================

function testStorage() {
    console.log('\n🧪 Testing Storage...');

    // Backup current data
    const backup = localStorage.getItem(APP_CONFIG.STORAGE_KEY);

    // Test save
    appState.todos = [
        {
            id: '1',
            title: 'Test',
            completed: false,
            createdAt: new Date().toISOString()
        }
    ];
    const saved = saveTodos();
    assert.truthy(saved, 'Should save successfully');

    // Test load
    const loaded = loadTodos();
    assert.equals(loaded.length, 1, 'Should load 1 todo');
    assert.equals(loaded[0].title, 'Test', 'Title should match');

    // Restore backup
    if (backup) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEY, backup);
    } else {
        localStorage.removeItem(APP_CONFIG.STORAGE_KEY);
    }

    console.log('✅ Storage tests passed');
}

// ===================================
// Run All Tests
// ===================================

function runAllTests() {
    console.log('🧪 Running Todo App Tests...\n');
    console.log('================================');

    try {
        testIdGeneration();
        testDateFormatting();
        testRelativeTime();
        testDateValidation();
        testCRUDOperations();
        testFiltering();
        testSorting();
        testStorage();

        console.log('\n================================');
        console.log('✅ All tests passed!');
        console.log('================================\n');
    } catch (error) {
        console.error('\n================================');
        console.error('❌ Test failed:', error.message);
        console.error('================================\n');
        throw error;
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAllTests };
}

// Run tests when script is loaded directly
if (typeof window !== 'undefined') {
    console.log(
        'Tests loaded. Run runAllTests() in console to execute all tests.'
    );
}

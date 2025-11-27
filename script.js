// Helper function to get today's date in YYYY-MM-DD format
function getTodayDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
}

// Helper function to get tomorrow's date in YYYY-MM-DD format
function getTomorrowDate() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
}

// --- Local Storage Management ---
const storageKey = 'taskTrackerData';

function saveTasks(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
}

function loadTasks() {
    const data = localStorage.getItem(storageKey);
    return data ? JSON.parse(data) : { assignments: [], dailyTasks: [], subjects: [] };
}

let allData = loadTasks();

// --- Subject Management ---
const subjectSelect = document.getElementById('assignment-subject');
const editSubjectSelect = document.getElementById('edit-subject');

function renderSubjects() {
    subjectSelect.innerHTML = '<option value="">Select Subject</option>';
    editSubjectSelect.innerHTML = ''; // Clear for edit modal

    allData.subjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject.name;
        option.textContent = `${subject.emoji} ${subject.name}`;
        subjectSelect.appendChild(option);

        const editOption = option.cloneNode(true);
        editSubjectSelect.appendChild(editOption);
    });
}

function addSubject(name, emoji) {
    if (!allData.subjects.some(s => s.name === name)) {
        allData.subjects.push({ name, emoji, id: Date.now() });
        saveTasks(allData);
        renderSubjects();
    }
}

// Initial subjects (can be expanded by user later)
if (allData.subjects.length === 0) {
    addSubject('OS', '💻');
    addSubject('Fundamental of IOT', '🔌');
    addSubject('Introduction to AI', '🤖');
    addSubject('Containerization and Visualization Techniques', '🐳');
    addSubject('Web Development', '🌐');
    addSubject('Disaster Management', '🚨');
}

// --- Task Rendering ---
const subjectsContainer = document.getElementById('subjects-container');
const dailyTasksList = document.getElementById('daily-tasks-list');
const dueTodayList = document.getElementById('due-today-list');

function renderAssignments() {
    subjectsContainer.innerHTML = '';
    allData.subjects.forEach(subject => {
        const subjectGroup = document.createElement('div');
        subjectGroup.className = 'subject-group';
        subjectGroup.innerHTML = `<h3><span class="emoji">${subject.emoji}</span>${subject.name}</h3>
                                   <ul class="assignment-list" data-subject="${subject.name}"></ul>`;
        subjectsContainer.appendChild(subjectGroup);

        const assignmentList = subjectGroup.querySelector('.assignment-list');
        const subjectAssignments = allData.assignments.filter(assignment => assignment.subject === subject.name);

        subjectAssignments.forEach(assignment => {
            const li = createTaskListItem(assignment, 'assignment');
            assignmentList.appendChild(li);
        });
    });
}

function renderDailyTasks() {
    dailyTasksList.innerHTML = '';
    allData.dailyTasks.forEach(task => {
        const li = createTaskListItem(task, 'daily');
        dailyTasksList.appendChild(li);
    });
}

function renderDueToday() {
    dueTodayList.innerHTML = '';
    const todayDate = getTodayDate();
    const dueTodayAssignments = allData.assignments.filter(assignment =>
        assignment.dueDate === todayDate && !assignment.completed
    );

    if (dueTodayAssignments.length === 0) {
        dueTodayList.innerHTML = '<p>No assignments due today!</p>';
    } else {
        dueTodayAssignments.forEach(assignment => {
            const li = createTaskListItem(assignment, 'assignment');
            dueTodayList.appendChild(li);
        });
    }
}

function createTaskListItem(task, type) {
    const li = document.createElement('li');
    li.dataset.id = task.id;
    li.dataset.type = type;
    if (task.completed) {
        li.classList.add('completed');
    }

    let taskMeta = '';
    if (type === 'assignment') {
        const todayDate = getTodayDate();
        if (task.dueDate < todayDate && !task.completed) {
            li.classList.add('overdue');
        }
        if (task.dueDate === getTomorrowDate() && !task.completed) {
            li.classList.add('due-tomorrow');
        }
        taskMeta = `Due: ${task.dueDate} | Subject: ${task.subject}`;
    }

    li.innerHTML = `
        <div class="task-header">
            <h4>${task.title}</h4>
            <div class="task-actions">
                <button class="complete-btn">${task.completed ? 'Undo' : 'Complete'}</button>
                <button class="edit-btn">Edit</button>
                <button class="delete-btn">Delete</button>
            </div>
        </div>
        <p class="task-meta">${taskMeta}</p>
        ${task.description ? `<p>${task.description}</p>` : ''}
    `;

    // Event Listeners for actions
    li.querySelector('.complete-btn').addEventListener('click', () => toggleTaskCompletion(task.id, type));
    li.querySelector('.edit-btn').addEventListener('click', () => openEditModal(task.id, type));
    li.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id, type));

    return li;
}

// --- Task Actions ---
function addTask(title, description, dueDate, subject, type) {
    const newTask = {
        id: Date.now(),
        title,
        description,
        dueDate,
        subject,
        completed: false,
    };
    if (type === 'assignment') {
        allData.assignments.push(newTask);
    } else if (type === 'daily') {
        delete newTask.description; // Daily tasks don't have description, subject, or due date
        delete newTask.dueDate;
        delete newTask.subject;
        allData.dailyTasks.push(newTask);
    }
    saveTasks(allData);
    renderAllTasks();
    checkReminders();
    updateProgress();
}

function toggleTaskCompletion(id, type) {
    if (type === 'assignment') {
        const task = allData.assignments.find(t => t.id === id);
        if (task) task.completed = !task.completed;
    } else if (type === 'daily') {
        const task = allData.dailyTasks.find(t => t.id === id);
        if (task) task.completed = !task.completed;
    }
    saveTasks(allData);
    renderAllTasks();
    updateProgress();
}

function editTask(id, type, newTitle, newDescription, newDueDate, newSubject) {
    if (type === 'assignment') {
        const task = allData.assignments.find(t => t.id === id);
        if (task) {
            task.title = newTitle;
            task.description = newDescription;
            task.dueDate = newDueDate;
            task.subject = newSubject;
        }
    } else if (type === 'daily') {
        const task = allData.dailyTasks.find(t => t.id === id);
        if (task) {
            task.title = newTitle;
        }
    }
    saveTasks(allData);
    renderAllTasks();
    checkReminders();
    updateProgress();
}

function deleteTask(id, type) {
    if (type === 'assignment') {
        allData.assignments = allData.assignments.filter(t => t.id !== id);
    } else if (type === 'daily') {
        allData.dailyTasks = allData.dailyTasks.filter(t => t.id !== id);
    }
    saveTasks(allData);
    renderAllTasks();
    checkReminders();
    updateProgress();
}

// --- Event Listeners for Forms ---
document.getElementById('add-assignment-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const title = document.getElementById('assignment-title').value;
    const description = document.getElementById('assignment-description').value;
    const dueDate = document.getElementById('assignment-due-date').value;
    const subject = document.getElementById('assignment-subject').value;

    if (title && dueDate && subject) {
        addTask(title, description, dueDate, subject, 'assignment');
        this.reset();
    } else {
        alert('Please fill in all required assignment fields (Title, Due Date, Subject).');
    }
});

document.getElementById('add-daily-task-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const title = document.getElementById('daily-task-title').value;

    if (title) {
        addTask(title, '', '', '', 'daily');
        this.reset();
    } else {
        alert('Please enter a title for your daily task.');
    }
});

// --- Modal / Edit Functionality ---
const editModal = document.getElementById('edit-modal');
const closeModal = document.querySelector('.close-button');
const editTaskForm = document.getElementById('edit-task-form');
const editTaskId = document.getElementById('edit-task-id');
const editTaskType = document.getElementById('edit-task-type');
const editTitle = document.getElementById('edit-title');
const editDescription = document.getElementById('edit-description');
const editDueDate = document.getElementById('edit-due-date');
const editAssignmentFields = document.getElementById('edit-assignment-fields');

closeModal.addEventListener('click', () => editModal.style.display = 'none');
window.addEventListener('click', (e) => {
    if (e.target === editModal) {
        editModal.style.display = 'none';
    }
});

function openEditModal(id, type) {
    editModal.style.display = 'block';
    editTaskId.value = id;
    editTaskType.value = type;

    if (type === 'assignment') {
        editAssignmentFields.style.display = 'block';
        const task = allData.assignments.find(t => t.id === id);
        if (task) {
            editTitle.value = task.title;
            editDescription.value = task.description;
            editDueDate.value = task.dueDate;
            editSubjectSelect.value = task.subject;
        }
    } else if (type === 'daily') {
        editAssignmentFields.style.display = 'none';
        const task = allData.dailyTasks.find(t => t.id === id);
        if (task) {
            editTitle.value = task.title;
        }
    }
}

editTaskForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const id = parseInt(editTaskId.value);
    const type = editTaskType.value;
    const newTitle = editTitle.value;
    const newDescription = editDescription.value; // Will be empty for daily tasks
    const newDueDate = editDueDate.value; // Will be empty for daily tasks
    const newSubject = editSubjectSelect.value; // Will be empty for daily tasks

    if (newTitle) {
        editTask(id, type, newTitle, newDescription, newDueDate, newSubject);
        editModal.style.display = 'none';
    } else {
        alert('Task title cannot be empty.');
    }
});

// --- Notifications ---
function requestNotificationPermission() {
    if (!('Notification' in window)) {
        console.log('This browser does not support desktop notification');
    } else if (Notification.permission === 'granted') {
        console.log('Notification permission already granted.');
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(function (permission) {
            if (permission === 'granted') {
                console.log('Notification permission granted.');
            } else {
                console.log('Notification permission denied.');
            }
        });
    }
}

function showNotification(title, body) {
    if (Notification.permission === 'granted') {
        new Notification(title, { body: body });
    }
}

function checkReminders() {
    const tomorrowDate = getTomorrowDate();
    const dueTomorrowAssignments = allData.assignments.filter(assignment =>
        assignment.dueDate === tomorrowDate && !assignment.completed
    );

    if (dueTomorrowAssignments.length > 0) {
        dueTomorrowAssignments.forEach(assignment => {
            showNotification(
                'Assignment Due Tomorrow!',
                `${assignment.title} for ${assignment.subject} is due tomorrow.`
            );
        });
    }
}

// --- Progress Visualization ---
const totalTasksSpan = document.getElementById('total-tasks');
const completedTasksSpan = document.getElementById('completed-tasks');
const completionPercentageSpan = document.getElementById('completion-percentage');
const progressBar = document.querySelector('.progress-bar');

function updateProgress() {
    const allTasks = [...allData.assignments, ...allData.dailyTasks];
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(task => task.completed).length;
    const completionPercentage = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    totalTasksSpan.textContent = totalTasks;
    completedTasksSpan.textContent = completedTasks;
    completionPercentageSpan.textContent = `${completionPercentage}%`;
    progressBar.style.width = `${completionPercentage}%`;
}

// --- Initial Render and Setup ---
function renderAllTasks() {
    renderSubjects();
    renderAssignments();
    renderDailyTasks();
    renderDueToday();
}

document.addEventListener('DOMContentLoaded', () => {
    renderAllTasks();
    requestNotificationPermission();
    checkReminders();
    updateProgress();
});

/**
 * Tasks Module
 * Manages task queue and execution history
 */

const TasksModule = (() => {
    // Store tasks list
    let tasks = [];
    let refreshInterval = null;

    /**
     * Initialize tasks module
     */
    const init = () => {
        loadTasks();
        loadStats();
        setupEventListeners();
        startAutoRefresh();
    };

    /**
     * Clean up when leaving module
     */
    const destroy = () => {
        stopAutoRefresh();
    };

    /**
     * Load tasks from API
     */
    const loadTasks = async () => {
        try {
            const response = await ApiClient.tasks.list({ limit: 50 });
            tasks = response.data.tasks || [];
            renderTasks();
        } catch (error) {
            Toast.error('Failed to load tasks: ' + error.message);
        }
    };

    /**
     * Load task statistics
     */
    const loadStats = async () => {
        try {
            const response = await ApiClient.tasks.stats();
            updateStats(response.data);
        } catch (error) {
            console.error('Failed to load task stats:', error);
        }
    };

    /**
     * Update task statistics display
     */
    const updateStats = (stats) => {
        document.getElementById('task-stat-queued').textContent = stats.queued || 0;
        document.getElementById('task-stat-running').textContent = stats.running || 0;
        document.getElementById('task-stat-completed').textContent = stats.completed || 0;
        document.getElementById('task-stat-failed').textContent = stats.failed || 0;
    };

    /**
     * Render tasks table
     */
    const renderTasks = () => {
        const tbody = document.getElementById('tasks-table-body');
        
        if (!tbody) return;

        if (tasks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-4 py-8 text-center text-gray-500">
                        No tasks found
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = tasks.map(task => createTaskRow(task)).join('');

        // Add event listeners to task rows
        tasks.forEach(task => {
            const row = document.querySelector(`[data-task-id="${task.task_id}"]`);
            if (row) {
                attachRowEvents(row, task);
            }
        });
    };

    /**
     * Create task table row HTML
     */
    const createTaskRow = (task) => {
        const statusClass = getStatusClass(task.status);
        const priorityClass = getPriorityClass(task.priority);
        const progress = task.progress || 0;
        
        return `
            <tr class="hover:bg-[#21262d]" data-task-id="${task.task_id}">
                <td class="px-4 py-3">
                    <div class="text-sm text-white">${task.task_id.substring(0, 8)}...</div>
                    <div class="text-xs text-gray-500">${task.name || 'Unnamed'}</div>
                </td>
                <td class="px-4 py-3">
                    <span class="badge ${priorityClass}">${task.priority || 'normal'}</span>
                </td>
                <td class="px-4 py-3 text-sm text-gray-300">${task.device_ids?.join(', ') || '-'}</td>
                <td class="px-4 py-3">
                    <span class="badge ${statusClass}">${task.status}</span>
                </td>
                <td class="px-4 py-3">
                    <div class="flex items-center">
                        <div class="w-24 bg-[#21262d] rounded-full h-1.5 mr-2">
                            <div class="bg-blue-500 h-1.5 rounded-full progress-bar" style="width: ${progress}%"></div>
                        </div>
                        <span class="text-xs text-gray-400">${progress}%</span>
                    </div>
                </td>
                <td class="px-4 py-3 text-sm text-gray-400">
                    ${task.started_at ? new Date(task.started_at).toLocaleString() : '-'}
                </td>
                <td class="px-4 py-3">
                    <div class="flex space-x-1">
                        ${task.status === 'running' ? `
                            <button class="task-pause text-yellow-400 hover:text-yellow-300" title="Pause">
                                <i class="fas fa-pause"></i>
                            </button>
                        ` : ''}
                        ${task.status === 'paused' ? `
                            <button class="task-resume text-green-400 hover:text-green-300" title="Resume">
                                <i class="fas fa-play"></i>
                            </button>
                        ` : ''}
                        ${task.status === 'failed' ? `
                            <button class="task-retry text-blue-400 hover:text-blue-300" title="Retry">
                                <i class="fas fa-redo"></i>
                            </button>
                        ` : ''}
                        ${['queued', 'running', 'paused'].includes(task.status) ? `
                            <button class="task-cancel text-red-400 hover:text-red-300" title="Cancel">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    };

    /**
     * Get CSS class for task status
     */
    const getStatusClass = (status) => {
        const classes = {
            'queued': 'badge-info',
            'running': 'badge-success',
            'completed': 'badge-success',
            'failed': 'badge-danger',
            'cancelled': 'badge-warning',
            'paused': 'badge-warning'
        };
        return classes[status] || 'badge-info';
    };

    /**
     * Get CSS class for task priority
     */
    const getPriorityClass = (priority) => {
        const classes = {
            'high': 'badge-danger',
            'medium': 'badge-warning',
            'low': 'badge-info',
            'critical': 'badge-danger'
        };
        return classes[priority] || 'badge-info';
    };

    /**
     * Attach event listeners to task row buttons
     */
    const attachRowEvents = (row, task) => {
        const pauseBtn = row.querySelector('.task-pause');
        const resumeBtn = row.querySelector('.task-resume');
        const retryBtn = row.querySelector('.task-retry');
        const cancelBtn = row.querySelector('.task-cancel');

        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => pauseTask(task.task_id));
        }

        if (resumeBtn) {
            resumeBtn.addEventListener('click', () => resumeTask(task.task_id));
        }

        if (retryBtn) {
            retryBtn.addEventListener('click', () => retryTask(task.task_id));
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => cancelTask(task.task_id));
        }
    };

    /**
     * Pause a task
     */
    const pauseTask = async (taskId) => {
        try {
            await ApiClient.tasks.pause(taskId);
            Toast.success('Task paused');
            loadTasks();
        } catch (error) {
            Toast.error('Failed to pause task: ' + error.message);
        }
    };

    /**
     * Resume a task
     */
    const resumeTask = async (taskId) => {
        try {
            await ApiClient.tasks.resume(taskId);
            Toast.success('Task resumed');
            loadTasks();
        } catch (error) {
            Toast.error('Failed to resume task: ' + error.message);
        }
    };

    /**
     * Retry a failed task
     */
    const retryTask = async (taskId) => {
        try {
            await ApiClient.tasks.retry(taskId);
            Toast.success('Task retry initiated');
            loadTasks();
        } catch (error) {
            Toast.error('Failed to retry task: ' + error.message);
        }
    };

    /**
     * Cancel a task
     */
    const cancelTask = async (taskId) => {
        if (!confirm('Are you sure you want to cancel this task?')) {
            return;
        }

        try {
            await ApiClient.tasks.cancel(taskId);
            Toast.success('Task cancelled');
            loadTasks();
        } catch (error) {
            Toast.error('Failed to cancel task: ' + error.message);
        }
    };

    /**
     * Start auto refresh
     */
    const startAutoRefresh = () => {
        if (refreshInterval) {
            clearInterval(refreshInterval);
        }
        refreshInterval = setInterval(() => {
            loadTasks();
            loadStats();
        }, 5000);
    };

    /**
     * Stop auto refresh
     */
    const stopAutoRefresh = () => {
        if (refreshInterval) {
            clearInterval(refreshInterval);
            refreshInterval = null;
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        // Listen for real-time task updates
        SocketClient.on('task:progress', (data) => {
            updateTaskProgress(data.task_id, data.progress);
        });

        SocketClient.on('task:started', () => {
            loadTasks();
            loadStats();
        });

        SocketClient.on('task:completed', () => {
            loadTasks();
            loadStats();
        });

        SocketClient.on('task:failed', () => {
            loadTasks();
            loadStats();
        });
    };

    /**
     * Update task progress in UI
     */
    const updateTaskProgress = (taskId, progress) => {
        const row = document.querySelector(`[data-task-id="${taskId}"]`);
        if (row) {
            const progressBar = row.querySelector('.progress-bar');
            const progressText = row.querySelector('td:nth-child(5) .text-xs');
            if (progressBar) {
                progressBar.style.width = `${progress}%`;
            }
            if (progressText) {
                progressText.textContent = `${progress}%`;
            }
        }
    };

    // Public API
    return {
        init,
        destroy,
        refresh: loadTasks
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'tasks') {
        TasksModule.init();
    } else {
        TasksModule.destroy();
    }
});
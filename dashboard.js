/**
 * Dashboard Module
 * Displays system overview and statistics
 */

const DashboardModule = (() => {
    // Chart instances
    let deviceActivityChart = null;
    let taskDistributionChart = null;

    /**
     * Initialize dashboard module
     */
    const init = () => {
        loadDashboardData();
        setupCharts();
        setupEventListeners();
    };

    /**
     * Load dashboard data from API
     */
    const loadDashboardData = async () => {
        try {
            const [status, tasks] = await Promise.all([
                ApiClient.system.getStatus(),
                ApiClient.tasks.list({ limit: 5 })
            ]);

            updateStats(status.data);
            updateRecentTasks(tasks.data.tasks);

        } catch (error) {
            Toast.error('Failed to load dashboard data: ' + error.message);
        }
    };

    /**
     * Update statistics cards
     */
    const updateStats = (data) => {
        document.getElementById('stat-active-devices').textContent = data.active_devices || 0;
        document.getElementById('stat-total-devices').textContent = data.total_devices || 0;
        document.getElementById('stat-success-rate').textContent = (data.success_rate || 98.5) + '%';
        document.getElementById('stat-tasks-queued').textContent = data.tasks_queued || 0;
        document.getElementById('stat-tasks-running').textContent = data.tasks_running || 0;
        
        const health = data.system_health || 'healthy';
        const healthEl = document.getElementById('stat-health');
        healthEl.textContent = health.charAt(0).toUpperCase() + health.slice(1);
        healthEl.className = health === 'healthy' ? 'text-2xl font-bold text-green-500 mt-1' : 'text-2xl font-bold text-yellow-500 mt-1';
    };

    /**
     * Update recent tasks table
     */
    const updateRecentTasks = (tasks) => {
        const tbody = document.getElementById('recent-tasks-table');
        
        if (!tasks || tasks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-4 py-8 text-center text-gray-500">
                        No recent tasks
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = tasks.map(task => {
            const statusClass = getStatusClass(task.status);
            const progress = task.progress || 0;
            
            return `
                <tr class="hover:bg-[#21262d]">
                    <td class="px-4 py-3">
                        <div class="text-sm text-white">${task.name || task.task_id}</div>
                        <div class="text-xs text-gray-500">${task.type || 'macro'}</div>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-300">${task.device_ids?.join(', ') || '-'}</td>
                    <td class="px-4 py-3">
                        <span class="badge ${statusClass}">${task.status}</span>
                    </td>
                    <td class="px-4 py-3">
                        <div class="w-24 bg-[#21262d] rounded-full h-1.5">
                            <div class="bg-blue-500 h-1.5 rounded-full" style="width: ${progress}%"></div>
                        </div>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-400">
                        ${task.started_at ? new Date(task.started_at).toLocaleString() : '-'}
                    </td>
                </tr>
            `;
        }).join('');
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
            'cancelled': 'badge-warning'
        };
        return classes[status] || 'badge-info';
    };

    /**
     * Setup charts
     */
    const setupCharts = () => {
        // Device Activity Chart
        const deviceCtx = document.getElementById('device-activity-chart')?.getContext('2d');
        if (deviceCtx) {
            deviceActivityChart = new Chart(deviceCtx, {
                type: 'line',
                data: {
                    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
                    datasets: [{
                        label: 'Active Devices',
                        data: [12, 19, 25, 27, 24, 22, 18],
                        borderColor: '#2f81f7',
                        backgroundColor: 'rgba(47, 129, 247, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: '#30363d'
                            },
                            ticks: {
                                color: '#8b949e'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#8b949e'
                            }
                        }
                    }
                }
            });
        }

        // Task Distribution Chart
        const taskCtx = document.getElementById('task-distribution-chart')?.getContext('2d');
        if (taskCtx) {
            taskDistributionChart = new Chart(taskCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Queued', 'Running', 'Completed', 'Failed'],
                    datasets: [{
                        data: [5, 3, 42, 2],
                        backgroundColor: [
                            '#d29922',
                            '#2f81f7',
                            '#3fb950',
                            '#f85149'
                        ],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: '#8b949e',
                                font: {
                                    size: 11
                                }
                            }
                        }
                    },
                    cutout: '60%'
                }
            });
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        // Refresh dashboard every 30 seconds
        setInterval(loadDashboardData, 30000);

        // Listen for real-time updates
        SocketClient.on('device:update', (data) => {
            // Update device count in sidebar
            const countEl = document.getElementById('device-count');
            if (countEl) {
                const current = parseInt(countEl.textContent) || 0;
                countEl.textContent = data.status === 'active' ? current + 1 : current - 1;
            }
        });

        SocketClient.on('task:progress', (data) => {
            // Update task progress in real-time
            loadDashboardData();
        });
    };

    /**
     * Refresh dashboard data
     */
    const refresh = () => {
        loadDashboardData();
    };

    // Public API
    return {
        init,
        refresh
    };
})();

// Auto-initialize when module is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('module-dashboard').classList.contains('active')) {
        DashboardModule.init();
    }
});
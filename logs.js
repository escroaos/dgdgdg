/**
 * Logs Module
 * System log viewer and management
 */

const LogsModule = (() => {
    // Store logs
    let logs = [];
    let autoScroll = true;
    let refreshInterval = null;

    /**
     * Initialize logs module
     */
    const init = () => {
        loadLogs();
        loadDevices();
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
     * Load logs from API
     */
    const loadLogs = async () => {
        try {
            const filters = getFilters();
            const response = await ApiClient.logs.list(filters);
            logs = response.data.logs || [];
            renderLogs();
        } catch (error) {
            Toast.error('Failed to load logs: ' + error.message);
        }
    };

    /**
     * Load devices for filter dropdown
     */
    const loadDevices = async () => {
        try {
            const response = await ApiClient.devices.list();
            const devices = response.data.devices || [];
            
            const select = document.getElementById('log-device-filter');
            if (select) {
                select.innerHTML = '<option value="">All Devices</option>' +
                    devices.map(d => `<option value="${d.device_id}">${d.name}</option>`).join('');
            }
        } catch (error) {
            console.error('Failed to load devices:', error);
        }
    };

    /**
     * Get current filter values
     */
    const getFilters = () => {
        const level = document.getElementById('log-level-filter')?.value;
        const deviceId = document.getElementById('log-device-filter')?.value;
        const search = document.getElementById('log-search')?.value;
        
        const filters = { limit: 100 };
        if (level) filters.level = level;
        if (deviceId) filters.device_id = deviceId;
        if (search) filters.search = search;
        
        return filters;
    };

    /**
     * Render logs in container
     */
    const renderLogs = () => {
        const container = document.getElementById('log-container');
        
        if (!container) return;

        if (logs.length === 0) {
            container.innerHTML = '<div class="text-center text-gray-500 py-4">No logs found</div>';
            return;
        }

        container.innerHTML = logs.map(log => createLogEntry(log)).join('');

        // Auto-scroll to bottom if enabled
        if (autoScroll) {
            container.scrollTop = container.scrollHeight;
        }
    };

    /**
     * Create log entry HTML
     */
    const createLogEntry = (log) => {
        const levelClass = `log-${log.level.toLowerCase()}`;
        const timestamp = new Date(log.timestamp).toLocaleTimeString();
        
        return `
            <div class="log-entry ${levelClass}">
                <span class="text-gray-500">[${timestamp}]</span>
                <span class="font-bold mx-2">${log.level}</span>
                <span>${log.message}</span>
                ${log.device_id ? `<span class="text-gray-500 ml-2">[${log.device_id}]</span>` : ''}
            </div>
        `;
    };

    /**
     * Clear all logs
     */
    const clearLogs = async () => {
        if (!confirm('Are you sure you want to clear all logs?')) {
            return;
        }

        try {
            await ApiClient.logs.clear();
            Toast.success('Logs cleared');
            logs = [];
            renderLogs();
        } catch (error) {
            Toast.error('Failed to clear logs: ' + error.message);
        }
    };

    /**
     * Export logs
     */
    const exportLogs = async () => {
        try {
            const filters = getFilters();
            const response = await ApiClient.logs.export('json', filters);
            
            // Create download link
            const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `logs_export_${new Date().toISOString()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            Toast.success('Logs exported');
        } catch (error) {
            Toast.error('Failed to export logs: ' + error.message);
        }
    };

    /**
     * Toggle auto-scroll
     */
    const toggleAutoScroll = () => {
        autoScroll = !autoScroll;
        const btn = document.getElementById('toggle-scroll-btn');
        if (btn) {
            btn.innerHTML = autoScroll ? 
                '<i class="fas fa-lock-open mr-1"></i>Auto-scroll On' : 
                '<i class="fas fa-lock mr-1"></i>Auto-scroll Off';
        }
    };

    /**
     * Start auto refresh
     */
    const startAutoRefresh = () => {
        if (refreshInterval) {
            clearInterval(refreshInterval);
        }
        refreshInterval = setInterval(loadLogs, 5000);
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
        const clearBtn = document.getElementById('clear-logs-btn');
        const exportBtn = document.getElementById('export-logs-btn');
        const applyBtn = document.getElementById('apply-log-filters');
        const searchInput = document.getElementById('log-search');

        if (clearBtn) {
            clearBtn.addEventListener('click', clearLogs);
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', exportLogs);
        }

        if (applyBtn) {
            applyBtn.addEventListener('click', loadLogs);
        }

        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    loadLogs();
                }
            });
        }

        // Listen for real-time log entries
        SocketClient.on('log:entry', (data) => {
            // Add new log to beginning of array
            logs.unshift(data);
            
            // Keep only last 1000 logs
            if (logs.length > 1000) {
                logs = logs.slice(0, 1000);
            }
            
            // Update display
            const container = document.getElementById('log-container');
            if (container) {
                const newLog = createLogEntry(data);
                container.innerHTML = newLog + container.innerHTML;
                
                if (autoScroll) {
                    container.scrollTop = container.scrollHeight;
                }
            }
        });

        SocketClient.on('log:error', (data) => {
            // Highlight errors
            Toast.error(data.message);
        });

        SocketClient.on('log:warn', (data) => {
            Toast.warning(data.message);
        });
    };

    // Public API
    return {
        init,
        destroy,
        refresh: loadLogs,
        toggleAutoScroll
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'logs') {
        LogsModule.init();
    } else {
        LogsModule.destroy();
    }
});
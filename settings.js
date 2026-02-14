/**
 * Settings Module
 * System configuration and preferences
 */

const SettingsModule = (() => {
    /**
     * Initialize settings module
     */
    const init = () => {
        loadSettings();
        loadSystemInfo();
        setupEventListeners();
    };

    /**
     * Load saved settings from localStorage
     */
    const loadSettings = () => {
        const backendUrl = localStorage.getItem('api_base_url') || 'http://localhost:8000';
        const wsUrl = localStorage.getItem('ws_url') || 'http://localhost:8000';
        const token = localStorage.getItem('auth_token');
        const autoConnect = localStorage.getItem('auto_connect') !== 'false';

        document.getElementById('setting-backend-url').value = backendUrl;
        document.getElementById('setting-ws-url').value = wsUrl;
        document.getElementById('setting-auth-token').value = token || '';
        document.getElementById('setting-auto-connect').checked = autoConnect;

        // Load worker settings
        const workerConcurrency = localStorage.getItem('worker_concurrency') || '4';
        const taskTimeout = localStorage.getItem('task_timeout') || '300';
        const logLevel = localStorage.getItem('log_level') || 'INFO';

        document.getElementById('setting-worker-concurrency').value = workerConcurrency;
        document.getElementById('setting-task-timeout').value = taskTimeout;
        document.getElementById('setting-log-level').value = logLevel;
    };

    /**
     * Load system information
     */
    const loadSystemInfo = async () => {
        try {
            const response = await ApiClient.system.getStatus();
            const status = response.data;
            
            document.getElementById('setting-environment').textContent = status.environment || 'production';
            
            const apiStatus = document.getElementById('api-status');
            if (apiStatus) {
                apiStatus.textContent = 'Connected';
                apiStatus.className = 'text-green-500';
            }
        } catch (error) {
            const apiStatus = document.getElementById('api-status');
            if (apiStatus) {
                apiStatus.textContent = 'Disconnected';
                apiStatus.className = 'text-red-500';
            }
        }
    };

    /**
     * Save settings
     */
    const saveSettings = () => {
        const backendUrl = document.getElementById('setting-backend-url').value;
        const wsUrl = document.getElementById('setting-ws-url').value;
        const token = document.getElementById('setting-auth-token').value;
        const autoConnect = document.getElementById('setting-auto-connect').checked;
        
        // Worker settings
        const workerConcurrency = document.getElementById('setting-worker-concurrency').value;
        const taskTimeout = document.getElementById('setting-task-timeout').value;
        const logLevel = document.getElementById('setting-log-level').value;

        // Save to localStorage
        localStorage.setItem('api_base_url', backendUrl);
        localStorage.setItem('ws_url', wsUrl);
        localStorage.setItem('auto_connect', autoConnect);
        localStorage.setItem('worker_concurrency', workerConcurrency);
        localStorage.setItem('task_timeout', taskTimeout);
        localStorage.setItem('log_level', logLevel);

        // Update API client
        ApiClient.setBaseURL(backendUrl);
        
        if (token) {
            ApiClient.setToken(token);
        }

        Toast.success('Settings saved');

        // Reconnect WebSocket if auto-connect is enabled
        if (autoConnect) {
            SocketClient.disconnect();
            SocketClient.connect(token);
        }
    };

    /**
     * Test connection
     */
    const testConnection = async () => {
        const backendUrl = document.getElementById('setting-backend-url').value;
        const originalUrl = ApiClient.getBaseURL();
        
        // Temporarily set new URL for testing
        ApiClient.setBaseURL(backendUrl);
        
        try {
            Toast.info('Testing connection...');
            await ApiClient.system.health();
            Toast.success('Connection successful');
        } catch (error) {
            Toast.error('Connection failed: ' + error.message);
        } finally {
            // Restore original URL
            ApiClient.setBaseURL(originalUrl);
        }
    };

    /**
     * Clear all data
     */
    const clearAllData = async () => {
        if (!confirm('Are you sure you want to clear all local data? This will reset all settings and require re-login.')) {
            return;
        }

        // Clear localStorage
        localStorage.clear();
        
        // Clear tokens
        ApiClient.clearToken();
        
        // Disconnect WebSocket
        SocketClient.disconnect();
        
        Toast.success('All data cleared');
        
        // Reload settings
        loadSettings();
        
        // Redirect to login after delay
        setTimeout(() => {
            window.location.reload();
        }, 2000);
    };

    /**
     * Export configuration
     */
    const exportConfig = () => {
        const config = {
            api_base_url: localStorage.getItem('api_base_url'),
            ws_url: localStorage.getItem('ws_url'),
            auto_connect: localStorage.getItem('auto_connect'),
            worker_concurrency: localStorage.getItem('worker_concurrency'),
            task_timeout: localStorage.getItem('task_timeout'),
            log_level: localStorage.getItem('log_level'),
            exported_at: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ldplayer_config_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        Toast.success('Configuration exported');
    };

    /**
     * Import configuration
     */
    const importConfig = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            
            reader.onload = (event) => {
                try {
                    const config = JSON.parse(event.target.result);
                    
                    // Apply configuration
                    if (config.api_base_url) {
                        localStorage.setItem('api_base_url', config.api_base_url);
                    }
                    if (config.ws_url) {
                        localStorage.setItem('ws_url', config.ws_url);
                    }
                    if (config.auto_connect !== undefined) {
                        localStorage.setItem('auto_connect', config.auto_connect);
                    }
                    if (config.worker_concurrency) {
                        localStorage.setItem('worker_concurrency', config.worker_concurrency);
                    }
                    if (config.task_timeout) {
                        localStorage.setItem('task_timeout', config.task_timeout);
                    }
                    if (config.log_level) {
                        localStorage.setItem('log_level', config.log_level);
                    }
                    
                    // Reload settings
                    loadSettings();
                    
                    Toast.success('Configuration imported');
                } catch (error) {
                    Toast.error('Invalid configuration file');
                }
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const saveBtn = document.getElementById('save-settings-btn');
        const testBtn = document.createElement('button');
        
        // Add test connection button
        const connectionSection = document.querySelector('#module-settings .lg\\:col-span-2');
        if (connectionSection) {
            const testButton = document.createElement('button');
            testButton.id = 'test-connection-btn';
            testButton.className = 'mt-2 w-full bg-[#21262d] hover:bg-[#30363d] text-white py-2 rounded-lg text-sm';
            testButton.innerHTML = '<i class="fas fa-plug mr-2"></i>Test Connection';
            testButton.addEventListener('click', testConnection);
            
            const saveButton = document.getElementById('save-settings-btn');
            saveButton.parentNode.insertBefore(testButton, saveButton.nextSibling);
        }

        if (saveBtn) {
            saveBtn.addEventListener('click', saveSettings);
        }

        // Add export/import buttons
        const settingsContainer = document.querySelector('#module-settings .grid');
        if (settingsContainer) {
            const actionDiv = document.createElement('div');
            actionDiv.className = 'lg:col-span-3 mt-4';
            actionDiv.innerHTML = `
                <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
                    <h3 class="text-sm font-medium text-white mb-4">Data Management</h3>
                    <div class="flex space-x-2">
                        <button id="export-config-btn" class="flex-1 px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-white rounded-lg text-sm">
                            <i class="fas fa-download mr-2"></i>Export Configuration
                        </button>
                        <button id="import-config-btn" class="flex-1 px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-white rounded-lg text-sm">
                            <i class="fas fa-upload mr-2"></i>Import Configuration
                        </button>
                        <button id="clear-data-btn" class="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm">
                            <i class="fas fa-trash mr-2"></i>Clear All Data
                        </button>
                    </div>
                </div>
            `;
            settingsContainer.appendChild(actionDiv);

            document.getElementById('export-config-btn')?.addEventListener('click', exportConfig);
            document.getElementById('import-config-btn')?.addEventListener('click', importConfig);
            document.getElementById('clear-data-btn')?.addEventListener('click', clearAllData);
        }
    };

    // Public API
    return {
        init,
        saveSettings,
        testConnection,
        exportConfig,
        importConfig,
        clearAllData
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'settings') {
        SettingsModule.init();
    }
});
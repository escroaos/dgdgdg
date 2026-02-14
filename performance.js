/**
 * Performance Module
 * System and device performance monitoring
 */

const PerformanceModule = (() => {
    // Chart instances
    let cpuChart = null;
    let memoryChart = null;
    
    // Current time range
    let currentRange = '1h';
    
    // Auto-refresh interval
    let refreshInterval = null;

    /**
     * Initialize performance module
     */
    const init = () => {
        loadData();
        setupCharts();
        setupEventListeners();
        startAutoRefresh();
    };

    /**
     * Clean up when leaving module
     */
    const destroy = () => {
        stopAutoRefresh();
        if (cpuChart) {
            cpuChart.destroy();
            cpuChart = null;
        }
        if (memoryChart) {
            memoryChart.destroy();
            memoryChart = null;
        }
    };

    /**
     * Load all performance data
     */
    const loadData = async () => {
        try {
            await Promise.all([
                loadSystemMetrics(),
                loadDeviceMetrics(),
                loadHistoryData()
            ]);
        } catch (error) {
            Toast.error('Failed to load performance data: ' + error.message);
        }
    };

    /**
     * Load system metrics
     */
    const loadSystemMetrics = async () => {
        try {
            const response = await ApiClient.performance.system();
            updateSystemMetrics(response.data);
        } catch (error) {
            console.error('Failed to load system metrics:', error);
        }
    };

    /**
     * Load device metrics table
     */
    const loadDeviceMetrics = async () => {
        try {
            const response = await ApiClient.performance.instances();
            const devices = response.data || [];
            renderDeviceTable(devices);
        } catch (error) {
            console.error('Failed to load device metrics:', error);
        }
    };

    /**
     * Load historical data for charts
     */
    const loadHistoryData = async () => {
        try {
            // For demo purposes, we'll use mock data
            // In production, you would load data for a specific device or aggregate
            const mockData = generateMockHistoryData();
            updateCharts(mockData);
        } catch (error) {
            console.error('Failed to load history data:', error);
        }
    };

    /**
     * Generate mock history data for demonstration
     */
    const generateMockHistoryData = () => {
        const points = currentRange === '1h' ? 60 : 
                      currentRange === '24h' ? 24 : 
                      currentRange === '7d' ? 7 : 30;
        
        const labels = [];
        const cpuData = [];
        const memoryData = [];
        
        const now = new Date();
        
        for (let i = points - 1; i >= 0; i--) {
            let label;
            if (currentRange === '1h') {
                const date = new Date(now - i * 60000);
                label = date.getHours() + ':' + date.getMinutes().toString().padStart(2, '0');
            } else if (currentRange === '24h') {
                label = (now.getHours() - i) + ':00';
            } else {
                const date = new Date(now - i * 86400000);
                label = date.getMonth() + '/' + date.getDate();
            }
            
            labels.push(label);
            cpuData.push(30 + Math.random() * 40);
            memoryData.push(40 + Math.random() * 30);
        }
        
        return { labels, cpuData, memoryData };
    };

    /**
     * Update system metrics display
     */
    const updateSystemMetrics = (metrics) => {
        // CPU
        document.getElementById('stat-cpu')?.textContent = metrics.cpu?.percent?.toFixed(1) + '%';
        
        // Memory
        const memoryGB = (metrics.memory?.used / (1024 * 1024 * 1024)).toFixed(1);
        const memoryTotalGB = (metrics.memory?.total / (1024 * 1024 * 1024)).toFixed(1);
        document.getElementById('stat-memory')?.textContent = `${memoryGB} GB / ${memoryTotalGB} GB`;
        
        // Disk
        const diskGB = (metrics.disk?.used / (1024 * 1024 * 1024)).toFixed(1);
        const diskTotalGB = (metrics.disk?.total / (1024 * 1024 * 1024)).toFixed(1);
        document.getElementById('stat-disk')?.textContent = `${diskGB} GB / ${diskTotalGB} GB`;
        
        // Network
        const networkRx = (metrics.network?.bytes_recv / (1024 * 1024)).toFixed(2);
        const networkTx = (metrics.network?.bytes_sent / (1024 * 1024)).toFixed(2);
        document.getElementById('stat-network')?.textContent = `${networkRx} MB / ${networkTx} MB`;
    };

    /**
     * Render device metrics table
     */
    const renderDeviceTable = (devices) => {
        const tbody = document.getElementById('performance-table-body');
        
        if (!tbody) return;

        if (devices.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-4 py-8 text-center text-gray-500">
                        No devices found
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = devices.map(device => createDeviceRow(device)).join('');
    };

    /**
     * Create device table row HTML
     */
    const createDeviceRow = (device) => {
        const cpuUsage = device.performance?.cpu_usage || 0;
        const memoryUsage = device.performance?.memory_usage || 0;
        const fps = device.performance?.fps || 0;
        const temperature = device.performance?.temperature || 0;
        
        const cpuClass = cpuUsage > 80 ? 'text-red-500' : cpuUsage > 60 ? 'text-yellow-500' : 'text-green-500';
        const memoryClass = memoryUsage > 80 ? 'text-red-500' : memoryUsage > 60 ? 'text-yellow-500' : 'text-green-500';
        
        return `
            <tr class="hover:bg-[#21262d]">
                <td class="px-4 py-3">
                    <div class="text-sm text-white">${device.name}</div>
                    <div class="text-xs text-gray-500">${device.device_id}</div>
                </td>
                <td class="px-4 py-3">
                    <span class="badge ${device.status === 'active' ? 'badge-success' : 'badge-warning'}">
                        ${device.status}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <div class="flex items-center">
                        <span class="text-sm ${cpuClass} font-medium mr-2">${cpuUsage.toFixed(1)}%</span>
                        <div class="w-16 bg-[#21262d] rounded-full h-1.5">
                            <div class="bg-current h-1.5 rounded-full" style="width: ${cpuUsage}%"></div>
                        </div>
                    </div>
                </td>
                <td class="px-4 py-3">
                    <div class="flex items-center">
                        <span class="text-sm ${memoryClass} font-medium mr-2">${memoryUsage} MB</span>
                        <div class="w-16 bg-[#21262d] rounded-full h-1.5">
                            <div class="bg-purple-500 h-1.5 rounded-full" style="width: ${memoryUsage / 100}%"></div>
                        </div>
                    </div>
                </td>
                <td class="px-4 py-3 text-sm ${fps < 30 ? 'text-yellow-500' : 'text-green-500'}">
                    ${fps}
                </td>
                <td class="px-4 py-3 text-sm ${temperature > 45 ? 'text-red-500' : temperature > 35 ? 'text-yellow-500' : 'text-green-500'}">
                    ${temperature.toFixed(1)}°C
                </td>
            </tr>
        `;
    };

    /**
     * Setup charts
     */
    const setupCharts = () => {
        const cpuCtx = document.getElementById('cpu-chart')?.getContext('2d');
        const memoryCtx = document.getElementById('memory-chart')?.getContext('2d');
        
        if (cpuCtx) {
            cpuChart = new Chart(cpuCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'CPU Usage %',
                        data: [],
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
                            max: 100,
                            grid: {
                                color: '#30363d'
                            },
                            ticks: {
                                color: '#8b949e',
                                callback: value => value + '%'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#8b949e',
                                maxRotation: 45
                            }
                        }
                    }
                }
            });
        }
        
        if (memoryCtx) {
            memoryChart = new Chart(memoryCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Memory Usage MB',
                        data: [],
                        borderColor: '#a371f7',
                        backgroundColor: 'rgba(163, 113, 247, 0.1)',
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
                                color: '#8b949e',
                                callback: value => value + ' MB'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#8b949e',
                                maxRotation: 45
                            }
                        }
                    }
                }
            });
        }
    };

    /**
     * Update charts with new data
     */
    const updateCharts = (data) => {
        if (cpuChart) {
            cpuChart.data.labels = data.labels;
            cpuChart.data.datasets[0].data = data.cpuData;
            cpuChart.update();
        }
        
        if (memoryChart) {
            memoryChart.data.labels = data.labels;
            memoryChart.data.datasets[0].data = data.memoryData;
            memoryChart.update();
        }
    };

    /**
     * Change time range
     */
    const setTimeRange = (range) => {
        currentRange = range;
        
        // Update button styles
        document.querySelectorAll('.time-range-btn').forEach(btn => {
            const btnRange = btn.dataset.range;
            if (btnRange === range) {
                btn.className = 'time-range-btn px-3 py-1 text-sm bg-blue-600 text-white rounded-lg';
            } else {
                btn.className = 'time-range-btn px-3 py-1 text-sm bg-[#21262d] hover:bg-[#30363d] text-gray-300 rounded-lg';
            }
        });
        
        // Reload data with new range
        loadHistoryData();
    };

    /**
     * Start auto refresh
     */
    const startAutoRefresh = () => {
        if (refreshInterval) {
            clearInterval(refreshInterval);
        }
        refreshInterval = setInterval(() => {
            loadSystemMetrics();
            loadDeviceMetrics();
        }, 10000);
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
        // Time range buttons
        document.querySelectorAll('.time-range-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setTimeRange(btn.dataset.range);
            });
        });

        // Listen for real-time performance updates
        SocketClient.on('performance:metrics', (data) => {
            // Update device in table
            const rows = document.querySelectorAll('#performance-table-body tr');
            rows.forEach(row => {
                const deviceId = row.querySelector('td:first-child .text-xs')?.textContent;
                if (deviceId === data.device_id) {
                    // Update the row with new data
                    loadDeviceMetrics();
                }
            });
        });

        SocketClient.on('performance:alert', (data) => {
            // Show alert toast
            Toast.warning(`Performance Alert: ${data.message}`);
        });
    };

    // Public API
    return {
        init,
        destroy,
        refresh: loadData,
        setTimeRange
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'performance') {
        PerformanceModule.init();
    } else {
        PerformanceModule.destroy();
    }
});
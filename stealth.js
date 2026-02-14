/**
 * Stealth Module
 * Anti-detection and fingerprint management
 */

const StealthModule = (() => {
    // Store device stealth status
    let devices = [];
    let globalRisk = 0;

    /**
     * Initialize stealth module
     */
    const init = () => {
        loadData();
        setupEventListeners();
    };

    /**
     * Load all stealth data
     */
    const loadData = async () => {
        try {
            await Promise.all([
                loadDevices(),
                loadGlobalRisk()
            ]);
        } catch (error) {
            Toast.error('Failed to load stealth data: ' + error.message);
        }
    };

    /**
     * Load devices with stealth status
     */
    const loadDevices = async () => {
        try {
            const response = await ApiClient.devices.list();
            devices = response.data.devices || [];
            
            // Get stealth status for each device
            const statusPromises = devices.map(d => 
                ApiClient.stealth.status(d.device_id).catch(() => null)
            );
            
            const statuses = await Promise.all(statusPromises);
            
            devices = devices.map((device, index) => ({
                ...device,
                stealth: statuses[index]?.data || {}
            }));
            
            renderTable();
        } catch (error) {
            console.error('Failed to load devices:', error);
        }
    };

    /**
     * Load global risk score
     */
    const loadGlobalRisk = async () => {
        try {
            const response = await ApiClient.stealth.riskScore();
            globalRisk = response.data?.score || 0;
            updateRiskMeter();
        } catch (error) {
            console.error('Failed to load global risk:', error);
        }
    };

    /**
     * Render stealth status table
     */
    const renderTable = () => {
        const tbody = document.getElementById('stealth-table-body');
        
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

        tbody.innerHTML = devices.map(device => createTableRow(device)).join('');

        // Add event listeners
        devices.forEach(device => {
            const row = document.querySelector(`[data-device-id="${device.device_id}"]`);
            if (row) {
                attachRowEvents(row, device);
            }
        });
    };

    /**
     * Create table row HTML
     */
    const createTableRow = (device) => {
        const stealth = device.stealth || {};
        const riskClass = getRiskClass(stealth.current_risk || 0);
        
        return `
            <tr class="hover:bg-[#21262d]" data-device-id="${device.device_id}">
                <td class="px-4 py-3">
                    <div class="text-sm text-white">${device.name}</div>
                    <div class="text-xs text-gray-500">${device.device_id}</div>
                </td>
                <td class="px-4 py-3">
                    <div class="flex items-center">
                        <span class="text-sm ${riskClass} font-medium">
                            ${((stealth.current_risk || 0) * 100).toFixed(0)}%
                        </span>
                    </div>
                </td>
                <td class="px-4 py-3">
                    <span class="text-sm ${stealth.fingerprint_spoofed ? 'text-green-500' : 'text-red-500'}">
                        <i class="fas ${stealth.fingerprint_spoofed ? 'fa-check-circle' : 'fa-times-circle'} mr-1"></i>
                        ${stealth.fingerprint_spoofed ? 'Spoofed' : 'Not spoofed'}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <span class="text-sm ${stealth.gps_spoofed ? 'text-green-500' : 'text-yellow-500'}">
                        <i class="fas ${stealth.gps_spoofed ? 'fa-check-circle' : 'fa-exclamation-circle'} mr-1"></i>
                        ${stealth.gps_spoofed ? 'Spoofed' : 'Default'}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <span class="text-sm ${stealth.proxy_active ? 'text-green-500' : 'text-gray-500'}">
                        ${stealth.proxy_active ? stealth.current_proxy || 'Active' : 'Disabled'}
                    </span>
                </td>
                <td class="px-4 py-3">
                    <div class="flex space-x-2">
                        <button class="stealth-spoof px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded" title="Spoof device">
                            <i class="fas fa-mask"></i>
                        </button>
                        <button class="stealth-rotate px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded" title="Rotate proxy">
                            <i class="fas fa-sync-alt"></i>
                        </button>
                        <button class="stealth-details px-2 py-1 bg-[#21262d] hover:bg-[#30363d] text-gray-300 text-xs rounded" title="View details">
                            <i class="fas fa-info-circle"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    };

    /**
     * Get CSS class for risk level
     */
    const getRiskClass = (risk) => {
        if (risk < 0.3) return 'text-green-500';
        if (risk < 0.7) return 'text-yellow-500';
        return 'text-red-500';
    };

    /**
     * Attach event listeners to table row buttons
     */
    const attachRowEvents = (row, device) => {
        const spoofBtn = row.querySelector('.stealth-spoof');
        const rotateBtn = row.querySelector('.stealth-rotate');
        const detailsBtn = row.querySelector('.stealth-details');

        if (spoofBtn) {
            spoofBtn.addEventListener('click', () => spoofDevice(device.device_id));
        }

        if (rotateBtn) {
            rotateBtn.addEventListener('click', () => rotateProxy(device.device_id));
        }

        if (detailsBtn) {
            detailsBtn.addEventListener('click', () => showDeviceDetails(device));
        }
    };

    /**
     * Update global risk meter
     */
    const updateRiskMeter = () => {
        const valueEl = document.getElementById('global-risk-value');
        const barEl = document.getElementById('global-risk-bar');
        
        if (valueEl && barEl) {
            const percent = (globalRisk * 100).toFixed(0);
            valueEl.textContent = percent + '%';
            valueEl.className = getRiskClass(globalRisk) + ' text-lg font-bold';
            barEl.style.width = percent + '%';
            barEl.className = getRiskClass(globalRisk) + ' h-2 rounded-full';
        }
    };

    /**
     * Spoof a single device
     */
    const spoofDevice = async (deviceId) => {
        try {
            Toast.info(`Spoofing device ${deviceId}...`);
            await ApiClient.stealth.randomize(deviceId);
            Toast.success('Device spoofed successfully');
            loadDevices();
        } catch (error) {
            Toast.error('Failed to spoof device: ' + error.message);
        }
    };

    /**
     * Rotate proxy for a device
     */
    const rotateProxy = async (deviceId) => {
        try {
            Toast.info(`Rotating proxy for device ${deviceId}...`);
            await ApiClient.stealth.rotateProxy(deviceId);
            Toast.success('Proxy rotated');
            loadDevices();
        } catch (error) {
            Toast.error('Failed to rotate proxy: ' + error.message);
        }
    };

    /**
     * Spoof all devices
     */
    const spoofAll = async () => {
        try {
            Toast.info('Spoofing all devices...');
            await ApiClient.stealth.spoofAll();
            Toast.success('All devices spoofed');
            loadDevices();
        } catch (error) {
            Toast.error('Failed to spoof devices: ' + error.message);
        }
    };

    /**
     * Show device stealth details
     */
    const showDeviceDetails = (device) => {
        const stealth = device.stealth || {};
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content max-w-lg">
                <div class="p-4 border-b border-[#30363d] flex justify-between items-center">
                    <h3 class="text-white font-medium">Stealth Details - ${device.name}</h3>
                    <button class="close-modal text-gray-400 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="p-4">
                    <div class="space-y-4">
                        <div>
                            <h4 class="text-sm font-medium text-white mb-2">Risk Assessment</h4>
                            <div class="bg-[#21262d] p-3 rounded">
                                <div class="flex justify-between mb-2">
                                    <span class="text-gray-400">Current Risk</span>
                                    <span class="${getRiskClass(stealth.current_risk || 0)} font-medium">
                                        ${((stealth.current_risk || 0) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div class="w-full bg-[#0d1117] rounded-full h-2">
                                    <div class="${getRiskClass(stealth.current_risk || 0)} h-2 rounded-full" 
                                         style="width: ${(stealth.current_risk || 0) * 100}%"></div>
                                </div>
                            </div>
                        </div>
                        
                        <div>
                            <h4 class="text-sm font-medium text-white mb-2">Fingerprint</h4>
                            <div class="bg-[#21262d] p-3 rounded space-y-2">
                                <div class="flex justify-between">
                                    <span class="text-gray-400">Model</span>
                                    <span class="text-white">${device.model || 'Unknown'}</span>
                                </div>
                                <div class="flex justify-between">
                                    <span class="text-gray-400">Android</span>
                                    <span class="text-white">${device.android_version || 'Unknown'}</span>
                                </div>
                                <div class="flex justify-between">
                                    <span class="text-gray-400">Spoofed</span>
                                    <span class="${stealth.fingerprint_spoofed ? 'text-green-500' : 'text-red-500'}">
                                        ${stealth.fingerprint_spoofed ? 'Yes' : 'No'}
                                    </span>
                                </div>
                            </div>
                        </div>
                        
                        <div>
                            <h4 class="text-sm font-medium text-white mb-2">Location</h4>
                            <div class="bg-[#21262d] p-3 rounded">
                                <div class="flex justify-between">
                                    <span class="text-gray-400">GPS Spoofed</span>
                                    <span class="${stealth.gps_spoofed ? 'text-green-500' : 'text-yellow-500'}">
                                        ${stealth.gps_spoofed ? 'Yes' : 'No'}
                                    </span>
                                </div>
                                ${stealth.current_location ? `
                                    <div class="flex justify-between mt-2">
                                        <span class="text-gray-400">Coordinates</span>
                                        <span class="text-white font-mono text-xs">
                                            ${stealth.current_location.latitude?.toFixed(4)}, 
                                            ${stealth.current_location.longitude?.toFixed(4)}
                                        </span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                        
                        <div>
                            <h4 class="text-sm font-medium text-white mb-2">Network</h4>
                            <div class="bg-[#21262d] p-3 rounded">
                                <div class="flex justify-between">
                                    <span class="text-gray-400">Proxy</span>
                                    <span class="${stealth.proxy_active ? 'text-green-500' : 'text-gray-500'}">
                                        ${stealth.proxy_active ? 'Active' : 'Disabled'}
                                    </span>
                                </div>
                                ${stealth.current_proxy ? `
                                    <div class="flex justify-between mt-2">
                                        <span class="text-gray-400">Current Proxy</span>
                                        <span class="text-white font-mono text-xs">${stealth.current_proxy}</span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        setTimeout(() => modal.classList.add('active'), 10);

        const closeBtn = modal.querySelector('.close-modal');
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
            setTimeout(() => modal.remove(), 300);
        });
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const spoofAllBtn = document.getElementById('spoof-all-btn');

        if (spoofAllBtn) {
            spoofAllBtn.addEventListener('click', spoofAll);
        }

        // Listen for real-time updates
        SocketClient.on('stealth:status', (data) => {
            // Update device stealth status
            const index = devices.findIndex(d => d.device_id === data.device_id);
            if (index !== -1) {
                devices[index].stealth = { ...devices[index].stealth, ...data };
                renderTable();
            }
        });

        SocketClient.on('stealth:risk', (data) => {
            // Update risk score
            const index = devices.findIndex(d => d.device_id === data.device_id);
            if (index !== -1) {
                devices[index].stealth.current_risk = data.risk_score;
                renderTable();
            }
            
            // Update global risk
            loadGlobalRisk();
        });

        SocketClient.on('stealth:alert', (data) => {
            // Show alert toast
            Toast.warning(`Stealth Alert: ${data.message}`);
        });
    };

    // Public API
    return {
        init,
        refresh: loadData
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'stealth') {
        StealthModule.init();
    }
});
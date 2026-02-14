/**
 * API Client for LDPlayer Pro Suite
 * Handles all HTTP requests to the backend API
 */

const ApiClient = (() => {
    // Configuration
    const CONFIG = {
        baseURL: localStorage.getItem('api_base_url') || 'http://localhost:8000',
        apiPrefix: '/api',
        timeout: 30000,
        token: localStorage.getItem('auth_token'),
        refreshToken: localStorage.getItem('refresh_token')
    };

    // Request queue for handling token refresh
    let isRefreshing = false;
    let failedQueue = [];

    const processQueue = (error, token = null) => {
        failedQueue.forEach(prom => {
            if (error) {
                prom.reject(error);
            } else {
                prom.resolve(token);
            }
        });
        failedQueue = [];
    };

    /**
     * Make an HTTP request
     */
    const request = async (method, endpoint, data = null, options = {}) => {
        const url = `${CONFIG.baseURL}${CONFIG.apiPrefix}${endpoint}`;
        
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers
        };

        if (CONFIG.token) {
            headers['Authorization'] = `Bearer ${CONFIG.token}`;
        }

        const config = {
            method,
            headers,
            mode: 'cors',
            credentials: 'include',
            ...options
        };

        if (data) {
            if (data instanceof FormData) {
                config.body = data;
                delete headers['Content-Type'];
            } else {
                config.body = JSON.stringify(data);
            }
        }

        try {
            const response = await fetch(url, config);
            
            // Handle token refresh
            if (response.status === 401 && !options._retry) {
                const originalRequest = options;
                originalRequest._retry = true;

                if (isRefreshing) {
                    return new Promise((resolve, reject) => {
                        failedQueue.push({ resolve, reject });
                    })
                        .then(token => {
                            originalRequest.headers['Authorization'] = `Bearer ${token}`;
                            return request(method, endpoint, data, originalRequest);
                        })
                        .catch(err => Promise.reject(err));
                }

                isRefreshing = true;

                try {
                    const newToken = await refreshAuthToken();
                    CONFIG.token = newToken;
                    localStorage.setItem('auth_token', newToken);
                    
                    originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
                    processQueue(null, newToken);
                    
                    return request(method, endpoint, data, originalRequest);
                } catch (err) {
                    processQueue(err, null);
                    throw new Error('Session expired. Please login again.');
                } finally {
                    isRefreshing = false;
                }
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw {
                    status: response.status,
                    message: errorData.message || errorData.detail || response.statusText,
                    data: errorData
                };
            }

            const responseData = await response.json();
            return responseData;

        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    };

    /**
     * Refresh authentication token
     */
    const refreshAuthToken = async () => {
        if (!CONFIG.refreshToken) {
            throw new Error('No refresh token available');
        }

        try {
            const response = await fetch(`${CONFIG.baseURL}${CONFIG.apiPrefix}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh_token: CONFIG.refreshToken })
            });

            if (!response.ok) {
                throw new Error('Failed to refresh token');
            }

            const data = await response.json();
            CONFIG.refreshToken = data.refresh_token;
            localStorage.setItem('refresh_token', data.refresh_token);
            
            return data.access_token;

        } catch (error) {
            // Clear tokens on refresh failure
            CONFIG.token = null;
            CONFIG.refreshToken = null;
            localStorage.removeItem('auth_token');
            localStorage.removeItem('refresh_token');
            throw error;
        }
    };

    // Public API
    return {
        // System endpoints
        system: {
            getStatus: () => request('GET', '/system/status'),
            getConfig: () => request('GET', '/system/config'),
            updateConfig: (config) => request('PUT', '/system/config', config),
            getStats: () => request('GET', '/system/stats'),
            health: () => request('GET', '/health')
        },

        // Auth endpoints
        auth: {
            login: (username, password, rememberMe = false) => 
                request('POST', '/auth/login', { username, password, remember_me: rememberMe }),
            logout: () => request('POST', '/auth/logout'),
            refresh: () => request('POST', '/auth/refresh'),
            me: () => request('GET', '/auth/me'),
            changePassword: (currentPassword, newPassword) => 
                request('POST', '/auth/change-password', { current_password: currentPassword, new_password: newPassword })
        },

        // Device endpoints
        devices: {
            list: (params = {}) => request('GET', '/devices', null, { params }),
            get: (id) => request('GET', `/devices/${id}`),
            create: (data) => request('POST', '/devices', data),
            update: (id, data) => request('PUT', `/devices/${id}`, data),
            delete: (id) => request('DELETE', `/devices/${id}`),
            start: (id) => request('POST', `/devices/${id}/start`),
            stop: (id) => request('POST', `/devices/${id}/stop`),
            restart: (id) => request('POST', `/devices/${id}/restart`),
            status: (id) => request('GET', `/devices/${id}/status`),
            screenshot: (id) => request('GET', `/devices/${id}/screenshot`),
            shell: (id, command) => request('POST', `/devices/${id}/shell`, { command }),
            install: (id, apkPath) => request('POST', `/devices/${id}/install`, { apk_path: apkPath }),
            startAll: () => request('POST', '/devices/start-all'),
            stopAll: () => request('POST', '/devices/stop-all'),
            sync: () => request('POST', '/devices/sync')
        },

        // Profile endpoints
        profiles: {
            list: (params = {}) => request('GET', '/profiles', null, { params }),
            get: (id) => request('GET', `/profiles/${id}`),
            create: (data) => request('POST', '/profiles', data),
            update: (id, data) => request('PUT', `/profiles/${id}`, data),
            delete: (id) => request('DELETE', `/profiles/${id}`),
            apply: (id, deviceId, restart = true) => 
                request('POST', `/profiles/${id}/apply`, { device_id: deviceId, restart_required: restart }),
            spoof: (id) => request('POST', `/profiles/${id}/spoof`),
            randomize: () => request('POST', '/profiles/randomize-all'),
            duplicate: (id, newName) => request('POST', `/profiles/${id}/duplicate`, { new_name: newName }),
            risk: (id) => request('GET', `/profiles/${id}/risk`)
        },

        // Macro endpoints
        macros: {
            list: (params = {}) => request('GET', '/macros', null, { params }),
            get: (id) => request('GET', `/macros/${id}`),
            create: (data) => request('POST', '/macros', data),
            update: (id, data) => request('PUT', `/macros/${id}`, data),
            delete: (id) => request('DELETE', `/macros/${id}`),
            execute: (id, deviceIds, parameters = {}) => 
                request('POST', `/macros/${id}/execute`, { device_ids: deviceIds, parameters }),
            stop: (id) => request('POST', `/macros/${id}/stop`),
            validate: (id) => request('POST', `/macros/${id}/validate`),
            categories: () => request('GET', '/macros/categories/list')
        },

        // Task endpoints
        tasks: {
            list: (params = {}) => request('GET', '/tasks', null, { params }),
            get: (id) => request('GET', `/tasks/${id}`),
            create: (data) => request('POST', '/tasks', data),
            cancel: (id) => request('POST', `/tasks/${id}/cancel`),
            retry: (id) => request('POST', `/tasks/${id}/retry`),
            queue: () => request('GET', '/tasks/queue/status'),
            stats: () => request('GET', '/tasks/stats/summary'),
            pause: (id) => request('POST', `/tasks/${id}/pause`),
            resume: (id) => request('POST', `/tasks/${id}/resume`)
        },

        // Flow endpoints
        flows: {
            list: (params = {}) => request('GET', '/flows', null, { params }),
            get: (id) => request('GET', `/flows/${id}`),
            create: (data) => request('POST', '/flows', data),
            update: (id, data) => request('PUT', `/flows/${id}`, data),
            delete: (id) => request('DELETE', `/flows/${id}`),
            run: (id, deviceId, parameters = {}) => 
                request('POST', `/flows/${id}/run`, { device_id: deviceId, parameters }),
            stop: (id) => request('POST', `/flows/${id}/stop`),
            validate: (id) => request('POST', `/flows/${id}/validate`),
            nodes: (id) => request('GET', `/flows/${id}/nodes`),
            connections: (id) => request('GET', `/flows/${id}/connections`)
        },

        // Detection endpoints
        detection: {
            scan: (deviceId, model = 'yolov8n.pt', confidence = 0.5, returnImage = false) => 
                request('POST', '/detection/scan', { 
                    device_id: deviceId, 
                    model_name: model, 
                    confidence, 
                    return_image: returnImage 
                }),
            models: () => request('GET', '/detection/models'),
            train: (data) => request('POST', '/detection/train', data),
            trainStatus: (taskId) => request('GET', `/detection/train/status?task_id=${taskId}`),
            findElement: (deviceId, templatePath, threshold = 0.8) => 
                request('POST', '/detection/find-element', { 
                    device_id: deviceId, 
                    template_path: templatePath, 
                    threshold 
                }),
            ocr: (deviceId, region = null) => 
                request('POST', '/detection/ocr', { device_id: deviceId, ...region }),
            color: (deviceId, color, tolerance = 30, region = null) => 
                request('POST', '/detection/color', { device_id: deviceId, color, tolerance, ...region })
        },

        // Stealth endpoints
        stealth: {
            status: () => request('GET', '/stealth/status'),
            riskScore: (deviceId = null) => 
                request('GET', `/stealth/risk-score${deviceId ? `?device_id=${deviceId}` : ''}`),
            fingerprint: (deviceId) => request('GET', `/stealth/fingerprint/${deviceId}`),
            spoofAll: () => request('POST', '/stealth/spoof-all'),
            rotateProxy: (deviceId = null) => 
                request('POST', `/stealth/rotate-proxy${deviceId ? `?device_id=${deviceId}` : ''}`),
            config: () => request('GET', '/stealth/config'),
            updateConfig: (config) => request('PUT', '/stealth/config', config),
            randomize: (deviceId, fields = null) => 
                request('POST', `/stealth/randomize/${deviceId}`, { fields }),
            spoofGPS: (deviceId, latitude, longitude) => 
                request('POST', '/stealth/gps/spoof', { device_id: deviceId, latitude, longitude }),
            alerts: (deviceId = null, limit = 50) => 
                request('GET', `/stealth/alerts${deviceId ? `?device_id=${deviceId}` : ''}&limit=${limit}`)
        },

        // Performance endpoints
        performance: {
            metrics: (deviceId) => request('GET', `/performance/metrics?device_id=${deviceId}`),
            history: (deviceId, timeRange = '1h') => 
                request('GET', `/performance/history?device_id=${deviceId}&time_range=${timeRange}`),
            system: () => request('GET', '/performance/system'),
            instances: () => request('GET', '/performance/instances'),
            stats: (deviceId, timeRange = '24h') => 
                request('GET', `/performance/stats?device_id=${deviceId}&time_range=${timeRange}`),
            alerts: (deviceId = null, severity = null, limit = 50) => 
                request('GET', '/performance/alerts', null, { params: { device_id: deviceId, severity, limit } }),
            thresholds: () => request('GET', '/performance/thresholds')
        },

        // Logs endpoints
        logs: {
            list: (filters = {}) => request('GET', '/logs', null, { params: filters }),
            get: (id) => request('GET', `/logs/${id}`),
            stats: (timeRange = '24h') => request('GET', `/logs/stats?time_range=${timeRange}`),
            levels: () => request('GET', '/logs/levels'),
            clear: (olderThan = null, level = null) => 
                request('DELETE', '/logs/clear', null, { params: { older_than: olderThan, level } }),
            export: (format = 'json', filters = {}) => 
                request('GET', '/logs/export', null, { params: { format, ...filters } }),
            deviceSummary: (deviceId, timeRange = '24h') => 
                request('GET', `/logs/device/${deviceId}/summary?time_range=${timeRange}`)
        },

        // Script endpoints
        scripts: {
            list: (params = {}) => request('GET', '/scripts', null, { params }),
            get: (id) => request('GET', `/scripts/${id}`),
            create: (data) => request('POST', '/scripts', data),
            update: (id, data) => request('PUT', `/scripts/${id}`, data),
            delete: (id) => request('DELETE', `/scripts/${id}`),
            run: (id, deviceId, parameters = {}) => 
                request('POST', `/scripts/${id}/run`, { device_id: deviceId, parameters }),
            validate: (id) => request('POST', `/scripts/${id}/validate`),
            output: (id, executionId = null) => 
                request('GET', `/scripts/${id}/output${executionId ? `?execution_id=${executionId}` : ''}`),
            stop: (id, executionId = null) => 
                request('POST', `/scripts/${id}/stop${executionId ? `?execution_id=${executionId}` : ''}`),
            languages: () => request('GET', '/scripts/languages/list'),
            categories: () => request('GET', '/scripts/categories/list')
        },

        // Utility methods
        setToken: (token, refreshToken = null) => {
            CONFIG.token = token;
            if (refreshToken) {
                CONFIG.refreshToken = refreshToken;
            }
            localStorage.setItem('auth_token', token);
            if (refreshToken) {
                localStorage.setItem('refresh_token', refreshToken);
            }
        },

        clearToken: () => {
            CONFIG.token = null;
            CONFIG.refreshToken = null;
            localStorage.removeItem('auth_token');
            localStorage.removeItem('refresh_token');
        },

        setBaseURL: (url) => {
            CONFIG.baseURL = url;
            localStorage.setItem('api_base_url', url);
        },

        getBaseURL: () => CONFIG.baseURL,

        isAuthenticated: () => !!CONFIG.token
    };
})();

// Export for use in other modules
window.ApiClient = ApiClient;
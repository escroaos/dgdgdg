/**
 * WebSocket Client for LDPlayer Pro Suite
 * Handles real-time communication via Socket.IO
 */

const SocketClient = (() => {
    let socket = null;
    let connected = false;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    const reconnectDelay = 3000;
    
    // Event handlers
    const handlers = {
        'connect': [],
        'disconnect': [],
        'device:update': [],
        'device:status': [],
        'device:connected': [],
        'device:disconnected': [],
        'device:created': [],
        'device:deleted': [],
        'task:progress': [],
        'task:started': [],
        'task:completed': [],
        'task:failed': [],
        'task:cancelled': [],
        'log:entry': [],
        'log:error': [],
        'log:warn': [],
        'performance:metrics': [],
        'performance:alert': [],
        'stealth:status': [],
        'stealth:alert': [],
        'stealth:risk': [],
        'stream:frame': [],
        'stream:quality': [],
        'stream:started': [],
        'stream:stopped': []
    };

    /**
     * Connect to WebSocket server
     */
    const connect = (token) => {
        if (socket && connected) {
            return;
        }

        const baseURL = ApiClient.getBaseURL();
        const wsURL = baseURL.replace('http', 'ws');

        socket = io(wsURL, {
            transports: ['websocket', 'polling'],
            path: '/ws/socket.io',
            auth: { token },
            reconnection: true,
            reconnectionAttempts: maxReconnectAttempts,
            reconnectionDelay: reconnectDelay,
            timeout: 10000
        });

        socket.on('connect', () => {
            console.log('WebSocket connected');
            connected = true;
            reconnectAttempts = 0;
            triggerHandlers('connect', { socketId: socket.id });
            updateConnectionStatus(true);
        });

        socket.on('disconnect', (reason) => {
            console.log('WebSocket disconnected:', reason);
            connected = false;
            triggerHandlers('disconnect', { reason });
            updateConnectionStatus(false);

            if (reason === 'io server disconnect') {
                // Server initiated disconnect, don't reconnect
                return;
            }
        });

        socket.on('connect_error', (error) => {
            console.error('WebSocket connection error:', error);
            connected = false;
            reconnectAttempts++;
            updateConnectionStatus(false, 'error');
        });

        // Register all event handlers
        Object.keys(handlers).forEach(event => {
            if (event !== 'connect' && event !== 'disconnect') {
                socket.on(event, (data) => {
                    console.log(`WebSocket event: ${event}`, data);
                    triggerHandlers(event, data);
                });
            }
        });
    };

    /**
     * Disconnect WebSocket
     */
    const disconnect = () => {
        if (socket) {
            socket.disconnect();
            socket = null;
            connected = false;
            updateConnectionStatus(false);
        }
    };

    /**
     * Subscribe to device updates
     */
    const subscribeDevice = (deviceId) => {
        if (!socket || !connected) {
            console.warn('Cannot subscribe: WebSocket not connected');
            return;
        }
        socket.emit('subscribe_device', { device_id: deviceId });
    };

    /**
     * Unsubscribe from device updates
     */
    const unsubscribeDevice = (deviceId) => {
        if (!socket || !connected) {
            return;
        }
        socket.emit('unsubscribe_device', { device_id: deviceId });
    };

    /**
     * Subscribe to task updates
     */
    const subscribeTask = (taskId) => {
        if (!socket || !connected) {
            return;
        }
        socket.emit('task_subscribe', { task_id: taskId });
    };

    /**
     * Unsubscribe from task updates
     */
    const unsubscribeTask = (taskId) => {
        if (!socket || !connected) {
            return;
        }
        socket.emit('task_unsubscribe', { task_id: taskId });
    };

    /**
     * Subscribe to logs by level
     */
    const subscribeLogLevel = (level) => {
        if (!socket || !connected) {
            return;
        }
        socket.emit('log_subscribe_level', { level });
    };

    /**
     * Send a device command
     */
    const sendDeviceCommand = (deviceId, command, params = {}) => {
        if (!socket || !connected) {
            console.warn('Cannot send command: WebSocket not connected');
            return;
        }
        socket.emit('device_command', { device_id: deviceId, command, params });
    };

    /**
     * Request stream
     */
    const requestStream = (deviceId, action, options = {}) => {
        if (!socket || !connected) {
            return;
        }
        socket.emit('stream_request', { device_id: deviceId, action, ...options });
    };

    /**
     * Register event handler
     */
    const on = (event, handler) => {
        if (!handlers[event]) {
            handlers[event] = [];
        }
        handlers[event].push(handler);
    };

    /**
     * Remove event handler
     */
    const off = (event, handler) => {
        if (!handlers[event]) {
            return;
        }
        handlers[event] = handlers[event].filter(h => h !== handler);
    };

    /**
     * Trigger all handlers for an event
     */
    const triggerHandlers = (event, data) => {
        if (!handlers[event]) {
            return;
        }
        handlers[event].forEach(handler => {
            try {
                handler(data);
            } catch (error) {
                console.error(`Error in ${event} handler:`, error);
            }
        });
    };

    /**
     * Update connection status in UI
     */
    const updateConnectionStatus = (status, error = null) => {
        const dot = document.getElementById('status-dot');
        const text = document.getElementById('status-text');
        
        if (dot && text) {
            if (status) {
                dot.className = 'w-2 h-2 rounded-full bg-green-500 mr-2';
                text.className = 'text-green-400';
                text.textContent = 'Connected';
            } else {
                dot.className = 'w-2 h-2 rounded-full bg-red-500 mr-2';
                text.className = 'text-red-400';
                text.textContent = error === 'error' ? 'Error' : 'Disconnected';
            }
        }
    };

    /**
     * Check connection status
     */
    const isConnected = () => connected;

    /**
     * Get socket ID
     */
    const getSocketId = () => socket?.id;

    // Public API
    return {
        connect,
        disconnect,
        on,
        off,
        subscribeDevice,
        unsubscribeDevice,
        subscribeTask,
        unsubscribeTask,
        subscribeLogLevel,
        sendDeviceCommand,
        requestStream,
        isConnected,
        getSocketId
    };
})();

// Export for use in other modules
window.SocketClient = SocketClient;
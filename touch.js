/**
 * Touch Control Module
 * Handles touch simulation and gestures
 */

const TouchModule = (() => {
    // Current state
    let currentDevice = null;
    let broadcasting = false;
    let selectedDevices = [];

    /**
     * Initialize touch module
     */
    const init = () => {
        loadDevices();
        setupEventListeners();
        setupCanvas();
    };

    /**
     * Load available devices
     */
    const loadDevices = async () => {
        try {
            const response = await ApiClient.devices.list({ status: 'active' });
            const devices = response.data.devices || [];
            
            const select = document.getElementById('touch-device-select');
            if (select) {
                select.innerHTML = '<option value="">Select device...</option>' +
                    devices.map(d => `<option value="${d.device_id}">${d.name}</option>`).join('');
            }
            
            // Populate multi-select for broadcast
            const multiSelect = document.getElementById('touch-multi-select');
            if (multiSelect) {
                multiSelect.innerHTML = devices.map(d => `
                    <label class="flex items-center p-2 hover:bg-[#21262d]">
                        <input type="checkbox" class="device-checkbox w-4 h-4 text-blue-600" value="${d.device_id}">
                        <span class="ml-2 text-sm text-gray-300">${d.name}</span>
                    </label>
                `).join('');
            }
        } catch (error) {
            Toast.error('Failed to load devices: ' + error.message);
        }
    };

    /**
     * Setup canvas for touch simulation
     */
    const setupCanvas = () => {
        const canvas = document.getElementById('touch-canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Draw placeholder screen
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= canvas.width; i += 50) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, canvas.height);
            ctx.strokeStyle = '#333';
            ctx.stroke();
        }
        
        for (let i = 0; i <= canvas.height; i += 50) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(canvas.width, i);
            ctx.stroke();
        }
        
        // Add touch handling
        canvas.addEventListener('click', handleCanvasClick);
        canvas.addEventListener('mousemove', handleCanvasMove);
        canvas.addEventListener('mouseleave', () => hideCoordinates());
    };

    /**
     * Handle canvas click
     */
    const handleCanvasClick = (e) => {
        const canvas = e.target;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const x = Math.round((e.clientX - rect.left) * scaleX);
        const y = Math.round((e.clientY - rect.top) * scaleY);
        
        showClickEffect(x, y);
        
        if (broadcasting) {
            broadcastTap(x, y);
        } else if (currentDevice) {
            sendTap(currentDevice, x, y);
        } else {
            Toast.warning('Please select a device first');
        }
    };

    /**
     * Show click effect on canvas
     */
    const showClickEffect = (x, y) => {
        const canvas = document.getElementById('touch-canvas');
        const ctx = canvas.getContext('2d');
        
        // Draw ripple effect
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, 2 * Math.PI);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        setTimeout(() => {
            // Clear and redraw grid
            setupCanvas();
        }, 200);
    };

    /**
     * Show coordinates on hover
     */
    const handleCanvasMove = (e) => {
        const canvas = e.target;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const x = Math.round((e.clientX - rect.left) * scaleX);
        const y = Math.round((e.clientY - rect.top) * scaleY);
        
        const coords = document.getElementById('touch-coordinates');
        if (coords) {
            coords.textContent = `X: ${x}, Y: ${y}`;
        }
    };

    /**
     * Hide coordinates
     */
    const hideCoordinates = () => {
        const coords = document.getElementById('touch-coordinates');
        if (coords) {
            coords.textContent = 'Hover over screen';
        }
    };

    /**
     * Send tap to device
     */
    const sendTap = async (deviceId, x, y) => {
        try {
            await ApiClient.touch.tap(deviceId, x, y);
            Toast.success(`Tap sent to ${deviceId}`);
        } catch (error) {
            Toast.error('Failed to send tap: ' + error.message);
        }
    };

    /**
     * Broadcast tap to multiple devices
     */
    const broadcastTap = async (x, y) => {
        if (selectedDevices.length === 0) {
            Toast.warning('No devices selected for broadcast');
            return;
        }

        try {
            await ApiClient.touch.broadcast(selectedDevices, 'tap', { x, y });
            Toast.success(`Tap broadcast to ${selectedDevices.length} devices`);
        } catch (error) {
            Toast.error('Failed to broadcast tap: ' + error.message);
        }
    };

    /**
     * Send swipe gesture
     */
    const sendSwipe = async () => {
        const x1 = parseInt(document.getElementById('swipe-x1')?.value) || 0;
        const y1 = parseInt(document.getElementById('swipe-y1')?.value) || 0;
        const x2 = parseInt(document.getElementById('swipe-x2')?.value) || 0;
        const y2 = parseInt(document.getElementById('swipe-y2')?.value) || 0;
        const duration = parseInt(document.getElementById('swipe-duration')?.value) || 300;

        if (!currentDevice && !broadcasting) {
            Toast.warning('Please select a device first');
            return;
        }

        try {
            if (broadcasting) {
                await ApiClient.touch.broadcast(selectedDevices, 'swipe', { x1, y1, x2, y2, duration });
                Toast.success(`Swipe broadcast to ${selectedDevices.length} devices`);
            } else {
                await ApiClient.touch.swipe(currentDevice, x1, y1, x2, y2, duration);
                Toast.success(`Swipe sent to ${currentDevice}`);
            }
        } catch (error) {
            Toast.error('Failed to send swipe: ' + error.message);
        }
    };

    /**
     * Send long press
     */
    const sendLongPress = async () => {
        const x = parseInt(document.getElementById('press-x')?.value) || 0;
        const y = parseInt(document.getElementById('press-y')?.value) || 0;
        const duration = parseInt(document.getElementById('press-duration')?.value) || 1000;

        if (!currentDevice && !broadcasting) {
            Toast.warning('Please select a device first');
            return;
        }

        try {
            if (broadcasting) {
                await ApiClient.touch.broadcast(selectedDevices, 'long_press', { x, y, duration });
                Toast.success(`Long press broadcast to ${selectedDevices.length} devices`);
            } else {
                await ApiClient.touch.longPress(currentDevice, x, y, duration);
                Toast.success(`Long press sent to ${currentDevice}`);
            }
        } catch (error) {
            Toast.error('Failed to send long press: ' + error.message);
        }
    };

    /**
     * Update selected devices from checkboxes
     */
    const updateSelectedDevices = () => {
        const checkboxes = document.querySelectorAll('.device-checkbox:checked');
        selectedDevices = Array.from(checkboxes).map(cb => cb.value);
        
        const count = document.getElementById('selected-count');
        if (count) {
            count.textContent = `${selectedDevices.length} devices selected`;
        }
    };

    /**
     * Toggle broadcast mode
     */
    const toggleBroadcast = () => {
        broadcasting = !broadcasting;
        
        const btn = document.getElementById('broadcast-toggle');
        if (btn) {
            btn.className = broadcasting ? 
                'px-4 py-2 bg-green-600 text-white rounded-lg text-sm' : 
                'px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-gray-300 rounded-lg text-sm';
            btn.innerHTML = broadcasting ? 
                '<i class="fas fa-broadcast-tower mr-2"></i>Broadcasting ON' : 
                '<i class="fas fa-broadcast-tower mr-2"></i>Broadcast Mode';
        }
        
        const multiSelect = document.getElementById('touch-multi-select');
        if (multiSelect) {
            multiSelect.classList.toggle('hidden', !broadcasting);
        }
        
        const singleSelect = document.getElementById('touch-device-select');
        if (singleSelect) {
            singleSelect.classList.toggle('hidden', broadcasting);
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const deviceSelect = document.getElementById('touch-device-select');
        if (deviceSelect) {
            deviceSelect.addEventListener('change', (e) => {
                currentDevice = e.target.value;
            });
        }

        const broadcastBtn = document.getElementById('broadcast-toggle');
        if (broadcastBtn) {
            broadcastBtn.addEventListener('click', toggleBroadcast);
        }

        const swipeBtn = document.getElementById('send-swipe');
        if (swipeBtn) {
            swipeBtn.addEventListener('click', sendSwipe);
        }

        const pressBtn = document.getElementById('send-long-press');
        if (pressBtn) {
            pressBtn.addEventListener('click', sendLongPress);
        }

        // Update selected devices when checkboxes change
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('device-checkbox')) {
                updateSelectedDevices();
            }
        });
    };

    // Public API
    return {
        init
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'touch') {
        TouchModule.init();
    }
});
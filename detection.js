/**
 * Detection Module
 * YOLO object detection and computer vision
 */

const DetectionModule = (() => {
    // Current state
    let currentDevice = null;
    let currentImage = null;
    let currentDetections = [];

    /**
     * Initialize detection module
     */
    const init = () => {
        loadDevices();
        loadModels();
        setupEventListeners();
    };

    /**
     * Load available devices
     */
    const loadDevices = async () => {
        try {
            const response = await ApiClient.devices.list({ status: 'active' });
            const devices = response.data.devices || [];
            
            const select = document.getElementById('detection-device');
            if (select) {
                select.innerHTML = '<option value="">Select device...</option>' +
                    devices.map(d => `<option value="${d.device_id}">${d.name}</option>`).join('');
            }
        } catch (error) {
            Toast.error('Failed to load devices: ' + error.message);
        }
    };

    /**
     * Load available models
     */
    const loadModels = async () => {
        try {
            const response = await ApiClient.detection.models();
            const models = response.data || [];
            
            const select = document.getElementById('detection-model');
            if (select) {
                select.innerHTML = models.map(m => 
                    `<option value="${m.name}">${m.name} (${m.size_mb} MB)</option>`
                ).join('');
            }
        } catch (error) {
            console.error('Failed to load models:', error);
        }
    };

    /**
     * Scan screen for objects
     */
    const scanScreen = async () => {
        const deviceId = document.getElementById('detection-device')?.value;
        const model = document.getElementById('detection-model')?.value;
        const confidence = document.getElementById('detection-confidence')?.value / 100;

        if (!deviceId) {
            Toast.warning('Please select a device');
            return;
        }

        try {
            Toast.info('Scanning screen...');
            
            const response = await ApiClient.detection.scan(deviceId, model, confidence, true);
            
            if (response.data.success) {
                currentDetections = response.data.detections || [];
                displayResults(response.data);
                
                if (response.data.annotated_image) {
                    displayImage(response.data.annotated_image);
                }
                
                Toast.success(`Found ${currentDetections.length} objects`);
            } else {
                Toast.error('Scan failed: ' + (response.data.error || 'Unknown error'));
            }
        } catch (error) {
            Toast.error('Failed to scan screen: ' + error.message);
        }
    };

    /**
     * Display detection results
     */
    const displayResults = (data) => {
        const container = document.getElementById('detection-results');
        const countEl = document.getElementById('detection-count');
        
        if (!container) return;

        if (countEl) {
            countEl.textContent = `${data.count || 0} objects`;
        }

        if (!data.detections || data.detections.length === 0) {
            container.innerHTML = '<p class="text-xs text-gray-500 text-center py-4">No objects detected</p>';
            return;
        }

        container.innerHTML = data.detections.map(d => `
            <div class="bg-[#21262d] p-2 rounded border border-[#30363d]">
                <div class="flex justify-between items-center">
                    <span class="text-sm text-white">${d.label}</span>
                    <span class="text-xs text-blue-400">${(d.confidence * 100).toFixed(1)}%</span>
                </div>
                <div class="text-xs text-gray-400 mt-1">
                    Position: (${d.center.x}, ${d.center.y})
                </div>
            </div>
        `).join('');
    };

    /**
     * Display annotated image
     */
    const displayImage = (base64Image) => {
        const container = document.getElementById('screen-preview');
        
        if (!container) return;

        container.innerHTML = `
            <img src="data:image/png;base64,${base64Image}" class="w-full h-full object-contain">
        `;
    };

    /**
     * Find UI element
     */
    const findElement = async () => {
        // This would open file picker for template
        Toast.info('Element finding would open file picker');
    };

    /**
     * Extract text with OCR
     */
    const extractText = async () => {
        const deviceId = document.getElementById('detection-device')?.value;
        
        if (!deviceId) {
            Toast.warning('Please select a device');
            return;
        }

        try {
            Toast.info('Extracting text...');
            const response = await ApiClient.detection.ocr(deviceId);
            
            if (response.data?.text) {
                alert('Extracted Text:\n\n' + response.data.text);
            } else {
                Toast.info('No text found');
            }
        } catch (error) {
            Toast.error('Failed to extract text: ' + error.message);
        }
    };

    /**
     * Detect color
     */
    const detectColor = async () => {
        // This would open color picker
        Toast.info('Color detection would open color picker');
    };

    /**
     * Update confidence display
     */
    const updateConfidenceDisplay = () => {
        const slider = document.getElementById('detection-confidence');
        const display = document.getElementById('confidence-value');
        
        if (slider && display) {
            display.textContent = slider.value + '%';
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const scanBtn = document.getElementById('scan-screen-btn');
        const confidenceSlider = document.getElementById('detection-confidence');

        if (scanBtn) {
            scanBtn.addEventListener('click', scanScreen);
        }

        if (confidenceSlider) {
            confidenceSlider.addEventListener('input', updateConfidenceDisplay);
        }
    };

    // Public API
    return {
        init,
        scanScreen,
        findElement,
        extractText,
        detectColor
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'detection') {
        DetectionModule.init();
    }
});
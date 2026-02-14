/**
 * LDPlayer Pro Suite - Main Application
 */

const API_BASE = 'http://localhost:8000/api/v1';

// Fetch devices
async function loadDevices() {
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const devices = await response.json();
        
        const container = document.getElementById('device-list');
        container.innerHTML = devices.map(device => `
            <div class="mb-4 p-4 bg-gray-700 rounded">
                <div class="font-bold">${device.name}</div>
                <div class="text-sm text-gray-400">${device.device_id}</div>
                <div class="mt-2">
                    <span class="px-2 py-1 rounded text-xs ${
                        device.status === 'idle' ? 'bg-green-600' : 'bg-gray-600'
                    }">
                        ${device.status}
                    </span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load devices:', error);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadDevices();
});

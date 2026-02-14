/**
 * Device management module
 */

const DeviceModule = {
    async getDevices() {
        const response = await fetch('/api/v1/devices');
        return response.json();
    },
    
    async createDevice(data) {
        const response = await fetch('/api/v1/devices', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(data)
        });
        return response.json();
    },
    
    async deleteDevice(deviceId) {
        await fetch(`/api/v1/devices/${deviceId}`, {
            method: 'DELETE'
        });
    }
};

export default DeviceModule;

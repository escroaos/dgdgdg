/**
 * Macro management module
 */

const MacroModule = {
    async getMacros() {
        const response = await fetch('/api/v1/macros');
        return response.json();
    },
    
    async executeMacro(macroId, deviceIds) {
        const response = await fetch(`/api/v1/macros/${macroId}/execute`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ device_ids: deviceIds })
        });
        return response.json();
    }
};

export default MacroModule;

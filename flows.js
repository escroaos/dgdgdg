/**
 * Flows Module
 * Manages multi-step automation workflows
 */

const FlowsModule = (() => {
    // Store flows list
    let flows = [];

    /**
     * Initialize flows module
     */
    const init = () => {
        loadFlows();
        setupEventListeners();
    };

    /**
     * Load flows from API
     */
    const loadFlows = async () => {
        try {
            const response = await ApiClient.flows.list();
            flows = response.data.flows || [];
            renderFlows();
        } catch (error) {
            Toast.error('Failed to load flows: ' + error.message);
        }
    };

    /**
     * Render flows grid
     */
    const renderFlows = () => {
        const grid = document.getElementById('flows-grid');
        
        if (!grid) return;

        if (flows.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i class="fas fa-project-diagram text-4xl text-gray-600 mb-3"></i>
                    <p class="text-gray-400">No flows found</p>
                    <button id="create-flow-btn" class="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                        <i class="fas fa-plus mr-2"></i>Create Flow
                    </button>
                </div>
            `;
            return;
        }

        grid.innerHTML = flows.map(flow => createFlowCard(flow)).join('');

        // Add event listeners to flow cards
        flows.forEach(flow => {
            const card = document.querySelector(`[data-flow-id="${flow.flow_id}"]`);
            if (card) {
                attachCardEvents(card, flow);
            }
        });
    };

    /**
     * Create flow card HTML
     */
    const createFlowCard = (flow) => {
        const nodeCount = flow.nodes?.length || 0;
        const connectionCount = flow.connections?.length || 0;
        
        return `
            <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4 hover:border-blue-500 transition-colors cursor-pointer" data-flow-id="${flow.flow_id}">
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <h3 class="text-white font-medium">${flow.name}</h3>
                        <p class="text-xs text-gray-500 mt-0.5">${flow.description || 'No description'}</p>
                    </div>
                    <span class="badge ${flow.is_active ? 'badge-success' : 'badge-warning'}">
                        ${flow.is_active ? 'Active' : 'Inactive'}
                    </span>
                </div>
                
                <div class="flex items-center text-xs text-gray-400 mb-3">
                    <span class="mr-3"><i class="fas fa-code-branch mr-1"></i>${nodeCount} nodes</span>
                    <span><i class="fas fa-link mr-1"></i>${connectionCount} connections</span>
                </div>
                
                <div class="flex space-x-2">
                    <button class="flow-run flex-1 px-2 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors">
                        <i class="fas fa-play mr-1"></i>Run
                    </button>
                    <button class="flow-edit flex-1 px-2 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors">
                        <i class="fas fa-edit mr-1"></i>Edit
                    </button>
                    <button class="flow-delete px-2 py-1.5 bg-[#21262d] hover:bg-red-600 hover:text-white text-gray-300 text-xs rounded transition-colors">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    };

    /**
     * Attach event listeners to flow card buttons
     */
    const attachCardEvents = (card, flow) => {
        const runBtn = card.querySelector('.flow-run');
        const editBtn = card.querySelector('.flow-edit');
        const deleteBtn = card.querySelector('.flow-delete');

        if (runBtn) {
            runBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                showRunModal(flow);
            });
        }

        if (editBtn) {
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                showFlowEditor(flow);
            });
        }

        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteFlow(flow.flow_id);
            });
        }

        card.addEventListener('click', () => {
            showFlowDetails(flow);
        });
    };

    /**
     * Show flow run modal
     */
    const showRunModal = async (flow) => {
        // Load devices for selection
        let devices = [];
        try {
            const response = await ApiClient.devices.list({ status: 'active' });
            devices = response.data.devices || [];
        } catch (error) {
            Toast.error('Failed to load devices: ' + error.message);
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content max-w-md">
                <div class="p-4 border-b border-[#30363d] flex justify-between items-center">
                    <h3 class="text-white font-medium">Run Flow: ${flow.name}</h3>
                    <button class="close-modal text-gray-400 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="p-4">
                    <div class="mb-4">
                        <label class="text-xs text-gray-400 block mb-1">Select Device</label>
                        <select id="run-device" class="w-full bg-[#21262d] border border-[#30363d] rounded px-3 py-2 text-sm text-white">
                            <option value="">Choose a device...</option>
                            ${devices.map(d => `<option value="${d.device_id}">${d.name} (${d.device_id})</option>`).join('')}
                        </select>
                    </div>
                    
                    ${flow.parameters?.length ? `
                        <div class="mb-4">
                            <label class="text-xs text-gray-400 block mb-2">Parameters</label>
                            ${flow.parameters.map(param => `
                                <div class="mb-2">
                                    <label class="text-xs text-gray-400 block mb-1">${param.name}</label>
                                    <input type="text" class="param-input w-full bg-[#21262d] border border-[#30363d] rounded px-3 py-1.5 text-sm text-white"
                                           data-param="${param.name}">
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                    
                    <div class="flex space-x-2">
                        <button id="run-submit" class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded text-sm">
                            <i class="fas fa-play mr-2"></i>Run Flow
                        </button>
                        <button class="close-modal flex-1 bg-[#21262d] hover:bg-[#30363d] text-white py-2 rounded text-sm">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        setTimeout(() => modal.classList.add('active'), 10);

        const closeBtns = modal.querySelectorAll('.close-modal');
        const submitBtn = modal.querySelector('#run-submit');
        const deviceSelect = modal.querySelector('#run-device');

        submitBtn.addEventListener('click', async () => {
            const deviceId = deviceSelect.value;
            if (!deviceId) {
                Toast.warning('Please select a device');
                return;
            }

            // Collect parameters
            const params = {};
            const paramInputs = modal.querySelectorAll('.param-input');
            paramInputs.forEach(input => {
                if (input.value) {
                    params[input.dataset.param] = input.value;
                }
            });

            try {
                Toast.info('Starting flow execution...');
                await ApiClient.flows.run(flow.flow_id, deviceId, params);
                Toast.success('Flow started');
                modal.classList.remove('active');
                setTimeout(() => modal.remove(), 300);
            } catch (error) {
                Toast.error('Failed to run flow: ' + error.message);
            }
        });

        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('active');
                setTimeout(() => modal.remove(), 300);
            });
        });
    };

    /**
     * Show flow editor
     */
    const showFlowEditor = (flow) => {
        // This would open a visual flow editor
        Toast.info('Flow editor would open here');
    };

    /**
     * Show flow details
     */
    const showFlowDetails = (flow) => {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content max-w-2xl">
                <div class="p-4 border-b border-[#30363d] flex justify-between items-center">
                    <h3 class="text-white font-medium">${flow.name}</h3>
                    <button class="close-modal text-gray-400 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="p-4">
                    <p class="text-sm text-gray-300 mb-4">${flow.description || 'No description'}</p>
                    
                    <h4 class="text-sm font-medium text-white mb-2">Nodes</h4>
                    <div class="grid grid-cols-2 gap-2 mb-4">
                        ${flow.nodes?.slice(0, 6).map(node => `
                            <div class="bg-[#21262d] p-2 rounded text-sm">
                                <span class="text-gray-400">${node.type}:</span>
                                <span class="text-white ml-1">${node.name}</span>
                            </div>
                        `).join('')}
                        ${(flow.nodes?.length || 0) > 6 ? `
                            <div class="bg-[#21262d] p-2 rounded text-sm text-gray-400">
                                ... and ${flow.nodes.length - 6} more
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div class="bg-[#21262d] p-3 rounded">
                            <div class="text-xs text-gray-400">Total Nodes</div>
                            <div class="text-lg text-white">${flow.nodes?.length || 0}</div>
                        </div>
                        <div class="bg-[#21262d] p-3 rounded">
                            <div class="text-xs text-gray-400">Connections</div>
                            <div class="text-lg text-white">${flow.connections?.length || 0}</div>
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
     * Delete flow
     */
    const deleteFlow = async (flowId) => {
        if (!confirm('Are you sure you want to delete this flow?')) {
            return;
        }

        try {
            await ApiClient.flows.delete(flowId);
            Toast.success('Flow deleted');
            loadFlows();
        } catch (error) {
            Toast.error('Failed to delete flow: ' + error.message);
        }
    };

    /**
     * Create new flow
     */
    const createFlow = () => {
        Toast.info('Create flow functionality would open editor');
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const createBtn = document.getElementById('create-flow-btn');
        if (createBtn) {
            createBtn.addEventListener('click', createFlow);
        }
    };

    // Public API
    return {
        init,
        refresh: loadFlows
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'flows') {
        FlowsModule.init();
    }
});
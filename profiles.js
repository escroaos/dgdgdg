/**
 * Profiles Module
 * Manages device fingerprint configurations
 */

const ProfilesModule = (() => {
    // Store profiles list
    let profiles = [];

    /**
     * Initialize profiles module
     */
    const init = () => {
        loadProfiles();
        setupEventListeners();
    };

    /**
     * Load profiles from API
     */
    const loadProfiles = async () => {
        try {
            const response = await ApiClient.profiles.list();
            profiles = response.data.profiles || [];
            renderProfiles();
        } catch (error) {
            Toast.error('Failed to load profiles: ' + error.message);
        }
    };

    /**
     * Render profiles grid
     */
    const renderProfiles = () => {
        const grid = document.getElementById('profiles-grid');
        
        if (!grid) return;

        if (profiles.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i class="fas fa-id-card text-4xl text-gray-600 mb-3"></i>
                    <p class="text-gray-400">No profiles found</p>
                    <button id="create-profile-btn" class="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                        <i class="fas fa-plus mr-2"></i>Create Profile
                    </button>
                </div>
            `;
            return;
        }

        grid.innerHTML = profiles.map(profile => createProfileCard(profile)).join('');

        // Add event listeners to profile cards
        profiles.forEach(profile => {
            const card = document.querySelector(`[data-profile-id="${profile.profile_id}"]`);
            if (card) {
                attachCardEvents(card, profile);
            }
        });
    };

    /**
     * Create profile card HTML
     */
    const createProfileCard = (profile) => {
        const fingerprint = profile.fingerprint || {};
        const location = profile.geo_location || {};
        
        return `
            <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4 profile-card" data-profile-id="${profile.profile_id}">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <h3 class="text-white font-medium">${profile.name}</h3>
                        <p class="text-xs text-gray-500 mt-0.5">${profile.profile_id}</p>
                    </div>
                    <span class="badge ${profile.is_active ? 'badge-success' : 'badge-warning'}">
                        ${profile.is_active ? 'Active' : 'Inactive'}
                    </span>
                </div>
                
                <div class="space-y-2 mb-3 text-sm">
                    <div class="flex justify-between">
                        <span class="text-gray-400">Model</span>
                        <span class="text-white">${fingerprint.device_model || '-'}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-400">Android</span>
                        <span class="text-white">${fingerprint.android_version || '-'}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-400">IMEI</span>
                        <span class="text-white font-mono text-xs">${fingerprint.imei ? maskString(fingerprint.imei) : '-'}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-400">Location</span>
                        <span class="text-white">${location.latitude ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : '-'}</span>
                    </div>
                </div>
                
                <div class="flex space-x-2">
                    <button class="profile-apply flex-1 px-2 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors">
                        <i class="fas fa-check mr-1"></i>Apply
                    </button>
                    <button class="profile-spoof flex-1 px-2 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded transition-colors">
                        <i class="fas fa-random mr-1"></i>Spoof
                    </button>
                    <button class="profile-edit px-2 py-1.5 bg-[#21262d] hover:bg-[#30363d] text-gray-300 text-xs rounded transition-colors">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="profile-delete px-2 py-1.5 bg-[#21262d] hover:bg-red-600 hover:text-white text-gray-300 text-xs rounded transition-colors">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    };

    /**
     * Mask string for display
     */
    const maskString = (str) => {
        if (!str) return '-';
        if (str.length <= 8) return '********';
        return str.substring(0, 4) + '...' + str.substring(str.length - 4);
    };

    /**
     * Attach event listeners to profile card buttons
     */
    const attachCardEvents = (card, profile) => {
        const applyBtn = card.querySelector('.profile-apply');
        const spoofBtn = card.querySelector('.profile-spoof');
        const editBtn = card.querySelector('.profile-edit');
        const deleteBtn = card.querySelector('.profile-delete');

        if (applyBtn) {
            applyBtn.addEventListener('click', () => showApplyModal(profile));
        }

        if (spoofBtn) {
            spoofBtn.addEventListener('click', () => spoofProfile(profile.profile_id));
        }

        if (editBtn) {
            editBtn.addEventListener('click', () => showEditModal(profile));
        }

        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => deleteProfile(profile.profile_id));
        }
    };

    /**
     * Show apply profile modal
     */
    const showApplyModal = async (profile) => {
        // Load devices for selection
        let devices = [];
        try {
            const response = await ApiClient.devices.list();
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
                    <h3 class="text-white font-medium">Apply Profile: ${profile.name}</h3>
                    <button class="close-modal text-gray-400 hover:text-white">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="p-4">
                    <div class="mb-4">
                        <label class="text-xs text-gray-400 block mb-1">Select Device</label>
                        <select id="apply-device" class="w-full bg-[#21262d] border border-[#30363d] rounded px-3 py-2 text-sm text-white">
                            <option value="">Choose a device...</option>
                            ${devices.map(d => `<option value="${d.device_id}">${d.name} (${d.device_id})</option>`).join('')}
                        </select>
                    </div>
                    
                    <div class="mb-4">
                        <label class="flex items-center">
                            <input type="checkbox" id="apply-restart" checked class="w-4 h-4 text-blue-600 bg-[#21262d] border-[#30363d] rounded">
                            <span class="ml-2 text-sm text-gray-300">Restart device after applying</span>
                        </label>
                    </div>
                    
                    <div class="flex space-x-2">
                        <button id="apply-submit" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded text-sm">
                            Apply Profile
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
        const submitBtn = modal.querySelector('#apply-submit');
        const deviceSelect = modal.querySelector('#apply-device');
        const restartCheck = modal.querySelector('#apply-restart');

        submitBtn.addEventListener('click', async () => {
            const deviceId = deviceSelect.value;
            if (!deviceId) {
                Toast.warning('Please select a device');
                return;
            }

            try {
                await ApiClient.profiles.apply(profile.profile_id, deviceId, restartCheck.checked);
                Toast.success(`Profile applied to device`);
                modal.classList.remove('active');
                setTimeout(() => modal.remove(), 300);
            } catch (error) {
                Toast.error('Failed to apply profile: ' + error.message);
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
     * Spoof profile (randomize fingerprint)
     */
    const spoofProfile = async (profileId) => {
        try {
            Toast.info('Randomizing profile fingerprint...');
            await ApiClient.profiles.spoof(profileId);
            Toast.success('Profile randomized');
            loadProfiles();
        } catch (error) {
            Toast.error('Failed to randomize profile: ' + error.message);
        }
    };

    /**
     * Show edit profile modal
     */
    const showEditModal = (profile) => {
        // This would be a complex form - simplified version
        Toast.info('Edit functionality would open a form here');
    };

    /**
     * Delete profile
     */
    const deleteProfile = async (profileId) => {
        if (!confirm('Are you sure you want to delete this profile?')) {
            return;
        }

        try {
            await ApiClient.profiles.delete(profileId);
            Toast.success('Profile deleted');
            loadProfiles();
        } catch (error) {
            Toast.error('Failed to delete profile: ' + error.message);
        }
    };

    /**
     * Create new profile
     */
    const createProfile = () => {
        // This would open a creation form
        Toast.info('Create profile functionality would open a form');
    };

    /**
     * Randomize all profiles
     */
    const randomizeAll = async () => {
        try {
            Toast.info('Randomizing all profiles...');
            await ApiClient.profiles.randomize();
            Toast.success('All profiles randomized');
            loadProfiles();
        } catch (error) {
            Toast.error('Failed to randomize profiles: ' + error.message);
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        const randomizeBtn = document.getElementById('randomize-all-profiles');
        const createBtn = document.getElementById('create-profile-btn');

        if (randomizeBtn) {
            randomizeBtn.addEventListener('click', randomizeAll);
        }

        if (createBtn) {
            createBtn.addEventListener('click', createProfile);
        }

        // Listen for real-time updates
        SocketClient.on('stealth:fingerprint', (data) => {
            // Update profile if affected
            loadProfiles();
        });
    };

    // Public API
    return {
        init,
        refresh: loadProfiles
    };
})();

// Auto-initialize when module is activated
document.addEventListener('module-changed', (e) => {
    if (e.detail.module === 'profiles') {
        ProfilesModule.init();
    }
});
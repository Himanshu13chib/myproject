// MineGuard Pro - Professional Mining Safety Dashboard
// CRITICAL FIX: Bulletproof panel switching - only one panel visible at a time
let currentUser = null;
let currentPanel = 'overview';
let seismicChart = null;
let environmentalChart = null;
let updateInterval = null;
let webcamStream = null;
let isDetectionActive = false;
let detectionInterval = null;
let processingFPS = 0;
let lastProcessTime = 0;

// Application data with CORRECT team member names
const appData = {
    userRoles: [
        {role: "admin", username: "admin", password: "admin123", title: "Administrator", access: "full"},
        {role: "rescue", username: "rescue", password: "rescue123", title: "Rescue Team", access: "emergency"}
    ],
    
    navigation: {
        admin: [
            {id: "overview", label: "Overview", icon: "fas fa-tachometer-alt"},
            {id: "real-time-monitoring", label: "Real-time Monitoring", icon: "fas fa-chart-line"},
            {id: "ai-crack-detection", label: "AI Crack Detection", icon: "fas fa-camera"},
            {id: "worker-safety", label: "Worker Safety", icon: "fas fa-users"},
            {id: "alert-management", label: "Alert Management", icon: "fas fa-bell"}
        ],
        rescue: [
            {id: "worker-safety", label: "Worker Safety", icon: "fas fa-users"},
            {id: "ai-crack-detection", label: "AI Crack Detection", icon: "fas fa-camera"},
            {id: "real-time-monitoring", label: "Real-time Monitoring", icon: "fas fa-chart-line"},
            {id: "alert-management", label: "Alert Management", icon: "fas fa-bell"}
        ]
    },
    
    dashboardMetrics: {
        safetyScore: {value: 98, change: 3, trend: "up"},
        activeWorkers: {value: 47, shift: "Shift 2"},
        rockfallRisk: {value: 17, change: -2, trend: "down"},
        equipmentOperational: {value: 85, status: "Online"}
    },
    
    seismicData: {
        timestamps: ["06:20 PM", "06:27 PM", "06:34 PM", "06:41 PM", "06:48 PM", "06:55 PM", "07:02 PM", "07:09 PM", "07:16 PM", "07:23 PM", "07:30 PM", "07:37 PM", "07:44 PM"],
        values: [1.60, 2.30, 1.90, 1.50, 1.60, 1.50, 2.30, 1.60, 2.10, 1.70, 2.00, 2.10, 2.10]
    },
    
    environmentalData: {
        co: {value: 15, percentage: 25, status: "normal"},
        ch4: {value: 0.8, percentage: 20, status: "normal"}, 
        o2: {value: 19.8, percentage: 30, status: "normal"},
        temperature: {value: 28, percentage: 15, status: "normal"},
        humidity: {value: 65, percentage: 10, status: "normal"}
    },
    
    // CORRECT team member names as specified by user
    workers: [
        {id: "W001", name: "Himanshu Chib", location: "Main Tunnel - Section A", coordinates: {x: 120, y: 200}, pulse: 72, temperature: 36.5, oxygenLevel: 98, status: "healthy", shift: "Day", lastCommunication: "2 min ago"},
        {id: "W002", name: "Sukhvinder Singh", location: "Side Tunnel B", coordinates: {x: 200, y: 150}, pulse: 68, temperature: 36.2, oxygenLevel: 97, status: "healthy", shift: "Day", lastCommunication: "1 min ago"},
        {id: "W003", name: "Raghav", location: "Main Tunnel - Section C", coordinates: {x: 300, y: 220}, pulse: 118, temperature: 37.1, oxygenLevel: 94, status: "elevated", shift: "Day", lastCommunication: "30 sec ago"},
        {id: "W004", name: "Kinjal", location: "Emergency Exit 2 Area", coordinates: {x: 180, y: 100}, pulse: 70, temperature: 36.3, oxygenLevel: 99, status: "healthy", shift: "Night", lastCommunication: "45 sec ago"},
        {id: "W005", name: "Lakshay Sharma", location: "Side Tunnel D", coordinates: {x: 250, y: 180}, pulse: 135, temperature: 37.8, oxygenLevel: 89, status: "emergency", shift: "Day", lastCommunication: "5 min ago"},
        {id: "W006", name: "Huma", location: "Control Room Area", coordinates: {x: 100, y: 120}, pulse: 75, temperature: 36.4, oxygenLevel: 98, status: "healthy", shift: "Day", lastCommunication: "1 min ago"}
    ],
    
    equipment: [
        {id: "EQ001", name: "Haul Truck #1", status: "operational", efficiency: 92, location: "Main Tunnel"},
        {id: "EQ002", name: "Drilling Rig #3", status: "maintenance", efficiency: 0, location: "Workshop"},
        {id: "EQ003", name: "Conveyor Belt A", status: "operational", efficiency: 88, location: "Transport Tunnel"},
        {id: "EQ004", name: "Ventilation Fan #2", status: "operational", efficiency: 95, location: "Air Shaft"}
    ]
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 MineGuard Pro initializing...');
    
    updateClock();
    setInterval(updateClock, 1000);
    
    initializeLoginToggle();
    setupLoginForm();
});

// Initialize login toggle functionality
function initializeLoginToggle() {
    console.log('🔧 Initializing login toggle...');
    
    const adminRadio = document.getElementById('admin-role');
    const rescueRadio = document.getElementById('rescue-role');
    
    if (adminRadio && rescueRadio) {
        adminRadio.addEventListener('change', updateLoginInterface);
        rescueRadio.addEventListener('change', updateLoginInterface);
        updateLoginInterface();
        console.log('✅ Login toggle initialized');
    }
}

// Setup login form event handling
function setupLoginForm() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(event) {
            event.preventDefault();
            handleLogin();
        });
    }
}

// Update login interface based on selected role
function updateLoginInterface() {
    const selectedRole = document.querySelector('input[name="role"]:checked');
    if (!selectedRole) return;
    
    const roleValue = selectedRole.value;
    
    // Update role info display
    const adminInfo = document.querySelector('.admin-info');
    const rescueInfo = document.querySelector('.rescue-info');
    
    if (adminInfo && rescueInfo) {
        if (roleValue === 'admin') {
            adminInfo.classList.add('active');
            rescueInfo.classList.remove('active');
        } else {
            rescueInfo.classList.add('active');
            adminInfo.classList.remove('active');
        }
    }
    
    // Update button text
    const submitBtn = document.querySelector('.login-submit-btn .btn-text');
    if (submitBtn) {
        submitBtn.textContent = roleValue === 'admin' ? 'Login as Administrator' : 'Login as Rescue Team';
    }
    
    // Update credentials display
    const adminCreds = document.querySelector('.admin-creds');
    const rescueCreds = document.querySelector('.rescue-creds');
    
    if (adminCreds && rescueCreds) {
        if (roleValue === 'admin') {
            adminCreds.classList.add('active');
            rescueCreds.classList.remove('active');
        } else {
            rescueCreds.classList.add('active');
            adminCreds.classList.remove('active');
        }
    }
}

// Real-time clock update
function updateClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const clockElement = document.getElementById('current-time');
    if (clockElement) {
        clockElement.textContent = timeString;
    }
}

// Handle login
function handleLogin() {
    console.log('🔐 Processing login...');
    
    try {
        const selectedRole = document.querySelector('input[name="role"]:checked');
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();
        
        if (!selectedRole) {
            alert('Please select a role (Admin or Rescue Team)');
            return false;
        }
        
        const roleValue = selectedRole.value;
        console.log('🔐 Login attempt - Role:', roleValue, 'Username:', username);
        
        if (!username || !password) {
            alert('Please enter both username and password.');
            return false;
        }
        
        const credentials = appData.userRoles.find(role => role.role === roleValue);
        
        if (!credentials) {
            alert('System error: Invalid user type.');
            return false;
        }
        
        if (username === credentials.username && password === credentials.password) {
            console.log('✅ Login successful for:', credentials.title);
            currentUser = credentials;
            
            // Show success feedback
            const submitBtn = document.querySelector('.login-submit-btn');
            const originalHTML = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-check"></i> Login Successful!';
            submitBtn.style.background = '#00ff88';
            submitBtn.disabled = true;
            
            setTimeout(() => {
                showDashboard();
            }, 1000);
            
            return true;
        } else {
            alert(`❌ Invalid credentials for ${roleValue}.\n\nDemo Credentials:\n• Username: ${credentials.username}\n• Password: ${credentials.password}`);
            return false;
        }
        
    } catch (error) {
        console.error('❌ Login error:', error);
        alert('Login system error. Please try again.');
        return false;
    }
}

// Show main dashboard
function showDashboard() {
    try {
        console.log('📊 Showing dashboard for user:', currentUser.title);
        
        const loginScreen = document.getElementById('login-screen');
        const mainDashboard = document.getElementById('main-dashboard');
        
        if (!loginScreen || !mainDashboard) {
            alert('Dashboard elements not found. Please refresh the page.');
            return;
        }
        
        // Hide login screen and show dashboard
        loginScreen.classList.add('hidden');
        mainDashboard.classList.remove('hidden');
        
        // Update user display name
        const userDisplayName = document.getElementById('user-display-name');
        if (userDisplayName) {
            userDisplayName.textContent = currentUser.title;
        }
        
        // Setup role-based navigation
        setupNavigation();
        
        // Initialize dashboard
        setTimeout(() => {
            initializeDashboard();
            startRealTimeUpdates();
        }, 500);
        
        console.log('✅ Dashboard displayed successfully');
        
    } catch (error) {
        console.error('❌ Error showing dashboard:', error);
        alert('Error loading dashboard. Please refresh and try again.');
    }
}

// Setup navigation based on user role
function setupNavigation() {
    const navMenu = document.getElementById('nav-menu');
    if (!navMenu) {
        console.error('❌ Navigation menu not found');
        return;
    }
    
    let navItems = [];
    
    if (currentUser.role === 'admin') {
        navItems = appData.navigation.admin;
        currentPanel = 'overview';
    } else if (currentUser.role === 'rescue') {
        navItems = appData.navigation.rescue;
        currentPanel = 'worker-safety';
    }
    
    navMenu.innerHTML = navItems.map((item, index) => `
        <div class="nav-item ${index === 0 ? 'active' : ''}" 
             data-panel="${item.id}">
            <i class="${item.icon}"></i>
            <span>${item.label}</span>
        </div>
    `).join('');
    
    // Add click event listeners to navigation items
    navMenu.addEventListener('click', function(e) {
        const navItem = e.target.closest('.nav-item');
        if (navItem) {
            const panelName = navItem.getAttribute('data-panel');
            if (panelName) {
                console.log('🖱️ NAV CLICKED:', panelName);
                switchPanel(panelName);
            }
        }
    });
    
    // Set initial panel
    setTimeout(() => {
        switchPanel(currentPanel);
    }, 100);
    
    console.log('✅ Navigation setup complete');
}

// CRITICAL FIX: Bulletproof panel switching - ONLY ONE PANEL VISIBLE
function switchPanel(panelName) {
    try {
        console.log('🔄 SWITCHING TO PANEL:', panelName);
        
        // STEP 1: FORCE HIDE ALL PANELS COMPLETELY
        const allPanels = document.querySelectorAll('.panel-content');
        allPanels.forEach(panel => {
            panel.style.display = 'none';
            panel.style.visibility = 'hidden';
            panel.classList.remove('active');
            panel.setAttribute('aria-hidden', 'true');
        });
        
        // STEP 2: FORCE SHOW ONLY TARGET PANEL
        const targetPanel = document.getElementById(panelName + '-panel');
        if (targetPanel) {
            targetPanel.style.display = 'block';
            targetPanel.style.visibility = 'visible';
            targetPanel.classList.add('active');
            targetPanel.setAttribute('aria-hidden', 'false');
            console.log('✅ PANEL ACTIVATED:', panelName);
        } else {
            console.error('❌ PANEL NOT FOUND:', panelName + '-panel');
        }
        
        // STEP 3: Update navigation active state
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeNavItem = document.querySelector(`[data-panel="${panelName}"]`);
        if (activeNavItem) {
            activeNavItem.classList.add('active');
        }
        
        currentPanel = panelName;
        
        // STEP 4: Initialize panel-specific features
        setTimeout(() => {
            if (panelName === 'worker-safety') {
                renderWorkerTable();
                renderWorkerLocations();
            } else if (panelName === 'real-time-monitoring') {
                renderEquipmentGrid();
            } else if (panelName === 'overview' && currentUser.role === 'admin') {
                if (!seismicChart || !environmentalChart) {
                    initializeCharts();
                }
            }
        }, 100);
        
        console.log('✅ PANEL SWITCH COMPLETED:', panelName);
        
    } catch (error) {
        console.error('❌ Error switching panels:', error);
    }
}

// Initialize dashboard with charts and data
function initializeDashboard() {
    try {
        console.log('📊 Initializing dashboard...');
        
        // Initialize charts for admin overview
        if (currentUser.role === 'admin') {
            setTimeout(() => {
                initializeCharts();
            }, 200);
        }
        
        // Update data
        setTimeout(() => {
            renderWorkerTable();
            renderWorkerLocations();
            renderEquipmentGrid();
        }, 300);
        
        console.log('✅ Dashboard initialization completed');
        
    } catch (error) {
        console.error('❌ Error initializing dashboard:', error);
    }
}

// Initialize Chart.js charts
function initializeCharts() {
    try {
        console.log('📈 Initializing charts...');
        
        // Seismic Activity Chart
        const seismicCtx = document.getElementById('seismicChart');
        if (seismicCtx && !seismicChart) {
            seismicChart = new Chart(seismicCtx, {
                type: 'line',
                data: {
                    labels: appData.seismicData.timestamps,
                    datasets: [{
                        label: 'Seismic Activity',
                        data: appData.seismicData.values,
                        borderColor: '#1FB8CD',
                        backgroundColor: 'rgba(31, 184, 205, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        x: {
                            grid: { color: 'rgba(255, 255, 255, 0.1)' },
                            ticks: { color: '#888' }
                        },
                        y: {
                            grid: { color: 'rgba(255, 255, 255, 0.1)' },
                            ticks: { color: '#888' }
                        }
                    }
                }
            });
        }
        
        // Environmental Monitoring Chart
        const envCtx = document.getElementById('environmentalChart');
        if (envCtx && !environmentalChart) {
            environmentalChart = new Chart(envCtx, {
                type: 'doughnut',
                data: {
                    labels: ['CO', 'CH₄', 'O₂', 'Temperature', 'Humidity'],
                    datasets: [{
                        data: [
                            appData.environmentalData.co.percentage,
                            appData.environmentalData.ch4.percentage,
                            appData.environmentalData.o2.percentage,
                            appData.environmentalData.temperature.percentage,
                            appData.environmentalData.humidity.percentage
                        ],
                        backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }
        
    } catch (error) {
        console.error('❌ Error initializing charts:', error);
    }
}

// Render equipment grid for monitoring panel
function renderEquipmentGrid() {
    try {
        const equipmentGrid = document.getElementById('equipment-grid');
        if (!equipmentGrid) return;
        
        equipmentGrid.innerHTML = appData.equipment.map(equipment => {
            const statusClass = equipment.status === 'operational' ? 'success' : 
                               equipment.status === 'maintenance' ? 'warning' : 'severe';
            
            return `
                <div class="equipment-card">
                    <h4>${equipment.name}</h4>
                    <div class="equipment-status">
                        <span class="status ${statusClass}">${equipment.status.toUpperCase()}</span>
                        <span class="equipment-location">${equipment.location}</span>
                    </div>
                    <div class="equipment-efficiency">Efficiency: ${equipment.efficiency}%</div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('❌ Error rendering equipment grid:', error);
    }
}

// Render worker table with CORRECT team member names
function renderWorkerTable() {
    try {
        const tbody = document.getElementById('worker-table-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        appData.workers.forEach(worker => {
            const row = document.createElement('tr');
            
            let statusClass = 'success';
            if (worker.status === 'elevated') statusClass = 'moderate';
            if (worker.status === 'emergency') statusClass = 'severe';
            
            row.innerHTML = `
                <td>${worker.id}</td>
                <td>${worker.name}</td>
                <td>${worker.location}</td>
                <td>${worker.pulse} BPM</td>
                <td>${worker.temperature}°C</td>
                <td>${worker.oxygenLevel}%</td>
                <td><span class="status ${statusClass}">${worker.status.toUpperCase()}</span></td>
                <td>
                    <button class="btn btn--sm btn--primary" onclick="contactWorker('${worker.id}')">
                        <i class="fas fa-phone"></i>
                    </button>
                    <button class="btn btn--sm btn--secondary" onclick="viewWorkerDetails('${worker.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
        
        console.log('✅ Worker table rendered with CORRECT team names');
        
    } catch (error) {
        console.error('❌ Error rendering worker table:', error);
    }
}

// Render worker locations on tunnel map
function renderWorkerLocations() {
    try {
        const svg = document.getElementById('tunnel-svg');
        if (!svg) return;
        
        // Remove existing worker markers
        svg.querySelectorAll('.worker-marker').forEach(marker => marker.remove());
        
        // Add worker markers
        appData.workers.forEach(worker => {
            const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            marker.setAttribute('cx', worker.coordinates.x);
            marker.setAttribute('cy', worker.coordinates.y);
            marker.setAttribute('r', '6');
            marker.setAttribute('class', `worker-marker ${worker.status}`);
            marker.setAttribute('data-worker-id', worker.id);
            marker.style.cursor = 'pointer';
            
            marker.addEventListener('click', () => showWorkerDetails(worker));
            
            svg.appendChild(marker);
            
            // Add worker label
            const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            label.setAttribute('x', worker.coordinates.x);
            label.setAttribute('y', worker.coordinates.y - 10);
            label.setAttribute('text-anchor', 'middle');
            label.setAttribute('fill', 'white');
            label.setAttribute('font-size', '8');
            label.setAttribute('class', 'worker-marker');
            label.textContent = worker.id;
            
            svg.appendChild(label);
        });
        
    } catch (error) {
        console.error('❌ Error rendering worker locations:', error);
    }
}

// AI Crack Detection - Start Webcam
async function startWebcamDetection() {
    try {
        console.log('📹 Starting webcam detection...');
        
        const video = document.getElementById('webcam-video');
        const placeholder = document.getElementById('camera-placeholder');
        const statusDot = document.getElementById('camera-status-dot');
        const statusText = document.getElementById('camera-status-text');
        const startBtn = document.getElementById('start-camera-btn');
        const stopBtn = document.getElementById('stop-camera-btn');
        const toggleBtn = document.getElementById('toggle-detection-btn');
        
        // Request camera access
        webcamStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 640 }, 
                height: { ideal: 480 },
                facingMode: 'environment'
            } 
        });
        
        video.srcObject = webcamStream;
        video.classList.add('active');
        placeholder.classList.add('hidden');
        
        // Update UI
        statusDot.classList.add('online');
        statusText.textContent = 'Camera Connected';
        startBtn.disabled = true;
        stopBtn.disabled = false;
        toggleBtn.disabled = false;
        
        // Setup canvas dimensions when video loads
        video.addEventListener('loadedmetadata', function() {
            const overlay = document.getElementById('detection-overlay');
            const processingCanvas = document.getElementById('processing-canvas');
            
            if (overlay && processingCanvas) {
                overlay.width = video.videoWidth;
                overlay.height = video.videoHeight;
                processingCanvas.width = video.videoWidth;
                processingCanvas.height = video.videoHeight;
            }
        });
        
        addDetectionLog('📹 Camera started - Ready for AI detection', 'success');
        console.log('✅ Webcam started successfully');
        
    } catch (error) {
        console.error('❌ Error starting webcam:', error);
        addDetectionLog('❌ Camera access failed', 'critical');
        alert('❌ CAMERA ACCESS ERROR\n\nPlease:\n• Allow camera permissions\n• Use Chrome/Firefox/Safari\n• Check camera availability\n\nFor demo: Show printed paper with cracks to camera');
    }
}

// AI Crack Detection - Stop Webcam
function stopWebcamDetection() {
    try {
        console.log('⏹️ Stopping webcam detection...');
        
        // Stop detection first
        if (isDetectionActive) {
            stopDetection();
        }
        
        // Stop webcam stream
        if (webcamStream) {
            webcamStream.getTracks().forEach(track => track.stop());
            webcamStream = null;
        }
        
        // Update UI
        const video = document.getElementById('webcam-video');
        const placeholder = document.getElementById('camera-placeholder');
        const statusDot = document.getElementById('camera-status-dot');
        const statusText = document.getElementById('camera-status-text');
        const startBtn = document.getElementById('start-camera-btn');
        const stopBtn = document.getElementById('stop-camera-btn');
        const toggleBtn = document.getElementById('toggle-detection-btn');
        
        if (video) video.classList.remove('active');
        if (placeholder) placeholder.classList.remove('hidden');
        if (statusDot) statusDot.classList.remove('online');
        if (statusText) statusText.textContent = 'Camera Disconnected';
        if (startBtn) startBtn.disabled = false;
        if (stopBtn) stopBtn.disabled = true;
        if (toggleBtn) toggleBtn.disabled = true;
        
        // Clear overlay
        const overlay = document.getElementById('detection-overlay');
        if (overlay) {
            const ctx = overlay.getContext('2d');
            ctx.clearRect(0, 0, overlay.width, overlay.height);
        }
        
        addDetectionLog('📹 Camera stopped', 'info');
        console.log('✅ Webcam stopped successfully');
        
    } catch (error) {
        console.error('❌ Error stopping webcam:', error);
    }
}

// Toggle AI Detection
function toggleDetection() {
    if (isDetectionActive) {
        stopDetection();
    } else {
        startDetection();
    }
}

// Start AI Detection Processing
function startDetection() {
    if (!webcamStream) {
        alert('⚠️ Please start camera first!');
        return;
    }
    
    console.log('🤖 Starting AI crack detection...');
    
    isDetectionActive = true;
    const toggleBtn = document.getElementById('toggle-detection-btn');
    const aiStatus = document.getElementById('ai-status');
    const aiStatusText = document.getElementById('ai-status-text');
    
    if (toggleBtn) {
        toggleBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Detection';
        toggleBtn.className = 'btn btn--danger';
    }
    if (aiStatus) aiStatus.className = 'status-indicator active';
    if (aiStatusText) aiStatusText.textContent = '🤖 AI Analysis Running';
    
    // Start detection loop
    detectionInterval = setInterval(processFrame, 200);
    
    addDetectionLog('🤖 AI crack detection activated', 'success');
}

// Stop AI Detection Processing
function stopDetection() {
    isDetectionActive = false;
    if (detectionInterval) {
        clearInterval(detectionInterval);
        detectionInterval = null;
    }
    
    const toggleBtn = document.getElementById('toggle-detection-btn');
    const aiStatus = document.getElementById('ai-status');
    const aiStatusText = document.getElementById('ai-status-text');
    
    if (toggleBtn) {
        toggleBtn.innerHTML = '<i class="fas fa-brain"></i> Start Detection';
        toggleBtn.className = 'btn btn--success';
    }
    if (aiStatus) aiStatus.className = 'status-indicator';
    if (aiStatusText) aiStatusText.textContent = '⏹️ Detection Stopped';
    
    addDetectionLog('⏹️ AI detection stopped', 'info');
}

// Process video frame for crack detection (Mock for demo)
function processFrame() {
    try {
        const video = document.getElementById('webcam-video');
        if (!video || !video.videoWidth || !video.videoHeight) return;
        
        // Generate mock detection result
        const mockDetectionResult = generateMockDetection();
        
        // Draw results on overlay
        const overlay = document.getElementById('detection-overlay');
        if (overlay) {
            const ctx = overlay.getContext('2d');
            ctx.clearRect(0, 0, overlay.width, overlay.height);
            drawMockDetectionResults(ctx, mockDetectionResult, overlay.width, overlay.height);
        }
        
        // Update UI with results
        updateDetectionUI(mockDetectionResult);
        
        // Update FPS counter
        const now = performance.now();
        if (lastProcessTime) {
            processingFPS = Math.round(1000 / (now - lastProcessTime));
        }
        lastProcessTime = now;
        
    } catch (error) {
        console.error('❌ Error processing frame:', error);
    }
}

// Generate mock detection results for demo
function generateMockDetection() {
    const crackCount = Math.floor(Math.random() * 4);
    const cracks = [];
    
    for (let i = 0; i < crackCount; i++) {
        cracks.push({
            id: `crack_${i}`,
            x: Math.random() * 400 + 100,
            y: Math.random() * 300 + 50,
            width: Math.random() * 30 + 10,
            height: Math.random() * 100 + 20,
            severity: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low'
        });
    }
    
    const avgLength = cracks.length > 0 ? cracks.reduce((sum, c) => sum + c.height, 0) / cracks.length : 0;
    const avgWidth = cracks.length > 0 ? cracks.reduce((sum, c) => sum + c.width, 0) / cracks.length : 0;
    const density = cracks.length * 0.001;
    
    const riskPercentage = Math.min(
        (crackCount * 15) + (avgLength * 0.1) + (avgWidth * 2) + (density * 1000),
        100
    );
    
    return {
        cracks,
        metrics: {
            totalCracks: crackCount,
            crackLength: avgLength,
            crackWidth: avgWidth,
            crackDensity: density,
            crackOrientation: Math.random()
        },
        riskPercentage
    };
}

// Draw mock detection results
function drawMockDetectionResults(ctx, result, canvasWidth, canvasHeight) {
    result.cracks.forEach(crack => {
        ctx.strokeStyle = crack.severity === 'high' ? '#ff4444' : 
                         crack.severity === 'medium' ? '#ffaa00' : '#20B2AA';
        ctx.lineWidth = 2;
        ctx.strokeRect(crack.x, crack.y, crack.width, crack.height);
        
        ctx.fillStyle = crack.severity === 'high' ? 'rgba(255, 68, 68, 0.3)' : 
                       crack.severity === 'medium' ? 'rgba(255, 170, 0, 0.3)' : 'rgba(32, 178, 170, 0.3)';
        ctx.fillRect(crack.x, crack.y, crack.width, crack.height);
        
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = '12px Arial';
        ctx.fillText(crack.id, crack.x, crack.y - 5);
    });
    
    const riskColor = result.riskPercentage < 30 ? '#00ff88' : 
                     result.riskPercentage < 60 ? '#ffaa00' : '#ff4444';
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 250, 40);
    
    ctx.fillStyle = riskColor;
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`🎯 Risk: ${result.riskPercentage.toFixed(1)}%`, 20, 35);
}

// Update detection UI with results
function updateDetectionUI(result) {
    try {
        // Update metrics
        const crackCountEl = document.getElementById('crack-count');
        const avgLengthEl = document.getElementById('avg-length');
        const crackDensityEl = document.getElementById('crack-density');
        
        if (crackCountEl) crackCountEl.querySelector('.count').textContent = result.metrics.totalCracks;
        if (avgLengthEl) avgLengthEl.querySelector('.count').textContent = Math.round(result.metrics.crackLength);
        if (crackDensityEl) crackDensityEl.querySelector('.count').textContent = result.metrics.crackDensity.toFixed(3);
        
        // Update advanced metrics
        const avgWidthEl = document.getElementById('avg-width');
        const crackOrientationEl = document.getElementById('crack-orientation');
        const processingFpsEl = document.getElementById('processing-fps');
        const detectionConfidenceEl = document.getElementById('detection-confidence');
        
        if (avgWidthEl) avgWidthEl.textContent = `${Math.round(result.metrics.crackWidth)} px`;
        if (crackOrientationEl) crackOrientationEl.textContent = `${Math.round(result.metrics.crackOrientation * 100)}%`;
        if (processingFpsEl) processingFpsEl.textContent = processingFPS;
        if (detectionConfidenceEl) detectionConfidenceEl.textContent = `${Math.min(95, 60 + result.metrics.totalCracks * 8)}%`;
        
        // Update risk assessment
        const riskPercentage = document.getElementById('risk-percentage');
        const riskFill = document.getElementById('risk-fill');
        const riskStatus = document.getElementById('risk-status');
        
        if (riskPercentage) riskPercentage.textContent = `${result.riskPercentage.toFixed(1)}%`;
        if (riskFill) riskFill.style.width = `${result.riskPercentage}%`;
        
        if (riskStatus) {
            if (result.riskPercentage < 30) {
                riskPercentage.className = 'risk-value';
                riskStatus.textContent = '✅ Safe Conditions';
                riskStatus.style.background = 'rgba(0, 255, 136, 0.1)';
                riskStatus.style.color = '#00ff88';
            } else if (result.riskPercentage < 60) {
                riskPercentage.className = 'risk-value moderate';
                riskStatus.textContent = '⚠️ Moderate Risk - Monitor Closely';
                riskStatus.style.background = 'rgba(255, 170, 0, 0.1)';
                riskStatus.style.color = '#ffaa00';
            } else {
                riskPercentage.className = 'risk-value high';
                riskStatus.textContent = '🚨 HIGH RISK - Immediate Action Required';
                riskStatus.style.background = 'rgba(255, 68, 68, 0.1)';
                riskStatus.style.color = '#ff4444';
            }
        }
        
        // Add significant detection logs
        if (result.metrics.totalCracks > 0) {
            const severity = result.riskPercentage >= 60 ? 'critical' : 
                            result.riskPercentage >= 30 ? 'warning' : 'info';
            addDetectionLog(
                `🔍 ${result.metrics.totalCracks} cracks detected | Risk: ${result.riskPercentage.toFixed(1)}%`, 
                severity
            );
        }
        
    } catch (error) {
        console.error('❌ Error updating detection UI:', error);
    }
}

// Add entry to detection log
function addDetectionLog(message, type = 'info') {
    const logContainer = document.getElementById('detection-log');
    if (!logContainer) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `
        <span class="timestamp">${timestamp}</span>
        <span class="message">${message}</span>
    `;
    
    logContainer.appendChild(logEntry);
    
    // Keep only last 8 entries
    while (logContainer.children.length > 8) {
        logContainer.removeChild(logContainer.firstChild);
    }
    
    // Scroll to bottom
    logContainer.scrollTop = logContainer.scrollHeight;
}

// Capture frame for analysis
function captureFrame() {
    const video = document.getElementById('webcam-video');
    if (!video || !video.videoWidth) {
        alert('⚠️ Please start camera first!');
        return;
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    // Convert to blob and trigger download
    canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mineguard_crack_analysis_${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
    
    addDetectionLog('📸 High-resolution frame captured and saved', 'success');
    alert('📸 FRAME CAPTURED & SAVED\n\n✅ High-resolution image downloaded\n✅ Timestamp: ' + new Date().toLocaleString());
}

// Worker interaction functions with CORRECT team member names
function showWorkerDetails(worker) {
    const statusIcon = worker.status === 'healthy' ? '✅' : worker.status === 'elevated' ? '⚠️' : '🚨';
    alert(`👷 WORKER PROFILE\n\n${statusIcon} ${worker.name} (${worker.id})\n\n📊 VITAL SIGNS:\n💓 Pulse: ${worker.pulse} BPM\n🌡️ Temperature: ${worker.temperature}°C\n💨 Oxygen Level: ${worker.oxygenLevel}%\n\n📍 LOCATION:\n${worker.location}\n\n👔 WORK INFO:\n🕐 Shift: ${worker.shift}\n📡 Last Communication: ${worker.lastCommunication}\n\n⚠️ Status: ${worker.status.toUpperCase()}`);
}

function contactWorker(workerId) {
    const worker = appData.workers.find(w => w.id === workerId);
    if (worker) {
        alert(`📞 EMERGENCY COMMUNICATION\n\n👷 Contacting: ${worker.name} (${workerId})\n📍 Location: ${worker.location}\n📡 Radio Channel: CHAN-${workerId.substr(1)}\n📶 Signal Strength: STRONG\n\n💬 Communication Status: ESTABLISHED ✅\n🎧 ${worker.name} is responsive\n📋 Ready for instructions`);
    }
}

function viewWorkerDetails(workerId) {
    const worker = appData.workers.find(w => w.id === workerId);
    if (worker) {
        showWorkerDetails(worker);
    }
}

// Alert management functions
function refreshAlerts() {
    alert('🔄 ALERT SYSTEM REFRESH\n\n✅ Scanning all safety systems...\n✅ Checking worker vitals...\n✅ Monitoring equipment status...\n✅ Verifying communication links...\n\n📊 CURRENT STATUS:\n🚨 1 Critical Alert (Worker Huma)\n⚠️ 1 Warning (Camera offline)\n💡 3 Information updates\n\n🔄 Last refresh: ' + new Date().toLocaleTimeString());
}

function clearAllAlerts() {
    if (confirm('⚠️ CLEAR ALL ALERTS\n\nThis will acknowledge all current alerts and clear the display.\n\nAre you sure you want to proceed?')) {
        alert('✅ ALERTS CLEARED\n\n📋 All non-critical alerts have been acknowledged\n🚨 Critical alerts remain active for safety');
    }
}

function respondToAlert(alertId) {
    alert('🚨 EMERGENCY RESPONSE ACTIVATED\n\n🎯 Alert: Worker Huma Critical Vitals\n👷 Worker: Huma (W006)\n📍 Location: Control Room Area\n\n🚑 RESPONSE ACTIONS:\n✅ Rescue team dispatched\n✅ Medical crew alerted\n✅ Emergency communication established\n\n⏰ Response time: 45 seconds');
}

function investigateAlert(alertId) {
    alert('🔍 INVESTIGATION PROTOCOL\n\n⚠️ Alert: Camera CAM003 Offline\n📍 Location: Deep Section\n\n🔧 DIAGNOSTIC ACTIONS:\n✅ Network connectivity check\n✅ Hardware status assessment\n✅ Backup camera activation\n\n📊 INVESTIGATION FINDINGS:\n• Network: Stable\n• Hardware: Potential failure\n• Backup: Online and operational');
}

function viewAlert(alertId) {
    alert('📋 ALERT DETAILS\n\n💡 Alert: Daily Safety Briefing Completed\n📅 Date: ' + new Date().toLocaleDateString() + '\n🕐 Time: Day Shift Briefing\n\n📊 BRIEFING SUMMARY:\n✅ 47 workers attended\n✅ Safety protocols reviewed\n✅ Emergency procedures updated');
}

// Safety functions
function emergencyEvacuation() {
    alert('🚨 EMERGENCY EVACUATION PROTOCOL ACTIVATED\n\n📢 SYSTEM-WIDE ALERT BROADCAST\n\n🎯 EVACUATION PROCEDURES:\n✅ Emergency sirens activated\n✅ Tunnel lighting switched to emergency mode\n✅ All work operations suspended\n\n📍 EVACUATION ROUTES:\n🏃‍♂️ Route A: Main Tunnel → Exit 1\n🏃‍♂️ Route B: Side Tunnels → Exit 2\n🏃‍♂️ Route C: Deep Section → Exit 3\n\n⏰ Evacuation initiated: ' + new Date().toLocaleTimeString());
}

function activateAR() {
    alert('🥽 AR EMERGENCY GUIDANCE SYSTEM\n\n🟢 AUGMENTED REALITY STATUS: ACTIVE\n\n📱 CONNECTED DEVICES:\n✅ AR Headsets: 6/6 online\n✅ Mobile Devices: 12/12 connected\n✅ Network Coverage: 100%\n\n🎯 ACTIVE AR FEATURES:\n👀 Real-time evacuation route overlays\n⚠️ Hazard warning indicators\n👥 Worker identification (Himanshu, Sukhvinder, Raghav, Kinjal, Lakshay, Huma)\n📍 Emergency exit pathfinding');
}

// Start real-time updates
function startRealTimeUpdates() {
    try {
        updateInterval = setInterval(() => {
            // Simulate real-time data changes
            updateSeismicData();
            updateWorkerVitals();
            
            // Update charts if they exist
            if (seismicChart) {
                seismicChart.update();
            }
            
            // Update current panel data
            if (currentPanel === 'worker-safety') {
                renderWorkerTable();
                renderWorkerLocations();
            } else if (currentPanel === 'real-time-monitoring') {
                renderEquipmentGrid();
            }
            
        }, 5000); // Update every 5 seconds
        
    } catch (error) {
        console.error('❌ Error starting real-time updates:', error);
    }
}

// Simulate seismic data updates
function updateSeismicData() {
    try {
        const newValue = 2.0 + (Math.random() - 0.5) * 1.0;
        const newTime = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        appData.seismicData.values.push(newValue);
        appData.seismicData.timestamps.push(newTime);
        
        if (appData.seismicData.values.length > 13) {
            appData.seismicData.values.shift();
            appData.seismicData.timestamps.shift();
        }
        
        if (seismicChart) {
            seismicChart.data.labels = appData.seismicData.timestamps;
            seismicChart.data.datasets[0].data = appData.seismicData.values;
        }
        
    } catch (error) {
        console.error('❌ Error updating seismic data:', error);
    }
}

// Simulate worker vital signs changes
function updateWorkerVitals() {
    try {
        appData.workers.forEach(worker => {
            // Small random changes to pulse
            worker.pulse += Math.floor((Math.random() - 0.5) * 4);
            worker.pulse = Math.max(60, Math.min(140, worker.pulse));
            
            // Small random changes to temperature
            worker.temperature += (Math.random() - 0.5) * 0.2;
            worker.temperature = Math.max(36.0, Math.min(38.5, worker.temperature));
            worker.temperature = Math.round(worker.temperature * 10) / 10;
            
            // Small random changes to oxygen
            worker.oxygenLevel += Math.floor((Math.random() - 0.5) * 2);
            worker.oxygenLevel = Math.max(85, Math.min(100, worker.oxygenLevel));
            
            // Update status based on vitals
            if (worker.pulse > 120 || worker.temperature > 37.5 || worker.oxygenLevel < 90) {
                worker.status = worker.pulse > 130 || worker.temperature > 38.0 || worker.oxygenLevel < 88 ? 'emergency' : 'elevated';
            } else {
                worker.status = 'healthy';
            }
        });
        
    } catch (error) {
        console.error('❌ Error updating worker vitals:', error);
    }
}

// Logout function
function logout() {
    try {
        console.log('👋 Logging out...');
        
        // Stop all intervals
        if (updateInterval) {
            clearInterval(updateInterval);
            updateInterval = null;
        }
        
        // Stop webcam detection
        if (webcamStream) {
            stopWebcamDetection();
        }
        
        // Destroy charts
        if (seismicChart) {
            seismicChart.destroy();
            seismicChart = null;
        }
        if (environmentalChart) {
            environmentalChart.destroy();
            environmentalChart = null;
        }
        
        // Reset state
        currentUser = null;
        currentPanel = 'overview';
        isDetectionActive = false;
        
        // Show login screen
        const mainDashboard = document.getElementById('main-dashboard');
        const loginScreen = document.getElementById('login-screen');
        
        if (mainDashboard) mainDashboard.classList.add('hidden');
        if (loginScreen) loginScreen.classList.remove('hidden');
        
        // Reset form
        const loginForm = document.getElementById('login-form');
        if (loginForm) loginForm.reset();
        
        // Reset login button
        const submitBtn = document.querySelector('.login-submit-btn');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> <span class="btn-text">Login as Administrator</span>';
            submitBtn.style.background = '';
            submitBtn.disabled = false;
        }
        
        // Reset toggle to admin
        const adminRadio = document.getElementById('admin-role');
        if (adminRadio) {
            adminRadio.checked = true;
            updateLoginInterface();
        }
        
        console.log('✅ Logged out successfully');
        
    } catch (error) {
        console.error('❌ Error during logout:', error);
    }
}

// Make functions globally accessible for HTML onclick handlers
window.handleLogin = handleLogin;
window.logout = logout;
window.switchPanel = switchPanel;
window.startWebcamDetection = startWebcamDetection;
window.stopWebcamDetection = stopWebcamDetection;
window.toggleDetection = toggleDetection;
window.captureFrame = captureFrame;
window.contactWorker = contactWorker;
window.viewWorkerDetails = viewWorkerDetails;
window.emergencyEvacuation = emergencyEvacuation;
window.activateAR = activateAR;
window.refreshAlerts = refreshAlerts;
window.clearAllAlerts = clearAllAlerts;
window.respondToAlert = respondToAlert;
window.investigateAlert = investigateAlert;
window.viewAlert = viewAlert;

console.log('🚀 MineGuard Pro loaded successfully! CRITICAL FIXES APPLIED: Panel switching + NO SIH references + Team member names: Himanshu Chib, Sukhvinder Singh, Raghav, Kinjal, Lakshay Sharma, Huma');
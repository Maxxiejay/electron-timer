// Timer state
let timerInterval = null;
let timeRemaining = 0;
let isRunning = false;
let isPaused = false;

// DOM elements
const timerDisplay = document.getElementById('timerDisplay');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const setTimerBtn = document.getElementById('setTimerBtn');
const saveBtn = document.getElementById('saveBtn');
const saveName = document.getElementById('saveName');
const themeToggle = document.getElementById('themeToggle');
const statusMessage = document.getElementById('statusMessage');
const savedCountdowns = document.getElementById('savedCountdowns');

// Time input elements
const hoursInput = document.getElementById('hours');
const minutesInput = document.getElementById('minutes');
const secondsInput = document.getElementById('seconds');

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    updateDisplay();
    setupEventListeners();
    showStatus('Timer ready!', 'info');
});

// Event listeners
function setupEventListeners() {
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);
    setTimerBtn.addEventListener('click', setTimer);
    saveBtn.addEventListener('click', saveCurrentTimer);
    themeToggle.addEventListener('click', toggleTheme);
    
    // Input validation
    [hoursInput, minutesInput, secondsInput].forEach(input => {
        input.addEventListener('input', validateInput);
    });
}

// Timer functions
function startTimer() {
    if (timeRemaining <= 0) {
        showStatus('Please set a timer first!', 'error');
        return;
    }
    
    isRunning = true;
    isPaused = false;
    
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    resetBtn.disabled = false;
    
    document.body.classList.add('timer-running');
    
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateDisplay();
        
        if (timeRemaining <= 0) {
            completeTimer();
        }
    }, 1000);
    
    showStatus('Timer started!', 'success');
}

function pauseTimer() {
    if (!isRunning) return;
    
    isRunning = false;
    isPaused = true;
    
    clearInterval(timerInterval);
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    
    document.body.classList.remove('timer-running');
    
    showStatus('Timer paused', 'info');
}

function resetTimer() {
    isRunning = false;
    isPaused = false;
    
    clearInterval(timerInterval);
    
    timeRemaining = 0;
    updateDisplay();
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resetBtn.disabled = true;
    
    document.body.classList.remove('timer-running');
    
    showStatus('Timer reset', 'info');
}

function completeTimer() {
    isRunning = false;
    isPaused = false;
    
    clearInterval(timerInterval);
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resetBtn.disabled = true;
    
    document.body.classList.remove('timer-running');
    
    showStatus('Time\'s up!', 'success');
    
    // Play notification sound (optional)
    playNotificationSound();
}

function setTimer() {
    const hours = parseInt(hoursInput.value) || 0;
    const minutes = parseInt(minutesInput.value) || 0;
    const seconds = parseInt(secondsInput.value) || 0;
    
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    
    if (totalSeconds <= 0) {
        showStatus('Please enter a valid time!', 'error');
        return;
    }
    
    timeRemaining = totalSeconds;
    updateDisplay();
    
    startBtn.disabled = false;
    resetBtn.disabled = false;
    
    showStatus(`Timer set to ${formatTime(totalSeconds)}`, 'success');
}

function updateDisplay() {
    timerDisplay.textContent = formatTime(timeRemaining);
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Input validation
function validateInput(event) {
    const input = event.target;
    const value = parseInt(input.value);
    const max = input.id === 'hours' ? 23 : 59;
    
    if (value > max) {
        input.value = max;
    } else if (value < 0) {
        input.value = 0;
    }
}

// Save/Load functionality
async function saveCurrentTimer() {
    const name = saveName.value.trim();
    if (!name) {
        showStatus('Please enter a name for the countdown', 'error');
        return;
    }
    
    if (timeRemaining <= 0) {
        showStatus('No timer to save!', 'error');
        return;
    }
    
    const countdownData = {
        name: name,
        hours: Math.floor(timeRemaining / 3600),
        minutes: Math.floor((timeRemaining % 3600) / 60),
        seconds: timeRemaining % 60,
        totalSeconds: timeRemaining
    };
    
    try {
        await window.electronAPI.saveCountdown(countdownData);
        await loadSavedCountdowns();
        saveName.value = '';
        showStatus(`"${name}" saved successfully!`, 'success');
    } catch (error) {
        showStatus('Failed to save countdown', 'error');
        console.error('Save error:', error);
    }
}

async function loadSavedCountdowns() {
    try {
        const data = await window.electronAPI.loadData();
        displaySavedCountdowns(data.savedCountdowns || []);
    } catch (error) {
        console.error('Load error:', error);
    }
}

function displaySavedCountdowns(countdowns) {
    savedCountdowns.innerHTML = '';
    
    if (countdowns.length === 0) {
        savedCountdowns.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">No saved countdowns</p>';
        return;
    }
    
    countdowns.forEach((countdown, index) => {
        const item = document.createElement('div');
        item.className = 'saved-item';
        item.innerHTML = `
            <div class="saved-item-info">
                <div class="saved-item-name">${countdown.name}</div>
                <div class="saved-item-time">${formatTime(countdown.totalSeconds)}</div>
            </div>
            <div class="saved-item-actions">
                <button class="btn btn-primary btn-small" onclick="loadSavedTimer(${index})">Load</button>
                <button class="btn btn-danger btn-small" onclick="deleteSavedTimer(${index})">Delete</button>
            </div>
        `;
        savedCountdowns.appendChild(item);
    });
}

async function loadSavedTimer(index) {
    try {
        const data = await window.electronAPI.loadData();
        const countdown = data.savedCountdowns[index];
        
        if (countdown) {
            timeRemaining = countdown.totalSeconds;
            hoursInput.value = countdown.hours;
            minutesInput.value = countdown.minutes;
            secondsInput.value = countdown.seconds;
            
            updateDisplay();
            startBtn.disabled = false;
            resetBtn.disabled = false;
            
            showStatus(`"${countdown.name}" loaded!`, 'success');
        }
    } catch (error) {
        showStatus('Failed to load countdown', 'error');
        console.error('Load error:', error);
    }
}

async function deleteSavedTimer(index) {
    if (confirm('Are you sure you want to delete this saved countdown?')) {
        try {
            await window.electronAPI.deleteCountdown(index);
            await loadSavedCountdowns();
            showStatus('Countdown deleted', 'info');
        } catch (error) {
            showStatus('Failed to delete countdown', 'error');
            console.error('Delete error:', error);
        }
    }
}

// Theme functionality
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    
    const themeIcon = themeToggle.querySelector('.theme-icon');
    themeIcon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    
    // Save theme preference
    saveThemePreference(newTheme);
    showStatus(`Switched to ${newTheme} theme`, 'info');
}

async function saveThemePreference(theme) {
    try {
        const data = await window.electronAPI.loadData();
        data.theme = theme;
        await window.electronAPI.saveData(data);
    } catch (error) {
        console.error('Theme save error:', error);
    }
}

async function loadData() {
    try {
        const data = await window.electronAPI.loadData();
        
        // Apply saved theme
        if (data.theme) {
            document.documentElement.setAttribute('data-theme', data.theme);
            const themeIcon = themeToggle.querySelector('.theme-icon');
            themeIcon.textContent = data.theme === 'dark' ? '☀️' : '🌙';
        }
        
        // Load saved countdowns
        if (data.savedCountdowns) {
            displaySavedCountdowns(data.savedCountdowns);
        }
    } catch (error) {
        console.error('Data load error:', error);
    }
}

// Status messages
function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.classList.add('show');
    
    setTimeout(() => {
        statusMessage.classList.remove('show');
    }, 3000);
}

// Notification sound (optional)
function playNotificationSound() {
    // Create a simple beep sound using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
        console.log('Audio notification not available');
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && !event.target.matches('input')) {
        event.preventDefault();
        if (isRunning) {
            pauseTimer();
        } else if (timeRemaining > 0) {
            startTimer();
        }
    } else if (event.code === 'Escape') {
        resetTimer();
    }
});

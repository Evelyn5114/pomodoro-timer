// Flip clock digits
const minTens = document.getElementById('minTens');
const minOnes = document.getElementById('minOnes');
const secTens = document.getElementById('secTens');
const secOnes = document.getElementById('secOnes');
const progressFill = document.getElementById('progressFill');

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const sessionCountEl = document.getElementById('sessionCount');
const topmostCheck = document.getElementById('topmostCheck');
const modeBtns = document.querySelectorAll('.mode-btn');
const toggleBtns = document.querySelectorAll('.toggle-btn');
const collapsibles = document.querySelectorAll('.collapsible');
const workInput = document.getElementById('workMinutes');
const shortInput = document.getElementById('shortMinutes');
const longInput = document.getElementById('longMinutes');

const COUNTUP_RING_CAP = 60 * 60;

let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let isRunning = false;
let isPaused = false;
let sessionCount = 0;
let currentMode = 'work';
let timerMode = 'countdown'; // 'countdown' | 'countup'

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateFlipDisplay() {
  const m = Math.floor(remainingSeconds / 60);
  const s = remainingSeconds % 60;
  const minStr = String(m).padStart(2, '0');
  const secStr = String(s).padStart(2, '0');
  if (minTens.textContent !== minStr[0]) minTens.textContent = minStr[0];
  if (minOnes.textContent !== minStr[1]) minOnes.textContent = minStr[1];
  if (secTens.textContent !== secStr[0]) secTens.textContent = secStr[0];
  if (secOnes.textContent !== secStr[1]) secOnes.textContent = secStr[1];
}

function updateProgress() {
  let fraction;
  if (timerMode === 'countup') {
    fraction = Math.min(remainingSeconds / COUNTUP_RING_CAP, 1);
  } else {
    fraction = 1 - (totalSeconds > 0 ? remainingSeconds / totalSeconds : 1);
  }
  progressFill.style.width = (fraction * 100) + '%';
}

function updateDisplay() {
  updateFlipDisplay();
  updateProgress();
}

function setTimer(minutes) {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = false;
  totalSeconds = minutes * 60;
  remainingSeconds = totalSeconds;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  startBtn.textContent = '开始';
  updateDisplay();
  document.title = `番茄钟 - ${formatTime(remainingSeconds)}`;
}

function tick() {
  if (timerMode === 'countup') {
    remainingSeconds++;
    updateDisplay();
    document.title = `正计时 - ${formatTime(remainingSeconds)}`;
  } else {
    if (remainingSeconds <= 0) {
      finishTimer();
      return;
    }
    remainingSeconds--;
    updateDisplay();
    document.title = `番茄钟 - ${formatTime(remainingSeconds)}`;
  }
}

function finishTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = false;
  startBtn.textContent = '开始';
  startBtn.disabled = false;
  pauseBtn.disabled = true;

  if (currentMode === 'work') {
    sessionCount++;
    sessionCountEl.textContent = sessionCount;
  }

  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  for (let i = 0; i < 3; i++) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.value = 0.3;
    osc.start(audioCtx.currentTime + i * 0.3);
    osc.stop(audioCtx.currentTime + i * 0.3 + 0.2);
  }

  if (window.electronAPI) {
    const msg = currentMode === 'work' ? '工作完成，休息一下吧！' : '休息结束，继续工作吧！';
    window.electronAPI.notify('番茄钟', msg);
  }

  updateDisplay();
  document.title = '番茄钟 - 时间到！';
}

startBtn.addEventListener('click', () => {
  if (isPaused) {
    // Resume
    isRunning = true;
    isPaused = false;
    startBtn.textContent = '开始';
    pauseBtn.disabled = false;
    timerInterval = setInterval(tick, 1000);
  } else {
    // Start fresh
    isRunning = true;
    isPaused = false;
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    startBtn.textContent = '运行中';
    timerInterval = setInterval(tick, 1000);
  }
});

pauseBtn.addEventListener('click', () => {
  if (!isRunning) return;
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = true;
  startBtn.textContent = '继续';
  startBtn.disabled = false;
  pauseBtn.disabled = true;
});

resetBtn.addEventListener('click', () => {
  if (timerMode === 'countup') {
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;
    isPaused = false;
    remainingSeconds = 0;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    startBtn.textContent = '开始';
    updateDisplay();
    document.title = '正计时 - 00:00';
  } else {
    setTimer(totalSeconds / 60);
  }
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    const minutes = parseInt(btn.dataset.minutes, 10);
    setTimer(minutes);
    if (currentMode === 'work') {
      document.body.classList.remove('mode-break');
      workInput.value = minutes;
    } else if (currentMode === 'short') {
      document.body.classList.add('mode-break');
      shortInput.value = minutes;
    } else {
      document.body.classList.add('mode-break');
      longInput.value = minutes;
    }
  });
});

toggleBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    toggleBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerMode = btn.dataset.timerMode;

    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;
    isPaused = false;
    startBtn.textContent = '开始';
    startBtn.disabled = false;
    pauseBtn.disabled = true;

    if (timerMode === 'countup') {
      remainingSeconds = 0;
      document.body.classList.add('mode-countup');
      document.body.classList.remove('mode-break');
      collapsibles.forEach(el => el.classList.add('hidden'));
      document.title = '正计时 - 00:00';
    } else {
      totalSeconds = parseInt(workInput.value, 10) * 60;
      remainingSeconds = totalSeconds;
      currentMode = 'work';
      document.body.classList.remove('mode-countup', 'mode-break');
      collapsibles.forEach(el => el.classList.remove('hidden'));
      modeBtns.forEach(b => b.classList.remove('active'));
      const workBtn = document.querySelector('.mode-btn[data-mode="work"]');
      if (workBtn) workBtn.classList.add('active');
      document.title = `番茄钟 - ${formatTime(remainingSeconds)}`;
    }
    updateDisplay();
  });
});

topmostCheck.addEventListener('change', () => {
  if (window.electronAPI) {
    window.electronAPI.setAlwaysOnTop(topmostCheck.checked);
  }
});

function clampAndSync(input, min, max) {
  let val = parseInt(input.value, 10);
  if (isNaN(val) || val < min) val = min;
  if (val > max) val = max;
  input.value = val;
  return val;
}

function updateModeButton(mode, minutes) {
  const btn = document.querySelector(`.mode-btn[data-mode="${mode}"]`);
  if (btn) {
    btn.dataset.minutes = minutes;
    btn.textContent = btn.textContent.replace(/\d+/, minutes);
  }
}

function onCustomTimeChange(input, min, max, mode) {
  const minutes = clampAndSync(input, min, max);
  updateModeButton(mode, minutes);
  if (currentMode === mode) {
    setTimer(minutes);
  }
}

workInput.addEventListener('change', () => onCustomTimeChange(workInput, 1, 120, 'work'));
shortInput.addEventListener('change', () => onCustomTimeChange(shortInput, 1, 60, 'short'));
longInput.addEventListener('change', () => onCustomTimeChange(longInput, 1, 60, 'long'));

// Initial state
updateDisplay();

// CONSTANTES.
const DEFAULT_MINUTES = 60;
const ADJUST_MINUTES_STEP = 5;
const TICK_INTERVAL_MS = 250;
const BASE_TITLE = "TimerDoro";
const RING_RADIUS = 100;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const STORAGE_KEYS = {
    totalSeconds: "timerDoro.totalSeconds",
    isMuted: "timerDoro.isMuted",
    notificationsEnabled: "timerDoro.notificationsEnabled"
};

// ESTADO CENTRALIZADO.
const state = {
    totalSeconds: DEFAULT_MINUTES * 60,
    remainingSeconds: DEFAULT_MINUTES * 60,
    remainingMs: DEFAULT_MINUTES * 60 * 1000,
    isRunning: false,
    isMuted: false,
    notificationsEnabled: false,
    endTimestamp: null,
    intervalId: null,
    rafId: null
};

// ELEMENTOS DEL DOM.
const timerContainer = document.getElementById("timer");
const timerDisplay = document.querySelector(".fondoTimer");
const timerTime = document.getElementById("timerTime");
const timerStatus = document.getElementById("timerStatus");
const progressBar = document.getElementById("progressBar");
const controlsContainer = document.getElementById("controls");
const startBtn = document.getElementById("start");
const iconPlay = startBtn.querySelector(".icon-play");
const iconPause = startBtn.querySelector(".icon-pause");
const muteBtn = document.getElementById("mute");
const iconVolumeOn = muteBtn.querySelector(".icon-volume-on");
const iconVolumeOff = muteBtn.querySelector(".icon-volume-off");

const modalCont = document.getElementById("modalConfig");
const closeModalBtn = modalCont.querySelector(".btn-close");
const presetsContainer = document.getElementById("presets");
const presetButtons = presetsContainer.querySelectorAll("button[data-preset-minutes]");
const configForm = document.getElementById("configForm");
const inputMinutes = document.getElementById("inputMinutes");
const inputSeconds = document.getElementById("inputSeconds");
const notifyToggle = document.getElementById("notifyToggle");
const modalError = document.getElementById("modalError");
const settingsBtn = document.getElementById("settings");

// PERSISTENCIA LOCAL.
function readStorage(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch {
        // Ignorar errores de almacenamiento (modo privado o cuota excedida).
    }
}

function loadPreferences() {
    const savedTotal = Number(readStorage(STORAGE_KEYS.totalSeconds));
    if (Number.isInteger(savedTotal) && savedTotal > 0) {
        state.totalSeconds = savedTotal;
        state.remainingSeconds = savedTotal;
        state.remainingMs = savedTotal * 1000;
    }

    state.isMuted = readStorage(STORAGE_KEYS.isMuted) === "true";

    const savedNotifications = readStorage(STORAGE_KEYS.notificationsEnabled) === "true";
    state.notificationsEnabled = savedNotifications &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted";
}

// AUDIO PRECARGADO.
const finishAudio = new Audio("./statics/media/finish.mp3");
finishAudio.preload = "auto";

finishAudio.addEventListener("ended", () => {
    timerDisplay.classList.remove("timerEnd");
});

timerDisplay.addEventListener("animationend", () => {
    timerDisplay.classList.remove("timerEnd");
});

// FORMATEO Y RENDERIZADO.
function formatTime(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));

    if (safeSeconds > 3600) {
        const hours = Math.floor(safeSeconds / 3600);
        const mins = Math.floor((safeSeconds % 3600) / 60);
        const secs = safeSeconds % 60;
        return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderProgress() {
    const totalMs = state.totalSeconds * 1000;
    const ratio = totalMs > 0
        ? Math.min(1, Math.max(0, state.remainingMs / totalMs))
        : 0;
    const offset = RING_CIRCUMFERENCE * (1 - ratio);

    progressBar.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    progressBar.style.strokeDashoffset = `${offset}`;
}

function renderTimerState() {
    let visualState = "idle";
    let statusText = "Listo";

    if (state.remainingSeconds === 0 && !state.isRunning) {
        visualState = "finished";
        statusText = "¡Completado!";
    } else if (state.isRunning) {
        visualState = "running";
        statusText = "Enfoque";
    } else if (state.remainingSeconds < state.totalSeconds) {
        visualState = "paused";
        statusText = "Pausado";
    }

    timerContainer.dataset.state = visualState;
    timerStatus.textContent = statusText;
}

function renderStartButton() {
    iconPlay.classList.toggle("is-hidden", state.isRunning);
    iconPause.classList.toggle("is-hidden", !state.isRunning);
    const label = state.isRunning ? "Pausar temporizador" : "Iniciar temporizador";
    startBtn.title = label;
    startBtn.setAttribute("aria-label", label);
}

function renderMuteButton() {
    iconVolumeOn.classList.toggle("is-hidden", state.isMuted);
    iconVolumeOff.classList.toggle("is-hidden", !state.isMuted);
    muteBtn.classList.toggle("is-muted", state.isMuted);
    const label = state.isMuted ? "Activar sonido" : "Silenciar alarma";
    muteBtn.title = label;
    muteBtn.setAttribute("aria-label", label);
}

function renderDocumentTitle() {
    if (state.remainingSeconds === 0 && !state.isRunning) {
        document.title = `¡Tiempo! — ${BASE_TITLE}`;
    } else if (state.isRunning) {
        document.title = `${formatTime(state.remainingSeconds)} — ${BASE_TITLE}`;
    } else if (state.remainingSeconds < state.totalSeconds) {
        document.title = `(Pausa) ${formatTime(state.remainingSeconds)} — ${BASE_TITLE}`;
    } else {
        document.title = BASE_TITLE;
    }
}

function renderPresets() {
    presetButtons.forEach((btn) => {
        const presetSeconds = Number(btn.dataset.presetMinutes) * 60;
        if (state.totalSeconds === presetSeconds) {
            btn.classList.add("is-active");
        } else {
            btn.classList.remove("is-active");
        }
    });
}

function render() {
    timerTime.textContent = formatTime(state.remainingSeconds);
    if (state.remainingSeconds > 3600) {
        timerTime.classList.add("is-hours");
    } else {
        timerTime.classList.remove("is-hours");
    }
    renderProgress();
    renderTimerState();
    renderStartButton();
    renderMuteButton();
    renderPresets();
    renderDocumentTitle();
}

// CONTROL DEL TEMPORIZADOR.
function clearTimerLoops() {
    if (state.intervalId !== null) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }
    if (state.rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
    }
}

function sendCompletionNotification() {
    if (!state.notificationsEnabled || typeof Notification === "undefined") {
        return;
    }

    if (Notification.permission !== "granted") {
        return;
    }

    try {
        new Notification(`¡Tiempo terminado! — ${BASE_TITLE}`, {
            body: "Completaste tu meta de concentración."
        });
    } catch {
        // Ignorar entornos donde Notification constructor no esté soportado directamente.
    }
}

function triggerFinishEffects() {
    timerDisplay.classList.remove("timerEnd");
    void timerDisplay.offsetWidth;
    timerDisplay.classList.add("timerEnd");

    if (!state.isMuted) {
        finishAudio.currentTime = 0;
        finishAudio.play().catch(() => {});
    }

    sendCompletionNotification();
}

function completeTimer() {
    clearTimerLoops();
    state.isRunning = false;
    state.endTimestamp = null;
    state.remainingMs = 0;
    state.remainingSeconds = 0;
    render();
    triggerFinishEffects();
}

function syncTimerFromClock() {
    if (!state.isRunning || state.endTimestamp === null) {
        return;
    }

    const msLeft = Math.max(0, state.endTimestamp - Date.now());
    state.remainingMs = msLeft;
    const nextRemaining = Math.max(0, Math.ceil(msLeft / 1000));

    if (nextRemaining === 0) {
        completeTimer();
        return;
    }

    if (nextRemaining !== state.remainingSeconds) {
        state.remainingSeconds = nextRemaining;
        render();
    } else {
        renderProgress();
    }
}

function scheduleAnimationFrame() {
    if (!state.isRunning || typeof requestAnimationFrame !== "function") {
        return;
    }

    state.rafId = requestAnimationFrame(() => {
        syncTimerFromClock();
        if (state.isRunning) {
            scheduleAnimationFrame();
        }
    });
}

function startTimer() {
    if (state.isRunning) {
        return;
    }

    if (state.remainingSeconds <= 0 || state.remainingMs <= 0) {
        state.remainingSeconds = state.totalSeconds;
        state.remainingMs = state.totalSeconds * 1000;
    }

    if (state.remainingSeconds <= 0) {
        return;
    }

    state.isRunning = true;
    state.endTimestamp = Date.now() + state.remainingMs;
    state.intervalId = setInterval(syncTimerFromClock, TICK_INTERVAL_MS);
    scheduleAnimationFrame();
    render();
}

function pauseTimer() {
    if (!state.isRunning) {
        return;
    }

    if (state.endTimestamp !== null) {
        state.remainingMs = Math.max(0, state.endTimestamp - Date.now());
        state.remainingSeconds = Math.max(0, Math.ceil(state.remainingMs / 1000));
    }

    clearTimerLoops();
    state.isRunning = false;
    state.endTimestamp = null;
    render();
}

function toggleTimer() {
    if (state.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function resetTimer() {
    clearTimerLoops();
    state.isRunning = false;
    state.endTimestamp = null;
    state.remainingSeconds = state.totalSeconds;
    state.remainingMs = state.totalSeconds * 1000;
    render();
}

function toggleMute() {
    state.isMuted = !state.isMuted;
    if (state.isMuted) {
        finishAudio.pause();
        finishAudio.currentTime = 0;
    }
    writeStorage(STORAGE_KEYS.isMuted, state.isMuted);
    renderMuteButton();
}

function setTimerDuration(newTotalSeconds) {
    const validSeconds = Math.max(1, Math.floor(newTotalSeconds));
    clearTimerLoops();
    state.isRunning = false;
    state.endTimestamp = null;
    state.totalSeconds = validSeconds;
    state.remainingSeconds = validSeconds;
    state.remainingMs = validSeconds * 1000;
    writeStorage(STORAGE_KEYS.totalSeconds, state.totalSeconds);
    render();
}

function adjustTimer(deltaSeconds) {
    if (deltaSeconds > 0) {
        state.remainingMs += deltaSeconds * 1000;
        state.remainingSeconds = Math.ceil(state.remainingMs / 1000);
        state.totalSeconds += deltaSeconds;
        if (state.isRunning && state.endTimestamp !== null) {
            state.endTimestamp += deltaSeconds * 1000;
        }
        writeStorage(STORAGE_KEYS.totalSeconds, state.totalSeconds);
        render();
        return;
    }

    const reduction = Math.abs(deltaSeconds);
    if (state.remainingSeconds <= reduction) {
        return;
    }

    state.remainingMs = Math.max(1000, state.remainingMs - reduction * 1000);
    state.remainingSeconds = Math.ceil(state.remainingMs / 1000);
    state.totalSeconds = Math.max(state.remainingSeconds, state.totalSeconds - reduction);
    if (state.isRunning && state.endTimestamp !== null) {
        state.endTimestamp -= reduction * 1000;
    }
    writeStorage(STORAGE_KEYS.totalSeconds, state.totalSeconds);
    render();
}

// INICIALIZACIÓN.
loadPreferences();
render();

// EVENTOS DE CONTROLES.
controlsContainer.addEventListener("click", (evento) => {
    const button = evento.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const action = button.dataset.action;
    if (action === "toggle") {
        toggleTimer();
    } else if (action === "reset") {
        resetTimer();
    } else if (action === "increase") {
        adjustTimer(ADJUST_MINUTES_STEP * 60);
    } else if (action === "decrease") {
        adjustTimer(-ADJUST_MINUTES_STEP * 60);
    }
});

muteBtn.addEventListener("click", toggleMute);

// VALIDACIÓN Y CONTROL DE MODAL.
function parseModalInput(inputEl) {
    if (inputEl.validity && inputEl.validity.badInput) {
        return { ok: false, error: "Ingresa solo números enteros válidos." };
    }

    const raw = inputEl.value.trim();
    if (raw === "") {
        return { ok: true, value: 0 };
    }

    if (!/^-?\d+$/.test(raw)) {
        return { ok: false, error: "Ingresa solo números enteros válidos." };
    }

    const parsed = Number(raw);
    if (parsed < 0) {
        return { ok: false, error: "No se permiten valores negativos." };
    }

    return { ok: true, value: parsed };
}

function validateModalTime(minsInput, secsInput) {
    const minsRes = parseModalInput(minsInput);
    if (!minsRes.ok) {
        return minsRes;
    }

    const secsRes = parseModalInput(secsInput);
    if (!secsRes.ok) {
        return secsRes;
    }

    if (secsRes.value > 59) {
        return { ok: false, error: "Los segundos deben estar entre 0 y 59." };
    }

    const totalSeconds = minsRes.value * 60 + secsRes.value;
    if (totalSeconds <= 0) {
        return { ok: false, error: "El tiempo total debe ser mayor a 0 segundos." };
    }

    return { ok: true, totalSeconds };
}

function isModalOpen() {
    return modalCont.classList.contains("is-open");
}

function openModal() {
    const currentMins = Math.floor(state.totalSeconds / 60);
    const currentSecs = state.totalSeconds % 60;

    inputMinutes.value = String(currentMins);
    inputSeconds.value = String(currentSecs);
    notifyToggle.checked = state.notificationsEnabled;
    modalError.textContent = "";
    modalCont.classList.add("is-open");
    modalCont.setAttribute("aria-hidden", "false");
    inputMinutes.focus();
    inputMinutes.select();
}

function closeModal() {
    modalCont.classList.remove("is-open");
    modalCont.setAttribute("aria-hidden", "true");
    modalError.textContent = "";
}

function isEditableTarget(target) {
    if (!target) {
        return false;
    }
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

// EVENTOS DE MODAL.
settingsBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);

notifyToggle.addEventListener("change", () => {
    if (!notifyToggle.checked) {
        state.notificationsEnabled = false;
        writeStorage(STORAGE_KEYS.notificationsEnabled, false);
        modalError.textContent = "";
        return;
    }

    if (typeof Notification === "undefined") {
        notifyToggle.checked = false;
        state.notificationsEnabled = false;
        modalError.textContent = "Tu navegador no soporta notificaciones.";
        return;
    }

    if (Notification.permission === "granted") {
        state.notificationsEnabled = true;
        writeStorage(STORAGE_KEYS.notificationsEnabled, true);
        modalError.textContent = "";
        return;
    }

    if (Notification.permission === "denied") {
        notifyToggle.checked = false;
        state.notificationsEnabled = false;
        writeStorage(STORAGE_KEYS.notificationsEnabled, false);
        modalError.textContent = "Permiso de notificaciones bloqueado en el navegador.";
        return;
    }

    Notification.requestPermission().then((permission) => {
        const granted = permission === "granted";
        state.notificationsEnabled = granted;
        notifyToggle.checked = granted;
        writeStorage(STORAGE_KEYS.notificationsEnabled, granted);
        if (!granted) {
            modalError.textContent = "No se otorgó permiso para notificaciones.";
        }
    });
});

modalCont.addEventListener("click", (evento) => {
    if (evento.target === modalCont) {
        closeModal();
    }
});

presetsContainer.addEventListener("click", (evento) => {
    const presetBtn = evento.target.closest("button[data-preset-minutes]");
    if (!presetBtn) {
        return;
    }

    const minutes = Number(presetBtn.dataset.presetMinutes);
    if (Number.isInteger(minutes) && minutes > 0) {
        setTimerDuration(minutes * 60);
    }
});

configForm.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const result = validateModalTime(inputMinutes, inputSeconds);
    if (!result.ok) {
        modalError.textContent = result.error;
        return;
    }

    setTimerDuration(result.totalSeconds);
    closeModal();
});

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && isModalOpen()) {
        closeModal();
        return;
    }

    if (isModalOpen() || isEditableTarget(evento.target)) {
        return;
    }

    if (evento.ctrlKey || evento.metaKey || evento.altKey) {
        return;
    }

    if (evento.code === "Space" || evento.key === " ") {
        evento.preventDefault();
        toggleTimer();
    } else if (evento.key.toLowerCase() === "r") {
        resetTimer();
    } else if (evento.key.toLowerCase() === "m") {
        toggleMute();
    }
});

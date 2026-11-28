// CONSTANTES.
const DEFAULT_MINUTES = 60;
const ADD_MINUTES_STEP = 10;
const SUBTRACT_MINUTES_STEP = 5;
const TICK_INTERVAL_MS = 250;

// ESTADO CENTRALIZADO.
const state = {
    totalSeconds: DEFAULT_MINUTES * 60,
    remainingSeconds: DEFAULT_MINUTES * 60,
    isRunning: false,
    endTimestamp: null,
    intervalId: null
};

// ELEMENTOS DEL DOM.
const timerDisplay = document.querySelector(".fondoTimer");
const progressBars = document.querySelectorAll(".progress");
const progressHide = document.querySelector(".progress-hide");
const controlsContainer = document.getElementById("controls");
const startBtn = document.getElementById("start");
const startIcon = startBtn.querySelector("i");

const modalCont = document.getElementById("modalConfig");
const modal = document.querySelector(".modalWindow");
const settingsBtn = document.getElementById("settings");
const timeInputs = document.querySelectorAll(".inputTime");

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
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderProgress() {
    const ratio = state.totalSeconds > 0
        ? Math.min(1, Math.max(0, state.remainingSeconds / state.totalSeconds))
        : 0;
    const degrees = 360 - ratio * 360;

    if (degrees >= 180) {
        progressBars[0].style.transform = "rotate(180deg)";
        progressBars[1].style.transform = `rotate(${degrees}deg)`;
        progressHide.style.opacity = "0";
    } else {
        progressBars[0].style.transform = `rotate(${degrees}deg)`;
        progressBars[1].style.transform = `rotate(${degrees}deg)`;
        progressHide.style.opacity = "1";
    }
}

function renderStartButton() {
    if (state.isRunning) {
        startIcon.classList.remove("fa-play-circle");
        startIcon.classList.add("fa-pause-circle");
    } else {
        startIcon.classList.remove("fa-pause-circle");
        startIcon.classList.add("fa-play-circle");
    }
}

function render() {
    timerDisplay.innerText = formatTime(state.remainingSeconds);
    renderProgress();
    renderStartButton();
}

// CONTROL DEL TEMPORIZADOR.
function clearTimerInterval() {
    if (state.intervalId !== null) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }
}

function triggerFinishEffects() {
    timerDisplay.classList.remove("timerEnd");
    void timerDisplay.offsetWidth;
    timerDisplay.classList.add("timerEnd");

    finishAudio.currentTime = 0;
    finishAudio.play().catch(() => {});
}

function completeTimer() {
    clearTimerInterval();
    state.isRunning = false;
    state.endTimestamp = null;
    state.remainingSeconds = 0;
    render();
    triggerFinishEffects();
}

function tickTimer() {
    if (!state.isRunning || state.endTimestamp === null) {
        return;
    }

    const msLeft = state.endTimestamp - Date.now();
    const nextRemaining = Math.max(0, Math.ceil(msLeft / 1000));

    if (nextRemaining === state.remainingSeconds) {
        return;
    }

    state.remainingSeconds = nextRemaining;
    if (state.remainingSeconds === 0) {
        completeTimer();
        return;
    }

    render();
}

function startTimer() {
    if (state.isRunning) {
        return;
    }

    if (state.remainingSeconds <= 0) {
        state.remainingSeconds = state.totalSeconds;
    }

    if (state.remainingSeconds <= 0) {
        return;
    }

    state.isRunning = true;
    state.endTimestamp = Date.now() + state.remainingSeconds * 1000;
    state.intervalId = setInterval(tickTimer, TICK_INTERVAL_MS);
    render();
}

function pauseTimer() {
    if (!state.isRunning) {
        return;
    }

    if (state.endTimestamp !== null) {
        const msLeft = state.endTimestamp - Date.now();
        state.remainingSeconds = Math.max(0, Math.ceil(msLeft / 1000));
    }

    clearTimerInterval();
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

function setTimerDuration(newTotalSeconds) {
    const validSeconds = Math.max(1, Math.floor(newTotalSeconds));
    clearTimerInterval();
    state.isRunning = false;
    state.endTimestamp = null;
    state.totalSeconds = validSeconds;
    state.remainingSeconds = validSeconds;
    render();
}

function adjustTimer(deltaSeconds) {
    if (deltaSeconds > 0) {
        state.remainingSeconds += deltaSeconds;
        state.totalSeconds += deltaSeconds;
        if (state.isRunning && state.endTimestamp !== null) {
            state.endTimestamp += deltaSeconds * 1000;
        }
        render();
        return;
    }

    const reduction = Math.abs(deltaSeconds);
    if (state.remainingSeconds <= reduction) {
        return;
    }

    state.remainingSeconds -= reduction;
    state.totalSeconds = Math.max(state.remainingSeconds, state.totalSeconds - reduction);
    if (state.isRunning && state.endTimestamp !== null) {
        state.endTimestamp -= reduction * 1000;
    }
    render();
}

// INICIALIZACIÓN.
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
    } else if (action === "increase") {
        adjustTimer(ADD_MINUTES_STEP * 60);
    } else if (action === "decrease") {
        adjustTimer(-SUBTRACT_MINUTES_STEP * 60);
    }
});

// EVENTOS DE MODAL.
settingsBtn.addEventListener("click", () => {
    modalCont.style.display = "block";
});

modal.addEventListener("click", (evento) => {
    const closeClick = evento.target.closest(".btn-close");

    if (closeClick) {
        modalCont.style.display = "none";
    } else if (evento.target.id === "aceptar") {
        const minutos = parseInt(timeInputs[0].value, 10);
        const segundos = parseInt(timeInputs[1].value, 10);

        const nanString = (typeof minutos === "number" || typeof segundos === "number") &&
            (!Number.isNaN(segundos) && !Number.isNaN(minutos)) &&
            (segundos <= 60 && segundos >= 0 && minutos >= 0);

        if (nanString) {
            setTimerDuration(minutos * 60 + segundos);
        }

        timeInputs[0].value = "";
        timeInputs[1].value = "";
        modalCont.style.display = "none";
    }
});

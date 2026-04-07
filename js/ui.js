// ui.js — HUD, pantallas de victoria/derrota
// Módulo de interfaz de usuario y overlays del juego

// Referencias a elementos del DOM (inicializadas en initHUD)
let hudTitleEl = null;
let hudTimerEl = null;
let hudObjectiveEl = null;
let hudEnemiesEl = null;
let hudScriptsEl = null;
let hudScoreEl = null;
let hudExitEl = null;
let victoryScreenEl = null;
let defeatScreenEl = null;
let btnRestartVictoryEl = null;
let btnRestartDefeatEl = null;

// Referencias a listeners actuales para poder removerlos y evitar duplicados
let currentVictoryHandler = null;
let currentDefeatHandler = null;

/**
 * Inicializa los elementos del HUD en el DOM.
 * Obtiene referencias a los elementos y establece valores iniciales.
 */
function initHUD() {
    hudTitleEl = document.getElementById('hud-title');
    hudTimerEl = document.getElementById('hud-timer');
    hudObjectiveEl = document.getElementById('hud-objective');
    hudEnemiesEl = document.getElementById('hud-enemies');
    hudScriptsEl = document.getElementById('hud-scripts');
    hudScoreEl = document.getElementById('hud-score');
    hudExitEl = document.getElementById('hud-exit');
    victoryScreenEl = document.getElementById('victory-screen');
    defeatScreenEl = document.getElementById('defeat-screen');
    btnRestartVictoryEl = document.getElementById('btn-restart-victory');
    btnRestartDefeatEl = document.getElementById('btn-restart-defeat');

    // Título del juego — cyan accent
    if (hudTitleEl) {
        hudTitleEl.style.color = COLORS.hudAccent;
    }

    // Contador de scripts activos — naranja
    if (hudScriptsEl) {
        hudScriptsEl.textContent = 'SCRIPTS: 0/' + MAX_ACTIVE_SCRIPTS;
        hudScriptsEl.style.color = COLORS.script;
    }

    // Puntuación actual — naranja/dorado
    if (hudScoreEl) {
        hudScoreEl.textContent = 'PUNTOS: 0';
        hudScoreEl.style.color = '#ffaa00';
    }

    // Valores iniciales del objetivo y salida con transición suave
    if (hudObjectiveEl) {
        hudObjectiveEl.textContent = 'OBJETIVO: IMPLANTAR GUSANO';
        hudObjectiveEl.style.color = COLORS.hud;
        hudObjectiveEl.style.transition = 'color 0.3s';
    }
    if (hudExitEl) {
        hudExitEl.textContent = 'SALIDA: BLOQUEADA';
        hudExitEl.style.color = COLORS.hudWarning;
        hudExitEl.style.transition = 'color 0.3s';
    }
}

/**
 * Actualiza el HUD con el estado actual del juego.
 * Muestra el estado del objetivo (gusano) y el indicador de salida.
 * @param {object} gameState - Estado global del juego
 */
function updateHUD(gameState) {
    if (!hudObjectiveEl || !hudExitEl) return;

    // Actualizar temporizador de partida en formato M:SS
    if (hudTimerEl && gameState.matchTimer !== undefined) {
        var ms = Math.max(0, gameState.matchTimer);
        var minutes = Math.floor(ms / 60000);
        var seconds = Math.floor((ms % 60000) / 1000);
        var paddedSeconds = seconds < 10 ? '0' + seconds : '' + seconds;
        hudTimerEl.textContent = 'TIEMPO: ' + minutes + ':' + paddedSeconds;

        // Color rojo si quedan 30 segundos o menos, verde en caso contrario
        if (ms <= MATCH_TIMER_WARNING) {
            hudTimerEl.style.color = '#ff4444';
        } else {
            hudTimerEl.style.color = '#00ff88';
        }
    }

    // Actualizar contador de enemigos activos
    if (hudEnemiesEl && gameState.enemies) {
        var aliveCount = 0;
        for (var i = 0; i < gameState.enemies.length; i++) {
            if (gameState.enemies[i].alive) aliveCount++;
        }
        hudEnemiesEl.textContent = 'ENEMIGOS: ' + aliveCount;
    }

    // Actualizar contador de scripts activos
    if (hudScriptsEl) {
        var activeCount = 0;
        if (gameState.scripts) {
            for (var i = 0; i < gameState.scripts.length; i++) {
                if (gameState.scripts[i].active) activeCount++;
            }
        }
        hudScriptsEl.textContent = 'SCRIPTS: ' + activeCount + '/' + MAX_ACTIVE_SCRIPTS;
        hudScriptsEl.style.color = COLORS.script;
    }

    // Actualizar puntuación actual (entero, sin decimales)
    if (hudScoreEl && gameState.scoreState) {
        hudScoreEl.textContent = 'PUNTOS: ' + Math.floor(gameState.scoreState.score);
    }

    if (gameState.wormImplanted) {
        // Gusano implantado — objetivo completado, escapar
        hudObjectiveEl.textContent = 'OBJETIVO: ¡GUSANO IMPLANTADO! → ESCAPAR';
        hudObjectiveEl.style.color = COLORS.hud;
        hudExitEl.textContent = 'SALIDA: DESBLOQUEADA';
        hudExitEl.style.color = COLORS.hud;
    } else {
        // Gusano pendiente — objetivo principal
        hudObjectiveEl.textContent = 'OBJETIVO: IMPLANTAR GUSANO';
        hudObjectiveEl.style.color = COLORS.hud;
        hudExitEl.textContent = 'SALIDA: BLOQUEADA';
        hudExitEl.style.color = COLORS.hudWarning;
    }
}

/**
 * Muestra la pantalla de victoria con puntuación y opción de reinicio.
 * Actualiza los textos de puntuación final, récord, victorias totales
 * e indicador de nuevo récord si corresponde.
 * @param {function} onRestart - Callback ejecutado al pulsar reiniciar
 * @param {object} scoreState - Estado de puntuación {score, highScore, totalWins}
 * @param {boolean} isNewHighScore - Si la puntuación actual es un nuevo récord
 */
function showVictoryScreen(onRestart, scoreState, isNewHighScore) {
    if (!victoryScreenEl || !btnRestartVictoryEl) return;

    // Actualizar textos de puntuación en el overlay
    var finalScoreEl = document.getElementById('victory-final-score');
    var highScoreEl = document.getElementById('victory-high-score');
    var totalWinsEl = document.getElementById('victory-total-wins');
    var newRecordEl = document.getElementById('victory-new-record');

    if (scoreState) {
        if (finalScoreEl) {
            finalScoreEl.textContent = 'PUNTUACIÓN: ' + Math.floor(scoreState.score);
        }
        if (highScoreEl) {
            highScoreEl.textContent = 'RÉCORD: ' + Math.floor(scoreState.highScore);
        }
        if (totalWinsEl) {
            totalWinsEl.textContent = 'VICTORIAS: ' + scoreState.totalWins;
        }
    }

    // Mostrar u ocultar indicador de nuevo récord con animación
    if (newRecordEl) {
        if (isNewHighScore) {
            newRecordEl.classList.remove('hidden');
        } else {
            newRecordEl.classList.add('hidden');
        }
    }

    victoryScreenEl.classList.remove('hidden');

    // Remover listener anterior si existe para evitar duplicados
    if (currentVictoryHandler) {
        btnRestartVictoryEl.removeEventListener('click', currentVictoryHandler);
    }

    currentVictoryHandler = onRestart;
    btnRestartVictoryEl.addEventListener('click', currentVictoryHandler);
}

/**
 * Muestra la pantalla de derrota con puntuación y opción de reinicio.
 * Actualiza los textos de puntuación actual y récord.
 * @param {function} onRestart - Callback ejecutado al pulsar reiniciar
 * @param {string} [defeatReason] - Razón de derrota: 'timeout', 'enemy', 'propagation' o undefined
 * @param {object} [scoreState] - Estado de puntuación {score, highScore}
 */
function showDefeatScreen(onRestart, defeatReason, scoreState) {
    if (!defeatScreenEl || !btnRestartDefeatEl) return;

    // Actualizar subtítulo según la razón de derrota
    var subtitleEl = defeatScreenEl.querySelector('.overlay-content p');
    if (subtitleEl) {
        if (defeatReason === 'timeout') {
            subtitleEl.textContent = 'El tiempo se agotó. Sistema restaurado.';
        } else if (defeatReason === 'enemy') {
            subtitleEl.textContent = 'Un antivirus te detectó. Sistema restaurado.';
        } else {
            subtitleEl.textContent = 'Tu script te alcanzó. Sistema restaurado.';
        }
    }

    // Actualizar textos de puntuación en el overlay de derrota
    var currentScoreEl = document.getElementById('defeat-current-score');
    var highScoreEl = document.getElementById('defeat-high-score');

    if (scoreState) {
        if (currentScoreEl) {
            currentScoreEl.textContent = 'PUNTUACIÓN: ' + Math.floor(scoreState.score);
        }
        if (highScoreEl) {
            highScoreEl.textContent = 'RÉCORD: ' + Math.floor(scoreState.highScore);
        }
    }

    defeatScreenEl.classList.remove('hidden');

    // Remover listener anterior si existe para evitar duplicados
    if (currentDefeatHandler) {
        btnRestartDefeatEl.removeEventListener('click', currentDefeatHandler);
    }

    currentDefeatHandler = onRestart;
    btnRestartDefeatEl.addEventListener('click', currentDefeatHandler);
}

/**
 * Oculta todas las pantallas de overlay (victoria/derrota).
 * Limpia los listeners de los botones de reinicio para evitar duplicados.
 */
function hideOverlays() {
    if (victoryScreenEl) {
        victoryScreenEl.classList.add('hidden');
    }
    if (defeatScreenEl) {
        defeatScreenEl.classList.add('hidden');
    }

    // Limpiar listeners para evitar acumulación
    if (btnRestartVictoryEl && currentVictoryHandler) {
        btnRestartVictoryEl.removeEventListener('click', currentVictoryHandler);
        currentVictoryHandler = null;
    }
    if (btnRestartDefeatEl && currentDefeatHandler) {
        btnRestartDefeatEl.removeEventListener('click', currentDefeatHandler);
        currentDefeatHandler = null;
    }
}

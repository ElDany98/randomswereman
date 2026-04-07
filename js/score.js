// score.js — Sistema de puntuación y persistencia de récords
// Módulo que gestiona puntos, multiplicadores y almacenamiento en localStorage
// Depende de: constants.js (SCORE_CHAIN_MULTIPLIER, SCORE_TIME_BONUS_PER_SEC,
//   STORAGE_KEY_HIGH_SCORE, STORAGE_KEY_BEST_TIME, STORAGE_KEY_TOTAL_WINS)

/**
 * Crea el estado inicial de puntuación para una partida.
 * Carga los récords persistidos desde localStorage al iniciar.
 * @returns {{score: number, highScore: number, bestTime: number|null, totalWins: number}}
 */
function createScoreState() {
    var records = loadRecords();
    return {
        score: 0,
        highScore: records.highScore,
        bestTime: records.bestTime,
        totalWins: records.totalWins
    };
}

/**
 * Carga los récords persistidos desde localStorage.
 * Si no hay datos o localStorage no está disponible, retorna valores por defecto.
 * Valida que los valores sean numéricos y coherentes antes de usarlos.
 * @returns {{highScore: number, bestTime: number|null, totalWins: number}}
 */
function loadRecords() {
    var highScore = 0;
    var bestTime = null;
    var totalWins = 0;

    try {
        // Leer puntuación alta
        var storedHighScore = localStorage.getItem(STORAGE_KEY_HIGH_SCORE);
        if (storedHighScore !== null) {
            var parsed = parseInt(storedHighScore, 10);
            if (!isNaN(parsed) && parsed >= 0) {
                highScore = parsed;
            }
        }

        // Leer mejor tiempo (puede ser null si nunca se ha ganado)
        var storedBestTime = localStorage.getItem(STORAGE_KEY_BEST_TIME);
        if (storedBestTime !== null) {
            var parsedTime = parseInt(storedBestTime, 10);
            if (!isNaN(parsedTime) && parsedTime > 0) {
                bestTime = parsedTime;
            }
        }

        // Leer victorias totales
        var storedTotalWins = localStorage.getItem(STORAGE_KEY_TOTAL_WINS);
        if (storedTotalWins !== null) {
            var parsedWins = parseInt(storedTotalWins, 10);
            if (!isNaN(parsedWins) && parsedWins >= 0) {
                totalWins = parsedWins;
            }
        }
    } catch (e) {
        // localStorage no disponible o error de lectura — usar valores por defecto
    }

    return {
        highScore: highScore,
        bestTime: bestTime,
        totalWins: totalWins
    };
}

/**
 * Guarda los récords actualizados en localStorage.
 * Usa try/catch para manejar errores de escritura (cuota excedida, modo privado, etc.).
 * @param {number} highScore - Mejor puntuación histórica
 * @param {number|null} bestTime - Mejor tiempo en ms, null si no hay registro
 * @param {number} totalWins - Total de victorias acumuladas
 */
function saveRecords(highScore, bestTime, totalWins) {
    try {
        localStorage.setItem(STORAGE_KEY_HIGH_SCORE, String(highScore));
        if (bestTime !== null) {
            localStorage.setItem(STORAGE_KEY_BEST_TIME, String(bestTime));
        }
        localStorage.setItem(STORAGE_KEY_TOTAL_WINS, String(totalWins));
    } catch (e) {
        // Error al guardar en localStorage — fallo silencioso
    }
}

/**
 * Suma puntos a la puntuación actual.
 * Si la acción es resultado de una reacción en cadena, aplica el multiplicador x2.
 * @param {object} scoreState - Estado de puntuación del juego
 * @param {number} points - Puntos base a sumar
 * @param {boolean} [isChain=false] - Si es resultado de reacción en cadena
 */
function addScore(scoreState, points, isChain) {
    var multiplier = isChain ? SCORE_CHAIN_MULTIPLIER : 1;
    scoreState.score += points * multiplier;
}

/**
 * Calcula y suma el bonus de tiempo restante al ganar.
 * Otorga SCORE_TIME_BONUS_PER_SEC puntos por cada segundo completo restante.
 * @param {object} scoreState - Estado de puntuación
 * @param {number} timeRemainingMs - Tiempo restante en milisegundos
 */
function addTimeBonus(scoreState, timeRemainingMs) {
    if (timeRemainingMs <= 0) return;
    var secondsRemaining = Math.floor(timeRemainingMs / 1000);
    var bonus = secondsRemaining * SCORE_TIME_BONUS_PER_SEC;
    scoreState.score += bonus;
}

/**
 * Procesa el fin de partida con victoria: actualiza récords y persiste en localStorage.
 * Compara la puntuación actual con el high score, el tiempo con el mejor tiempo,
 * e incrementa el contador de victorias totales.
 * @param {object} scoreState - Estado de puntuación
 * @param {number} elapsedTimeMs - Tiempo empleado en la partida en ms
 * @returns {{isNewHighScore: boolean}} Resultado del procesamiento
 */
function processVictory(scoreState, elapsedTimeMs) {
    var isNewHighScore = false;

    // Actualizar puntuación alta si la actual es mayor
    if (scoreState.score > scoreState.highScore) {
        scoreState.highScore = scoreState.score;
        isNewHighScore = true;
    }

    // Actualizar mejor tiempo si el actual es menor (o si no hay registro previo)
    if (scoreState.bestTime === null || elapsedTimeMs < scoreState.bestTime) {
        scoreState.bestTime = elapsedTimeMs;
    }

    // Incrementar victorias totales
    scoreState.totalWins += 1;

    // Persistir récords actualizados en localStorage
    saveRecords(scoreState.highScore, scoreState.bestTime, scoreState.totalWins);

    return { isNewHighScore: isNewHighScore };
}

/**
 * Reinicia la puntuación actual a 0, manteniendo los récords persistidos intactos.
 * Se usa al reiniciar la partida desde pantalla de victoria o derrota.
 * @param {object} scoreState - Estado de puntuación
 */
function resetCurrentScore(scoreState) {
    scoreState.score = 0;
}

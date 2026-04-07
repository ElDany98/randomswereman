// game.js — Loop principal, inicialización, estado global
// Módulo central que coordina todos los sistemas del juego

/**
 * Estado global del juego.
 * Contiene toda la información mutable: mapa, jugador, scripts, fase, input.
 * @type {{
 *   phase: string,
 *   grid: number[][],
 *   player: {col: number, row: number, alive: boolean},
 *   scripts: object[],
 *   wormImplanted: boolean,
 *   corePos: {col: number, row: number},
 *   exitPos: {col: number, row: number},
 *   inputState: {lastDirection: string|null, placeScript: boolean}
 * }|null}
 */
var gameState = null;

/** Contexto 2D del canvas, inicializado en initGame() */
var ctx = null;

/** Timestamp del frame anterior para cálculo de delta time */
var lastTimestamp = 0;

/** ID del requestAnimationFrame actual (para poder cancelarlo) */
var rafId = null;

// ============================================================
// Inicialización del juego
// ============================================================

/**
 * Inicializa el juego completo: canvas, mapa, jugador, input y game loop.
 * Se ejecuta al cargar la página. Si el canvas no existe, muestra error.
 */
function initGame() {
    // Paso 1: Obtener el canvas del DOM
    var canvas = document.getElementById('game-canvas');
    if (!canvas) {
        document.body.innerHTML = '<p style="color:red;text-align:center;margin-top:40px;">' +
            'Error: No se encontró el canvas del juego. Verifica que tu navegador soporte HTML5.</p>';
        return;
    }

    // Paso 2: Inicializar el contexto de renderizado
    ctx = initRenderer(canvas);

    // Paso 3: Generar el mapa del nivel
    var mapData = generateMap();

    // Paso 4: Crear el estado global del juego
    gameState = {
        phase: PHASE_PLAYING,
        grid: mapData.grid,
        player: createPlayer(mapData.playerStart.col, mapData.playerStart.row),
        scripts: [],
        wormImplanted: false,
        corePos: mapData.corePos,
        exitPos: mapData.exitPos,
        inputState: {
            lastDirection: null,
            placeScript: false
        },
        enemies: createInitialEnemies(mapData.grid, mapData.playerStart, getDifficultyParams(0)),
        matchTimer: MATCH_TIMER,
        difficultyLevel: 0,
        difficultyTimer: DIFFICULTY_INTERVAL,
        defeatReason: null,
        scoreState: createScoreState()
    };

    // Paso 5: Configurar listeners de teclado
    setupInput();

    // Paso 6: Inicializar HUD (elementos del DOM)
    initHUD();

    // Paso 7: Iniciar el game loop
    lastTimestamp = 0;
    rafId = requestAnimationFrame(tick);
}

// ============================================================
// Configuración de input (teclado)
// ============================================================

/**
 * Configura los event listeners de teclado para controlar al jugador.
 * Mapea flechas y WASD a direcciones, Espacio a colocar script.
 * Previene el comportamiento por defecto del navegador para las teclas del juego.
 * Requisito 12.5: la última tecla de dirección presionada prevalece.
 */
function setupInput() {
    document.addEventListener('keydown', function (e) {
        // Mapeo de teclas a direcciones
        var direction = null;

        switch (e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                direction = 'up';
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                direction = 'down';
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                direction = 'left';
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                direction = 'right';
                break;
            case ' ':
                // Espacio: colocar script
                if (gameState && gameState.phase === PHASE_PLAYING) {
                    gameState.inputState.placeScript = true;
                }
                e.preventDefault();
                return;
            default:
                // Tecla no reconocida: ignorar sin preventDefault
                return;
        }

        // Actualizar dirección (la última tecla presionada prevalece)
        if (gameState && gameState.phase === PHASE_PLAYING) {
            gameState.inputState.lastDirection = direction;
        }

        // Prevenir comportamiento por defecto del navegador (scroll, navegación)
        e.preventDefault();
    });
}

// ============================================================
// Game Loop — tick y update
// ============================================================

/**
 * Función principal del game loop. Llamada por requestAnimationFrame.
 * Calcula delta time, actualiza lógica, dibuja frame y solicita siguiente frame.
 * El delta time se limita a 100ms para evitar saltos de lógica tras pausas.
 * @param {number} timestamp - Timestamp del frame actual (ms)
 */
function tick(timestamp) {
    // Calcular delta time desde el frame anterior
    if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
    }
    var deltaTime = timestamp - lastTimestamp;
    lastTimestamp = timestamp;

    // Limitar delta time a 100ms para evitar saltos de lógica
    if (deltaTime > 100) {
        deltaTime = 100;
    }

    // Actualizar lógica del juego
    update(deltaTime);

    // Dibujar el frame actual
    if (ctx && gameState) {
        drawFrame(ctx, gameState);
    }

    // Solicitar siguiente frame solo si la partida sigue en curso
    if (gameState && gameState.phase === PHASE_PLAYING) {
        rafId = requestAnimationFrame(tick);
    }
}

/**
 * Actualiza la lógica del juego en un frame.
 * Procesa input del jugador, movimiento, verificación de objetivos y transiciones de fase.
 * Solo procesa si la fase es PHASE_PLAYING.
 * @param {number} deltaTime - Tiempo transcurrido desde el último frame (ms)
 */
function update(deltaTime) {
    if (!gameState || gameState.phase !== PHASE_PLAYING) {
        return;
    }

    // --- Decrementar temporizador de partida ---
    gameState.matchTimer -= deltaTime;
    if (gameState.matchTimer <= 0) {
        gameState.phase = PHASE_DEFEAT;
        gameState.defeatReason = 'timeout';
        showDefeatScreen(restartGame, 'timeout', gameState.scoreState);
        return;
    }

    // --- Actualizar dificultad progresiva ---
    gameState.difficultyTimer -= deltaTime;
    if (gameState.difficultyTimer <= 0) {
        gameState.difficultyLevel++;
        gameState.difficultyTimer = DIFFICULTY_INTERVAL;
        var diffParams = getDifficultyParams(gameState.difficultyLevel);
        applyDifficultyToEnemies(gameState.enemies, diffParams);
        // Spawn nuevo enemigo si no se alcanzó el máximo
        if (gameState.enemies.length < MAX_ENEMIES) {
            var spawnPos = findEnemySpawnPosition(gameState.grid, gameState.player, gameState.enemies);
            if (spawnPos) {
                gameState.enemies.push(createEnemy(spawnPos.col, spawnPos.row, diffParams));
            }
        }
    }

    // --- Procesar movimiento del jugador ---
    if (gameState.inputState.lastDirection !== null) {
        var newPos = movePlayer(
            gameState.player,
            gameState.inputState.lastDirection,
            gameState.grid,
            gameState
        );
        gameState.player.col = newPos.col;
        gameState.player.row = newPos.row;
        // Limpiar dirección después de procesar (movimiento discreto celda a celda)
        gameState.inputState.lastDirection = null;
    }

    // --- Verificar colisión jugador→enemigo (después de mover jugador) ---
    if (checkEnemyPlayerCollision(gameState.enemies, gameState.player)) {
        gameState.player.alive = false;
        gameState.phase = PHASE_DEFEAT;
        gameState.defeatReason = 'enemy';
        showDefeatScreen(restartGame, 'enemy', gameState.scoreState);
        return;
    }

    // --- Verificar si el jugador alcanzó el núcleo (puntuación por implantación) ---
    if (checkCoreReached(gameState.player, gameState)) {
        addScore(gameState.scoreState, SCORE_IMPLANT_WORM, false);
    }

    // --- Verificar si el jugador alcanzó la salida (victoria) ---
    if (checkExitReached(gameState.player, gameState)) {
        gameState.phase = PHASE_VICTORY;
        // Sumar puntos por escape y bonus de tiempo restante
        addScore(gameState.scoreState, SCORE_ESCAPE, false);
        addTimeBonus(gameState.scoreState, gameState.matchTimer);
        // Calcular tiempo empleado y procesar récords
        var elapsedTime = MATCH_TIMER - gameState.matchTimer;
        var victoryResult = processVictory(gameState.scoreState, elapsedTime);
        showVictoryScreen(restartGame, gameState.scoreState, victoryResult.isNewHighScore);
        return;
    }

    // --- Actualizar enemigos (mover según IA) ---
    updateEnemies(gameState.enemies, deltaTime, gameState.grid, gameState.player);

    // --- Verificar colisión enemigo→jugador (después de mover enemigos) ---
    if (checkEnemyPlayerCollision(gameState.enemies, gameState.player)) {
        gameState.player.alive = false;
        gameState.phase = PHASE_DEFEAT;
        gameState.defeatReason = 'enemy';
        showDefeatScreen(restartGame, 'enemy', gameState.scoreState);
        return;
    }

    // --- Procesar colocación de script ---
    if (gameState.inputState.placeScript) {
        // Verificar que la celda del jugador sea vacía y no tenga script
        var playerCell = getCellType(gameState.grid, gameState.player.col, gameState.player.row);
        var hasScriptHere = false;
        for (var i = 0; i < gameState.scripts.length; i++) {
            if (gameState.scripts[i].col === gameState.player.col &&
                gameState.scripts[i].row === gameState.player.row) {
                hasScriptHere = true;
                break;
            }
        }
        // Verificar límite de scripts activos
        var activeCount = 0;
        for (var j = 0; j < gameState.scripts.length; j++) {
            if (gameState.scripts[j].active) {
                activeCount++;
            }
        }
        if (playerCell === CELL_EMPTY && !hasScriptHere && activeCount < MAX_ACTIVE_SCRIPTS) {
            gameState.scripts.push(createScript(gameState.player.col, gameState.player.row));
        }
        // Limpiar flag de colocación después de procesar
        gameState.inputState.placeScript = false;
    }

    // --- Actualizar scripts (temporizadores y propagación) ---
    var scriptResult = updateScripts(gameState.scripts, deltaTime, gameState.grid);
    gameState.scripts = scriptResult.scripts;

    // Sumar puntos por bloques destruidos (directos y cadena)
    if (scriptResult.blocksDestroyed > 0) {
        addScore(gameState.scoreState, scriptResult.blocksDestroyed * SCORE_DESTROY_BLOCK, false);
    }
    if (scriptResult.chainBlocksDestroyed > 0) {
        addScore(gameState.scoreState, scriptResult.chainBlocksDestroyed * SCORE_DESTROY_BLOCK, true);
    }

    // --- Verificar daño al jugador por propagación ---
    if (isPlayerInPropagation(gameState.player, gameState.scripts)) {
        gameState.player.alive = false;
        gameState.phase = PHASE_DEFEAT;
        gameState.defeatReason = 'propagation';
        showDefeatScreen(restartGame, 'propagation', gameState.scoreState);
        return;
    }

    // --- Eliminar enemigos alcanzados por propagación ---
    var enemyResult = removeEnemiesInPropagation(gameState.enemies, gameState.scripts);
    gameState.enemies = enemyResult.enemies;

    // Sumar puntos por enemigos eliminados (directos y cadena)
    if (enemyResult.killed > 0) {
        addScore(gameState.scoreState, enemyResult.killed * SCORE_KILL_ENEMY, false);
    }
    if (enemyResult.chainKilled > 0) {
        addScore(gameState.scoreState, enemyResult.chainKilled * SCORE_KILL_ENEMY, true);
    }

    // --- Actualizar HUD ---
    updateHUD(gameState);
}

// ============================================================
// Reinicio del juego
// ============================================================

/**
 * Reinicia el juego al estado inicial completo.
 * Genera un nuevo mapa, resetea jugador, scripts y fase.
 * Oculta overlays y reinicia el game loop.
 */
function restartGame() {
    // Cancelar el game loop anterior si existe
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }

    // Reiniciar puntuación actual manteniendo récords persistidos
    resetCurrentScore(gameState.scoreState);

    // Generar nuevo mapa
    var mapData = generateMap();

    // Preservar scoreState con récords intactos
    var preservedScoreState = gameState.scoreState;

    // Reiniciar estado global completo
    gameState = {
        phase: PHASE_PLAYING,
        grid: mapData.grid,
        player: createPlayer(mapData.playerStart.col, mapData.playerStart.row),
        scripts: [],
        wormImplanted: false,
        corePos: mapData.corePos,
        exitPos: mapData.exitPos,
        inputState: {
            lastDirection: null,
            placeScript: false
        },
        enemies: createInitialEnemies(mapData.grid, mapData.playerStart, getDifficultyParams(0)),
        matchTimer: MATCH_TIMER,
        difficultyLevel: 0,
        difficultyTimer: DIFFICULTY_INTERVAL,
        defeatReason: null,
        scoreState: preservedScoreState
    };

    // Ocultar overlays de victoria/derrota
    hideOverlays();

    // Reiniciar el game loop
    lastTimestamp = 0;
    rafId = requestAnimationFrame(tick);
}

// ============================================================
// Arranque automático al cargar la página
// ============================================================

// game.js se carga último, así que usamos DOMContentLoaded como seguridad
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    // DOM ya está listo (scripts cargados al final del body)
    initGame();
}

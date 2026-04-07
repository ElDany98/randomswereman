// script.js — Scripts (bombas): temporizador, propagación en cruz
// Módulo que gestiona la colocación, activación y propagación de scripts

// ============================================================
// Creación de scripts
// ============================================================

/**
 * Crea un nuevo script en la posición indicada del grid.
 * El script inicia con temporizador activo y sin propagación.
 * @param {number} col - Columna en el grid donde se coloca el script
 * @param {number} row - Fila en el grid donde se coloca el script
 * @returns {{col: number, row: number, timer: number, active: boolean, propagation: null}}
 */
function createScript(col, row) {
    return {
        col: col,
        row: row,
        timer: SCRIPT_TIMER,
        active: true,
        propagation: null,
        isChain: false  // true si fue activado por reacción en cadena
    };
}

// ============================================================
// Actualización de scripts (temporizadores y propagación)
// ============================================================

/**
 * Actualiza todos los scripts: decrementa temporizadores, activa propagación,
 * gestiona reacciones en cadena y elimina scripts cuya propagación expiró.
 * Retorna metadata de puntuación con conteo de bloques destruidos.
 * @param {object[]} scripts - Array de scripts activos
 * @param {number} deltaTime - Tiempo transcurrido en ms desde el último frame
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @returns {{scripts: object[], blocksDestroyed: number, chainBlocksDestroyed: number}}
 *   scripts: array filtrado (sin los que ya expiraron),
 *   blocksDestroyed: bloques destruidos por scripts directos,
 *   chainBlocksDestroyed: bloques destruidos por reacciones en cadena
 */
function updateScripts(scripts, deltaTime, grid) {
    // Contadores de bloques destruidos para metadata de puntuación
    var blocksDestroyed = 0;
    var chainBlocksDestroyed = 0;

    // Fase 1: Decrementar temporizadores de scripts activos
    for (var i = 0; i < scripts.length; i++) {
        var script = scripts[i];

        if (script.active) {
            // Decrementar temporizador del script
            script.timer -= deltaTime;

            // Si el temporizador llega a cero o menos, activar propagación
            if (script.timer <= 0) {
                // Contar bloques destruidos antes de activar para calcular la diferencia
                var destroyedCount = _activateScript(script, scripts, grid);

                // Separar conteo según si el script fue activado por cadena o directamente
                if (script.isChain) {
                    chainBlocksDestroyed += destroyedCount;
                } else {
                    blocksDestroyed += destroyedCount;
                }
            }
        } else if (script.propagation !== null) {
            // Decrementar tiempo visual de la propagación
            script.propagation.timeRemaining -= deltaTime;
        }
    }

    // Fase 2: Filtrar scripts cuya propagación ya expiró
    var remaining = [];
    for (var j = 0; j < scripts.length; j++) {
        var s = scripts[j];
        // Mantener si: está activo (timer corriendo) O tiene propagación con tiempo restante
        if (s.active) {
            remaining.push(s);
        } else if (s.propagation !== null && s.propagation.timeRemaining > 0) {
            remaining.push(s);
        }
        // Si no cumple ninguna condición, se descarta (propagación expirada)
    }

    return {
        scripts: remaining,
        blocksDestroyed: blocksDestroyed,
        chainBlocksDestroyed: chainBlocksDestroyed
    };
}


/**
 * Activa la propagación de un script: calcula celdas afectadas,
 * destruye bloques, y dispara reacciones en cadena con otros scripts.
 * @param {object} script - Script a activar
 * @param {object[]} allScripts - Todos los scripts en el juego (para cadenas)
 * @param {number[][]} grid - Mapa del juego
 * @returns {number} Cantidad de bloques destruidos por esta activación
 */
function _activateScript(script, allScripts, grid) {
    // Calcular propagación en cruz desde la posición del script
    var result = calculatePropagation(script.col, script.row, PROPAGATION_RANGE, grid);

    // Desactivar el script (ya no tiene temporizador corriendo)
    script.active = false;

    // Establecer datos de propagación visual
    script.propagation = {
        cells: result.cells,
        timeRemaining: PROPAGATION_DURATION
    };

    // Destruir bloques destructibles alcanzados por la propagación
    for (var d = 0; d < result.destroyed.length; d++) {
        destroyBlock(grid, result.destroyed[d].col, result.destroyed[d].row);
    }

    // Reacción en cadena: activar otros scripts alcanzados por la propagación
    // Se les pone timer a 0 para que se activen en el siguiente ciclo de update
    for (var c = 0; c < result.chainScripts.length; c++) {
        var chainPos = result.chainScripts[c];
        for (var s = 0; s < allScripts.length; s++) {
            var other = allScripts[s];
            // Solo activar scripts que aún tienen temporizador corriendo
            if (other.active && other.col === chainPos.col && other.row === chainPos.row) {
                other.timer = 0;
                other.isChain = true;  // Marcar como activado por cadena (para puntuación)
            }
        }
    }

    // Retornar cantidad de bloques destruidos para metadata de puntuación
    return result.destroyed.length;
}

// ============================================================
// Cálculo de propagación en cruz
// ============================================================

/**
 * Calcula las celdas afectadas por la propagación en cruz desde una posición.
 * La propagación se expande en las 4 direcciones cardinales hasta el rango indicado.
 * Se detiene en muros (sin incluirlos), destruye bloques destructibles (incluyéndolos)
 * y detecta otros scripts para reacciones en cadena.
 * @param {number} col - Columna de origen de la propagación
 * @param {number} row - Fila de origen de la propagación
 * @param {number} range - Alcance máximo en celdas por dirección
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @returns {{cells: {col: number, row: number}[], destroyed: {col: number, row: number}[], chainScripts: {col: number, row: number}[]}}
 */
function calculatePropagation(col, row, range, grid) {
    // Siempre incluir la celda de origen
    var cells = [{ col: col, row: row }];
    var destroyed = [];
    var chainScripts = [];

    // Direcciones cardinales: arriba, abajo, izquierda, derecha
    var directions = [
        { dc: 0, dr: -1 },  // arriba
        { dc: 0, dr: 1 },   // abajo
        { dc: -1, dr: 0 },  // izquierda
        { dc: 1, dr: 0 }    // derecha
    ];

    // Expandir en cada dirección hasta el rango máximo
    for (var d = 0; d < directions.length; d++) {
        var dir = directions[d];

        for (var step = 1; step <= range; step++) {
            var nc = col + dir.dc * step;
            var nr = row + dir.dr * step;

            // Fuera de los límites del grid: detener esta dirección
            if (!isInBounds(nc, nr)) {
                break;
            }

            var cellType = grid[nr][nc];

            // Muro fijo: detener sin incluir la celda del muro
            if (cellType === CELL_WALL) {
                break;
            }

            // Bloque destructible: incluir en celdas y en destruidos, luego detener
            if (cellType === CELL_DESTRUCTIBLE) {
                cells.push({ col: nc, row: nr });
                destroyed.push({ col: nc, row: nr });
                break;
            }

            // Celda vacía, núcleo o salida: incluir y continuar expandiendo
            cells.push({ col: nc, row: nr });

            // Registrar posición para detección de reacción en cadena
            // (game loop verificará si hay un script activo en esta celda)
            chainScripts.push({ col: nc, row: nr });
        }
    }

    return {
        cells: cells,
        destroyed: destroyed,
        chainScripts: chainScripts
    };
}

// ============================================================
// Detección de daño al jugador
// ============================================================

/**
 * Verifica si el jugador se encuentra en una celda con propagación activa.
 * Recorre todos los scripts que tienen propagación visual activa y compara
 * la posición del jugador con las celdas afectadas.
 * @param {object} player - Estado del jugador ({col, row})
 * @param {object[]} scripts - Array de scripts del juego
 * @returns {boolean} true si el jugador está en una celda con propagación activa
 */
function isPlayerInPropagation(player, scripts) {
    for (var i = 0; i < scripts.length; i++) {
        var script = scripts[i];

        // Solo verificar scripts con propagación activa (no nula y con tiempo restante)
        if (script.propagation !== null && script.propagation.timeRemaining > 0) {
            var cells = script.propagation.cells;

            for (var j = 0; j < cells.length; j++) {
                if (cells[j].col === player.col && cells[j].row === player.row) {
                    return true;
                }
            }
        }
    }

    return false;
}

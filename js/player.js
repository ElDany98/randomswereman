// player.js — Lógica del jugador y movimiento
// Módulo que gestiona el estado y las acciones del jugador

/**
 * Crea el estado inicial del jugador en la posición indicada.
 * @param {number} col - Columna inicial en el grid
 * @param {number} row - Fila inicial en el grid
 * @returns {{col: number, row: number, alive: boolean}} Estado del jugador
 */
function createPlayer(col, row) {
    return {
        col: col,
        row: row,
        alive: true
    };
}

/**
 * Intenta mover al jugador en una dirección. Verifica colisiones con el mapa
 * usando isWalkable(). Si la celda destino no es transitable, retorna la posición actual.
 * @param {object} player - Estado del jugador {col, row, alive}
 * @param {string} direction - Dirección: 'up', 'down', 'left', 'right'
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @param {object} gameState - Estado global del juego
 * @returns {{col: number, row: number}} Nueva posición (o la actual si hay colisión)
 */
function movePlayer(player, direction, grid, gameState) {
    // Calcular celda destino según la dirección
    var newCol = player.col;
    var newRow = player.row;

    switch (direction) {
        case 'up':
            newRow = player.row - 1;
            break;
        case 'down':
            newRow = player.row + 1;
            break;
        case 'left':
            newCol = player.col - 1;
            break;
        case 'right':
            newCol = player.col + 1;
            break;
        default:
            // Dirección no reconocida, no mover
            return { col: player.col, row: player.row };
    }

    // Verificar si la celda destino es transitable
    if (isWalkable(grid, newCol, newRow, gameState)) {
        return { col: newCol, row: newRow };
    }

    // Colisión: retornar posición actual sin cambios
    return { col: player.col, row: player.row };
}

/**
 * Verifica si el jugador está en la celda del núcleo y ejecuta la implantación del gusano.
 * Si el jugador está en corePos y el gusano no ha sido implantado, marca wormImplanted como true.
 * @param {object} player - Estado del jugador {col, row}
 * @param {object} gameState - Estado global del juego
 * @returns {boolean} true si se implantó el gusano en esta llamada
 */
function checkCoreReached(player, gameState) {
    // Verificar que el jugador esté en la posición del núcleo
    if (player.col === gameState.corePos.col && player.row === gameState.corePos.row) {
        // Solo implantar si aún no se ha hecho
        if (!gameState.wormImplanted) {
            gameState.wormImplanted = true;
            return true;
        }
    }
    return false;
}

/**
 * Verifica si el jugador está en la celda de salida (desbloqueada) para escapar.
 * La salida solo es válida si el gusano ya fue implantado.
 * @param {object} player - Estado del jugador {col, row}
 * @param {object} gameState - Estado global del juego
 * @returns {boolean} true si el jugador escapó (está en la salida con gusano implantado)
 */
function checkExitReached(player, gameState) {
    // Verificar que el gusano esté implantado y el jugador esté en la salida
    if (gameState.wormImplanted &&
        player.col === gameState.exitPos.col &&
        player.row === gameState.exitPos.row) {
        return true;
    }
    return false;
}

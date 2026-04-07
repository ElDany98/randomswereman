// utils.js — Funciones auxiliares compartidas
// Utilidades comunes usadas por múltiples módulos del juego

/**
 * Verifica si una posición (col, row) está dentro de los límites del grid.
 * @param {number} col - Columna a verificar
 * @param {number} row - Fila a verificar
 * @returns {boolean} true si la posición está dentro del grid
 */
function isInBounds(col, row) {
    return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
}

/**
 * Verifica si una celda es transitable para el jugador.
 * Una celda es transitable si está vacía, es el núcleo, o es la salida desbloqueada.
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @param {number} col - Columna de la celda
 * @param {number} row - Fila de la celda
 * @param {object} gameState - Estado del juego (para verificar si la salida está desbloqueada)
 * @returns {boolean} true si la celda es transitable
 */
function isWalkable(grid, col, row, gameState) {
    // Primero verificar que la posición esté dentro del grid
    if (!isInBounds(col, row)) {
        return false;
    }

    var cellType = grid[row][col];

    // Celdas vacías y el núcleo siempre son transitables
    if (cellType === CELL_EMPTY || cellType === CELL_CORE) {
        return true;
    }

    // La salida solo es transitable si el gusano fue implantado
    if (cellType === CELL_EXIT && gameState && gameState.wormImplanted) {
        return true;
    }

    // Muros, bloques destructibles y salida bloqueada no son transitables
    return false;
}

/**
 * Convierte coordenadas de grid (col, row) a píxeles del canvas.
 * Retorna la esquina superior izquierda de la celda.
 * @param {number} col - Columna en el grid
 * @param {number} row - Fila en el grid
 * @returns {{x: number, y: number}} Coordenadas en píxeles
 */
function gridToPixel(col, row) {
    return {
        x: col * TILE_SIZE,
        y: row * TILE_SIZE
    };
}

/**
 * Genera un número entero aleatorio entre min y max (ambos inclusive).
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @returns {number} Entero aleatorio en el rango [min, max]
 */
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

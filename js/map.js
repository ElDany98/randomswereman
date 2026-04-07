// map.js — Generación y gestión del laberinto/grid
// Módulo encargado de crear y manipular el mapa del nivel

/**
 * Genera un grid rectangular con muros, bloques destructibles, núcleo y salida.
 * Garantiza camino resoluble desde inicio hasta núcleo y desde núcleo hasta salida.
 * Reintenta hasta 10 veces si el mapa no es resoluble; usa mapa de respaldo si falla.
 * @returns {{grid: number[][], playerStart: {col: number, row: number}, corePos: {col: number, row: number}, exitPos: {col: number, row: number}}}
 */
function generateMap() {
    var maxAttempts = 10;

    for (var attempt = 0; attempt < maxAttempts; attempt++) {
        var result = _buildGrid();
        var grid = result.grid;
        var playerStart = result.playerStart;
        var corePos = result.corePos;
        var exitPos = result.exitPos;

        // Verificar resolubilidad: jugador→núcleo y núcleo→salida
        // Tratamos bloques destructibles como transitables (el jugador puede destruirlos)
        if (_isReachable(grid, playerStart, corePos) && _isReachable(grid, corePos, exitPos)) {
            return { grid: grid, playerStart: playerStart, corePos: corePos, exitPos: exitPos };
        }
    }

    // Si todos los intentos fallan, usar mapa de respaldo
    return _buildFallbackGrid();
}

/**
 * Construye un grid con el algoritmo estándar de generación.
 * @returns {{grid: number[][], playerStart: {col: number, row: number}, corePos: {col: number, row: number}, exitPos: {col: number, row: number}}}
 */
function _buildGrid() {
    // Paso 1: Crear grid vacío
    var grid = [];
    for (var r = 0; r < GRID_ROWS; r++) {
        grid[r] = [];
        for (var c = 0; c < GRID_COLS; c++) {
            grid[r][c] = CELL_EMPTY;
        }
    }

    // Paso 2: Colocar muros en los bordes
    for (var r = 0; r < GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
            if (r === 0 || r === GRID_ROWS - 1 || c === 0 || c === GRID_COLS - 1) {
                grid[r][c] = CELL_WALL;
            }
        }
    }

    // Paso 3: Colocar muros fijos en patrón alterno (columna y fila ambas pares)
    for (var r = 2; r < GRID_ROWS - 1; r += 2) {
        for (var c = 2; c < GRID_COLS - 1; c += 2) {
            grid[r][c] = CELL_WALL;
        }
    }

    // Paso 4: Llenar celdas vacías restantes con bloques destructibles (~60%)
    for (var r = 1; r < GRID_ROWS - 1; r++) {
        for (var c = 1; c < GRID_COLS - 1; c++) {
            if (grid[r][c] === CELL_EMPTY) {
                if (Math.random() < 0.6) {
                    grid[r][c] = CELL_DESTRUCTIBLE;
                }
            }
        }
    }

    // Paso 5: Limpiar zona de inicio del jugador (esquina superior izquierda)
    var playerStart = { col: 1, row: 1 };
    clearStartArea(grid, playerStart.col, playerStart.row);

    // Paso 6: Colocar núcleo en zona inferior derecha (posición alejada del inicio)
    var corePos = _placeSpecialCell(grid, CELL_CORE);

    // Paso 7: Colocar salida en zona inferior derecha (diferente del núcleo)
    var exitPos = _placeSpecialCell(grid, CELL_EXIT);

    return { grid: grid, playerStart: playerStart, corePos: corePos, exitPos: exitPos };
}

/**
 * Coloca una celda especial (núcleo o salida) en la zona inferior derecha del grid.
 * Busca una celda vacía o destructible alejada del inicio del jugador.
 * @param {number[][]} grid - Mapa del juego
 * @param {number} cellType - Tipo de celda a colocar (CELL_CORE o CELL_EXIT)
 * @returns {{col: number, row: number}} Posición donde se colocó la celda
 */
function _placeSpecialCell(grid, cellType) {
    // Candidatos en la zona inferior derecha del grid
    // Buscamos en las últimas filas y columnas (excluyendo bordes y muros fijos)
    var candidates = [];
    var halfRows = Math.floor(GRID_ROWS / 2);
    var halfCols = Math.floor(GRID_COLS / 2);

    for (var r = halfRows; r < GRID_ROWS - 1; r++) {
        for (var c = halfCols; c < GRID_COLS - 1; c++) {
            // Solo celdas vacías o destructibles, no muros ni otras celdas especiales
            if (grid[r][c] === CELL_EMPTY || grid[r][c] === CELL_DESTRUCTIBLE) {
                candidates.push({ col: c, row: r });
            }
        }
    }

    // Mezclar candidatos para aleatoriedad
    for (var i = candidates.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = candidates[i];
        candidates[i] = candidates[j];
        candidates[j] = temp;
    }

    // Colocar en el primer candidato disponible
    if (candidates.length > 0) {
        var pos = candidates[0];
        grid[pos.row][pos.col] = cellType;
        return pos;
    }

    // Respaldo: posición fija si no hay candidatos (no debería ocurrir)
    var fallbackCol = GRID_COLS - 2;
    var fallbackRow = GRID_ROWS - 2;
    grid[fallbackRow][fallbackCol] = cellType;
    return { col: fallbackCol, row: fallbackRow };
}

/**
 * Verifica si existe un camino entre dos posiciones usando BFS (flood-fill).
 * Trata bloques destructibles como transitables (el jugador puede destruirlos).
 * @param {number[][]} grid - Mapa del juego
 * @param {{col: number, row: number}} from - Posición de origen
 * @param {{col: number, row: number}} to - Posición de destino
 * @returns {boolean} true si existe un camino
 */
function _isReachable(grid, from, to) {
    // BFS: cola de posiciones por visitar
    var visited = [];
    for (var r = 0; r < GRID_ROWS; r++) {
        visited[r] = [];
        for (var c = 0; c < GRID_COLS; c++) {
            visited[r][c] = false;
        }
    }

    var queue = [{ col: from.col, row: from.row }];
    visited[from.row][from.col] = true;

    // Direcciones: arriba, abajo, izquierda, derecha
    var directions = [
        { dc: 0, dr: -1 },
        { dc: 0, dr: 1 },
        { dc: -1, dr: 0 },
        { dc: 1, dr: 0 }
    ];

    while (queue.length > 0) {
        var current = queue.shift();

        // ¿Llegamos al destino?
        if (current.col === to.col && current.row === to.row) {
            return true;
        }

        for (var d = 0; d < directions.length; d++) {
            var nc = current.col + directions[d].dc;
            var nr = current.row + directions[d].dr;

            // Verificar límites del grid
            if (!isInBounds(nc, nr)) {
                continue;
            }

            // No revisitar celdas
            if (visited[nr][nc]) {
                continue;
            }

            // Solo transitar celdas que no sean muros fijos
            // Los bloques destructibles son transitables (el jugador puede destruirlos)
            var cell = grid[nr][nc];
            if (cell !== CELL_WALL) {
                visited[nr][nc] = true;
                queue.push({ col: nc, row: nr });
            }
        }
    }

    // No se encontró camino
    return false;
}

/**
 * Genera un mapa de respaldo predefinido cuando la generación aleatoria falla.
 * Este mapa garantiza resolubilidad con un diseño simple y abierto.
 * @returns {{grid: number[][], playerStart: {col: number, row: number}, corePos: {col: number, row: number}, exitPos: {col: number, row: number}}}
 */
function _buildFallbackGrid() {
    var grid = [];
    for (var r = 0; r < GRID_ROWS; r++) {
        grid[r] = [];
        for (var c = 0; c < GRID_COLS; c++) {
            // Bordes como muros
            if (r === 0 || r === GRID_ROWS - 1 || c === 0 || c === GRID_COLS - 1) {
                grid[r][c] = CELL_WALL;
            }
            // Patrón alterno de muros fijos
            else if (r % 2 === 0 && c % 2 === 0) {
                grid[r][c] = CELL_WALL;
            }
            // Todo lo demás vacío (mapa abierto de respaldo)
            else {
                grid[r][c] = CELL_EMPTY;
            }
        }
    }

    var playerStart = { col: 1, row: 1 };
    var corePos = { col: GRID_COLS - 4, row: GRID_ROWS - 2 };
    var exitPos = { col: GRID_COLS - 2, row: GRID_ROWS - 2 };

    grid[corePos.row][corePos.col] = CELL_CORE;
    grid[exitPos.row][exitPos.col] = CELL_EXIT;

    return { grid: grid, playerStart: playerStart, corePos: corePos, exitPos: exitPos };
}

/**
 * Obtiene el tipo de celda en una posición del grid.
 * Retorna -1 si la posición está fuera de los límites.
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @param {number} col - Columna de la celda
 * @param {number} row - Fila de la celda
 * @returns {number} Tipo de celda (CELL_*) o -1 si está fuera de límites
 */
function getCellType(grid, col, row) {
    if (!isInBounds(col, row)) {
        return -1;
    }
    return grid[row][col];
}

/**
 * Destruye un bloque destructible, convirtiéndolo en celda vacía.
 * Solo destruye si la celda contiene un bloque destructible.
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @param {number} col - Columna del bloque
 * @param {number} row - Fila del bloque
 * @returns {boolean} true si se destruyó un bloque, false en caso contrario
 */
function destroyBlock(grid, col, row) {
    if (!isInBounds(col, row)) {
        return false;
    }
    if (grid[row][col] === CELL_DESTRUCTIBLE) {
        grid[row][col] = CELL_EMPTY;
        return true;
    }
    return false;
}

/**
 * Limpia la zona de inicio del jugador, eliminando bloques destructibles
 * en la celda indicada y sus celdas adyacentes directas (arriba, abajo, izquierda, derecha).
 * Garantiza que el jugador pueda moverse al inicio de la partida.
 * @param {number[][]} grid - Mapa del juego (array 2D)
 * @param {number} col - Columna de la posición de inicio
 * @param {number} row - Fila de la posición de inicio
 */
function clearStartArea(grid, col, row) {
    // Limpiar la celda del jugador
    if (isInBounds(col, row) && grid[row][col] !== CELL_WALL) {
        grid[row][col] = CELL_EMPTY;
    }

    // Limpiar celdas adyacentes (arriba, abajo, izquierda, derecha)
    var adjacents = [
        { dc: 0, dr: -1 },  // arriba
        { dc: 0, dr: 1 },   // abajo
        { dc: -1, dr: 0 },  // izquierda
        { dc: 1, dr: 0 }    // derecha
    ];

    for (var i = 0; i < adjacents.length; i++) {
        var nc = col + adjacents[i].dc;
        var nr = row + adjacents[i].dr;
        if (isInBounds(nc, nr) && grid[nr][nc] === CELL_DESTRUCTIBLE) {
            grid[nr][nc] = CELL_EMPTY;
        }
    }
}

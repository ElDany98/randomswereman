// enemies.js — Lógica de enemigos, IA de movimiento y sistema de dificultad progresiva
// Módulo de enemigos para Ransomwereman

// ============================================================
// Creación de enemigos
// ============================================================

/**
 * Crea un nuevo enemigo en la posición indicada con los parámetros de dificultad dados.
 * @param {number} col - Columna en el grid
 * @param {number} row - Fila en el grid
 * @param {object} diffParams - Parámetros de dificultad {moveInterval, decisionInterval, chaseProbability}
 * @returns {object} Estado del enemigo
 */
function createEnemy(col, row, diffParams) {
    return {
        col: col,
        row: row,
        alive: true,
        direction: null,
        moveTimer: diffParams.moveInterval,
        decisionTimer: diffParams.decisionInterval,
        moveInterval: diffParams.moveInterval,
        decisionInterval: diffParams.decisionInterval,
        chaseProbability: diffParams.chaseProbability
    };
}

/**
 * Crea los enemigos iniciales de la partida (INITIAL_ENEMY_COUNT).
 * Los posiciona en celdas vacías alejadas del jugador.
 * @param {number[][]} grid - Mapa del juego
 * @param {{col: number, row: number}} playerPos - Posición del jugador
 * @param {object} diffParams - Parámetros de dificultad iniciales
 * @returns {object[]} Array de enemigos creados
 */
function createInitialEnemies(grid, playerPos, diffParams) {
    var enemies = [];
    for (var i = 0; i < INITIAL_ENEMY_COUNT; i++) {
        var pos = findEnemySpawnPosition(grid, playerPos, enemies);
        if (pos === null) break; // No hay más celdas disponibles
        enemies.push(createEnemy(pos.col, pos.row, diffParams));
    }
    return enemies;
}

// ============================================================
// Spawn de enemigos nuevos
// ============================================================

/**
 * Busca una celda vacía válida para spawn de un nuevo enemigo.
 * Prioriza celdas a distancia Manhattan >= ENEMY_SPAWN_MIN_DISTANCE del jugador.
 * Si no hay ninguna, usa la celda vacía más alejada disponible.
 * @param {number[][]} grid - Mapa del juego
 * @param {{col: number, row: number}} playerPos - Posición del jugador
 * @param {object[]} enemies - Enemigos actuales (para evitar solapamiento)
 * @returns {{col: number, row: number}|null} Posición de spawn o null si no hay espacio
 */
function findEnemySpawnPosition(grid, playerPos, enemies) {
    // Recopilar todas las celdas CELL_EMPTY del grid
    var emptyCells = [];
    for (var r = 0; r < GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
            if (grid[r][c] === CELL_EMPTY) {
                emptyCells.push({ col: c, row: r });
            }
        }
    }

    // Filtrar celdas ocupadas por el jugador o enemigos existentes
    var candidates = emptyCells.filter(function(cell) {
        if (cell.col === playerPos.col && cell.row === playerPos.row) return false;
        for (var i = 0; i < enemies.length; i++) {
            if (cell.col === enemies[i].col && cell.row === enemies[i].row) return false;
        }
        return true;
    });

    // Si no hay celdas disponibles, retornar null
    if (candidates.length === 0) return null;

    // Calcular distancia Manhattan de cada candidata al jugador
    var withDistance = candidates.map(function(cell) {
        return { cell: cell, dist: manhattanDistance(cell, playerPos) };
    });

    // Filtrar candidatas con distancia >= ENEMY_SPAWN_MIN_DISTANCE
    var farCandidates = withDistance.filter(function(item) {
        return item.dist >= ENEMY_SPAWN_MIN_DISTANCE;
    });

    // Si hay candidatas válidas a distancia suficiente, elegir una aleatoriamente
    if (farCandidates.length > 0) {
        var idx = Math.floor(Math.random() * farCandidates.length);
        return farCandidates[idx].cell;
    }

    // Si no hay candidatas a distancia >= 5, usar la celda vacía más alejada
    var farthest = withDistance[0];
    for (var i = 1; i < withDistance.length; i++) {
        if (withDistance[i].dist > farthest.dist) {
            farthest = withDistance[i];
        }
    }
    return farthest.cell;
}

// ============================================================
// Actualización de enemigos
// ============================================================

/**
 * Actualiza todos los enemigos: temporizadores de movimiento, decisiones de dirección,
 * ejecución de movimiento. No verifica colisiones con el jugador (eso lo hace game.js).
 * @param {object[]} enemies - Array de enemigos activos
 * @param {number} deltaTime - Tiempo transcurrido en ms
 * @param {number[][]} grid - Mapa del juego
 * @param {{col: number, row: number}} playerPos - Posición del jugador (para persecución)
 * @returns {object[]} Array de enemigos actualizado
 */
function updateEnemies(enemies, deltaTime, grid, playerPos) {
    // Offsets de dirección para calcular nueva posición
    var offsets = {
        'up':    { dc: 0,  dr: -1 },
        'down':  { dc: 0,  dr: 1  },
        'left':  { dc: -1, dr: 0  },
        'right': { dc: 1,  dr: 0  }
    };

    for (var i = 0; i < enemies.length; i++) {
        var enemy = enemies[i];
        if (!enemy.alive) continue;

        // 1-2. Decrementar temporizadores
        enemy.moveTimer -= deltaTime;
        enemy.decisionTimer -= deltaTime;

        // 3. Si decisionTimer expiró: recalcular dirección
        if (enemy.decisionTimer <= 0) {
            enemy.direction = decideEnemyDirection(enemy, grid, playerPos);
            enemy.decisionTimer = enemy.decisionInterval;
        }

        // 4. Si moveTimer expiró: intentar mover
        if (enemy.moveTimer <= 0) {
            if (enemy.direction !== null) {
                var off = offsets[enemy.direction];
                var nc = enemy.col + off.dc;
                var nr = enemy.row + off.dr;
                // Solo mover si la celda destino es CELL_EMPTY y está dentro del grid
                if (isInBounds(nc, nr) && grid[nr][nc] === CELL_EMPTY) {
                    enemy.col = nc;
                    enemy.row = nr;
                }
            }
            enemy.moveTimer = enemy.moveInterval;
        }
    }

    return enemies;
}

/**
 * Decide la próxima dirección de un enemigo.
 * Con probabilidad chaseProbability, elige la dirección que reduce distancia Manhattan al jugador.
 * En caso contrario, prioriza continuar en la dirección actual; si no es posible, elige aleatoria.
 * Si no hay celdas transitables adyacentes, retorna null (enemigo se queda quieto).
 * @param {object} enemy - Estado del enemigo
 * @param {number[][]} grid - Mapa del juego
 * @param {{col: number, row: number}} playerPos - Posición del jugador
 * @returns {string|null} Dirección elegida ('up','down','left','right') o null
 */
function decideEnemyDirection(enemy, grid, playerPos) {
    // Direcciones posibles con sus offsets (col, row)
    var directions = [
        { name: 'up',    dc: 0,  dr: -1 },
        { name: 'down',  dc: 0,  dr: 1  },
        { name: 'left',  dc: -1, dr: 0  },
        { name: 'right', dc: 1,  dr: 0  }
    ];

    // 1. Filtrar a solo celdas CELL_EMPTY adyacentes dentro del grid
    var walkable = [];
    for (var i = 0; i < directions.length; i++) {
        var nc = enemy.col + directions[i].dc;
        var nr = enemy.row + directions[i].dr;
        if (isInBounds(nc, nr) && grid[nr][nc] === CELL_EMPTY) {
            walkable.push(directions[i]);
        }
    }

    // 2. Sin celdas transitables: quedarse quieto
    if (walkable.length === 0) return null;

    // 3. Generar número aleatorio para decidir modo
    var r = Math.random();

    if (r < enemy.chaseProbability) {
        // 4. Modo persecución: minimizar distancia Manhattan al jugador
        var bestDist = Infinity;
        var bestDirs = [];
        for (var i = 0; i < walkable.length; i++) {
            var nc = enemy.col + walkable[i].dc;
            var nr = enemy.row + walkable[i].dr;
            var dist = manhattanDistance({ col: nc, row: nr }, playerPos);
            if (dist < bestDist) {
                bestDist = dist;
                bestDirs = [walkable[i]];
            } else if (dist === bestDist) {
                bestDirs.push(walkable[i]);
            }
        }
        // Si hay empate, elegir aleatoriamente entre las empatadas
        var chosen = bestDirs[Math.floor(Math.random() * bestDirs.length)];
        return chosen.name;
    } else {
        // 5. Modo patrulla/aleatorio: priorizar dirección actual si es válida
        if (enemy.direction !== null) {
            for (var i = 0; i < walkable.length; i++) {
                if (walkable[i].name === enemy.direction) {
                    return enemy.direction;
                }
            }
        }
        // Dirección actual no válida o null: elegir aleatoria entre transitables
        var chosen = walkable[Math.floor(Math.random() * walkable.length)];
        return chosen.name;
    }
}

/**
 * Calcula la distancia Manhattan entre dos posiciones del grid.
 * @param {{col: number, row: number}} a - Posición A
 * @param {{col: number, row: number}} b - Posición B
 * @returns {number} Distancia Manhattan
 */
function manhattanDistance(a, b) {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

// ============================================================
// Colisiones
// ============================================================

/**
 * Verifica si algún enemigo está en la misma celda que el jugador.
 * @param {object[]} enemies - Array de enemigos activos
 * @param {{col: number, row: number}} playerPos - Posición del jugador
 * @returns {boolean} true si hay colisión enemigo-jugador
 */
function checkEnemyPlayerCollision(enemies, playerPos) {
    for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].alive && enemies[i].col === playerPos.col && enemies[i].row === playerPos.row) {
            return true;
        }
    }
    return false;
}

/**
 * Elimina enemigos alcanzados por propagación activa de scripts.
 * Retorna metadata de eliminación con conteo de kills directos vs por cadena.
 * @param {object[]} enemies - Array de enemigos activos
 * @param {object[]} scripts - Array de scripts (con propagación activa)
 * @returns {{enemies: object[], killed: number, chainKilled: number}}
 *   enemies: supervivientes, killed: eliminados por scripts directos,
 *   chainKilled: eliminados por scripts activados en cadena
 */
function removeEnemiesInPropagation(enemies, scripts) {
    var killed = 0;
    var chainKilled = 0;

    // Marcar enemigos alcanzados por propagación activa como no vivos
    for (var i = 0; i < enemies.length; i++) {
        var enemy = enemies[i];
        if (!enemy.alive) continue;

        for (var s = 0; s < scripts.length; s++) {
            var script = scripts[s];
            if (script.propagation === null || script.propagation.timeRemaining <= 0) continue;

            var cells = script.propagation.cells;
            for (var c = 0; c < cells.length; c++) {
                if (cells[c].col === enemy.col && cells[c].row === enemy.row) {
                    enemy.alive = false;
                    // Contabilizar según si el script fue activado por cadena o directamente
                    if (script.isChain) {
                        chainKilled++;
                    } else {
                        killed++;
                    }
                    break;
                }
            }
            if (!enemy.alive) break;
        }
    }

    // Retornar metadata con enemigos supervivientes y conteos de eliminación
    return {
        enemies: enemies.filter(function(e) { return e.alive; }),
        killed: killed,
        chainKilled: chainKilled
    };
}

// ============================================================
// Sistema de dificultad
// ============================================================

/**
 * Calcula los parámetros de dificultad para un nivel dado.
 * Niveles 0-3: usa DIFFICULTY_TABLE directamente.
 * Nivel 4+: fórmula lineal con mínimos/máximos.
 * @param {number} level - Nivel de dificultad (0, 1, 2, ...)
 * @returns {{moveInterval: number, decisionInterval: number, chaseProbability: number}}
 */
function getDifficultyParams(level) {
    // Niveles 0-3: retornar copia de la tabla directamente
    if (level >= 0 && level <= 3) {
        var entry = DIFFICULTY_TABLE[level];
        return {
            moveInterval: entry.moveInterval,
            decisionInterval: entry.decisionInterval,
            chaseProbability: entry.chaseProbability
        };
    }

    // Nivel 4+: fórmula lineal basada en nivel 3 como base
    var moveInterval = Math.max(DIFFICULTY_MIN_MOVE_INTERVAL, 500 - (level - 3) * DIFFICULTY_STEP_MOVE);
    var decisionInterval = Math.max(DIFFICULTY_MIN_DECISION_INTERVAL, 700 - (level - 3) * DIFFICULTY_STEP_DECISION);
    var chaseProbability = Math.min(DIFFICULTY_MAX_CHASE_PROBABILITY, 0.40 + (level - 3) * DIFFICULTY_STEP_CHASE);

    return {
        moveInterval: moveInterval,
        decisionInterval: decisionInterval,
        chaseProbability: chaseProbability
    };
}

/**
 * Aplica los nuevos parámetros de dificultad a todos los enemigos activos.
 * @param {object[]} enemies - Array de enemigos
 * @param {object} diffParams - Nuevos parámetros de dificultad
 */
function applyDifficultyToEnemies(enemies, diffParams) {
    for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].alive) {
            enemies[i].moveInterval = diffParams.moveInterval;
            enemies[i].decisionInterval = diffParams.decisionInterval;
            enemies[i].chaseProbability = diffParams.chaseProbability;
        }
    }
}

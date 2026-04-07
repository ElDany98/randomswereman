// render.js — Renderizado del juego (canvas 2D)
// Módulo encargado de dibujar todos los elementos visuales en el canvas

/**
 * Inicializa el contexto de renderizado 2D del canvas.
 * Configura las dimensiones del canvas según las constantes del grid.
 * @param {HTMLCanvasElement} canvas - Elemento canvas del DOM
 * @returns {CanvasRenderingContext2D} Contexto 2D del canvas
 */
function initRenderer(canvas) {
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    var ctx = canvas.getContext('2d');
    return ctx;
}

/**
 * Dibuja un frame completo del juego.
 * Limpia el canvas y dibuja todos los elementos en orden:
 * grid → scripts → propagación → enemigos → jugador.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {object} gameState - Estado global del juego
 */
function drawFrame(ctx, gameState) {
    // Limpiar canvas completo con color de fondo
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Dibujar capas en orden (de fondo a frente)
    drawGrid(ctx, gameState.grid, gameState);
    drawScripts(ctx, gameState.scripts);
    drawPropagation(ctx, gameState.scripts);
    if (gameState.enemies) { drawEnemies(ctx, gameState.enemies); }
    drawPlayer(ctx, gameState.player);
}

/**
 * Dibuja el grid del mapa: muros, bloques destructibles, celdas vacías, núcleo y salida.
 * Cada tipo de celda tiene un color distinto definido en la paleta COLORS.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {number[][]} grid - Array 2D del mapa
 * @param {object} gameState - Estado del juego (para verificar estado de la salida)
 */
function drawGrid(ctx, grid, gameState) {
    // Dibujar líneas de grid sutiles (fondo digital)
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var c = 0; c <= GRID_COLS; c++) {
        var x = c * TILE_SIZE;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
    }
    for (var r = 0; r <= GRID_ROWS; r++) {
        var y = r * TILE_SIZE;
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
    }
    ctx.stroke();

    // Puntos en intersecciones del grid (nodos de red)
    ctx.fillStyle = '#1a1a30';
    for (var c = 0; c <= GRID_COLS; c++) {
        for (var r = 0; r <= GRID_ROWS; r++) {
            ctx.fillRect(c * TILE_SIZE - 1, r * TILE_SIZE - 1, 2, 2);
        }
    }

    for (var row = 0; row < GRID_ROWS; row++) {
        for (var col = 0; col < GRID_COLS; col++) {
            var pos = gridToPixel(col, row);
            var cellType = grid[row][col];

            switch (cellType) {
                case CELL_EMPTY:
                    // Celda vacía — fondo oscuro sutil
                    ctx.fillStyle = COLORS.empty;
                    ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                    break;

                case CELL_WALL:
                    // Muro indestructible — servidor blindado con circuitos
                    ctx.fillStyle = COLORS.wall;
                    ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                    // Borde exterior
                    ctx.strokeStyle = COLORS.wallBorder;
                    ctx.lineWidth = 2;
                    ctx.strokeRect(pos.x + 1, pos.y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                    // Highlight superior-izquierdo (simula luz/volumen)
                    ctx.strokeStyle = COLORS.wallHighlight;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(pos.x + 2, pos.y + TILE_SIZE - 2);
                    ctx.lineTo(pos.x + 2, pos.y + 2);
                    ctx.lineTo(pos.x + TILE_SIZE - 2, pos.y + 2);
                    ctx.stroke();
                    // Patrón interior: líneas horizontales simulando circuitos
                    ctx.strokeStyle = COLORS.wallBorder;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(pos.x + 6, pos.y + 12);
                    ctx.lineTo(pos.x + TILE_SIZE - 6, pos.y + 12);
                    ctx.moveTo(pos.x + 6, pos.y + 20);
                    ctx.lineTo(pos.x + TILE_SIZE - 6, pos.y + 20);
                    ctx.moveTo(pos.x + 6, pos.y + 28);
                    ctx.lineTo(pos.x + TILE_SIZE - 6, pos.y + 28);
                    ctx.stroke();
                    break;

                case CELL_DESTRUCTIBLE:
                    // Bloque destructible — nodo vulnerable con rejilla de datos
                    ctx.fillStyle = COLORS.destructible;
                    ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                    // Borde exterior verde
                    ctx.strokeStyle = COLORS.destructibleBorder;
                    ctx.lineWidth = 2;
                    ctx.strokeRect(pos.x + 1, pos.y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                    // Patrón interior: rejilla de puntos simulando datos
                    ctx.fillStyle = COLORS.destructiblePattern;
                    for (var dy = 8; dy < TILE_SIZE - 4; dy += 8) {
                        for (var dx = 8; dx < TILE_SIZE - 4; dx += 8) {
                            ctx.fillRect(pos.x + dx, pos.y + dy, 2, 2);
                        }
                    }
                    break;

                case CELL_CORE:
                    // Núcleo del sistema — corazón digital con glow y símbolo
                    ctx.fillStyle = COLORS.empty;
                    ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                    var pulsePhase = (Date.now() % 1000) / 1000;
                    var pulseSize = 0.6 + 0.2 * Math.sin(pulsePhase * Math.PI * 2);
                    var centerX = pos.x + TILE_SIZE / 2;
                    var centerY = pos.y + TILE_SIZE / 2;
                    var radius = (TILE_SIZE / 2) * pulseSize;
                    // Glow exterior amplio (capa más externa)
                    ctx.fillStyle = COLORS.coreGlow;
                    ctx.globalAlpha = 0.15 + 0.1 * Math.sin(pulsePhase * Math.PI * 2);
                    ctx.beginPath();
                    ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
                    ctx.fill();
                    // Halo de pulso medio
                    ctx.fillStyle = COLORS.corePulse;
                    ctx.globalAlpha = 0.3 + 0.2 * Math.sin(pulsePhase * Math.PI * 2);
                    ctx.beginPath();
                    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = 1.0;
                    // Núcleo sólido interior
                    ctx.fillStyle = COLORS.core;
                    ctx.beginPath();
                    ctx.arc(centerX, centerY, radius - 2, 0, Math.PI * 2);
                    ctx.fill();
                    // Símbolo central: rombo dorado
                    ctx.fillStyle = '#ffcc00';
                    ctx.beginPath();
                    ctx.moveTo(centerX, centerY - 5);
                    ctx.lineTo(centerX + 5, centerY);
                    ctx.lineTo(centerX, centerY + 5);
                    ctx.lineTo(centerX - 5, centerY);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case CELL_EXIT:
                    // Salida — portal de escape con estados bloqueado/desbloqueado
                    ctx.fillStyle = COLORS.empty;
                    ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                    if (gameState && gameState.wormImplanted) {
                        // Salida desbloqueada — glow exterior
                        ctx.fillStyle = COLORS.exitUnlockedGlow;
                        ctx.globalAlpha = 0.4 + 0.3 * Math.sin((Date.now() % 800) / 800 * Math.PI * 2);
                        ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);
                        // Rectángulo interior verde brillante
                        ctx.fillStyle = COLORS.exitUnlocked;
                        ctx.globalAlpha = 0.7 + 0.3 * Math.sin((Date.now() % 800) / 800 * Math.PI * 2);
                        ctx.fillRect(pos.x + 4, pos.y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                        ctx.globalAlpha = 1.0;
                        // Flecha de salida blanca
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.moveTo(pos.x + 10, pos.y + TILE_SIZE / 2);
                        ctx.lineTo(pos.x + TILE_SIZE - 10, pos.y + TILE_SIZE / 2);
                        ctx.lineTo(pos.x + TILE_SIZE - 16, pos.y + TILE_SIZE / 2 - 6);
                        ctx.moveTo(pos.x + TILE_SIZE - 10, pos.y + TILE_SIZE / 2);
                        ctx.lineTo(pos.x + TILE_SIZE - 16, pos.y + TILE_SIZE / 2 + 6);
                        ctx.stroke();
                    } else {
                        // Salida bloqueada — borde visible
                        ctx.fillStyle = COLORS.exitLocked;
                        ctx.fillRect(pos.x + 4, pos.y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                        ctx.strokeStyle = COLORS.exitLockedBorder;
                        ctx.lineWidth = 2;
                        ctx.strokeRect(pos.x + 4, pos.y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                        // Símbolo X de bloqueado
                        ctx.strokeStyle = '#555577';
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.moveTo(pos.x + 12, pos.y + 12);
                        ctx.lineTo(pos.x + TILE_SIZE - 12, pos.y + TILE_SIZE - 12);
                        ctx.moveTo(pos.x + TILE_SIZE - 12, pos.y + 12);
                        ctx.lineTo(pos.x + 12, pos.y + TILE_SIZE - 12);
                        ctx.stroke();
                    }
                    break;
            }
        }
    }
}


/**
 * Dibuja al jugador como un hacker encapuchado en pixel art procedural.
 * Silueta reconocible: capucha, ojos brillantes, cuerpo compacto.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {object} player - Estado del jugador {col, row, alive}
 */
function drawPlayer(ctx, player) {
    if (!player || !player.alive) {
        return;
    }

    var pos = gridToPixel(player.col, player.row);
    var x = pos.x;
    var y = pos.y;
    var s = TILE_SIZE / 40; // Factor de escala (1.0 para TILE_SIZE=40)

    // Glow sutil alrededor del personaje
    ctx.fillStyle = COLORS.player;
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.arc(x + 20 * s, y + 22 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Capucha (parte superior oscura)
    ctx.fillStyle = COLORS.playerHood;
    ctx.fillRect(x + 12 * s, y + 4 * s, 16 * s, 4 * s);   // Tope de capucha
    ctx.fillRect(x + 8 * s, y + 8 * s, 24 * s, 4 * s);     // Capucha ancha
    ctx.fillRect(x + 6 * s, y + 12 * s, 28 * s, 4 * s);    // Base de capucha

    // Ojos brillantes verde neón
    ctx.fillStyle = COLORS.playerEyes;
    ctx.fillRect(x + 12 * s, y + 14 * s, 4 * s, 3 * s);    // Ojo izquierdo
    ctx.fillRect(x + 24 * s, y + 14 * s, 4 * s, 3 * s);    // Ojo derecho

    // Cuerpo cyan con borde
    ctx.fillStyle = COLORS.playerBorder;
    ctx.fillRect(x + 8 * s, y + 18 * s, 24 * s, 14 * s);   // Borde del cuerpo
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(x + 10 * s, y + 19 * s, 20 * s, 12 * s);  // Cuerpo interior

    // Detalle del traje (línea de acento)
    ctx.fillStyle = COLORS.playerAccent;
    ctx.fillRect(x + 18 * s, y + 20 * s, 4 * s, 10 * s);   // Línea central

    // Base / pies
    ctx.fillStyle = COLORS.playerBorder;
    ctx.fillRect(x + 10 * s, y + 32 * s, 8 * s, 4 * s);    // Pie izquierdo
    ctx.fillRect(x + 22 * s, y + 32 * s, 8 * s, 4 * s);    // Pie derecho
}

/**
 * Dibuja todos los enemigos activos como sprites procedurales de "antivirus".
 * Cada enemigo tiene un glow sutil, cuerpo hexagonal, borde y ojo escáner.
 * Se diferencia visualmente del jugador por forma y paleta de color.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {object[]} enemies - Array de enemigos activos
 */
function drawEnemies(ctx, enemies) {
    if (!enemies || enemies.length === 0) {
        return;
    }

    for (var i = 0; i < enemies.length; i++) {
        var enemy = enemies[i];
        if (!enemy.alive) {
            continue;
        }

        var pos = gridToPixel(enemy.col, enemy.row);
        var x = pos.x;
        var y = pos.y;
        var s = TILE_SIZE / 40; // Factor de escala (1.0 para TILE_SIZE=40)
        var centerX = x + 20 * s;
        var centerY = y + 20 * s;

        // Glow sutil detrás del enemigo (baja opacidad)
        ctx.fillStyle = COLORS.enemyGlow;
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 18 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Cuerpo hexagonal (escudo antivirus)
        var bodyRadius = 14 * s;
        var sides = 6;
        ctx.fillStyle = COLORS.enemy;
        ctx.beginPath();
        for (var si = 0; si < sides; si++) {
            var angle = (Math.PI * 2 / sides) * si - Math.PI / 2;
            var px = centerX + bodyRadius * Math.cos(angle);
            var py = centerY + bodyRadius * Math.sin(angle);
            if (si === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Borde del hexágono
        ctx.strokeStyle = COLORS.enemyBorder;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Ojo escáner central (blanco)
        ctx.fillStyle = COLORS.enemyEye;
        ctx.beginPath();
        ctx.arc(centerX, centerY - 2 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();

        // Pupila del ojo (color enemigo, más oscuro)
        ctx.fillStyle = COLORS.enemyBorder;
        ctx.beginPath();
        ctx.arc(centerX, centerY - 2 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();

        // Línea escáner horizontal debajo del ojo
        ctx.strokeStyle = COLORS.enemyEye;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(centerX - 8 * s, centerY + 6 * s);
        ctx.lineTo(centerX + 8 * s, centerY + 6 * s);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
    }
}

/**
 * Dibuja los scripts activos como octágonos con glow y temporizador.
 * Parpadeo más agresivo cuando queda poco tiempo.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {object[]} scripts - Array de scripts activos
 */
function drawScripts(ctx, scripts) {
    if (!scripts || scripts.length === 0) {
        return;
    }

    for (var i = 0; i < scripts.length; i++) {
        var script = scripts[i];
        if (!script.active) {
            continue;
        }

        var pos = gridToPixel(script.col, script.row);
        var centerX = pos.x + TILE_SIZE / 2;
        var centerY = pos.y + TILE_SIZE / 2;
        var timerRatio = Math.max(0, script.timer / SCRIPT_TIMER);

        // Parpadeo: más agresivo cuando timer < 1s
        var blinkSpeed = timerRatio < 0.33 ? 12 : timerRatio < 0.5 ? 6 : 3;
        var blinkAlpha = 0.5 + 0.5 * Math.abs(Math.sin(Date.now() / 1000 * Math.PI * blinkSpeed));

        var maxRadius = TILE_SIZE / 2 - 3;
        var currentRadius = maxRadius * (0.6 + 0.4 * timerRatio);

        // Glow exterior sutil
        ctx.fillStyle = COLORS.scriptGlow;
        ctx.globalAlpha = 0.4 * blinkAlpha;
        ctx.beginPath();
        ctx.arc(centerX, centerY, currentRadius + 4, 0, Math.PI * 2);
        ctx.fill();

        // Octágono principal
        ctx.fillStyle = COLORS.script;
        ctx.globalAlpha = blinkAlpha;
        ctx.beginPath();
        var sides = 8;
        for (var s = 0; s < sides; s++) {
            var angle = (Math.PI * 2 / sides) * s - Math.PI / sides;
            var px = centerX + currentRadius * Math.cos(angle);
            var py = centerY + currentRadius * Math.sin(angle);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Borde del octágono
        ctx.strokeStyle = COLORS.scriptBorder;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Texto del temporizador
        var secondsLeft = Math.ceil(script.timer / 1000);
        ctx.fillStyle = COLORS.scriptTimer;
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(secondsLeft.toString(), centerX, centerY);
    }
}

/**
 * Dibuja el efecto visual de propagación como pulso digital rectangular.
 * Gradiente de color exterior→interior con fade-out progresivo.
 * @param {CanvasRenderingContext2D} ctx - Contexto 2D del canvas
 * @param {object[]} scripts - Scripts que pueden tener propagación activa
 */
function drawPropagation(ctx, scripts) {
    if (!scripts || scripts.length === 0) {
        return;
    }

    for (var i = 0; i < scripts.length; i++) {
        var script = scripts[i];
        if (!script.propagation || script.propagation.timeRemaining <= 0) {
            continue;
        }

        var cells = script.propagation.cells;
        var fadeRatio = Math.max(0, Math.min(1, script.propagation.timeRemaining / PROPAGATION_DURATION));

        for (var j = 0; j < cells.length; j++) {
            var cell = cells[j];
            var pos = gridToPixel(cell.col, cell.row);

            // Onda rectangular exterior (pulso digital)
            ctx.fillStyle = COLORS.propagation;
            ctx.globalAlpha = 0.6 * fadeRatio;
            ctx.fillRect(pos.x + 2, pos.y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

            // Centro brillante (gradiente interior)
            ctx.fillStyle = COLORS.propagationCore;
            ctx.globalAlpha = 0.8 * fadeRatio;
            ctx.fillRect(pos.x + 8, pos.y + 8, TILE_SIZE - 16, TILE_SIZE - 16);

            // Glow exterior sutil
            ctx.fillStyle = COLORS.propagationGlow;
            ctx.globalAlpha = 0.25 * fadeRatio;
            ctx.fillRect(pos.x, pos.y, TILE_SIZE, TILE_SIZE);

            // Partículas dispersas (pequeños cuadrados)
            ctx.fillStyle = COLORS.propagationCore;
            ctx.globalAlpha = 0.5 * fadeRatio;
            var seed = cell.col * 7 + cell.row * 13 + j;
            ctx.fillRect(pos.x + (seed % 28) + 4, pos.y + ((seed * 3) % 28) + 4, 3, 3);
            ctx.fillRect(pos.x + ((seed * 5) % 28) + 4, pos.y + ((seed * 7) % 28) + 4, 2, 2);

            ctx.globalAlpha = 1.0;
        }
    }
}

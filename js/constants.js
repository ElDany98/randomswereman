// constants.js — Constantes del juego (tamaños de grid, tiempos, colores)
// Módulo de constantes globales para Ransomwereman MVP

// Dimensiones del grid (en celdas)
const TILE_SIZE = 40;        // Píxeles por celda
const GRID_COLS = 15;        // Columnas del grid (impar para patrón alterno)
const GRID_ROWS = 13;        // Filas del grid (impar para patrón alterno)
const CANVAS_WIDTH = GRID_COLS * TILE_SIZE;   // Ancho total del canvas en píxeles
const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE;  // Alto total del canvas en píxeles

// Tipos de celda (valores del array 2D del mapa)
const CELL_EMPTY = 0;        // Celda vacía, transitable
const CELL_WALL = 1;         // Muro fijo, indestructible
const CELL_DESTRUCTIBLE = 2; // Bloque destructible, destruido por propagación
const CELL_CORE = 3;         // Núcleo del sistema, objetivo principal
const CELL_EXIT = 4;         // Salida del nivel, bloqueada hasta implantar gusano

// Tiempos y rangos
const SCRIPT_TIMER = 3000;          // Temporizador del script en milisegundos
const PROPAGATION_DURATION = 500;   // Duración visual de la propagación en milisegundos
const PROPAGATION_RANGE = 2;        // Alcance de propagación en celdas por dirección

// Límites del MVP
const MAX_ACTIVE_SCRIPTS = 1;       // Scripts simultáneos permitidos

// Fases del juego
const PHASE_PLAYING = 'playing';    // Partida en curso
const PHASE_VICTORY = 'victory';    // Jugador ganó (escapó con gusano implantado)
const PHASE_DEFEAT = 'defeat';      // Jugador perdió (alcanzado por propagación)

// Paleta de colores retro-cyber (ampliada en Fase 2)
const COLORS = {
    // Fondo y ambiente
    background: '#080810',
    empty: '#0c0c1e',
    gridLine: '#141430',

    // Muros — bloques blindados del sistema
    wall: '#1a1a3e',
    wallBorder: '#2d2d6b',
    wallHighlight: '#3a3a7a',

    // Bloques destructibles — nodos vulnerables
    destructible: '#1a3a1a',
    destructibleBorder: '#2d6b2d',
    destructiblePattern: '#245a24',

    // Núcleo del sistema
    core: '#ff0044',
    corePulse: '#ff3366',
    coreGlow: '#ff004488',

    // Salida
    exitLocked: '#333355',
    exitLockedBorder: '#444466',
    exitUnlocked: '#00ff88',
    exitUnlockedGlow: '#00ff8844',

    // Jugador — hacker encapuchado
    player: '#00ccff',
    playerBorder: '#0088cc',
    playerHood: '#0a1a2a',
    playerEyes: '#00ff88',
    playerAccent: '#00eeff',

    // Scripts
    script: '#ffaa00',
    scriptBorder: '#cc8800',
    scriptTimer: '#ffffff',
    scriptGlow: '#ffaa0044',

    // Propagación
    propagation: '#ff4400',
    propagationGlow: '#ff8800',
    propagationCore: '#ffcc00',

    // HUD
    hud: '#00ff88',
    hudWarning: '#ff4444',
    hudAccent: '#00ccff',
    hudBg: '#0a0a1aee',
    hudBorder: '#2d2d6b',
    hudTitle: '#ffffff',

    // Overlays y pantallas
    overlayBg: 'rgba(8, 8, 16, 0.92)',
    victoryColor: '#00ff88',
    defeatColor: '#ff0044',
    victoryGlow: '#00ff8866',
    defeatGlow: '#ff004466',

    // Enemigos — procesos antivirus
    enemy: '#ff3366',
    enemyBorder: '#cc1144',
    enemyEye: '#ffffff',
    enemyGlow: '#ff336644'
};

// ============================================================
// Constantes de Enemigos y Dificultad
// ============================================================

// Temporizador de partida
const MATCH_TIMER = 180000;          // 180 segundos (3:00 minutos) en ms
const MATCH_TIMER_WARNING = 30000;   // Umbral de advertencia: 30 segundos en ms

// Enemigos
const INITIAL_ENEMY_COUNT = 3;       // Enemigos al inicio de la partida
const MAX_ENEMIES = 8;               // Máximo de enemigos simultáneos
const ENEMY_SPAWN_MIN_DISTANCE = 5;  // Distancia Manhattan mínima al jugador para spawn

// Dificultad progresiva
const DIFFICULTY_INTERVAL = 20000;   // Intervalo de incremento de dificultad en ms (20s)

// Tabla de parámetros por nivel de dificultad (niveles 0-3)
// Para nivel 4+: fórmula lineal con mínimos/máximos
const DIFFICULTY_TABLE = [
    { moveInterval: 800, decisionInterval: 1000, chaseProbability: 0.10 }, // Nivel 0
    { moveInterval: 700, decisionInterval: 900,  chaseProbability: 0.20 }, // Nivel 1
    { moveInterval: 600, decisionInterval: 800,  chaseProbability: 0.30 }, // Nivel 2
    { moveInterval: 500, decisionInterval: 700,  chaseProbability: 0.40 }  // Nivel 3
];

// Límites para nivel 4+ (fórmula lineal)
const DIFFICULTY_MIN_MOVE_INTERVAL = 300;       // Velocidad mínima (ms)
const DIFFICULTY_MIN_DECISION_INTERVAL = 400;   // Intervalo de decisión mínimo (ms)
const DIFFICULTY_MAX_CHASE_PROBABILITY = 0.70;  // Probabilidad de persecución máxima
const DIFFICULTY_STEP_MOVE = 50;                // Reducción por nivel adicional (ms)
const DIFFICULTY_STEP_DECISION = 50;            // Reducción por nivel adicional (ms)
const DIFFICULTY_STEP_CHASE = 0.10;             // Incremento por nivel adicional

// ============================================================
// Constantes de Puntuación
// ============================================================

// Puntos por acciones del juego
const SCORE_DESTROY_BLOCK = 10;       // Puntos por destruir un bloque destructible
const SCORE_KILL_ENEMY = 50;          // Puntos por eliminar un enemigo
const SCORE_IMPLANT_WORM = 200;       // Puntos por implantar el gusano en el núcleo
const SCORE_ESCAPE = 300;             // Puntos por escapar (completar nivel)
const SCORE_TIME_BONUS_PER_SEC = 5;   // Puntos por segundo restante al ganar
const SCORE_CHAIN_MULTIPLIER = 2;     // Multiplicador para acciones en reacción en cadena

// Claves de localStorage para persistencia de récords
const STORAGE_KEY_HIGH_SCORE = 'ransomwereman_highScore';
const STORAGE_KEY_BEST_TIME = 'ransomwereman_bestTime';
const STORAGE_KEY_TOTAL_WINS = 'ransomwereman_totalWins';

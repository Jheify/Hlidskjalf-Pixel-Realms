
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// Version 0.7 - Into the Darkness
// ==========================================

// CONFIGURACION

const $ = id => document.getElementById(id);

const canvas = $("game");
const ctx = canvas.getContext("2d");

const TILE_SIZE = 32;
const COLS = canvas.width / TILE_SIZE;
const ROWS = canvas.height / TILE_SIZE;
const VISION_RADIUS = 5;

ctx.imageSmoothingEnabled = false;

const directions = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
];


// ESTADO DEL JUEGO

let dungeon = [];
let rooms = [];
let enemies = [];

let visible = [];
let explored = [];

let floor = 1;
let turns = 0;
let kills = 0;
let gameOver = false;

let floatingTexts = [];
let effects = [];

const stairs = { x: 0, y: 0 };


// JUGADOR

const player = {
    name: "Thor",
    x: 0,
    y: 0,
    health: 100,
    maxHealth: 100,
    attack: 15,
    defense: 10,
    criticalChance: 0.15,
    weapon: "Mjölnir",
    level: 1,
    experience: 0,
    nextLevel: 45,
    strengthTurns: 0
};


// HABILIDADES

const abilities = {
    q: {
        name: "Ira del trueno",
        cooldown: 6,
        readyAt: 0,
        range: 2,
        multiplier: 1.8
    },

    e: {
        name: "Lanzamiento de Mjölnir",
        cooldown: 8,
        readyAt: 0,
        range: 5,
        multiplier: 2.5
    },

    r: {
        name: "Poder de Megingjörð",
        cooldown: 12,
        readyAt: 0,
        duration: 5
    }
};


// FUNCIONES AUXILIARES

function random(min, max) {
    return Math.floor(
        Math.random() * (max - min + 1)
    ) + min;
}

function distance(a, b) {
    return Math.abs(a.x - b.x) +
           Math.abs(a.y - b.y);
}

function insideMap(x, y) {
    return (
        x >= 0 && x < COLS &&
        y >= 0 && y < ROWS
    );
}

function isWalkable(x, y) {
    return insideMap(x, y) &&
           dungeon[y][x] === 0;
}

function enemyAt(x, y) {
    return enemies.find(enemy =>
        enemy.x === x &&
        enemy.y === y &&
        enemy.health > 0
    );
}

function effectiveAttack() {
    return Math.floor(
        player.attack *
        (player.strengthTurns > 0 ? 1.5 : 1)
    );
}

function effectiveDefense() {
    return Math.floor(
        player.defense *
        (player.strengthTurns > 0 ? 1.3 : 1)
    );
}


// REGISTRO DE COMBATE

function addLog(message, type = "") {

    const log = $("combat-log");
    const entry = document.createElement("div");

    entry.className = "log-entry";

    if (type) {
        entry.classList.add("log-" + type);
    }

    entry.textContent = message;
    log.appendChild(entry);

    while (log.children.length > 60) {
        log.removeChild(log.firstChild);
    }

    log.scrollTop = log.scrollHeight;
}


// GENERACION PROCEDURAL

function createMap() {

    dungeon = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(1)
    );
}

function roomsOverlap(a, b) {
    return (
        a.x < b.x + b.width + 1 &&
        a.x + a.width + 1 > b.x &&
        a.y < b.y + b.height + 1 &&
        a.y + a.height + 1 > b.y
    );
}

function createRoom(room) {

    for (let y = room.y;
         y < room.y + room.height;
         y++) {

        for (let x = room.x;
             x < room.x + room.width;
             x++) {

            dungeon[y][x] = 0;
        }
    }
}

function horizontalCorridor(x1, x2, y) {

    for (let x = Math.min(x1, x2);
         x <= Math.max(x1, x2);
         x++) {

        dungeon[y][x] = 0;
    }
}

function verticalCorridor(y1, y2, x) {

    for (let y = Math.min(y1, y2);
         y <= Math.max(y1, y2);
         y++) {

        dungeon[y][x] = 0;
    }
}

function connectRooms(a, b) {

    if (random(0, 1) === 0) {

        horizontalCorridor(
            a.centerX, b.centerX, a.centerY
        );

        verticalCorridor(
            a.centerY, b.centerY, b.centerX
        );

    } else {

        verticalCorridor(
            a.centerY, b.centerY, a.centerX
        );

        horizontalCorridor(
            a.centerX, b.centerX, b.centerY
        );
    }
}

function generateDungeon() {

    createMap();

    rooms = [];
    enemies = [];
    floatingTexts = [];
    effects = [];

    for (let i = 0; i < 150; i++) {

        if (rooms.length >= 5) {
            break;
        }

        const width = random(3, 6);
        const height = random(3, 5);

        const x = random(1, COLS - width - 1);
        const y = random(1, ROWS - height - 1);

        const room = {
            x,
            y,
            width,
            height,
            centerX: x + Math.floor(width / 2),
            centerY: y + Math.floor(height / 2)
        };

        if (rooms.some(other =>
            roomsOverlap(room, other))) {

            continue;
        }

        createRoom(room);

        if (rooms.length > 0) {
            connectRooms(
                rooms[rooms.length - 1],
                room
            );
        }

        rooms.push(room);
    }

    // Mapa de respaldo

    if (rooms.length < 2) {

        createMap();

        rooms = [
            {
                x: 2, y: 2,
                width: 5, height: 5,
                centerX: 4, centerY: 4
            },
            {
                x: 12, y: 8,
                width: 5, height: 5,
                centerX: 14, centerY: 10
            }
        ];

        createRoom(rooms[0]);
        createRoom(rooms[1]);
        connectRooms(rooms[0], rooms[1]);
    }

    player.x = rooms[0].centerX;
    player.y = rooms[0].centerY;

    const lastRoom = rooms[rooms.length - 1];

    stairs.x = lastRoom.centerX;
    stairs.y = lastRoom.centerY;

    spawnEnemies();

    initializeFog();
    updateVisibility();

    updateHUD();
    render();
}


// ==========================================
// NIEBLA DE GUERRA
// ==========================================

function initializeFog() {

    visible = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(false)
    );

    explored = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(false)
    );
}


// LINEA DE VISION - BRESENHAM

function hasLineOfSight(start, target) {

    let x = start.x;
    let y = start.y;

    const dx = Math.abs(target.x - x);
    const dy = Math.abs(target.y - y);

    const sx = x < target.x ? 1 : -1;
    const sy = y < target.y ? 1 : -1;

    let error = dx - dy;

    while (true) {

        if (!insideMap(x, y)) {
            return false;
        }

        // Permite ver la pared final,
        // pero no lo que hay detras.

        if (x === target.x && y === target.y) {
            return true;
        }

        if (!isWalkable(x, y)) {
            return false;
        }

        const previousX = x;
        const previousY = y;

        const e2 = error * 2;

        if (e2 > -dy) {
            error -= dy;
            x += sx;
        }

        if (e2 < dx) {
            error += dx;
            y += sy;
        }

        // Evitar vision a traves de esquinas

        if (x !== previousX && y !== previousY) {

            if (
                !isWalkable(x, previousY) ||
                !isWalkable(previousX, y)
            ) {
                return false;
            }
        }
    }
}


// ACTUALIZAR CAMPO VISUAL

function updateVisibility() {

    visible = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(false)
    );

    for (let y = player.y - VISION_RADIUS;
         y <= player.y + VISION_RADIUS;
         y++) {

        for (let x = player.x - VISION_RADIUS;
             x <= player.x + VISION_RADIUS;
             x++) {

            if (!insideMap(x, y)) {
                continue;
            }

            const dx = x - player.x;
            const dy = y - player.y;

            const radius = Math.sqrt(
                dx * dx + dy * dy
            );

            if (radius > VISION_RADIUS) {
                continue;
            }

            if (hasLineOfSight(player, { x, y })) {

                visible[y][x] = true;
                explored[y][x] = true;
            }
        }
    }
}

function isVisible(x, y) {
    return insideMap(x, y) && visible[y][x];
}

function explorationPercentage() {

    let total = 0;
    let discovered = 0;

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            // Solo contar casillas transitables

            if (dungeon[y][x] === 0) {

                total++;

                if (explored[y][x]) {
                    discovered++;
                }
            }
        }
    }

    return total === 0
        ? 0
        : Math.floor(discovered / total * 100);
}


// CREACION DE ENEMIGOS

function createDraugr(x, y) {

    const health = 30 + (floor - 1) * 5;

    return {
        name: "Draugr",
        x,
        y,
        health,
        maxHealth: health,
        attack: 8 + (floor - 1) * 2,
        defense: 3 + Math.floor((floor - 1) / 2),
        detectionRange: 6,
        alerted: false,
        experience: 15 + (floor - 1) * 3
    };
}

function spawnEnemies() {

    const amount = Math.min(2 + floor, 6);
    const positions = [];

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            if (!isWalkable(x, y)) {
                continue;
            }

            if (distance({ x, y }, player) < 5) {
                continue;
            }

            if (x === stairs.x && y === stairs.y) {
                continue;
            }

            positions.push({ x, y });
        }
    }

    for (let i = 0; i < amount; i++) {

        if (positions.length === 0) {
            break;
        }

        const index = random(
            0, positions.length - 1
        );

        const position = positions.splice(index, 1)[0];

        enemies.push(
            createDraugr(position.x, position.y)
        );
    }
}


// INTELIGENCIA ARTIFICIAL - BFS

function findPath(start, target) {

    const queue = [{
        x: start.x,
        y: start.y,
        path: []
    }];

    const visited = new Set([
        start.x + "," + start.y
    ]);

    let index = 0;

    while (index < queue.length) {

        const current = queue[index++];

        if (
            current.x === target.x &&
            current.y === target.y
        ) {
            return current.path;
        }

        for (const direction of directions) {

            const x = current.x + direction.x;
            const y = current.y + direction.y;
            const key = x + "," + y;

            if (!isWalkable(x, y)) {
                continue;
            }

            if (visited.has(key)) {
                continue;
            }

            if (enemyAt(x, y)) {
                continue;
            }

            visited.add(key);

            queue.push({
                x,
                y,
                path: [
                    ...current.path,
                    { x, y }
                ]
            });
        }
    }

    return null;
}


// SISTEMA DE COMBATE

function calculateDamage(attack, defense) {

    return Math.max(
        1,
        attack +
        random(-2, 2) -
        Math.floor(defense / 2)
    );
}

function damageEnemy(enemy, damage, color) {

    if (enemy.health <= 0) {
        return;
    }

    enemy.health = Math.max(
        0, enemy.health - damage
    );

    enemy.alerted = true;

    addFloatingText(
        enemy.x,
        enemy.y,
        "-" + damage,
        color
    );

    if (enemy.health <= 0) {

        kills++;

        addLog(
            "Draugr derrotado. +" +
            enemy.experience + " EXP.",
            "success"
        );

        gainExperience(enemy.experience);
    }
}

function playerAttack(enemy) {

    if (gameOver || enemy.health <= 0) {
        return;
    }

    let damage = calculateDamage(
        effectiveAttack(),
        enemy.defense
    );

    const critical =
        Math.random() < player.criticalChance;

    if (critical) {
        damage *= 2;
    }

    addLog(
        critical
            ? "¡CRÍTICO! Mjölnir causa " + damage + " de daño."
            : "Thor golpea al Draugr: " + damage + " de daño.",
        critical ? "critical" : "attack"
    );

    damageEnemy(
        enemy,
        damage,
        critical ? "#ffb347" : "#ffffff"
    );

    endTurn();
}

function enemyAttack(enemy) {

    if (gameOver || enemy.health <= 0) {
        return;
    }

    const damage = calculateDamage(
        enemy.attack,
        effectiveDefense()
    );

    player.health = Math.max(
        0, player.health - damage
    );

    addLog(
        "Draugr golpea a Thor: -" + damage + " HP.",
        "damage"
    );

    addFloatingText(
        player.x,
        player.y,
        "-" + damage,
        "#ff6565"
    );

    if (player.health <= 0) {
        playerDeath();
    }
}


// HABILIDADES DIVINAS

function remainingCooldown(key) {
    return Math.max(
        0,
        abilities[key].readyAt - turns
    );
}

function useAbility(key) {

    if (gameOver || !abilities[key]) {
        return;
    }

    const ability = abilities[key];

    if (remainingCooldown(key) > 0) {

        addLog(
            ability.name + " estará disponible en " +
            remainingCooldown(key) + " turnos."
        );

        return;
    }

    let success = false;

    switch (key) {

        case "q":
            success = thunderWrath();
            break;

        case "e":
            success = throwMjolnir();
            break;

        case "r":
            success = divineStrength();
            break;
    }

    if (!success) {
        return;
    }

    ability.readyAt =
        turns + 1 + ability.cooldown;

    endTurn();
}


// Q - IRA DEL TRUENO

function thunderWrath() {

    const ability = abilities.q;

    const targets = enemies.filter(enemy =>
        enemy.health > 0 &&
        isVisible(enemy.x, enemy.y) &&
        distance(player, enemy) <= ability.range &&
        hasLineOfSight(player, enemy)
    );

    if (targets.length === 0) {

        addLog(
            "No hay enemigos al alcance del trueno."
        );

        return false;
    }

    addLog("¡IRA DEL TRUENO!", "ability");

    const attack = Math.floor(
        effectiveAttack() * ability.multiplier
    );

    for (const enemy of targets) {

        const damage = calculateDamage(
            attack,
            enemy.defense
        );

        addEffect(
            "lightning", player, enemy, 400
        );

        addLog(
            "El trueno causa " + damage + " de daño.",
            "ability"
        );

        damageEnemy(enemy, damage, "#79cfff");
    }

    return true;
}


// E - LANZAMIENTO DE MJOLNIR

function throwMjolnir() {

    const ability = abilities.e;

    const targets = enemies.filter(enemy =>
        enemy.health > 0 &&
        isVisible(enemy.x, enemy.y) &&
        distance(player, enemy) <= ability.range &&
        hasLineOfSight(player, enemy)
    );

    if (targets.length === 0) {

        addLog(
            "No hay objetivos visibles para Mjölnir."
        );

        return false;
    }

    targets.sort((a, b) =>
        distance(player, a) -
        distance(player, b)
    );

    const target = targets[0];

    const attack = Math.floor(
        effectiveAttack() * ability.multiplier
    );

    const damage = calculateDamage(
        attack,
        target.defense
    );

    addEffect(
        "hammer", player, target, 450
    );

    addLog(
        "¡MJÖLNIR! El martillo causa " +
        damage + " de daño y regresa.",
        "ability"
    );

    damageEnemy(target, damage, "#dce9ff");

    return true;
}


// R - MEGINGJORD

function divineStrength() {

    player.strengthTurns =
        abilities.r.duration + 1;

    addEffect(
        "aura", player, player, 600
    );

    addFloatingText(
        player.x,
        player.y,
        "PODER DIVINO",
        "#e1b65f"
    );

    addLog(
        "Megingjörð aumenta tu ataque y defensa.",
        "ability"
    );

    return true;
}


// EXPERIENCIA Y NIVELES

function gainExperience(amount) {

    player.experience += amount;

    while (player.experience >= player.nextLevel) {

        player.experience -= player.nextLevel;

        levelUp();
    }
}

function levelUp() {

    player.level++;
    player.maxHealth += 15;
    player.attack += 3;
    player.defense += 2;

    player.health = Math.min(
        player.maxHealth,
        player.health + 25
    );

    player.nextLevel = Math.floor(
        player.nextLevel * 1.5
    );

    addLog(
        "¡NIVEL " + player.level +
        "! Tu poder divino aumenta.",
        "level"
    );

    addFloatingText(
        player.x,
        player.y,
        "LEVEL UP",
        "#7dbbff"
    );
}


// MUERTE DEL JUGADOR

function playerDeath() {

    gameOver = true;

    addLog(
        "Thor ha caído en combate.",
        "damage"
    );

    $("death-stats").textContent =
        "Piso: " + floor +
        " | Nivel: " + player.level +
        " | Bajas: " + kills +
        " | Turnos: " + turns;

    $("game-over").hidden = false;

    updateHUD();
}


// MOVIMIENTO DE ENEMIGOS

function moveEnemies() {

    for (const enemy of enemies) {

        if (gameOver) {
            break;
        }

        if (enemy.health <= 0) {
            continue;
        }

        if (distance(enemy, player) === 1) {

            enemy.alerted = true;
            enemyAttack(enemy);

            continue;
        }

        const path = findPath(enemy, player);

        if (path === null) {
            continue;
        }

        // Los enemigos necesitan detectar
        // visualmente al jugador.

        if (
            path.length <= enemy.detectionRange &&
            hasLineOfSight(enemy, player)
        ) {

            if (!enemy.alerted) {

                if (isVisible(enemy.x, enemy.y)) {

                    addLog(
                        "Un Draugr ha detectado tu presencia."
                    );

                } else {

                    addLog(
                        "Escuchas un ruido en la oscuridad..."
                    );
                }
            }

            enemy.alerted = true;
        }

        if (!enemy.alerted) {
            continue;
        }

        if (path.length > 0) {

            const next = path[0];

            if (
                next.x === player.x &&
                next.y === player.y
            ) {
                continue;
            }

            enemy.x = next.x;
            enemy.y = next.y;
        }
    }
}


// SISTEMA DE TURNOS

function updateBuffs() {

    if (player.strengthTurns > 0) {

        player.strengthTurns--;

        if (player.strengthTurns === 0) {

            addLog(
                "El poder de Megingjörð se ha agotado."
            );
        }
    }
}

function endTurn() {

    if (gameOver) {
        return;
    }

    turns++;

    updateVisibility();

    moveEnemies();

    enemies = enemies.filter(
        enemy => enemy.health > 0
    );

    updateBuffs();
    updateVisibility();
    updateHUD();
    render();
}


// MOVIMIENTO DEL JUGADOR

function movePlayer(dx, dy) {

    if (gameOver) {
        return;
    }

    const newX = player.x + dx;
    const newY = player.y + dy;

    if (!isWalkable(newX, newY)) {
        return;
    }

    const enemy = enemyAt(newX, newY);

    if (enemy) {
        playerAttack(enemy);
        return;
    }

    player.x = newX;
    player.y = newY;

    // Descender al siguiente piso

    if (
        player.x === stairs.x &&
        player.y === stairs.y
    ) {

        turns++;
        floor++;

        updateBuffs();
        generateDungeon();

        addLog(
            "Has descendido al piso " + floor + ".",
            "level"
        );

        return;
    }

    endTurn();
}


// MOTOR GRAFICO

function rect(x, y, width, height, color) {

    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
}

function drawWall(x, y) {

    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;

    rect(px, py, 32, 32, "#1b222d");

    rect(px + 1, py + 1, 30, 13, "#303b4b");

    rect(px + 1, py + 16, 14, 14, "#283443");
    rect(px + 17, py + 16, 14, 14, "#283443");

    rect(px + 1, py + 1, 30, 2, "#435165");

    rect(px + 1, py + 16, 14, 2, "#435165");
    rect(px + 17, py + 16, 14, 2, "#435165");
}

function drawFloor(x, y) {

    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;

    rect(
        px, py, 32, 32,
        (x + y) % 2 === 0
            ? "#454950"
            : "#3d424a"
    );

    ctx.strokeStyle = "#333840";

    ctx.strokeRect(
        px + 1, py + 1, 30, 30
    );

    if ((x * 7 + y * 3) % 5 === 0) {

        ctx.strokeStyle = "#292f38";

        ctx.beginPath();
        ctx.moveTo(px + 5, py + 12);
        ctx.lineTo(px + 10, py + 12);
        ctx.lineTo(px + 10, py + 17);
        ctx.lineTo(px + 17, py + 17);
        ctx.stroke();
    }
}

function drawDungeon() {

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            // No dibujar terreno desconocido

            if (!explored[y][x]) {

                rect(
                    x * TILE_SIZE,
                    y * TILE_SIZE,
                    TILE_SIZE,
                    TILE_SIZE,
                    "#05070a"
                );

                continue;
            }

            if (dungeon[y][x] === 1) {

                drawWall(x, y);

            } else {

                drawFloor(x, y);
            }
        }
    }
}


// ESCALERAS

function drawStairs() {

    if (!explored[stairs.y][stairs.x]) {
        return;
    }

    const px = stairs.x * TILE_SIZE;
    const py = stairs.y * TILE_SIZE;

    rect(
        px + 4, py + 4,
        24, 24,
        "#10141a"
    );

    ctx.strokeStyle = "#a99567";

    ctx.strokeRect(
        px + 4, py + 4, 24, 24
    );

    for (let i = 0; i < 4; i++) {

        rect(
            px + 6 + i * 2,
            py + 7 + i * 5,
            20 - i * 4,
            4,
            "#b4a17b"
        );
    }
}


// ILUMINACION Y NIEBLA

function drawFog() {

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            // Zona desconocida

            if (!explored[y][x]) {

                rect(
                    px, py,
                    TILE_SIZE, TILE_SIZE,
                    "#05070a"
                );

                continue;
            }

            // Zona explorada, pero no visible

            if (!visible[y][x]) {

                rect(
                    px, py,
                    TILE_SIZE, TILE_SIZE,
                    "rgba(3, 6, 12, 0.78)"
                );

                continue;
            }

            // Oscuridad gradual segun distancia

            const dx = x - player.x;
            const dy = y - player.y;

            const radius = Math.sqrt(
                dx * dx + dy * dy
            );

            const darkness = Math.min(
                0.35,
                radius / VISION_RADIUS * 0.35
            );

            rect(
                px, py,
                TILE_SIZE, TILE_SIZE,
                "rgba(0, 0, 0, " + darkness + ")"
            );

            // Luz calida alrededor de Thor

            if (radius <= 2) {

                const light =
                    (1 - radius / 3) * 0.09;

                rect(
                    px, py,
                    TILE_SIZE, TILE_SIZE,
                    "rgba(255, 204, 120, " + light + ")"
                );
            }
        }
    }
}


// BARRAS DE SALUD

function drawHealthBar(entity, color) {

    const px = entity.x * TILE_SIZE;
    const py = entity.y * TILE_SIZE;

    const percentage = Math.max(
        0,
        entity.health / entity.maxHealth
    );

    // Dentro de la casilla para evitar
    // revelar barras en zonas ocultas.

    rect(
        px + 3, py,
        26, 3,
        "#17191e"
    );

    rect(
        px + 4, py + 1,
        Math.floor(24 * percentage),
        1,
        color
    );
}


// SPRITE DE THOR

function drawPlayer() {

    const px = player.x * TILE_SIZE;
    const py = player.y * TILE_SIZE;

    if (player.strengthTurns > 0) {

        ctx.save();

        ctx.strokeStyle = "#e1b65f";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#e1b65f";
        ctx.shadowBlur = 8;

        ctx.beginPath();

        ctx.arc(
            px + 16, py + 16,
            15, 0, Math.PI * 2
        );

        ctx.stroke();
        ctx.restore();
    }

    // Sombra y capa

    rect(px + 5, py + 28, 22, 3, "#171b23");
    rect(px + 6, py + 11, 9, 17, "#923c32");

    // Cabello, rostro y barba

    rect(px + 10, py + 3, 13, 8, "#a45a30");
    rect(px + 12, py + 8, 10, 7, "#dfb48b");
    rect(px + 12, py + 13, 10, 5, "#a45a30");

    // Armadura

    rect(px + 10, py + 18, 14, 9, "#75899c");

    // Cinturon

    rect(
        px + 10, py + 23, 14, 3,
        player.strengthTurns > 0
            ? "#e1b65f"
            : "#68482d"
    );

    // Botas

    rect(px + 11, py + 27, 5, 4, "#59483d");
    rect(px + 20, py + 27, 5, 4, "#59483d");

    // Mjolnir

    rect(px + 26, py + 10, 3, 15, "#986d43");
    rect(px + 23, py + 6, 9, 8, "#b4c5d3");

    drawHealthBar(player, "#79c995");
}


// SPRITE DEL DRAUGR

function drawDraugr(enemy) {

    const px = enemy.x * TILE_SIZE;
    const py = enemy.y * TILE_SIZE;

    rect(px + 5, py + 28, 22, 3, "#070a0d");

    // Casco y rostro

    rect(px + 9, py + 3, 14, 7, "#495b60");
    rect(px + 11, py + 9, 10, 8, "#83988a");

    // Ojos

    rect(px + 12, py + 10, 2, 2, "#70e9ff");
    rect(px + 18, py + 10, 2, 2, "#70e9ff");

    rect(px + 13, py + 15, 6, 2, "#384940");

    // Armadura

    rect(px + 8, py + 17, 16, 10, "#4c5552");
    rect(px + 10, py + 18, 12, 2, "#77847c");

    rect(px + 9, py + 24, 14, 3, "#493e32");

    // Botas

    rect(px + 9, py + 27, 5, 4, "#343b37");
    rect(px + 19, py + 27, 5, 4, "#343b37");

    // Espada

    rect(px + 26, py + 3, 3, 19, "#939fa3");
    rect(px + 24, py + 19, 7, 3, "#8b6944");
    rect(px + 26, py + 22, 3, 5, "#594633");

    // Indicador de alerta

    if (enemy.alerted) {

        rect(px + 3, py + 4, 2, 5, "#e7b45c");
        rect(px + 3, py + 11, 2, 2, "#e7b45c");
    }

    drawHealthBar(enemy, "#b94b48");
}

function drawEnemies() {

    for (const enemy of enemies) {

        // Ocultar enemigos fuera del campo visual

        if (
            enemy.health > 0 &&
            isVisible(enemy.x, enemy.y)
        ) {

            drawDraugr(enemy);
        }
    }
}


// EFECTOS VISUALES

function addEffect(type, start, target, duration) {

    effects.push({
        type,

        startX: start.x * TILE_SIZE + 16,
        startY: start.y * TILE_SIZE + 16,

        endX: target.x * TILE_SIZE + 16,
        endY: target.y * TILE_SIZE + 16,

        createdAt: performance.now(),
        duration
    });
}

function drawEffects() {

    const now = performance.now();

    effects = effects.filter(effect =>
        now - effect.createdAt < effect.duration
    );

    for (const effect of effects) {

        const progress =
            (now - effect.createdAt) /
            effect.duration;

        ctx.save();

        if (effect.type === "lightning") {

            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#79cfff";
            ctx.lineWidth = 4;
            ctx.shadowColor = "#378de0";
            ctx.shadowBlur = 12;

            ctx.beginPath();

            ctx.moveTo(
                effect.startX,
                effect.startY
            );

            for (let i = 1; i < 6; i++) {

                const t = i / 6;

                const x = effect.startX +
                    (effect.endX - effect.startX) * t;

                const y = effect.startY +
                    (effect.endY - effect.startY) * t;

                ctx.lineTo(
                    x + random(-6, 6),
                    y + random(-6, 6)
                );
            }

            ctx.lineTo(
                effect.endX,
                effect.endY
            );

            ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        if (effect.type === "hammer") {

            const travel = progress < 0.5
                ? progress * 2
                : (1 - progress) * 2;

            const x = effect.startX +
                (effect.endX - effect.startX) * travel;

            const y = effect.startY +
                (effect.endY - effect.startY) * travel;

            ctx.translate(x, y);
            ctx.rotate(progress * Math.PI * 8);

            ctx.shadowColor = "#79cfff";
            ctx.shadowBlur = 8;

            rect(-2, -2, 4, 15, "#986d43");
            rect(-9, -8, 18, 10, "#b4c5d3");
            rect(-8, -7, 16, 2, "#ffffff");
        }

        if (effect.type === "aura") {

            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#e1b65f";
            ctx.lineWidth = 3;

            ctx.beginPath();

            ctx.arc(
                effect.startX,
                effect.startY,
                12 + progress * 35,
                0,
                Math.PI * 2
            );

            ctx.stroke();
        }

        ctx.restore();
    }
}


// TEXTOS FLOTANTES

function addFloatingText(x, y, text, color) {

    floatingTexts.push({

        tileX: x,
        tileY: y,

        x: x * TILE_SIZE + 16,
        y: y * TILE_SIZE + 8,

        text,
        color,

        createdAt: performance.now(),
        duration: 800
    });
}

function drawFloatingTexts() {

    const now = performance.now();

    floatingTexts = floatingTexts.filter(text =>
        now - text.createdAt < text.duration
    );

    for (const text of floatingTexts) {

        if (!isVisible(text.tileX, text.tileY)) {
            continue;
        }

        const progress =
            (now - text.createdAt) /
            text.duration;

        ctx.save();

        ctx.globalAlpha = 1 - progress;
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;

        const y = text.y - progress * 22;

        ctx.strokeText(
            text.text,
            text.x,
            y
        );

        ctx.fillStyle = text.color;

        ctx.fillText(
            text.text,
            text.x,
            y
        );

        ctx.restore();
    }
}


// ACTUALIZAR INTERFAZ

function updateHUD() {

    $("floor").textContent = floor;
    $("turns").textContent = turns;
    $("kills").textContent = kills;

    // Solo mostrar enemigos visibles

    $("enemy-count").textContent =
        enemies.filter(enemy =>
            enemy.health > 0 &&
            isVisible(enemy.x, enemy.y)
        ).length;

    $("level").textContent = player.level;

    $("attack").textContent = effectiveAttack();
    $("defense").textContent = effectiveDefense();

    $("health-text").textContent =
        player.health + " / " +
        player.maxHealth + " HP";

    $("experience-text").textContent =
        player.experience + " / " +
        player.nextLevel + " EXP";

    $("health-fill").style.width =
        (player.health / player.maxHealth * 100) + "%";

    $("experience-fill").style.width =
        (player.experience / player.nextLevel * 100) + "%";

    // Porcentaje de exploracion

    const percentage = explorationPercentage();

    $("exploration-text").textContent =
        percentage + "%";

    $("exploration-fill").style.width =
        percentage + "%";

    updateAbilityHUD();
}

function updateAbilityHUD() {

    for (const key of Object.keys(abilities)) {

        const remaining = remainingCooldown(key);

        const button = $("ability-" + key);
        const label = $("cooldown-" + key);

        button.disabled =
            gameOver || remaining > 0;

        label.textContent = remaining > 0
            ? remaining + " turnos"
            : "Disponible";
    }

    const buffStatus = $("buff-status");

    buffStatus.hidden =
        player.strengthTurns <= 0;

    buffStatus.textContent =
        "Megingjörð activo: " +
        player.strengthTurns +
        " turnos restantes";
}


// CONTROLES

document.addEventListener("keydown", event => {

    if (event.repeat || gameOver) {
        return;
    }

    if (
        event.target.tagName === "BUTTON" &&
        event.key === " "
    ) {
        return;
    }

    const key = event.key.toLowerCase();

    switch (key) {

        case "w":
        case "arrowup":
            event.preventDefault();
            movePlayer(0, -1);
            break;

        case "s":
        case "arrowdown":
            event.preventDefault();
            movePlayer(0, 1);
            break;

        case "a":
        case "arrowleft":
            event.preventDefault();
            movePlayer(-1, 0);
            break;

        case "d":
        case "arrowright":
            event.preventDefault();
            movePlayer(1, 0);
            break;

        case " ":
            event.preventDefault();
            addLog("Thor espera un turno.");
            endTurn();
            break;

        case "q":
        case "e":
        case "r":
            event.preventDefault();
            useAbility(key);
            break;
    }
});


// BOTONES DE HABILIDADES

for (const key of Object.keys(abilities)) {

    $("ability-" + key)
        .addEventListener("click", event => {

            useAbility(key);

            event.currentTarget.blur();
        });
}


// NUEVA PARTIDA

function newGame() {

    floor = 1;
    turns = 0;
    kills = 0;
    gameOver = false;

    floatingTexts = [];
    effects = [];

    player.health = 100;
    player.maxHealth = 100;
    player.attack = 15;
    player.defense = 10;

    player.level = 1;
    player.experience = 0;
    player.nextLevel = 45;
    player.strengthTurns = 0;

    for (const ability of Object.values(abilities)) {
        ability.readyAt = 0;
    }

    $("game-over").hidden = true;
    $("combat-log").innerHTML = "";

    generateDungeon();

    addLog(
        "Midgard: la oscuridad consume estas tierras.",
        "level"
    );

    addLog(
        "Explora la mazmorra y encuentra las escaleras."
    );

    document.activeElement.blur();
}

$("new-game")
    .addEventListener("click", newGame);

$("restart-game")
    .addEventListener("click", newGame);


// RENDERIZADO

function render() {

    ctx.clearRect(
        0, 0,
        canvas.width,
        canvas.height
    );

    drawDungeon();
    drawStairs();
    drawFog();

    // Dibujar personajes visibles

    drawEnemies();
    drawPlayer();

    // Limitar los efectos al campo visual

    ctx.save();
    ctx.beginPath();

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            if (visible[y][x]) {

                ctx.rect(
                    x * TILE_SIZE,
                    y * TILE_SIZE,
                    TILE_SIZE,
                    TILE_SIZE
                );
            }
        }
    }

    ctx.clip();

    drawEffects();
    drawFloatingTexts();

    ctx.restore();
}


// BUCLE DE ANIMACION

function animationLoop() {

    if (
        floatingTexts.length > 0 ||
        effects.length > 0
    ) {
        render();
    }

    requestAnimationFrame(animationLoop);
}


// INICIAR VIDEOJUEGO

newGame();

animationLoop();


// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.1 - SPRITES CORREGIDOS
// ==========================================

const SPRITE_SIZE = 64;
const GRAPHICS_SCALE = 2;

const spriteSheet = new Image();

let spritesLoaded = false;


// CATALOGO

const SPRITE_MAP = {

    odin:    { col: 0, row: 0 },
    thor:    { col: 1, row: 0 },
    loki:    { col: 2, row: 0 },
    freyja:  { col: 3, row: 0 },
    freyr:   { col: 4, row: 0 },

    common:  { col: 0, row: 1 },
    warrior: { col: 1, row: 1 },
    archer:  { col: 2, row: 1 },
    guard:   { col: 3, row: 1 },
    king:    { col: 4, row: 1 }

};


// RESOLUCION

function configureGraphics() {

    canvas.width =
        COLS * TILE_SIZE * GRAPHICS_SCALE;

    canvas.height =
        ROWS * TILE_SIZE * GRAPHICS_SCALE;

    ctx.setTransform(
        GRAPHICS_SCALE,
        0,
        0,
        GRAPHICS_SCALE,
        0,
        0
    );

    ctx.imageSmoothingEnabled = false;

}


// DIBUJAR SPRITE

function drawDetailedSprite(
    context,
    id,
    x,
    y,
    size = 32
) {

    const sprite = SPRITE_MAP[id];

    if (!spritesLoaded || !sprite) {
        return false;
    }

    context.save();

    context.imageSmoothingEnabled = false;

    context.drawImage(

        spriteSheet,

        sprite.col * SPRITE_SIZE,
        sprite.row * SPRITE_SIZE,

        SPRITE_SIZE,
        SPRITE_SIZE,

        x,
        y,

        size,
        size

    );

    context.restore();

    return true;

}


// SOMBRAS

function drawCharacterShadow(x, y) {

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.45)";

    ctx.beginPath();

    ctx.ellipse(

        x + 16,
        y + 29,

        12,
        3,

        0,
        0,
        Math.PI * 2

    );

    ctx.fill();

    ctx.restore();

}


// AURAS

function drawDivineAura(x, y, color) {

    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;

    ctx.shadowColor = color;
    ctx.shadowBlur = 6;

    ctx.beginPath();

    ctx.ellipse(

        x + 16,
        y + 27,

        14,
        5,

        0,
        0,
        Math.PI * 2

    );

    ctx.stroke();

    ctx.restore();

}


// MENU DE PERSONAJES

const previousGodSprite = drawGodSprite;

drawGodSprite = function (
    context,
    godId,
    x,
    y
) {

    if (!spritesLoaded) {

        previousGodSprite(
            context,
            godId,
            x,
            y
        );

        return;
    }

    const preview = context.canvas !== canvas;

    if (preview) {

        context.canvas.width = 64;
        context.canvas.height = 64;

    }

    drawDetailedSprite(

        context,
        godId,
        x,
        y,
        preview ? 64 : TILE_SIZE

    );

};


// JUGADOR

const previousPlayerRenderer = drawPlayer;

drawPlayer = function () {

    if (!spritesLoaded) {

        previousPlayerRenderer();
        return;

    }

    const x = player.x * TILE_SIZE;
    const y = player.y * TILE_SIZE;

    const god = GODS[activeGod];

    if (!god) {

        previousPlayerRenderer();
        return;

    }

    drawCharacterShadow(x, y);

    const buffActive =

        player.strengthTurns > 0 ||

        divineEffects.evasion > 0 ||

        divineEffects.protection > 0 ||

        divineEffects.regeneration > 0;

    if (buffActive) {

        drawDivineAura(x, y, god.color);

    }

    ctx.save();

    ctx.strokeStyle = god.color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1;

    ctx.strokeRect(
        x + 2,
        y + 23,
        28,
        8
    );

    ctx.restore();

    drawDetailedSprite(

        ctx,
        activeGod,
        x,
        y,
        TILE_SIZE

    );

    drawHealthBar(
        player,
        "#79c995"
    );

};


// ENEMIGOS

const previousEnemyRenderer = drawDraugr;

drawDraugr = function (enemy) {

    if (!spritesLoaded) {

        previousEnemyRenderer(enemy);
        return;

    }

    const x = enemy.x * TILE_SIZE;
    const y = enemy.y * TILE_SIZE;

    const type = enemy.type || "common";

    drawCharacterShadow(x, y);

    if (type === "king") {

        const phase = kingPhase(enemy);

        const colors = {

            1: "#e1b65f",
            2: "#e18b54",
            3: "#ff4545"

        };

        drawDivineAura(
            x,
            y,
            colors[phase]
        );

    }

    if (enemy.poisonTurns > 0) {

        drawDivineAura(
            x,
            y,
            "#79c995"
        );

    }

    const drawn = drawDetailedSprite(

        ctx,
        type,
        x,
        y,
        TILE_SIZE

    );

    if (!drawn) {

        previousEnemyRenderer(enemy);
        return;

    }

    if (enemy.alerted) {

        ctx.fillStyle = "#e1b65f";

        ctx.fillRect(
            x + 2,
            y + 4,
            2,
            5
        );

        ctx.fillRect(
            x + 2,
            y + 11,
            2,
            2
        );

    }

    drawHealthBar(
        enemy,
        "#b94b48"
    );

};


// CARGAR IMAGEN

spriteSheet.onload = function () {

    if (
        spriteSheet.naturalWidth !== 320 ||
        spriteSheet.naturalHeight !== 128
    ) {

        console.error(
            "sprites.png debe medir 320 x 128 píxeles."
        );

        return;
    }

    spritesLoaded = true;

    configureGraphics();

    if (gameScreen === "selection") {

        renderCharacterSelection();

    }

    if (gameScreen === "playing") {

        render();

    }

    console.log(
        "Hlidskjalf: sprites cargados correctamente."
    );

};


spriteSheet.onerror = function () {

    spritesLoaded = false;

    console.warn(
        "No se encontró assets/sprites.png."
    );

    console.warn(
        "Se utilizarán los gráficos originales."
    );

};


spriteSheet.src = "assets/sprites.png";

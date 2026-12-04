
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.2 - DUNGEON ENVIRONMENT
// ==========================================

const ENVIRONMENT_PALETTES = {

    1: {
        floor: "#41454a",
        floorDark: "#34383e",
        wall: "#363d47",
        wallDark: "#20252d",
        highlight: "#505965",
        moss: "#394b35"
    },

    2: {
        floor: "#454448",
        floorDark: "#353439",
        wall: "#414049",
        wallDark: "#24232c",
        highlight: "#5a5762",
        moss: "#3e4933"
    },

    3: {
        floor: "#403b36",
        floorDark: "#302c29",
        wall: "#494139",
        wallDark: "#28231f",
        highlight: "#62574a",
        moss: "#454b32"
    },

    4: {
        floor: "#363b43",
        floorDark: "#292e36",
        wall: "#3d4653",
        wallDark: "#202630",
        highlight: "#566273",
        moss: "#30463d"
    },

    5: {
        floor: "#34343e",
        floorDark: "#25252d",
        wall: "#45424c",
        wallDark: "#211e28",
        highlight: "#625967",
        moss: "#3b393e"
    }

};


// ==========================================
// GENERADOR DE VARIACIONES VISUALES
// ==========================================

// Las texturas mantienen su apariencia
// entre turnos y fotogramas.

function environmentRandom(x, y, seed = 0) {

    const value = Math.sin(
        x * 127.1 +
        y * 311.7 +
        seed * 74.7 +
        floor * 19.3
    ) * 43758.5453;

    return value - Math.floor(value);

}


function environmentPalette() {

    return ENVIRONMENT_PALETTES[floor] ||
           ENVIRONMENT_PALETTES[1];

}


// ==========================================
// TEXTURA DE PIEDRA
// ==========================================

function drawStoneTexture(
    px,
    py,
    width,
    height,
    tileX,
    tileY,
    seed
) {

    for (let i = 0; i < 18; i++) {

        const x = Math.floor(
            environmentRandom(
                tileX,
                tileY,
                seed + i * 3
            ) * width
        );

        const y = Math.floor(
            environmentRandom(
                tileX,
                tileY,
                seed + i * 3 + 1
            ) * height
        );

        const light = environmentRandom(
            tileX,
            tileY,
            seed + i * 3 + 2
        ) > 0.5;

        rect(
            px + x,
            py + y,
            1,
            1,
            light
                ? "rgba(255,255,255,0.09)"
                : "rgba(0,0,0,0.18)"
        );

    }

}


// ==========================================
// SUELOS DETALLADOS
// ==========================================

drawFloor = function (x, y) {

    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;

    const palette = environmentPalette();

    const variation = environmentRandom(
        x, y, 10
    );

    rect(
        px,
        py,
        32,
        32,
        palette.floorDark
    );

    rect(
        px + 1,
        py + 1,
        30,
        30,
        palette.floor
    );

    // Bordes iluminados

    rect(
        px + 1,
        py + 1,
        30,
        1,
        "rgba(255,255,255,0.12)"
    );

    rect(
        px + 1,
        py + 1,
        1,
        30,
        "rgba(255,255,255,0.06)"
    );

    // Bordes oscuros

    rect(
        px + 1,
        py + 30,
        30,
        1,
        "rgba(0,0,0,0.35)"
    );

    rect(
        px + 30,
        py + 1,
        1,
        30,
        "rgba(0,0,0,0.25)"
    );

    // Variaciones de piedra

    if (variation > 0.65) {

        rect(
            px + 2,
            py + 2,
            28,
            28,
            "rgba(255,255,255,0.025)"
        );

    }

    drawStoneTexture(
        px + 2,
        py + 2,
        28,
        28,
        x,
        y,
        100
    );

    // Grietas

    if (
        environmentRandom(x, y, 20) < 0.28
    ) {

        drawFloorCrack(px, py, x, y);

    }

    // Musgo

    if (
        floor < 5 &&
        environmentRandom(x, y, 30) < 0.12
    ) {

        drawMoss(px, py, x, y);

    }

    // Runas funerarias

    if (
        floor >= 3 &&
        environmentRandom(x, y, 40) < 0.07
    ) {

        drawAncientRune(px, py, x, y);

    }

    // Alfombra del santuario

    if (
        floor === 5 &&
        y >= 6 &&
        y <= 8 &&
        x >= 5 &&
        x <= 15
    ) {

        drawRoyalCarpet(px, py, x, y);

    }

};


// ==========================================
// GRIETAS
// ==========================================

function drawFloorCrack(px, py, x, y) {

    const start = 4 + Math.floor(
        environmentRandom(x, y, 50) * 18
    );

    ctx.save();

    ctx.strokeStyle = "#25282c";
    ctx.lineWidth = 1;

    ctx.beginPath();

    ctx.moveTo(px + start, py + 2);

    ctx.lineTo(px + start, py + 9);

    ctx.lineTo(px + start + 4, py + 13);

    ctx.lineTo(px + start + 2, py + 19);

    ctx.lineTo(px + start + 6, py + 23);

    ctx.stroke();

    ctx.restore();

}


// ==========================================
// MUSGO
// ==========================================

function drawMoss(px, py, x, y) {

    const palette = environmentPalette();

    for (let i = 0; i < 12; i++) {

        const mx = Math.floor(
            environmentRandom(
                x, y, 200 + i
            ) * 12
        );

        const my = Math.floor(
            environmentRandom(
                x, y, 300 + i
            ) * 7
        );

        rect(
            px + mx + 2,
            py + my + 23,
            2,
            2,
            i % 3 === 0
                ? "#536044"
                : palette.moss
        );

    }

}


// ==========================================
// RUNAS NORDICAS
// ==========================================

function drawAncientRune(px, py, x, y) {

    const rune = Math.floor(
        environmentRandom(x, y, 60) * 3
    );

    ctx.save();

    ctx.strokeStyle = "#73705e";
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;

    ctx.beginPath();

    ctx.moveTo(px + 16, py + 8);
    ctx.lineTo(px + 16, py + 24);

    if (rune === 0) {

        ctx.moveTo(px + 16, py + 10);
        ctx.lineTo(px + 23, py + 6);

        ctx.moveTo(px + 16, py + 15);
        ctx.lineTo(px + 23, py + 11);

    } else if (rune === 1) {

        ctx.moveTo(px + 9, py + 10);
        ctx.lineTo(px + 16, py + 17);
        ctx.lineTo(px + 23, py + 10);

    } else {

        ctx.moveTo(px + 16, py + 8);
        ctx.lineTo(px + 23, py + 15);
        ctx.lineTo(px + 16, py + 21);

    }

    ctx.stroke();

    ctx.restore();

}


// ==========================================
// PAREDES DETALLADAS
// ==========================================

drawWall = function (x, y) {

    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;

    const palette = environmentPalette();

    rect(
        px,
        py,
        32,
        32,
        palette.wallDark
    );

    const bricks = [

        { x: 1, y: 1, w: 14, h: 9 },

        { x: 17, y: 1, w: 14, h: 9 },

        { x: 1, y: 12, w: 6, h: 9 },

        { x: 9, y: 12, w: 14, h: 9 },

        { x: 25, y: 12, w: 6, h: 9 },

        { x: 1, y: 23, w: 14, h: 8 },

        { x: 17, y: 23, w: 14, h: 8 }

    ];

    bricks.forEach((brick, i) => {

        const bx = px + brick.x;
        const by = py + brick.y;

        rect(
            bx,
            by,
            brick.w,
            brick.h,
            palette.wall
        );

        rect(
            bx,
            by,
            brick.w,
            1,
            palette.highlight
        );

        rect(
            bx,
            by + brick.h - 1,
            brick.w,
            1,
            "rgba(0,0,0,0.35)"
        );

        rect(
            bx + brick.w - 1,
            by,
            1,
            brick.h,
            "rgba(0,0,0,0.22)"
        );

        drawStoneTexture(
            bx,
            by,
            brick.w,
            brick.h,
            x,
            y,
            400 + i * 70
        );

    });

    // Profundidad en paredes junto al suelo

    if (isWalkable(x, y + 1)) {

        rect(
            px,
            py + 26,
            32,
            6,
            "rgba(0,0,0,0.32)"
        );

        rect(
            px,
            py + 31,
            32,
            1,
            "#11151b"
        );

    }

    if (
        floor < 5 &&
        environmentRandom(x, y, 70) < 0.1
    ) {

        drawMoss(px, py, x, y);

    }

};


// ==========================================
// ALFOMBRA REAL
// ==========================================

function drawRoyalCarpet(px, py, x, y) {

    rect(
        px,
        py,
        32,
        32,
        "#55252c"
    );

    rect(
        px + 1,
        py + 1,
        30,
        30,
        "#622d35"
    );

    if (y === 6) {

        rect(
            px,
            py + 2,
            32,
            2,
            "#a78b52"
        );

    }

    if (y === 8) {

        rect(
            px,
            py + 28,
            32,
            2,
            "#a78b52"
        );

    }

    if (x === 5) {

        rect(
            px + 2,
            py,
            2,
            32,
            "#a78b52"
        );

    }

    if (x === 15) {

        rect(
            px + 28,
            py,
            2,
            32,
            "#a78b52"
        );

    }

    if (y === 7) {

        ctx.save();

        ctx.strokeStyle = "#98764a";
        ctx.globalAlpha = 0.65;

        ctx.beginPath();

        ctx.moveTo(px + 16, py + 7);
        ctx.lineTo(px + 25, py + 16);
        ctx.lineTo(px + 16, py + 25);
        ctx.lineTo(px + 7, py + 16);

        ctx.closePath();
        ctx.stroke();

        ctx.restore();

    }

    drawStoneTexture(
        px + 4,
        py + 4,
        24,
        24,
        x,
        y,
        800
    );

}


// ==========================================
// RESTOS OSEOS
// ==========================================

function drawBones(px, py) {

    rect(px + 8, py + 19, 13, 3, "#aaa394");

    rect(px + 7, py + 18, 3, 5, "#bcb4a2");

    rect(px + 20, py + 18, 3, 5, "#bcb4a2");

    // Craneo

    rect(px + 19, py + 9, 8, 8, "#c3b9a2");

    rect(px + 20, py + 12, 2, 2, "#353238");

    rect(px + 24, py + 12, 2, 2, "#353238");

    rect(px + 22, py + 16, 3, 2, "#918875");

}


// ==========================================
// ESCOMBROS
// ==========================================

function drawRubble(px, py) {

    rect(px + 5, py + 23, 8, 5, "#252930");

    rect(px + 6, py + 22, 6, 4, "#666a70");

    rect(px + 17, py + 18, 9, 7, "#30343b");

    rect(px + 18, py + 17, 7, 5, "#555d66");

    rect(px + 13, py + 27, 4, 3, "#777b80");

}


// ==========================================
// COLUMNAS DECORATIVAS
// ==========================================

function drawDecorativeColumn(px, py) {

    rect(px + 4, py + 3, 24, 26, "#252931");

    rect(px + 7, py + 2, 18, 24, "#535c66");

    rect(px + 8, py + 4, 4, 20, "#78818a");

    rect(px + 20, py + 4, 4, 20, "#363c45");

    rect(px + 5, py + 2, 22, 4, "#666f79");

    rect(px + 5, py + 25, 22, 4, "#444b55");

    rect(px + 3, py + 29, 26, 2, "#242830");

}


// ==========================================
// DECORACION DEL ENTORNO
// ==========================================

function drawEnvironmentDecoration() {

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            if (!explored[y][x]) continue;

            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            const value = environmentRandom(
                x, y, 900
            );

            if (isWalkable(x, y)) {

                if (
                    x === stairs.x &&
                    y === stairs.y
                ) {
                    continue;
                }

                // Evitar decorar la alfombra real

                if (
                    floor === 5 &&
                    y >= 6 &&
                    y <= 8 &&
                    x >= 5 &&
                    x <= 15
                ) {
                    continue;
                }

                if (value < 0.035) {

                    drawBones(px, py);

                } else if (value < 0.085) {

                    drawRubble(px, py);

                }

            } else {

                // Las columnas se dibujan sobre
                // paredes para no alterar colisiones.

                if (
                    value < 0.08 &&
                    isWalkable(x, y + 1)
                ) {

                    drawDecorativeColumn(px, py);

                }

            }

        }

    }

}


// ==========================================
// INTEGRACION CON EL MOTOR
// ==========================================

const environmentBaseDungeon = drawDungeon;

drawDungeon = function () {

    environmentBaseDungeon();

    drawEnvironmentDecoration();

};


if (gameScreen === "playing") {

    render();

}


console.log(
    "Hlidskjalf v1.2: entorno gráfico cargado."
);


// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.3 - DYNAMIC LIGHTING
// ==========================================

(function () {

    "use strict";

    const LIGHT_CONFIG = {

        enabled: true,

        fps: 20,

        darkness: 0.38,

        playerRadius: 85,

        torchRadius: 105,

        torchDensity: 0.18,

        particles: true

    };

    let lightTime = 0;

    let lastFrame = 0;

    let lightingError = false;

    const baseLightingRender = render;

    const lightCanvas =
        document.createElement("canvas");

    const lightCtx =
        lightCanvas.getContext("2d");


    // ======================================
    // NUMEROS DETERMINISTAS
    // ======================================

    function lightRandom(x, y, seed = 0) {

        const value = Math.sin(

            x * 127.1 +
            y * 311.7 +
            seed * 74.7 +
            floor * 19.3

        ) * 43758.5453;

        return value - Math.floor(value);

    }


    // ======================================
    // ESTADO DE LA PARTIDA
    // ======================================

    function lightingActive() {

        return (

            LIGHT_CONFIG.enabled &&

            !lightingError &&

            gameScreen === "playing" &&

            !gameOver &&

            !document.hidden

        );

    }


    // ======================================
    // POSICIONES DE LAS ANTORCHAS
    // ======================================

    function getTorchPositions() {

        const torches = [];

        for (let y = 0; y < ROWS - 1; y++) {

            for (let x = 0; x < COLS; x++) {

                if (!explored[y]?.[x]) {

                    continue;

                }

                if (isWalkable(x, y)) {

                    continue;

                }

                if (!isWalkable(x, y + 1)) {

                    continue;

                }

                if (!isVisible(x, y + 1)) {

                    continue;

                }

                const chance =
                    lightRandom(x, y, 40);

                if (

                    chance >
                    LIGHT_CONFIG.torchDensity

                ) {

                    continue;

                }

                torches.push({

                    tileX: x,

                    tileY: y,

                    x: x * TILE_SIZE +
                       TILE_SIZE / 2,

                    y: y * TILE_SIZE + 20,

                    phase: lightRandom(
                        x, y, 50
                    ) * Math.PI * 2

                });

            }

        }

        return torches;

    }


    // ======================================
    // PARPADEO DEL FUEGO
    // ======================================

    function torchFlicker(torch) {

        return (

            1 +

            Math.sin(
                lightTime * 7 +
                torch.phase
            ) * 0.07 +

            Math.sin(
                lightTime * 13 +
                torch.phase
            ) * 0.035

        );

    }


    // ======================================
    // DIBUJAR PIXELES
    // ======================================

    function lightRect(
        x,
        y,
        width,
        height,
        color
    ) {

        ctx.fillStyle = color;

        ctx.fillRect(

            Math.round(x),

            Math.round(y),

            width,

            height

        );

    }


    // ======================================
    // ANTORCHAS
    // ======================================

    function drawTorch(torch) {

        const x = torch.x;
        const y = torch.y;

        const flicker = torchFlicker(torch);

        const sway = Math.round(

            Math.sin(
                lightTime * 9 +
                torch.phase
            )

        );

        const height = Math.round(

            10 * flicker

        );

        ctx.save();

        // Sombra del soporte

        lightRect(
            x - 4,
            y + 2,
            9,
            10,
            "#17171b"
        );

        // Soporte metalico

        lightRect(
            x - 3,
            y + 3,
            6,
            7,
            "#55505a"
        );

        lightRect(
            x - 2,
            y + 3,
            2,
            6,
            "#85808a"
        );

        // Mango

        lightRect(
            x - 2,
            y - 1,
            4,
            10,
            "#765038"
        );

        lightRect(
            x - 1,
            y,
            1,
            8,
            "#aa7848"
        );

        // Base de la llama

        lightRect(
            x - 4,
            y - 2,
            8,
            4,
            "#9b3c19"
        );

        // Fuego exterior

        lightRect(
            x - 4,
            y - 6,
            8,
            5,
            "#db501b"
        );

        lightRect(
            x - 3 + sway,
            y - height,
            6,
            height - 3,
            "#ff8126"
        );

        // Punta del fuego

        lightRect(
            x + sway,
            y - height - 3,
            2,
            5,
            "#ff9e35"
        );

        // Centro caliente

        lightRect(
            x - 2,
            y - 7,
            4,
            6,
            "#ffc34e"
        );

        lightRect(
            x - 1 + sway,
            y - 9,
            2,
            7,
            "#ffe18a"
        );

        // Nucleo

        lightRect(
            x - 1,
            y - 4,
            2,
            3,
            "#fff2c4"
        );

        ctx.restore();

    }


    // ======================================
    // PARTICULAS DE BRASAS
    // ======================================

    function drawTorchParticles(torch) {

        if (!LIGHT_CONFIG.particles) {

            return;

        }

        ctx.save();

        for (let i = 0; i < 5; i++) {

            const progress = (

                lightTime * (0.6 + i * 0.08) +

                lightRandom(

                    torch.tileX,

                    torch.tileY,

                    100 + i

                )

            ) % 1;

            const offsetX = Math.sin(

                progress * 5 +

                torch.phase +

                i

            ) * 7;

            const offsetY = progress * 26;

            ctx.globalAlpha =

                (1 - progress) * 0.85;

            lightRect(

                torch.x + offsetX,

                torch.y - 12 - offsetY,

                i % 2 === 0 ? 2 : 1,

                i % 2 === 0 ? 2 : 1,

                i % 2 === 0
                    ? "#ffbc57"
                    : "#ff7625"

            );

        }

        ctx.restore();

    }


    // ======================================
    // PREPARAR CAPA DE ILUMINACION
    // ======================================

    function prepareLightCanvas() {

        const width = COLS * TILE_SIZE;

        const height = ROWS * TILE_SIZE;

        if (

            lightCanvas.width !== width ||

            lightCanvas.height !== height

        ) {

            lightCanvas.width = width;

            lightCanvas.height = height;

        }

        lightCtx.setTransform(
            1, 0, 0, 1, 0, 0
        );

        lightCtx.globalAlpha = 1;

        lightCtx.globalCompositeOperation =
            "source-over";

        lightCtx.clearRect(

            0,

            0,

            width,

            height

        );

    }


    // ======================================
    // ELIMINAR SOMBRA CERCA DE UNA LUZ
    // ======================================

    function cutLight(
        x,
        y,
        radius,
        intensity
    ) {

        const gradient =
            lightCtx.createRadialGradient(

                x,
                y,
                0,

                x,
                y,
                radius

            );

        gradient.addColorStop(

            0,

            `rgba(0,0,0,${intensity})`

        );

        gradient.addColorStop(

            0.35,

            `rgba(0,0,0,${intensity * 0.8})`

        );

        gradient.addColorStop(

            1,

            "rgba(0,0,0,0)"

        );

        lightCtx.globalCompositeOperation =
            "destination-out";

        lightCtx.fillStyle = gradient;

        lightCtx.fillRect(

            x - radius,

            y - radius,

            radius * 2,

            radius * 2

        );

        lightCtx.globalCompositeOperation =
            "source-over";

    }


    // ======================================
    // SOMBRAS AMBIENTALES
    // ======================================

    function drawAmbientDarkness(torches) {

        prepareLightCanvas();

        const width = COLS * TILE_SIZE;

        const height = ROWS * TILE_SIZE;

        const darkness =

            floor === 5

                ? 0.48

                : LIGHT_CONFIG.darkness;

        lightCtx.fillStyle =

            `rgba(5,7,15,${darkness})`;

        lightCtx.fillRect(

            0,

            0,

            width,

            height

        );

        // Luz alrededor del jugador

        cutLight(

            player.x * TILE_SIZE + 16,

            player.y * TILE_SIZE + 16,

            LIGHT_CONFIG.playerRadius,

            0.85

        );

        // Luz de las antorchas

        torches.forEach(torch => {

            cutLight(

                torch.x,

                torch.y,

                LIGHT_CONFIG.torchRadius *
                torchFlicker(torch),

                0.95

            );

        });

        ctx.save();

        ctx.globalAlpha = 1;

        ctx.globalCompositeOperation =
            "source-over";

        ctx.drawImage(

            lightCanvas,

            0,

            0,

            width,

            height

        );

        ctx.restore();

    }


    // ======================================
    // LIMITAR LUCES A ZONAS VISIBLES
    // ======================================

    function clipVisibleTiles() {

        ctx.beginPath();

        for (let y = 0; y < ROWS; y++) {

            for (let x = 0; x < COLS; x++) {

                if (!isVisible(x, y)) {

                    continue;

                }

                ctx.rect(

                    x * TILE_SIZE,

                    y * TILE_SIZE,

                    TILE_SIZE,

                    TILE_SIZE

                );

            }

        }

        ctx.clip();

    }


    // ======================================
    // RESPLANDOR DE COLOR
    // ======================================

    function drawColoredLight(

        x,

        y,

        radius,

        color,

        intensity

    ) {

        const gradient =
            ctx.createRadialGradient(

                x,

                y,

                0,

                x,

                y,

                radius

            );

        gradient.addColorStop(

            0,

            `rgba(${color},${intensity})`

        );

        gradient.addColorStop(

            0.4,

            `rgba(${color},${intensity * 0.4})`

        );

        gradient.addColorStop(

            1,

            `rgba(${color},0)`

        );

        ctx.fillStyle = gradient;

        ctx.fillRect(

            x - radius,

            y - radius,

            radius * 2,

            radius * 2

        );

    }


    // ======================================
    // ILUMINACION CALIDA
    // ======================================

    function drawTorchLights(torches) {

        ctx.save();

        clipVisibleTiles();

        ctx.globalCompositeOperation =
            "screen";

        torches.forEach(torch => {

            const flicker =
                torchFlicker(torch);

            drawColoredLight(

                torch.x,

                torch.y - 5,

                LIGHT_CONFIG.torchRadius *
                flicker,

                "255,132,38",

                0.26 * flicker

            );

        });

        ctx.restore();

    }


    // ======================================
    // AURA DEL JUGADOR
    // ======================================

    function drawPlayerLight() {

        const godColors = {

            odin: "170,180,255",

            thor: "100,160,255",

            loki: "90,210,125",

            freyja: "255,180,110",

            freyr: "220,210,120"

        };

        const color =

            godColors[activeGod] ||

            "170,180,220";

        ctx.save();

        clipVisibleTiles();

        ctx.globalCompositeOperation =
            "screen";

        drawColoredLight(

            player.x * TILE_SIZE + 16,

            player.y * TILE_SIZE + 16,

            48,

            color,

            0.12

        );

        ctx.restore();

    }


    // ======================================
    // AMBIENTE DEL REY DRAUGR
    // ======================================

    function drawBossAtmosphere() {

        if (floor !== 5) return;

        const king = enemies.find(

            enemy =>

                enemy.type === "king" &&

                enemy.health > 0

        );

        if (!king) return;

        if (!isVisible(king.x, king.y)) {

            return;

        }

        const pulse =

            0.16 +

            Math.sin(lightTime * 3) * 0.04;

        ctx.save();

        clipVisibleTiles();

        ctx.globalCompositeOperation =
            "screen";

        drawColoredLight(

            king.x * TILE_SIZE + 16,

            king.y * TILE_SIZE + 16,

            110,

            "220,30,40",

            pulse

        );

        ctx.restore();

    }


    // ======================================
    // VIÑETA AMBIENTAL
    // ======================================

    function drawLightingVignette() {

        const width = COLS * TILE_SIZE;

        const height = ROWS * TILE_SIZE;

        const radius = Math.max(

            width,

            height

        ) * 0.7;

        const gradient =
            ctx.createRadialGradient(

                width / 2,

                height / 2,

                radius * 0.35,

                width / 2,

                height / 2,

                radius

            );

        gradient.addColorStop(

            0,

            "rgba(0,0,0,0)"

        );

        gradient.addColorStop(

            1,

            "rgba(0,0,0,0.45)"

        );

        ctx.save();

        ctx.fillStyle = gradient;

        ctx.fillRect(

            0,

            0,

            width,

            height

        );

        ctx.restore();

    }


    // ======================================
    // RENDERIZAR ILUMINACION
    // ======================================

    function drawLighting() {

        const torches =
            getTorchPositions();

        ctx.save();

        try {

            torches.forEach(drawTorch);

            drawAmbientDarkness(torches);

            drawTorchLights(torches);

            drawPlayerLight();

            drawBossAtmosphere();

            drawLightingVignette();

            ctx.save();

            try {

                clipVisibleTiles();

                torches.forEach(

                    drawTorchParticles

                );

            } finally {

                ctx.restore();

            }

        } finally {

            ctx.restore();

        }

    }


    // ======================================
    // INTEGRACION CON EL MOTOR
    // ======================================

    render = function (...args) {

        baseLightingRender.apply(
            this,
            args
        );

        if (!lightingActive()) {

            return;

        }

        try {

            drawLighting();

        } catch (error) {

            lightingError = true;

            console.error(

                "Error de iluminación:",

                error

            );

            // Recuperar los graficos originales

            baseLightingRender.apply(
                this,
                args
            );

        }

    };


    // ======================================
    // BUCLE DE ANIMACION
    // ======================================

    function lightingLoop(timestamp) {

        requestAnimationFrame(

            lightingLoop

        );

        if (!lightingActive()) {

            return;

        }

        if (

            typeof inventoryOpen !==
            "undefined" &&

            inventoryOpen

        ) {

            return;

        }

        const interval =

            1000 / LIGHT_CONFIG.fps;

        if (

            timestamp - lastFrame <
            interval

        ) {

            return;

        }

        lastFrame = timestamp;

        lightTime = timestamp / 1000;

        render();

    }


    // ======================================
    // ACTIVAR O DESACTIVAR ILUMINACION
    // ======================================

    document.addEventListener(

        "keydown",

        function (event) {

            if (event.repeat) return;

            if (event.key.toLowerCase() !== "l") {

                return;

            }

            if (gameScreen !== "playing") {

                return;

            }

            LIGHT_CONFIG.enabled =

                !LIGHT_CONFIG.enabled;

            console.log(

                "Iluminación:",

                LIGHT_CONFIG.enabled

                    ? "Activada"

                    : "Desactivada"

            );

            render();

        }

    );


    // ======================================
    // INICIAR SISTEMA
    // ======================================

    requestAnimationFrame(

        lightingLoop

    );

    console.log(

        "Hlidskjalf v1.3: iluminación cargada."

    );

})();

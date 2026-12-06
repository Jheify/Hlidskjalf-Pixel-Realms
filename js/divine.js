
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.7.0 - DIVINE EFFECTS
// ==========================================

(function () {

    "use strict";

    const CONFIG = {
        enabled: true,
        duration: 650,
        maxEffects: 24,
        particles: 16
    };

    const PALETTES = {

        odin: {
            primary: "#79bfff",
            secondary: "#e1b65f",
            symbol: "ᚨ"
        },

        thor: {
            primary: "#65cfff",
            secondary: "#ffffff",
            symbol: "ᛏ"
        },

        loki: {
            primary: "#83e66b",
            secondary: "#a66bea",
            symbol: "ᚲ"
        },

        freyja: {
            primary: "#ef91c8",
            secondary: "#ffe0a3",
            symbol: "ᚠ"
        },

        freyr: {
            primary: "#79c995",
            secondary: "#e1b65f",
            symbol: "ᛃ"
        }

    };

    let divineVisuals = [];
    let previousMap = dungeon;
    let framePending = false;


    // ======================================
    // ESTADO
    // ======================================

    function isActive() {

        return CONFIG.enabled &&
            gameScreen === "playing";

    }


    function clearDivineEffects() {

        divineVisuals = [];

    }


    // ======================================
    // CREAR EFECTOS
    // ======================================

    function createDivineEffect(
        god,
        type,
        x,
        y,
        targetX = x,
        targetY = y
    ) {

        if (!isActive()) return;

        const seeds = Array.from(
            { length: CONFIG.particles },
            () => ({
                angle: Math.random() * Math.PI * 2,
                distance: 12 + Math.random() * 24,
                size: 1 + Math.random() * 3
            })
        );

        divineVisuals.push({

            god,
            type,

            x,
            y,

            targetX,
            targetY,

            seeds,

            start: performance.now(),

            duration: CONFIG.duration

        });

        if (divineVisuals.length > CONFIG.maxEffects) {

            divineVisuals = divineVisuals.slice(
                -CONFIG.maxEffects
            );

        }

        requestDivineFrame();

    }


    // ======================================
    // UTILIDADES GRAFICAS
    // ======================================

    function center(value) {

        return value * TILE_SIZE + TILE_SIZE / 2;

    }


    function drawRing(x, y, radius, color, width) {

        ctx.beginPath();

        ctx.strokeStyle = color;
        ctx.lineWidth = width;

        ctx.arc(
            x,
            y,
            Math.max(0, radius),
            0,
            Math.PI * 2
        );

        ctx.stroke();

    }


    function drawParticles(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        for (let i = 0; i < effect.seeds.length; i++) {

            const seed = effect.seeds[i];

            const radius = seed.distance * progress;

            const px =
                x + Math.cos(seed.angle) * radius;

            const py =
                y + Math.sin(seed.angle) * radius;

            ctx.fillStyle = i % 2 === 0
                ? palette.primary
                : palette.secondary;

            ctx.fillRect(

                Math.round(px),
                Math.round(py),

                seed.size,
                seed.size

            );

        }

    }


    // ======================================
    // ODIN - MAGIA RUNICA
    // ======================================

    function drawOdin(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        const radius = 10 + progress * 22;

        drawRing(x, y, radius, palette.primary, 2);

        drawRing(
            x,
            y,
            radius * 0.75,
            palette.secondary,
            1
        );

        ctx.save();

        ctx.translate(x, y);
        ctx.rotate(progress * Math.PI);

        ctx.fillStyle = palette.secondary;

        ctx.font = "bold 11px serif";

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let i = 0; i < 6; i++) {

            const angle = i * Math.PI / 3;

            ctx.fillText(

                palette.symbol,

                Math.cos(angle) * radius,
                Math.sin(angle) * radius

            );

        }

        ctx.restore();

    }


    // ======================================
    // THOR - RELAMPAGOS
    // ======================================

    function drawThor(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        const originX = effect.type === "impact"
            ? center(effect.x)
            : x;

        const originY = effect.type === "impact"
            ? center(effect.y)
            : y - 35;

        ctx.beginPath();

        ctx.moveTo(originX, originY);

        const segments = 7;

        for (let i = 1; i < segments; i++) {

            const t = i / segments;

            const offset =
                Math.sin(i * 12 + progress * 24) * 7;

            ctx.lineTo(

                originX + (x - originX) * t + offset,

                originY + (y - originY) * t

            );

        }

        ctx.lineTo(x, y);

        ctx.strokeStyle = palette.primary;
        ctx.lineWidth = 5;

        ctx.stroke();

        ctx.strokeStyle = palette.secondary;
        ctx.lineWidth = 2;

        ctx.stroke();

        drawRing(

            x,
            y,

            5 + progress * 25,

            palette.primary,

            2

        );

    }


    // ======================================
    // LOKI - VENENO E ILUSIONES
    // ======================================

    function drawLoki(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        for (let i = 0; i < 8; i++) {

            const angle =
                i * Math.PI / 4 + progress * 3;

            const radius = 7 + progress * 24;

            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;

            ctx.fillStyle = i % 2 === 0
                ? palette.primary
                : palette.secondary;

            ctx.beginPath();

            ctx.arc(

                px,
                py,

                3 + progress * 4,

                0,
                Math.PI * 2

            );

            ctx.fill();

        }

        drawRing(

            x,
            y,

            8 + progress * 18,

            palette.secondary,

            1

        );

    }


    // ======================================
    // FREYJA - MAGIA DIVINA
    // ======================================

    function drawFreyja(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        drawRing(

            x,
            y,

            8 + progress * 24,

            palette.primary,

            2

        );

        for (let i = 0; i < 6; i++) {

            const angle =
                i * Math.PI / 3 + progress * 2;

            const radius = 8 + progress * 22;

            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;

            ctx.fillStyle = palette.secondary;

            ctx.fillRect(px - 1, py - 4, 2, 8);
            ctx.fillRect(px - 4, py - 1, 8, 2);

        }

    }


    // ======================================
    // FREYR - NATURALEZA
    // ======================================

    function drawFreyr(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        for (let i = 0; i < 8; i++) {

            const angle =
                i * Math.PI / 4 + progress;

            const radius = 5 + progress * 28;

            ctx.save();

            ctx.translate(

                x + Math.cos(angle) * radius,
                y + Math.sin(angle) * radius

            );

            ctx.rotate(angle + Math.PI / 4);

            ctx.fillStyle = palette.primary;

            ctx.beginPath();

            ctx.moveTo(0, -6);
            ctx.quadraticCurveTo(7, 0, 0, 6);
            ctx.quadraticCurveTo(-7, 0, 0, -6);

            ctx.fill();

            ctx.strokeStyle = palette.secondary;
            ctx.lineWidth = 1;

            ctx.beginPath();
            ctx.moveTo(0, -4);
            ctx.lineTo(0, 4);
            ctx.stroke();

            ctx.restore();

        }

        drawRing(

            x,
            y,

            8 + progress * 22,

            palette.primary,

            2

        );

    }


    // ======================================
    // AURAS Y PROYECCIONES
    // ======================================

    function drawDivineAura(effect, progress, palette) {

        const x = center(effect.targetX);
        const y = center(effect.targetY);

        const radius = 12 + progress * 14;

        drawRing(x, y, radius, palette.primary, 2);

        drawRing(
            x,
            y,
            radius + 5,
            palette.secondary,
            1
        );

        ctx.fillStyle = palette.secondary;

        ctx.font = "bold 14px serif";
        ctx.textAlign = "center";

        ctx.fillText(

            palette.symbol,

            x,

            y - 20 - progress * 10

        );

    }


    function drawProjection(effect, progress, palette) {

        const x = center(effect.x);
        const y = center(effect.y);

        const tx = center(effect.targetX);
        const ty = center(effect.targetY);

        const px = x + (tx - x) * progress;
        const py = y + (ty - y) * progress;

        ctx.strokeStyle = palette.primary;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(px, py);
        ctx.stroke();

        drawRing(px, py, 5, palette.secondary, 2);

    }


    // ======================================
    // RENDERIZADO DIVINO
    // ======================================

    const renderers = {

        odin: drawOdin,
        thor: drawThor,
        loki: drawLoki,
        freyja: drawFreyja,
        freyr: drawFreyr

    };


    function drawDivineVisuals() {

        const now = performance.now();

        divineVisuals = divineVisuals.filter(

            effect =>
                now - effect.start < effect.duration

        );

        for (const effect of divineVisuals) {

            if (!isVisible(

                effect.targetX,
                effect.targetY

            )) continue;

            const palette = PALETTES[effect.god];

            if (!palette) continue;

            const progress = Math.min(

                1,

                (now - effect.start) /
                effect.duration

            );

            ctx.save();

            try {

                ctx.globalAlpha = 1 - progress;

                ctx.shadowColor = palette.primary;
                ctx.shadowBlur = 7;

                if (effect.type === "aura") {

                    drawDivineAura(
                        effect,
                        progress,
                        palette
                    );

                } else {

                    renderers[effect.god](
                        effect,
                        progress,
                        palette
                    );

                    if (effect.type === "impact") {

                        drawProjection(
                            effect,
                            progress,
                            palette
                        );

                    }

                }

                drawParticles(
                    effect,
                    progress,
                    palette
                );

            } finally {

                ctx.restore();

            }

        }

    }


    // ======================================
    // DETECTAR HABILIDADES EXITOSAS
    // ======================================

    const baseUseAbility = useAbility;

    useAbility = function (key, ...args) {

        if (

            !isActive() ||
            gameOver ||
            inventoryOpen ||
            !abilities[key]

        ) {

            return baseUseAbility.call(
                this,
                key,
                ...args
            );

        }

        const god = activeGod;

        const mapBefore = dungeon;

        const readyBefore = abilities[key].readyAt;

        const originX = player.x;
        const originY = player.y;

        const previousEnemies = enemies

            .filter(enemy => enemy.health > 0)

            .map(enemy => ({

                entity: enemy,

                health: enemy.health,

                x: enemy.x,
                y: enemy.y

            }));

        const result = baseUseAbility.call(

            this,
            key,
            ...args

        );


        // No generar efectos si la habilidad
        // no fue utilizada correctamente.

        if (

            mapBefore !== dungeon ||
            abilities[key].readyAt === readyBefore

        ) {

            return result;

        }


        // Detectar enemigos afectados.

        const targets = previousEnemies.filter(

            entry =>
                entry.entity.health < entry.health

        );


        // Aura de lanzamiento.

        createDivineEffect(

            god,

            "aura",

            originX,
            originY

        );


        // Efectos sobre objetivos afectados.

        for (const target of targets) {

            createDivineEffect(

                god,

                "impact",

                originX,
                originY,

                target.x,
                target.y

            );

        }


        // Habilidades defensivas o de curacion.

        if (targets.length === 0) {

            createDivineEffect(

                god,

                "burst",

                player.x,
                player.y

            );

        }

        return result;

    };


    // ======================================
    // INTEGRACION CON COMBAT.JS
    // ======================================

    const baseDrawEffects = drawEffects;

    drawEffects = function (...args) {

        const result = baseDrawEffects.apply(

            this,
            args

        );

        if (isActive()) {

            drawDivineVisuals();

        }

        return result;

    };


    // ======================================
    // LIMPIAR EFECTOS AL CAMBIAR DE PISO
    // ======================================

    const baseRender = render;

    render = function (...args) {

        if (previousMap !== dungeon) {

            previousMap = dungeon;

            clearDivineEffects();

        }

        return baseRender.apply(this, args);

    };


    // ======================================
    // ANIMACION BAJO DEMANDA
    // ======================================

    function requestDivineFrame() {

        if (framePending) return;

        framePending = true;

        requestAnimationFrame(divineFrame);

    }


    function divineFrame(timestamp) {

        framePending = false;

        if (

            !isActive() ||
            document.hidden ||
            inventoryOpen

        ) {

            clearDivineEffects();

            return;

        }

        divineVisuals = divineVisuals.filter(

            effect =>
                timestamp - effect.start <
                effect.duration

        );

        render();

        if (divineVisuals.length > 0) {

            requestDivineFrame();

        }

    }


    // ======================================
    // CONTROL DE EFECTOS
    // ======================================

    document.addEventListener("keydown", event => {

        if (

            event.repeat ||
            inventoryOpen ||
            gameScreen !== "playing"

        ) return;

        if (event.key.toLowerCase() === "v") {

            CONFIG.enabled = !CONFIG.enabled;

            clearDivineEffects();

            addLog(

                CONFIG.enabled

                    ? "Efectos divinos activados."

                    : "Efectos divinos desactivados."

            );

            render();

        }

    });


    // ======================================
    // INICIALIZACION
    // ======================================

    document.querySelectorAll(".version").forEach(

        label => {

            label.textContent =
                "v1.7.0 - Divine Effects";

        }

    );

    console.log(

        "Hlidskjalf v1.7.0: " +
        "efectos divinos cargados."

    );

})();

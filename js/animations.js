
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.5.0 - SMOOTH MOVEMENT
// ==========================================

(function () {

    "use strict";

    // ======================================
    // CONFIGURACION
    // ======================================

    const ANIMATION_CONFIG = {

        enabled: true,

        fps: 30,

        mobileFps: 25,

        playerSpeed: 140,

        enemySpeed: 170,

        idleAnimation: true,

        idleAmplitude: 0.7,

        idleSpeed: 3,

        walkingAmplitude: 1.5

    };


    // ======================================
    // ESTADO DE ANIMACIONES
    // ======================================

    let animationStates = new WeakMap();

    let currentDungeon = null;

    let currentFloor = null;

    let lastRenderTime = 0;

    let frameTime = performance.now();

    let rendering = false;

    let movementActive = false;

    let animationError = false;


    // ======================================
    // DETECTAR DISPOSITIVO MOVIL
    // ======================================

    function isMobileDevice() {

        return (

            window.innerWidth <= 650 ||

            window.matchMedia(
                "(pointer: coarse)"
            ).matches

        );

    }


    // ======================================
    // COMPROBAR ESTADO DEL JUEGO
    // ======================================

    function animationsActive() {

        return (

            ANIMATION_CONFIG.enabled &&

            !animationError &&

            gameScreen === "playing" &&

            !gameOver &&

            !document.hidden &&

            !inventoryOpen

        );

    }


    // ======================================
    // INTERPOLACION
    // ======================================

    function lerp(start, end, progress) {

        return start +
            (end - start) * progress;

    }


    function clamp(value, min, max) {

        return Math.max(
            min,
            Math.min(max, value)
        );

    }


    function easeMovement(progress) {

        return progress *
            progress *
            (3 - 2 * progress);

    }


    // ======================================
    // REINICIAR ANIMACIONES
    // ======================================

    function resetAnimations() {

        animationStates = new WeakMap();

        currentDungeon = dungeon;

        currentFloor = floor;

        movementActive = false;

    }


    // ======================================
    // CREAR ESTADO DE ENTIDAD
    // ======================================

    function createAnimationState(entity) {

        const x = entity.x * TILE_SIZE;

        const y = entity.y * TILE_SIZE;

        const state = {

            x: x,

            y: y,

            startX: x,

            startY: y,

            targetX: x,

            targetY: y,

            startTime: frameTime,

            duration: 0,

            moving: false,

            phase: Math.random() *
                Math.PI * 2

        };

        animationStates.set(
            entity,
            state
        );

        return state;

    }


    // ======================================
    // OBTENER ESTADO DE ENTIDAD
    // ======================================

    function getAnimationState(entity) {

        return (

            animationStates.get(entity) ||

            createAnimationState(entity)

        );

    }


    // ======================================
    // CALCULAR POSICION VISUAL
    // ======================================

    function updateVisualPosition(state) {

        if (!state.moving) {

            return;

        }

        const elapsed =
            frameTime - state.startTime;

        const progress = clamp(

            elapsed / state.duration,

            0,

            1

        );

        const eased =
            easeMovement(progress);

        state.x = lerp(

            state.startX,

            state.targetX,

            eased

        );

        state.y = lerp(

            state.startY,

            state.targetY,

            eased

        );

        if (progress >= 1) {

            state.x = state.targetX;

            state.y = state.targetY;

            state.moving = false;

        }

    }


    // ======================================
    // ACTUALIZAR MOVIMIENTO
    // ======================================

    function updateEntityAnimation(entity) {

        const state =
            getAnimationState(entity);

        updateVisualPosition(state);

        const targetX =
            entity.x * TILE_SIZE;

        const targetY =
            entity.y * TILE_SIZE;

        const changed = (

            targetX !== state.targetX ||

            targetY !== state.targetY

        );

        if (!changed) {

            return state;

        }

        const movementDistance =

            Math.abs(
                targetX - state.targetX
            ) +

            Math.abs(
                targetY - state.targetY
            );

        // Evitar atravesar paredes durante
        // teletransportes o cambios de piso.

        if (movementDistance > TILE_SIZE) {

            state.x = targetX;

            state.y = targetY;

            state.startX = targetX;

            state.startY = targetY;

            state.targetX = targetX;

            state.targetY = targetY;

            state.moving = false;

            return state;

        }

        state.startX = state.x;

        state.startY = state.y;

        state.targetX = targetX;

        state.targetY = targetY;

        state.startTime = frameTime;

        state.duration = entity === player

            ? ANIMATION_CONFIG.playerSpeed

            : ANIMATION_CONFIG.enemySpeed;

        state.moving = true;

        return state;

    }


    // ======================================
    // MOVIMIENTO DE REPOSO
    // ======================================

    function getIdleOffset(state) {

        if (!ANIMATION_CONFIG.idleAnimation) {

            return 0;

        }

        if (state.moving) {

            return 0;

        }

        return Math.sin(

            frameTime / 1000 *

            ANIMATION_CONFIG.idleSpeed +

            state.phase

        ) * ANIMATION_CONFIG.idleAmplitude;

    }


    // ======================================
    // MOVIMIENTO AL CAMINAR
    // ======================================

    function getWalkingOffset(state) {

        if (!state.moving) {

            return 0;

        }

        const progress = clamp(

            (frameTime - state.startTime) /

            state.duration,

            0,

            1

        );

        return -Math.sin(

            progress * Math.PI

        ) * ANIMATION_CONFIG.walkingAmplitude;

    }


    // ======================================
    // COORDENADAS VISUALES
    // ======================================

    function getVisualPosition(entity) {

        const state =
            updateEntityAnimation(entity);

        if (state.moving) {

            movementActive = true;

        }

        const idle =
            getIdleOffset(state);

        const walking =
            getWalkingOffset(state);

        return {

            x: Math.round(state.x),

            y: Math.round(
                state.y + idle + walking
            )

        };

    }


    // ======================================
    // LIMITAR DIBUJOS A ZONAS VISIBLES
    // ======================================

    function clipAnimationVisibility() {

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
    // RENDERIZAR ENTIDAD ANIMADA
    // ======================================

    function drawAnimatedEntity(
        entity,
        renderer
    ) {

        if (!animationsActive()) {

            renderer();

            return;

        }

        const position =
            getVisualPosition(entity);

        const logicalX =
            entity.x * TILE_SIZE;

        const logicalY =
            entity.y * TILE_SIZE;

        const offsetX =
            position.x - logicalX;

        const offsetY =
            position.y - logicalY;

        ctx.save();

        try {

            // Impedir que los enemigos
            // aparezcan en zonas oscuras.

            if (entity !== player) {

                clipAnimationVisibility();

            }

            ctx.translate(

                offsetX,

                offsetY

            );

            renderer();

        } finally {

            ctx.restore();

        }

    }


    // ======================================
    // INTEGRACION DEL JUGADOR
    // ======================================

    const originalPlayerRenderer =
        drawPlayer;

    drawPlayer = function (...args) {

        const context = this;

        drawAnimatedEntity(

            player,

            function () {

                originalPlayerRenderer.apply(

                    context,

                    args

                );

            }

        );

    };


    // ======================================
    // INTEGRACION DE ENEMIGOS
    // ======================================

    const originalEnemyRenderer =
        drawDraugr;

    drawDraugr = function (enemy, ...args) {

        if (!enemy || enemy.health <= 0) {

            return;

        }

        const context = this;

        drawAnimatedEntity(

            enemy,

            function () {

                originalEnemyRenderer.call(

                    context,

                    enemy,

                    ...args

                );

            }

        );

    };


    // ======================================
    // PREPARAR ANIMACIONES DEL ESCENARIO
    // ======================================

    function prepareAnimations() {

        frameTime = performance.now();

        movementActive = false;

        if (

            currentDungeon !== dungeon ||

            currentFloor !== floor

        ) {

            resetAnimations();

        }

        updateEntityAnimation(player);

        for (const enemy of enemies) {

            if (enemy.health <= 0) {

                continue;

            }

            if (!isVisible(enemy.x, enemy.y)) {

                // No interpolar movimientos
                // realizados en la oscuridad.

                animationStates.delete(enemy);

                continue;

            }

            updateEntityAnimation(enemy);

        }

    }


    // ======================================
    // INTEGRACION CON EL RENDERIZADO
    // ======================================

    const originalRender = render;

    render = function (...args) {

        if (rendering) {

            return;

        }

        rendering = true;

        lastRenderTime = performance.now();

        try {

            if (animationsActive()) {

                prepareAnimations();

            } else {

                resetAnimations();

            }

            originalRender.apply(

                this,

                args

            );

        } finally {

            rendering = false;

        }

    };


    // ======================================
    // BUCLE DE ANIMACIONES
    // ======================================

    function smoothAnimationLoop(timestamp) {

        requestAnimationFrame(
            smoothAnimationLoop
        );

        if (!animationsActive()) {

            return;

        }

        // Si no hay movimiento, los efectos
        // existentes y la iluminacion se
        // encargan del renderizado.

        if (!movementActive) {

            return;

        }

        const fps = isMobileDevice()

            ? ANIMATION_CONFIG.mobileFps

            : ANIMATION_CONFIG.fps;

        const interval = 1000 / fps;

        if (

            timestamp - lastRenderTime <

            interval

        ) {

            return;

        }

        try {

            render();

        } catch (error) {

            animationError = true;

            resetAnimations();

            console.error(

                "Error de animaciones:",

                error

            );

        }

    }


    // ======================================
    // ACTIVAR O DESACTIVAR ANIMACIONES
    // TECLA M
    // ======================================

    document.addEventListener(

        "keydown",

        function (event) {

            if (event.repeat) {

                return;

            }

            if (

                event.key.toLowerCase() !== "m"

            ) {

                return;

            }

            if (gameScreen !== "playing") {

                return;

            }

            ANIMATION_CONFIG.enabled =

                !ANIMATION_CONFIG.enabled;

            resetAnimations();

            console.log(

                "Animaciones:",

                ANIMATION_CONFIG.enabled

                    ? "Activadas"

                    : "Desactivadas"

            );

            render();

        }

    );


    // ======================================
    // CAMBIO DE VISIBILIDAD
    // ======================================

    document.addEventListener(

        "visibilitychange",

        function () {

            resetAnimations();

            if (

                !document.hidden &&

                gameScreen === "playing"

            ) {

                render();

            }

        }

    );


    // ======================================
    // ACTUALIZAR VERSION
    // ======================================

    const versionLabel =

        document.querySelector(".version");

    if (versionLabel) {

        versionLabel.textContent =

            "v1.5.0";

    }


    // ======================================
    // INICIAR SISTEMA
    // ======================================

    resetAnimations();

    requestAnimationFrame(
        smoothAnimationLoop
    );

    console.log(

        "Hlidskjalf v1.5.0: " +

        "animaciones cargadas correctamente."

    );

})();

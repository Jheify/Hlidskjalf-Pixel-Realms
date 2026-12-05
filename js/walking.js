
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.5.3 - FOUR DIRECTION MOVEMENT
// ==========================================

(function () {

    "use strict";

    const CONFIG = {

        enabled: true,
        frameSize: 64,
        frames: 3,
        playerDuration: 140,
        enemyDuration: 170

    };


    // CATALOGO DE PERSONAJES

    const CHARACTERS = {

        odin: 0,
        thor: 1,
        loki: 2,
        freyja: 3,
        freyr: 4,

        common: 5,
        warrior: 6,
        archer: 7,
        guard: 8,
        king: 9

    };


    // DIRECCIONES

    const DIRECTIONS = {

        up: 0,
        right: 1,
        down: 2,
        left: 3

    };


    // TEXTURA

    const walkingSheet = new Image();

    let walkingLoaded = false;

    let states = new WeakMap();

    let currentEntity = null;

    let previousDungeon = dungeon;

    let previousFloor = floor;


    // ======================================
    // REINICIAR ESTADOS
    // ======================================

    function resetWalking() {

        states = new WeakMap();

        previousDungeon = dungeon;

        previousFloor = floor;

    }


    // ======================================
    // ESTADO DE ENTIDAD
    // ======================================

    function getState(entity) {

        let state = states.get(entity);

        if (!state) {

            state = {

                x: entity.x,
                y: entity.y,

                direction: "down",

                moving: false,

                startedAt: 0,

                duration: entity === player

                    ? CONFIG.playerDuration

                    : CONFIG.enemyDuration

            };

            states.set(entity, state);

        }

        return state;

    }


    // ======================================
    // CAMBIAR DIRECCION
    // ======================================

    function setDirection(entity, dx, dy) {

        const state = getState(entity);

        if (Math.abs(dx) >= Math.abs(dy)) {

            if (dx > 0) {

                state.direction = "right";

            } else if (dx < 0) {

                state.direction = "left";

            }

        } else {

            if (dy > 0) {

                state.direction = "down";

            } else if (dy < 0) {

                state.direction = "up";

            }

        }

    }


    // ======================================
    // ACTUALIZAR CAMINATA
    // ======================================

    function updateState(entity) {

        const state = getState(entity);

        const now = performance.now();

        const dx = entity.x - state.x;

        const dy = entity.y - state.y;

        if (dx !== 0 || dy !== 0) {

            state.x = entity.x;

            state.y = entity.y;

            setDirection(entity, dx, dy);

            if (

                Math.abs(dx) +
                Math.abs(dy) === 1

            ) {

                state.startedAt = now;

                state.moving = true;

            } else {

                state.moving = false;

            }

        }

        if (

            now - state.startedAt >=
            state.duration

        ) {

            state.moving = false;

        }

        return state;

    }


    // ======================================
    // FOTOGRAMA ACTUAL
    // ======================================

    function getFrame(state) {

        if (!state.moving) {

            return 0;

        }

        const elapsed =

            performance.now() -
            state.startedAt;

        const progress = Math.max(

            0,

            Math.min(

                0.999,

                elapsed / state.duration

            )

        );

        const sequence = [0, 1, 2, 1];

        const index = Math.floor(

            progress * sequence.length

        );

        return sequence[index];

    }


    // ======================================
    // DIBUJAR PERSONAJE
    // ======================================

    function drawDirectionalSprite(

        context,

        id,

        x,

        y,

        size,

        state

    ) {

        const characterIndex = CHARACTERS[id];

        if (

            !walkingLoaded ||

            characterIndex === undefined

        ) {

            return false;

        }

        const directionIndex =

            DIRECTIONS[state.direction];

        const frame = getFrame(state);

        const sourceX = (

            directionIndex * CONFIG.frames +

            frame

        ) * CONFIG.frameSize;

        const sourceY =

            characterIndex *
            CONFIG.frameSize;

        context.save();

        try {

            context.imageSmoothingEnabled = false;

            context.drawImage(

                walkingSheet,

                sourceX,

                sourceY,

                CONFIG.frameSize,

                CONFIG.frameSize,

                x,

                y,

                size,

                size

            );

        } finally {

            context.restore();

        }

        return true;

    }


    // ======================================
    // ESTADO DEL JUEGO
    // ======================================

    function walkingActive() {

        return (

            CONFIG.enabled &&

            walkingLoaded &&

            gameScreen === "playing" &&

            !document.hidden

        );

    }


    // ======================================
    // MOVIMIENTO DEL JUGADOR
    // ======================================

    const baseMovePlayer = movePlayer;

    movePlayer = function (dx, dy, ...args) {

        if (

            gameScreen === "playing" &&

            !gameOver &&

            !inventoryOpen

        ) {

            getState(player);

            setDirection(player, dx, dy);

        }

        return baseMovePlayer.call(

            this,

            dx,

            dy,

            ...args

        );

    };


    // ======================================
    // ATAQUES DEL JUGADOR
    // ======================================

    const basePlayerAttack = playerAttack;

    playerAttack = function (enemy, ...args) {

        if (enemy && !gameOver) {

            setDirection(

                player,

                enemy.x - player.x,

                enemy.y - player.y

            );

        }

        return basePlayerAttack.call(

            this,

            enemy,

            ...args

        );

    };


    // ======================================
    // ATAQUES ENEMIGOS
    // ======================================

    const baseEnemyAttack = enemyAttack;

    enemyAttack = function (enemy, ...args) {

        if (enemy && !gameOver) {

            setDirection(

                enemy,

                player.x - enemy.x,

                player.y - enemy.y

            );

        }

        return baseEnemyAttack.call(

            this,

            enemy,

            ...args

        );

    };


    // ======================================
    // INTEGRACION CON SPRITES
    // ======================================

    const baseDetailedSprite =

        drawDetailedSprite;

    drawDetailedSprite = function (

        context,

        id,

        x,

        y,

        size = TILE_SIZE

    ) {

        if (

            walkingActive() &&

            currentEntity &&

            context === ctx

        ) {

            const state =

                updateState(currentEntity);

            const drawn = drawDirectionalSprite(

                context,

                id,

                x,

                y,

                size,

                state

            );

            if (drawn) {

                return true;

            }

        }

        // RESPALDO: SPRITES ORIGINALES

        return baseDetailedSprite(

            context,

            id,

            x,

            y,

            size

        );

    };


    // ======================================
    // RENDERIZADO DEL JUGADOR
    // ======================================

    const baseDrawPlayer = drawPlayer;

    drawPlayer = function (...args) {

        const previous = currentEntity;

        currentEntity = player;

        try {

            return baseDrawPlayer.apply(

                this,

                args

            );

        } finally {

            currentEntity = previous;

        }

    };


    // ======================================
    // RENDERIZADO DE ENEMIGOS
    // ======================================

    const baseDrawDraugr = drawDraugr;

    drawDraugr = function (enemy, ...args) {

        const previous = currentEntity;

        currentEntity = enemy;

        try {

            return baseDrawDraugr.call(

                this,

                enemy,

                ...args

            );

        } finally {

            currentEntity = previous;

        }

    };


    // ======================================
    // ACTUALIZAR ESCENARIO
    // ======================================

    const baseRender = render;

    render = function (...args) {

        if (

            previousDungeon !== dungeon ||

            previousFloor !== floor ||

            gameScreen !== "playing"

        ) {

            resetWalking();

        }

        if (gameScreen === "playing") {

            updateState(player);

            for (const enemy of enemies) {

                if (

                    enemy.health <= 0 ||

                    !isVisible(enemy.x, enemy.y)

                ) {

                    states.delete(enemy);

                    continue;

                }

                updateState(enemy);

            }

        }

        return baseRender.apply(

            this,

            args

        );

    };


    // ======================================
    // CARGAR TEXTURA
    // ======================================

    walkingSheet.onload = function () {

        if (

            walkingSheet.naturalWidth !== 768 ||

            walkingSheet.naturalHeight !== 640

        ) {

            console.error(

                "walking.png debe medir 768 x 640."

            );

            return;

        }

        walkingLoaded = true;

        if (gameScreen === "playing") {

            render();

        }

        console.log(

            "Textura de caminata cargada."

        );

    };


    walkingSheet.onerror = function () {

        walkingLoaded = false;

        console.warn(

            "No se pudo cargar assets/walking.png."

        );

        console.warn(

            "Se utilizarán los sprites originales."

        );

    };


    // ======================================
    // CONTROLES
    // ======================================

    document.addEventListener(

        "keydown",

        function (event) {

            if (event.repeat) return;

            if (

                event.key.toLowerCase() !== "n" ||

                gameScreen !== "playing"

            ) {

                return;

            }

            CONFIG.enabled = !CONFIG.enabled;

            render();

        }

    );


    document.addEventListener(

        "visibilitychange",

        resetWalking

    );


    // ======================================
    // VERSION
    // ======================================

    const versionLabel =

        document.querySelector(".version");

    if (versionLabel) {

        versionLabel.textContent = "v1.5.3";

    }


    // ======================================
    // INICIAR
    // ======================================

    resetWalking();

    walkingSheet.src = "assets/walking.png";

    console.log(

        "Hlidskjalf v1.5.3: " +

        "movimiento en cuatro direcciones."

    );

})();

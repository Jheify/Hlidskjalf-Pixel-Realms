
/* ==========================================
   HLIDSKJALF: PIXEL REALMS
   v1.9.4 - ADVANCED MOVEMENT & COMBAT
   ========================================== */

(function () {

    "use strict";

    const CONFIG = {
        version: "1.9.4",
        movementDelay: 180,
        stopOnDamage: true,
        stopOnNewEnemy: true,
        stopOnAlert: true
    };

    const DIRECTIONS = [

        { x: 0, y: -1 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 1, y: 0 },

        { x: -1, y: -1 },
        { x: 1, y: -1 },
        { x: -1, y: 1 },
        { x: 1, y: 1 }

    ];

    let facing = { x: 0, y: 1 };

    let path = [];
    let destination = null;
    let timer = null;
    let generation = 0;
    let automaticStep = false;

    let selectedEnemy = null;

    const get = id => document.getElementById(id);

    const originalMove = movePlayer;

    const gameCanvas = get("game");
    const mobileCanvas = get("mobile-camera");

    // ======================================
    // ESTADO DEL JUEGO
    // ======================================

    function active() {

        const stats = get("mobile-stats-panel");

        return (

            gameScreen === "playing" &&
            !gameOver &&
            !inventoryOpen &&
            !document.hidden &&
            (!stats || stats.hidden)

        );
    }

    function discovered(x, y) {

        return (

            insideMap(x, y) &&
            Boolean(explored[y]?.[x])

        );
    }

    function livingEnemy(x, y) {

        return enemies.find(enemy =>

            enemy.health > 0 &&
            enemy.x === x &&
            enemy.y === y

        );
    }

    function visibleEnemySet() {

        return new Set(

            enemies.filter(enemy =>

                enemy.health > 0 &&
                isVisible(enemy.x, enemy.y)

            )

        );
    }

    function alertedEnemySet() {

        return new Set(

            enemies.filter(enemy =>

                enemy.health > 0 &&
                enemy.alerted

            )

        );
    }

    // ======================================
    // VALIDAR MOVIMIENTO
    // ======================================

    function validStep(
        x,
        y,
        dx,
        dy,
        knownOnly = false
    ) {

        if (

            !Number.isInteger(dx) ||
            !Number.isInteger(dy) ||
            Math.abs(dx) > 1 ||
            Math.abs(dy) > 1 ||
            (dx === 0 && dy === 0)

        ) {

            return false;
        }

        const targetX = x + dx;
        const targetY = y + dy;

        if (!isWalkable(targetX, targetY)) {

            return false;
        }

        if (

            knownOnly &&
            !discovered(targetX, targetY)

        ) {

            return false;
        }

        // Impedir atravesar esquinas.

        if (dx !== 0 && dy !== 0) {

            if (

                !isWalkable(x + dx, y) ||
                !isWalkable(x, y + dy)

            ) {

                return false;
            }

            if (

                knownOnly &&
                (
                    !discovered(x + dx, y) ||
                    !discovered(x, y + dy)
                )

            ) {

                return false;
            }
        }

        return true;
    }

    // ======================================
    // DETENER CAMINATA AUTOMATICA
    // ======================================

    function stopWalking(message) {

        generation++;

        if (timer !== null) {

            clearTimeout(timer);

            timer = null;
        }

        path = [];
        destination = null;

        if (message && active()) {

            addLog(message);
        }
    }

    // ======================================
    // MOVIMIENTO MANUAL
    // ======================================

    movePlayer = function (dx, dy, ...args) {

        if (!automaticStep) {

            stopWalking();
        }

        if (!active()) return;

        if (

            Math.max(
                Math.abs(dx),
                Math.abs(dy)
            ) !== 1

        ) {

            return;
        }

        facing = {

            x: Math.sign(dx),
            y: Math.sign(dy)

        };

        if (

            !validStep(
                player.x,
                player.y,
                dx,
                dy
            )

        ) {

            return;
        }

        const targetX = player.x + dx;
        const targetY = player.y + dy;

        const enemy = livingEnemy(
            targetX,
            targetY
        );

        // Moverse ya no provoca ataques.

        if (enemy) {

            selectedEnemy = enemy;

            return;
        }

        selectedEnemy = null;

        return originalMove.call(
            this,
            dx,
            dy,
            ...args
        );
    };

    // ======================================
    // DISTANCIA EN OCHO DIRECCIONES
    // ======================================

    function adjacent(enemy) {

        if (!enemy || enemy.health <= 0) {

            return false;
        }

        if (!enemies.includes(enemy)) {

            return false;
        }

        const dx = enemy.x - player.x;
        const dy = enemy.y - player.y;

        return (

            Math.max(
                Math.abs(dx),
                Math.abs(dy)
            ) === 1 &&

            validStep(
                player.x,
                player.y,
                dx,
                dy
            )

        );
    }

    // ======================================
    // SELECCIONAR ENEMIGO
    // ======================================

    function findAttackTarget() {

        const frontEnemy = livingEnemy(

            player.x + facing.x,
            player.y + facing.y

        );

        if (adjacent(selectedEnemy)) {

            return selectedEnemy;
        }

        if (adjacent(frontEnemy)) {

            return frontEnemy;
        }

        // Buscar otro enemigo cercano.

        const nearby = enemies.filter(
            enemy => adjacent(enemy)
        );

        if (!nearby.length) {

            return null;
        }

        nearby.sort(
            (a, b) => a.health - b.health
        );

        return nearby[0];
    }

    // ======================================
    // ATAQUE BASICO
    // ======================================

    function attack() {

        stopWalking();

        if (!active()) return;

        const enemy = findAttackTarget();

        if (!enemy) {

            addLog(
                "No hay enemigos al alcance."
            );

            return;
        }

        facing = {

            x: Math.sign(enemy.x - player.x),
            y: Math.sign(enemy.y - player.y)

        };

        // Usar el sistema de combate original.

        playerAttack(enemy);

        if (enemy.health <= 0) {

            selectedEnemy = null;
        }
    }

    // ======================================
    // ESPERAR TURNO
    // ======================================

    function waitTurn() {

        stopWalking();

        if (!active()) return;

        addLog(
            player.name + " espera un turno."
        );

        endTurn();
    }

    // ======================================
    // BUSQUEDA DE RUTAS BFS
    // ======================================

    function findRoute(targetX, targetY) {

        if (

            !discovered(targetX, targetY) ||
            !isWalkable(targetX, targetY) ||
            livingEnemy(targetX, targetY)

        ) {

            return null;
        }

        const queue = [

            {
                x: player.x,
                y: player.y,
                steps: []
            }

        ];

        const visited = new Set([

            player.x + "," + player.y

        ]);

        let index = 0;

        while (index < queue.length) {

            const current = queue[index++];

            if (

                current.x === targetX &&
                current.y === targetY

            ) {

                return current.steps;
            }

            for (const direction of DIRECTIONS) {

                const dx = direction.x;
                const dy = direction.y;

                const x = current.x + dx;
                const y = current.y + dy;

                const key = x + "," + y;

                if (visited.has(key)) continue;

                if (

                    !validStep(
                        current.x,
                        current.y,
                        dx,
                        dy,
                        true
                    )

                ) {

                    continue;
                }

                if (livingEnemy(x, y)) {

                    continue;
                }

                const isTarget = (

                    x === targetX &&
                    y === targetY

                );

                if (

                    !isTarget &&
                    x === stairs.x &&
                    y === stairs.y

                ) {

                    continue;
                }

                visited.add(key);

                queue.push({

                    x: x,
                    y: y,

                    steps: [

                        ...current.steps,
                        { x: x, y: y }

                    ]

                });
            }
        }

        return null;
    }

    // ======================================
    // EJECUTAR CAMINATA AUTOMATICA
    // ======================================

    function executeRoute(currentGeneration) {

        timer = null;

        if (

            currentGeneration !== generation

        ) {

            return;
        }

        if (!active() || !path.length) {

            stopWalking();

            return;
        }

        const next = path[0];

        const dx = next.x - player.x;
        const dy = next.y - player.y;

        if (

            !validStep(
                player.x,
                player.y,
                dx,
                dy,
                true
            )

        ) {

            stopWalking();

            return;
        }

        if (livingEnemy(next.x, next.y)) {

            stopWalking(
                "¡Un enemigo bloquea el camino!"
            );

            return;
        }

        const previousHealth = player.health;
        const previousFloor = floor;

        const previousX = player.x;
        const previousY = player.y;

        const previousVisible =
            visibleEnemySet();

        const previousAlerted =
            alertedEnemySet();

        path.shift();

        automaticStep = true;

        try {

            movePlayer(dx, dy);

        } finally {

            automaticStep = false;
        }

        if (

            currentGeneration !== generation

        ) {

            return;
        }

        if (

            !active() ||
            floor !== previousFloor

        ) {

            stopWalking();

            return;
        }

        const receivedDamage = (

            player.health < previousHealth

        );

        const newEnemy = enemies.some(enemy =>

            enemy.health > 0 &&
            isVisible(enemy.x, enemy.y) &&
            !previousVisible.has(enemy)

        );

        const newAlert = enemies.some(enemy =>

            enemy.health > 0 &&
            enemy.alerted &&
            !previousAlerted.has(enemy)

        );

        if (

            CONFIG.stopOnDamage &&
            receivedDamage

        ) {

            stopWalking(
                "¡Has recibido daño! Caminata suspendida."
            );

            return;
        }

        if (

            CONFIG.stopOnNewEnemy &&
            newEnemy

        ) {

            stopWalking(
                "¡Enemigo detectado! Toca otra casilla para continuar."
            );

            return;
        }

        if (

            CONFIG.stopOnAlert &&
            newAlert

        ) {

            stopWalking(
                "¡Alerta! Caminata suspendida."
            );

            return;
        }

        if (

            player.x === previousX &&
            player.y === previousY

        ) {

            stopWalking();

            return;
        }

        if (!path.length) {

            stopWalking();

            return;
        }

        timer = setTimeout(

            () => executeRoute(currentGeneration),

            CONFIG.movementDelay

        );
    }

    // ======================================
    // SELECCIONAR DESTINO
    // ======================================

    function walkTo(x, y) {

        stopWalking();

        if (!active()) return;

        if (!discovered(x, y)) {

            addLog(
                "Esa zona todavía no ha sido descubierta."
            );

            return;
        }

        const enemy = livingEnemy(x, y);

        if (enemy && isVisible(x, y)) {

            selectedEnemy = enemy;

            facing = {

                x: Math.sign(x - player.x),
                y: Math.sign(y - player.y)

            };

            addLog(
                "Enemigo seleccionado."
            );

            return;
        }

        selectedEnemy = null;

        const newPath = findRoute(x, y);

        if (!newPath) {

            addLog(
                "No existe una ruta accesible."
            );

            return;
        }

        if (!newPath.length) return;

        path = newPath;

        destination = { x: x, y: y };

        // Los enemigos que ya estaban visibles
        // no impiden iniciar una nueva ruta.

        const currentGeneration = generation;

        timer = setTimeout(

            () => executeRoute(currentGeneration),

            60

        );
    }

    // ======================================
    // CONTROLES DE TECLADO
    // ======================================

    const keyboardDirections = {

        Numpad7: [-1, -1],
        Numpad8: [0, -1],
        Numpad9: [1, -1],

        Numpad4: [-1, 0],
        Numpad6: [1, 0],

        Numpad1: [-1, 1],
        Numpad2: [0, 1],
        Numpad3: [1, 1]

    };

    window.addEventListener(

        "keydown",

        event => {

            const key = event.key.toLowerCase();

            if (gameScreen !== "playing") {

                return;
            }

            const direction =
                keyboardDirections[event.code];

            const attackKey =
                event.code === "Space";

            const waitKey = (

                key === "t" ||
                event.code === "Numpad5"

            );

            if (direction || attackKey || waitKey) {

                event.preventDefault();

                event.stopImmediatePropagation();

                if (event.repeat || !active()) {

                    return;
                }

                if (direction) {

                    movePlayer(
                        direction[0],
                        direction[1]
                    );

                } else if (attackKey) {

                    attack();

                } else {

                    waitTurn();
                }

                return;
            }

            const manualKeys = [

                "w", "a", "s", "d",

                "arrowup", "arrowdown",
                "arrowleft", "arrowright",

                "q", "e", "r",
                "i", "h", "f",
                "escape"

            ];

            if (manualKeys.includes(key)) {

                stopWalking();
            }

        },

        true

    );

    // ======================================
    // CREAR BOTONES MOVILES
    // ======================================

    function createButton(
        symbol,
        label,
        className,
        action
    ) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className =
            "mobile-button " + className;

        button.setAttribute(
            "aria-label",
            label
        );

        const icon =
            document.createElement("span");

        icon.textContent = symbol;

        button.appendChild(icon);

        button.addEventListener(

            "click",

            event => {

                event.preventDefault();

                action();

                button.blur();
            }

        );

        return button;
    }

    // ======================================
    // AGREGAR FLECHAS DIAGONALES
    // ======================================

    const dpad =
        document.querySelector(".mobile-dpad");

    if (dpad) {

        const diagonals = [

            ["↖", "Arriba izquierda",
                "mobile-nw", -1, -1],

            ["↗", "Arriba derecha",
                "mobile-ne", 1, -1],

            ["↙", "Abajo izquierda",
                "mobile-sw", -1, 1],

            ["↘", "Abajo derecha",
                "mobile-se", 1, 1]

        ];

        diagonals.forEach(data => {

            dpad.appendChild(

                createButton(

                    data[0],
                    data[1],
                    data[2],

                    () => movePlayer(
                        data[3],
                        data[4]
                    )

                )

            );
        });

        const oldWait =
            dpad.querySelector(".mobile-wait");

        if (oldWait) {

            const newWait = createButton(

                "•",
                "Esperar turno",
                "mobile-wait",
                waitTurn

            );

            oldWait.replaceWith(newWait);
        }
    }

    // ======================================
    // BOTON DE ATAQUE
    // ======================================

    const actions =
        document.querySelector(".mobile-actions");

    if (actions) {

        const attackButton = createButton(

            "⚔",
            "Ataque básico",
            "mobile-action mobile-attack",
            attack

        );

        attackButton.id = "mobile-attack";

        const label =
            document.createElement("small");

        label.textContent = "Atacar";

        attackButton.appendChild(label);

        actions.appendChild(attackButton);
    }

    // ======================================
    // CAMARA Y COORDENADAS
    // ======================================

    let cameraView = null;

    if (mobileCanvas && gameCanvas) {

        const context =
            mobileCanvas.getContext("2d");

        const originalDrawImage =
            context.drawImage;

        context.drawImage = function (...args) {

            if (

                args[0] === gameCanvas &&
                args.length === 9

            ) {

                const tileWidth =
                    gameCanvas.width / COLS;

                const tileHeight =
                    gameCanvas.height / ROWS;

                cameraView = {

                    x: args[1] / tileWidth,
                    y: args[2] / tileHeight,

                    columns: args[3] / tileWidth,
                    rows: args[4] / tileHeight

                };
            }

            return originalDrawImage.apply(
                this,
                args
            );
        };
    }

    function canvasTile(event, canvas) {

        const bounds =
            canvas.getBoundingClientRect();

        if (!bounds.width || !bounds.height) {

            return null;
        }

        const scale = Math.min(

            bounds.width / canvas.width,

            bounds.height / canvas.height

        );

        const width = canvas.width * scale;
        const height = canvas.height * scale;

        const localX =

            event.clientX -
            bounds.left -
            (bounds.width - width) / 2;

        const localY =

            event.clientY -
            bounds.top -
            (bounds.height - height) / 2;

        if (

            localX < 0 ||
            localY < 0 ||
            localX >= width ||
            localY >= height

        ) {

            return null;
        }

        const mobile = canvas === mobileCanvas;

        if (mobile && !cameraView) {

            return null;
        }

        const view = mobile

            ? cameraView

            : {

                x: 0,
                y: 0,
                columns: COLS,
                rows: ROWS

            };

        return {

            x: Math.floor(

                view.x +
                localX / width * view.columns

            ),

            y: Math.floor(

                view.y +
                localY / height * view.rows

            )

        };
    }

    // ======================================
    // MOVIMIENTO TACTIL Y RATON
    // ======================================

    const pointers = new Map();

    function bindCanvas(canvas) {

        if (!canvas) return;

        canvas.addEventListener(

            "pointerdown",

            event => {

                if (event.button !== 0) return;

                pointers.set(canvas, {

                    x: event.clientX,
                    y: event.clientY,
                    id: event.pointerId

                });

            },

            true

        );

        canvas.addEventListener(

            "pointercancel",

            () => pointers.delete(canvas),

            true

        );

        canvas.addEventListener(

            "pointerup",

            event => {

                // Sustituir el sistema anterior
                // de rutas sin duplicar movimientos.

                event.stopImmediatePropagation();

                const start = pointers.get(canvas);

                pointers.delete(canvas);

                if (!start || !active()) return;

                if (

                    start.id !== event.pointerId

                ) {

                    return;
                }

                if (

                    Math.hypot(

                        event.clientX - start.x,
                        event.clientY - start.y

                    ) > 12

                ) {

                    return;
                }

                const tile = canvasTile(
                    event,
                    canvas
                );

                if (!tile) return;

                walkTo(tile.x, tile.y);
            },

            true

        );
    }

    bindCanvas(gameCanvas);
    bindCanvas(mobileCanvas);

    // ======================================
    // DIBUJAR CAMINO AUTOMATICO
    // ======================================

    function drawPath(
        context,
        width,
        height,
        view
    ) {

        if (!path.length) return;

        const tileWidth = width / view.columns;
        const tileHeight = height / view.rows;

        context.save();

        context.setTransform(
            1, 0, 0, 1, 0, 0
        );

        context.fillStyle = "#83d7f1";

        context.globalAlpha = 0.75;

        for (const tile of path) {

            const x =

                (tile.x - view.x + 0.5) *
                tileWidth;

            const y =

                (tile.y - view.y + 0.5) *
                tileHeight;

            context.beginPath();

            context.arc(

                x,
                y,

                Math.max(2, tileWidth * 0.065),

                0,
                Math.PI * 2

            );

            context.fill();
        }

        if (destination) {

            context.strokeStyle = "#83d7f1";
            context.lineWidth = 2;

            context.strokeRect(

                (destination.x - view.x) *
                tileWidth + 3,

                (destination.y - view.y) *
                tileHeight + 3,

                tileWidth - 6,
                tileHeight - 6

            );
        }

        context.restore();
    }

    // ======================================
    // INTEGRACION GRAFICA
    // ======================================

    const baseRender = render;

    render = function (...args) {

        const result = baseRender.apply(
            this,
            args
        );

        if (

            active() &&
            !document.body.classList.contains(
                "mobile-mode"
            )

        ) {

            drawPath(

                gameCanvas.getContext("2d"),

                gameCanvas.width,
                gameCanvas.height,

                {

                    x: 0,
                    y: 0,
                    columns: COLS,
                    rows: ROWS

                }

            );
        }

        return result;
    };

    if (mobileCanvas) {

        const context =
            mobileCanvas.getContext("2d");

        const baseDrawImage = context.drawImage;

        context.drawImage = function (...args) {

            const result = baseDrawImage.apply(
                this,
                args
            );

            if (

                args[0] === gameCanvas &&
                cameraView &&
                active()

            ) {

                drawPath(

                    this,

                    mobileCanvas.width,
                    mobileCanvas.height,

                    cameraView

                );
            }

            return result;
        };
    }

    // ======================================
    // CANCELAR RUTA CON OTRAS ACCIONES
    // ======================================

    document.addEventListener(

        "click",

        event => {

            const target = event.target.closest(

                "button, #inventory-panel"

            );

            if (target) {

                stopWalking();
            }

        },

        true

    );

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopWalking();
            }
        }

    );

    window.addEventListener(

        "resize",

        () => stopWalking()

    );

    // ======================================
    // VERSION
    // ======================================

    document.querySelectorAll(".version")
        .forEach(element => {

            element.textContent =

                "Versión " +
                CONFIG.version +
                " - Pixel Realms";

        });

    console.log(

        "Hlidskjalf v1.9.4: " +
        "Advanced Movement & Combat cargado."

    );

})();

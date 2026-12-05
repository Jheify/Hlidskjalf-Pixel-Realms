
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.5.4 - STAIRCASE & LOOT FIX
// ==========================================

(function () {

    "use strict";


    // ======================================
    // COMPROBAR ESCALERAS
    // ======================================

    function isExitTile(x, y) {

        return (

            floor < 5 &&
            x === stairs.x &&
            y === stairs.y

        );

    }


    // ======================================
    // COMPROBAR ENEMIGOS VIVOS
    // ======================================

    function remainingEnemies() {

        return enemies.filter(

            enemy => enemy.health > 0

        ).length;

    }


    // ======================================
    // BUSCAR POSICION PARA RECOMPENSAS
    // ======================================

    function findLootPosition(x, y) {

        const directions = [

            { x: 0, y: 1 },
            { x: 1, y: 0 },
            { x: 0, y: -1 },
            { x: -1, y: 0 }

        ];

        const positions = [];

        for (const direction of directions) {

            const nx = x + direction.x;
            const ny = y + direction.y;

            if (

                nx < 0 ||
                ny < 0 ||
                nx >= COLS ||
                ny >= ROWS

            ) {

                continue;

            }

            if (!isWalkable(nx, ny)) {

                continue;

            }

            if (isExitTile(nx, ny)) {

                continue;

            }

            if (enemyAt(nx, ny)) {

                continue;

            }

            const hasChest = treasureChests.some(

                chest =>

                    chest.x === nx &&
                    chest.y === ny

            );

            if (hasChest) {

                continue;

            }

            const hasTrap = traps.some(

                trap =>

                    trap.x === nx &&
                    trap.y === ny

            );

            if (hasTrap) {

                continue;

            }

            positions.push({

                x: nx,
                y: ny

            });

        }


        // Preferir casillas sin objetos
        // y sin el jugador.

        const freePosition = positions.find(

            position =>

                !(

                    position.x === player.x &&
                    position.y === player.y

                ) &&

                !groundItems.some(

                    item =>

                        item.x === position.x &&
                        item.y === position.y

                )

        );

        if (freePosition) {

            return freePosition;

        }


        // Permitir acumular recompensas.

        const alternative = positions.find(

            position =>

                !(

                    position.x === player.x &&
                    position.y === player.y

                )

        );

        if (alternative) {

            return alternative;

        }


        // Ultimo recurso:
        // conservar la recompensa en la salida.

        return { x, y };

    }


    // ======================================
    // CORREGIR GENERACION DE OBJETOS
    // ======================================

    const baseCreateGroundItem = createGroundItem;

    createGroundItem = function (

        id,
        x,
        y,
        quantity = 1

    ) {

        if (isExitTile(x, y)) {

            const position = findLootPosition(x, y);

            x = position.x;
            y = position.y;

        }

        return baseCreateGroundItem(

            id,
            x,
            y,
            quantity

        );

    };


    // ======================================
    // DESCENDER AL SIGUIENTE PISO
    // ======================================

    function descendFloor() {

        if (

            gameOver ||
            victory ||
            inventoryOpen ||
            floor >= 5

        ) {

            return false;

        }

        if (!isExitTile(player.x, player.y)) {

            return false;

        }

        const remaining = remainingEnemies();

        if (remaining > 0) {

            addLog(

                "Todavía quedan " +
                remaining +
                " enemigos por derrotar."

            );

            return false;

        }


        // Recoger recompensas antes de
        // eliminar el piso actual.

        openChestAtPlayer();

        collectGroundItems();


        // Avisar si quedaron objetos
        // por falta de espacio.

        const pendingLoot = groundItems.some(

            item =>

                item.x === player.x &&
                item.y === player.y &&
                item.quantity > 0

        );

        if (pendingLoot) {

            addLog(

                "Dejaste objetos atrás porque " +
                "tu mochila está llena."

            );

        }


        // Mantener el sistema original
        // de progresion y turnos.

        turns++;

        floor++;

        updateBuffs();

        generateDungeon();

        return true;

    }


    // ======================================
    // CORREGIR MOVIMIENTO EN ESCALERAS
    // ======================================

    const baseMovePlayer = movePlayer;

    movePlayer = function (dx, dy, ...args) {

        if (

            gameOver ||
            victory ||
            inventoryOpen ||
            gameScreen !== "playing"

        ) {

            return;

        }

        const x = player.x + dx;
        const y = player.y + dy;


        // Movimiento normal:
        // conservar todas las mecanicas.

        if (!isExitTile(x, y)) {

            return baseMovePlayer.call(

                this,
                dx,
                dy,
                ...args

            );

        }

        if (!isWalkable(x, y)) {

            return;

        }


        // Si hay un enemigo en las escaleras,
        // atacar normalmente.

        const enemy = enemyAt(x, y);

        if (enemy) {

            return baseMovePlayer.call(

                this,
                dx,
                dy,
                ...args

            );

        }


        // Permitir entrar en la salida
        // independientemente de los enemigos.

        player.x = x;
        player.y = y;

        updateVisibility();

        triggerTrap();

        if (gameOver) {

            updateHUD();
            render();

            return;

        }


        // Si el piso esta limpio,
        // recoger y descender.

        if (remainingEnemies() === 0) {

            descendFloor();

            return;

        }


        // Si quedan enemigos, las escaleras
        // funcionan como una casilla normal.

        openChestAtPlayer();

        collectGroundItems();

        addLog(

            "La salida está sellada. " +
            "Enemigos restantes: " +
            remainingEnemies() + "."

        );

        endTurn();

    };


    // ======================================
    // RECOGER Y DESCENDER CON F
    // ======================================

    document.addEventListener(

        "keydown",

        function (event) {

            if (

                event.repeat ||
                gameOver ||
                victory ||
                inventoryOpen ||
                gameScreen !== "playing"

            ) {

                return;

            }

            if (event.key.toLowerCase() !== "f") {

                return;

            }

            if (!isExitTile(player.x, player.y)) {

                return;

            }

            if (remainingEnemies() > 0) {

                return;

            }

            event.preventDefault();

            event.stopImmediatePropagation();

            descendFloor();

        },

        true

    );


    // ======================================
    // VERSION
    // ======================================

    document.querySelectorAll(".version").forEach(

        label => {

            label.textContent =

                "v1.5.4 - Staircase & Loot Fix";

        }

    );


    console.log(

        "Hlidskjalf v1.5.4: " +
        "corrección de escaleras y recompensas cargada."

    );

})();

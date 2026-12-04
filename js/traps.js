
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.0 - TRAMPAS
// ==========================================

let traps = [];


// GENERAR TRAMPAS

function spawnTraps() {

    traps = [];

    if (floor !== 3 && floor !== 4) {

        return;
    }

    const cells = [];

    for (let y = 1; y < ROWS - 1; y++) {

        for (let x = 1; x < COLS - 1; x++) {

            if (
                isWalkable(x, y) &&
                distance(player, { x, y }) >= 3 &&
                !enemyAt(x, y) &&
                !(x === stairs.x && y === stairs.y) &&
                !groundItems.some(
                    item => item.x === x && item.y === y
                ) &&
                !treasureChests.some(
                    chest => chest.x === x && chest.y === y
                )
            ) {

                cells.push({ x, y });
            }
        }
    }

    for (
        let i = 0;
        i < 3 && cells.length;
        i++
    ) {

        const position = cells.splice(
            random(0, cells.length - 1),
            1
        )[0];

        traps.push({
            ...position,
            spent: false
        });
    }
}


// ACTIVAR TRAMPA

function triggerTrap() {

    const trap = traps.find(trap =>
        !trap.spent &&
        trap.x === player.x &&
        trap.y === player.y
    );

    if (!trap || gameOver) {

        return;
    }

    trap.spent = true;

    const damage = Math.max(
        1,
        12 - Math.floor(effectiveDefense() / 2)
    );

    player.health = Math.max(
        0,
        player.health - damage
    );

    addLog(
        "Trampa de púas: -" + damage + " HP.",
        "damage"
    );

    addFloatingText(
        player.x,
        player.y,
        "-" + damage,
        "#ff6565"
    );

    if (!player.health) {

        playerDeath();
    }
}


// DIBUJAR TRAMPAS

function drawTraps() {

    for (const trap of traps) {

        if (!isVisible(trap.x, trap.y)) {

            continue;
        }

        const x = trap.x * 32;
        const y = trap.y * 32;

        rect(
            x + 5,
            y + 5,
            22,
            22,
            "#25252b"
        );

        for (let i = 0; i < 3; i++) {

            rect(
                x + 8 + i * 7,
                y + 10,
                3,
                trap.spent ? 3 : 12,
                trap.spent ? "#555555" : "#d5aa75"
            );
        }
    }
}

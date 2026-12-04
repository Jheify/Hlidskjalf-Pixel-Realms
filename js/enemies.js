
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.0 - ENEMIGOS
// ==========================================

const enemyTypes = {
    common: [
        "Draugr", 30, 8, 3, 15, "#83988a"
    ],
    warrior: [
        "Guerrero Draugr", 45, 12, 6, 23, "#b58b72"
    ],
    archer: [
        "Arquero Draugr", 25, 10, 2, 20, "#a9c67b"
    ],
    guard: [
        "Guardián real", 65, 16, 9, 35, "#b6a0e3"
    ],
    king: [
        "Rey Draugr", 240, 19, 10, 120, "#e1b65f"
    ]
};


function makeEnemy(type, x, y) {

    const [
        name,
        hp,
        attack,
        defense,
        experience,
        color
    ] = enemyTypes[type];

    return {
        type,
        name,
        x,
        y,
        health: hp,
        maxHealth: hp,
        attack,
        defense,
        experience,
        color,
        detectionRange: 6,
        alerted: false
    };
}


// GENERACION DE ENEMIGOS

spawnEnemies = function () {

    if (floor === 5) {

        enemies.push(
            makeEnemy("king", 14, 7)
        );

        return;
    }

    const types = [
        [],
        ["common", "common", "common"],
        ["common", "warrior", "archer", "common"],
        ["warrior", "archer", "common", "warrior"],
        ["guard", "warrior", "archer", "guard"]
    ][floor];

    const positions = [];

    for (let y = 1; y < ROWS - 1; y++) {

        for (let x = 1; x < COLS - 1; x++) {

            if (
                isWalkable(x, y) &&
                distance(player, { x, y }) >= 5 &&
                !(x === stairs.x && y === stairs.y)
            ) {

                positions.push({ x, y });
            }
        }
    }

    for (const type of types) {

        if (!positions.length) break;

        const position = positions.splice(
            random(0, positions.length - 1),
            1
        )[0];

        enemies.push(
            makeEnemy(
                type,
                position.x,
                position.y
            )
        );
    }
};


// INTELIGENCIA ARTIFICIAL

moveEnemies = function () {

    for (const enemy of enemies) {

        if (gameOver || victory) break;

        if (enemy.health <= 0) continue;

        // Veneno de Loki

        if (enemy.poisonTurns > 0) {

            enemy.poisonTurns--;

            damageEnemy(
                enemy,
                5,
                "#79c995"
            );

            if (enemy.health <= 0) continue;
        }

        // Comportamiento especial del jefe

        if (enemy.type === "king") {

            kingTurn(enemy);

            continue;
        }

        const d = distance(enemy, player);

        const los = hasLineOfSight(
            enemy,
            player
        );

        if (
            los &&
            d <= enemy.detectionRange
        ) {

            enemy.alerted = true;
        }

        // Ataques cuerpo a cuerpo y a distancia

        if (
            d === 1 ||
            (
                enemy.type === "archer" &&
                los &&
                d <= 4
            )
        ) {

            enemy.alerted = true;

            enemyAttack(enemy);

            continue;
        }

        if (!enemy.alerted) continue;

        const path = findPath(
            enemy,
            player
        );

        if (path?.length) {

            enemy.x = path[0].x;
            enemy.y = path[0].y;
        }
    }
};


// APARIENCIA DE LOS ENEMIGOS

const oldEnemySprite = drawDraugr;

drawDraugr = function (enemy) {

    oldEnemySprite(enemy);

    if (
        !enemy.type ||
        enemy.type === "common"
    ) {
        return;
    }

    const x = enemy.x * 32;
    const y = enemy.y * 32;

    rect(
        x + 8,
        y + 17,
        16,
        5,
        enemy.color
    );

    // Corona del Rey Draugr

    if (enemy.type === "king") {

        rect(
            x + 8,
            y + 3,
            16,
            4,
            "#e1b65f"
        );

        for (let i = 0; i < 3; i++) {

            rect(
                x + 8 + i * 6,
                y,
                4,
                4,
                "#e1b65f"
            );
        }
    }

    // Arco

    if (enemy.type === "archer") {

        rect(
            x + 25,
            y + 8,
            3,
            18,
            "#a67b43"
        );

        rect(
            x + 28,
            y + 11,
            1,
            12,
            "#dce9ff"
        );
    }
};

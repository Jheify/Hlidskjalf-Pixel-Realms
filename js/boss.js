
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.0 - REY DRAUGR
// ==========================================


// FASES DEL JEFE

function kingPhase(enemy) {

    if (enemy.health > 160) return 1;

    if (enemy.health > 80) return 2;

    return 3;
}


// COMPORTAMIENTO DEL REY

function kingTurn(enemy) {

    const phase = kingPhase(enemy);

    if (enemy.phase !== phase) {

        enemy.phase = phase;

        if (phase > 1) {

            addLog(
                "El Rey Draugr entra en fase " +
                phase + ".",
                "critical"
            );
        }
    }

    // Ejecutar ataque anunciado

    if (enemy.warning) {

        const hit = enemy.warning.some(
            position =>
                position.x === player.x &&
                position.y === player.y
        );

        enemy.warning = null;

        enemy.nextSpecial =
            turns + (phase === 3 ? 2 : 4);

        if (hit) {

            addLog(
                "¡Impacto del rey!",
                "damage"
            );

            enemyAttack({
                ...enemy,
                attack: phase === 3 ? 29 : 24
            });

        } else {

            addLog(
                "Esquivaste el ataque del rey.",
                "success"
            );
        }

        return;
    }

    const d = distance(enemy, player);


    // Preparar ataque especial

    if (
        phase >= 2 &&
        d <= 5 &&
        hasLineOfSight(enemy, player) &&
        turns >= (enemy.nextSpecial || 0)
    ) {

        enemy.warning = [{
            x: player.x,
            y: player.y
        }];

        // Fase 3: ataque en cruz

        if (phase === 3) {

            for (const direction of directions) {

                enemy.warning.push({
                    x: player.x + direction.x,
                    y: player.y + direction.y
                });
            }
        }

        addLog(
            "¡El rey prepara un ataque! " +
            "Sal de las casillas rojas.",
            "critical"
        );

        return;
    }


    // Ataque normal

    if (d === 1) {

        enemyAttack({
            ...enemy,
            attack: phase === 3
                ? 24
                : enemy.attack
        });

        return;
    }


    // Perseguir al jugador

    const path = findPath(enemy, player);

    if (path?.length) {

        enemy.x = path[0].x;
        enemy.y = path[0].y;
    }
}


// ADVERTENCIAS VISUALES

function drawKingWarnings() {

    for (const enemy of enemies) {

        if (
            enemy.health <= 0 ||
            !enemy.warning
        ) {
            continue;
        }

        for (const position of enemy.warning) {

            if (
                isWalkable(position.x, position.y) &&
                isVisible(position.x, position.y)
            ) {

                rect(
                    position.x * 32,
                    position.y * 32,
                    32,
                    32,
                    "rgba(220,45,45,.48)"
                );

                ctx.strokeStyle = "#ff7777";

                ctx.strokeRect(
                    position.x * 32 + 2,
                    position.y * 32 + 2,
                    28,
                    28
                );
            }
        }
    }
}

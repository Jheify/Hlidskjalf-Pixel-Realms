
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.1 - DUNGEON
// ==========================================

let victory = false;

const floorNames = [
    "",
    "La entrada olvidada",
    "El salón de los caídos",
    "Las cámaras funerarias",
    "La guardia del rey",
    "El trono de los muertos"
];


// GENERACION DE MAZMORRAS

const campaignGenerate = generateDungeon;

generateDungeon = function () {

    victory = false;
    traps = [];

    const panel = $("victory-panel");

    if (panel) {
        panel.hidden = true;
    }

    if (floor === 5) {

        createMap();

        rooms = [{
            x: 1,
            y: 2,
            width: 18,
            height: 11,
            centerX: 10,
            centerY: 7
        }];

        createRoom(rooms[0]);

        enemies = [];
        effects = [];
        floatingTexts = [];
        groundItems = [];
        treasureChests = [];

        player.x = 3;
        player.y = 7;

        stairs.x = -1;
        stairs.y = -1;

        spawnEnemies();

        initializeFog();
        updateVisibility();

        addLog(
            "El Rey Draugr te espera en su santuario.",
            "critical"
        );

    } else {

        campaignGenerate();
        spawnTraps();

    }

    addLog(floorNames[floor], "level");

    updateHUD();
    render();
};


// MOVIMIENTO

movePlayer = function (dx, dy) {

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

    if (!isWalkable(x, y)) return;

    const enemy = enemyAt(x, y);

    if (enemy) {

        playerAttack(enemy);
        return;

    }

    if (
        x === stairs.x &&
        y === stairs.y &&
        floor < 5
    ) {

        if (
            enemies.some(enemy => enemy.health > 0)
        ) {

            addLog(
                "Derrota a los enemigos antes de descender."
            );

            return;
        }

        turns++;
        floor++;

        updateBuffs();
        generateDungeon();

        return;
    }

    player.x = x;
    player.y = y;

    updateVisibility();

    triggerTrap();

    if (gameOver) {

        updateHUD();
        render();

        return;
    }

    openChestAtPlayer();
    collectGroundItems();

    endTurn();
};


// CONTROL DE TURNOS

const campaignEndTurn = endTurn;

endTurn = function () {

    if (victory || gameOver) return;

    campaignEndTurn();

};


// VICTORIA

const campaignDamage = damageEnemy;

damageEnemy = function (enemy, damage, color) {

    const alive = enemy.health > 0;

    campaignDamage(enemy, damage, color);

    if (
        alive &&
        enemy.health <= 0 &&
        enemy.type === "king"
    ) {

        victory = true;
        gameOver = true;

        gold += 100;

        closeInventory();

        const stats = $("victory-stats");
        const panel = $("victory-panel");

        if (stats) {

            stats.textContent =
                player.name +
                " | Nivel " + player.level +
                " | Turnos: " + turns +
                " | Bajas: " + kills +
                " | Oro: " + gold;

        }

        if (panel) {
            panel.hidden = false;
        }

        addLog(
            "¡Victoria! El rey ha caído. +100 oro.",
            "success"
        );

        updateHUD();
        render();

    }

};


// DIBUJAR MAZMORRA

const campaignDrawStairs = drawStairs;

drawStairs = function () {

    if (floor !== 5) {

        campaignDrawStairs();

    } else {

        drawTreasureChests();
        drawGroundItems();

    }

    drawTraps();

};


const campaignDrawEnemies = drawEnemies;

drawEnemies = function () {

    drawKingWarnings();
    campaignDrawEnemies();

};


// INTERFAZ

const campaignHUD = updateHUD;

updateHUD = function () {

    campaignHUD();

    const floorTitle = $("floor-title");

    if (floorTitle) {

        floorTitle.textContent =
            floorNames[floor] || "Midgard";

    }

    const king = enemies.find(
        enemy => enemy.type === "king"
    );

    const bossHUD = $("boss-hud");
    const bossHealth = $("boss-health");
    const bossFill = $("boss-fill");

    if (bossHUD) {

        bossHUD.hidden =
            !king ||
            victory ||
            !isVisible(king.x, king.y);

    }

    if (king) {

        if (bossHealth) {

            bossHealth.textContent =
                king.health +
                " / " +
                king.maxHealth +
                " HP | Fase " +
                kingPhase(king);

        }

        if (bossFill) {

            bossFill.style.width =
                Math.max(
                    0,
                    king.health / king.maxHealth * 100
                ) + "%";

        }

    }

};


// REGRESAR AL MENU

const victoryMenuButton = $("victory-menu");

if (victoryMenuButton) {

    victoryMenuButton.addEventListener(
        "click",
        showMainMenu
    );

} else {

    console.error(
        "Falta el botón victory-menu en index.html"
    );

}

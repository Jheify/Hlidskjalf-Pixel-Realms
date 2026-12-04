
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// Version 0.8 - Inventory System
// ==========================================


// CONFIGURACION

const INVENTORY_SIZE = 20;
const MAX_STACK = 9;

let inventory = Array(INVENTORY_SIZE).fill(null);

let groundItems = [];
let treasureChests = [];

let gold = 0;
let equippedArmor = null;
let selectedSlot = -1;
let inventoryOpen = false;


// CATALOGO DE OBJETOS

const ITEM_DATABASE = {

    mead: {
        name: "Hidromiel curativa",
        description: "Recupera hasta 35 puntos de salud.",
        type: "consumable",
        stackable: true,
        healing: 35,
        color: "#e77878"
    },

    rune: {
        name: "Runa divina",
        description: "Aumenta permanentemente el ataque en 2 puntos.",
        type: "consumable",
        stackable: true,
        attack: 2,
        color: "#79cfff"
    },

    apple: {
        name: "Manzana de Iðunn",
        description: "Aumenta la salud máxima y actual en 15 puntos.",
        type: "consumable",
        stackable: true,
        health: 15,
        color: "#e1b65f"
    },

    ironArmor: {
        name: "Armadura de hierro",
        description: "Proporciona 4 puntos adicionales de defensa.",
        type: "armor",
        stackable: false,
        defense: 4,
        color: "#b4c5d3"
    },

    runeArmor: {
        name: "Armadura rúnica",
        description: "Proporciona 8 puntos adicionales de defensa.",
        type: "armor",
        stackable: false,
        defense: 8,
        color: "#b6a0e3"
    },

    gold: {
        name: "Monedas de oro",
        description: "Moneda utilizada en los nueve reinos.",
        type: "currency",
        stackable: true,
        color: "#e1b65f"
    }
};


// FUNCIONES DEL INVENTARIO

function occupiedSlots() {

    return inventory.filter(
        item => item !== null
    ).length;
}

function countItem(id) {

    return inventory.reduce((total, item) => {

        if (item && item.id === id) {
            return total + item.quantity;
        }

        return total;

    }, 0);
}

function findItemSlot(id) {

    return inventory.findIndex(item =>
        item && item.id === id
    );
}


// AÑADIR OBJETOS

function addItem(id, quantity = 1) {

    const definition = ITEM_DATABASE[id];

    if (!definition || quantity <= 0) {
        return quantity;
    }

    // El oro no ocupa espacio

    if (definition.type === "currency") {

        gold += quantity;

        return 0;
    }

    let remaining = quantity;

    // Completar acumulaciones existentes

    if (definition.stackable) {

        for (const slot of inventory) {

            if (
                slot &&
                slot.id === id &&
                slot.quantity < MAX_STACK
            ) {

                const amount = Math.min(
                    MAX_STACK - slot.quantity,
                    remaining
                );

                slot.quantity += amount;
                remaining -= amount;

                if (remaining === 0) {
                    return 0;
                }
            }
        }
    }

    // Buscar espacios libres

    while (remaining > 0) {

        const index = inventory.findIndex(
            slot => slot === null
        );

        if (index === -1) {
            break;
        }

        const amount = definition.stackable

            ? Math.min(remaining, MAX_STACK)

            : 1;

        inventory[index] = {
            id,
            quantity: amount
        };

        remaining -= amount;
    }

    return remaining;
}


// ELIMINAR OBJETOS

function removeItem(index, quantity = 1) {

    const item = inventory[index];

    if (!item) {
        return false;
    }

    item.quantity -= quantity;

    if (item.quantity <= 0) {

        inventory[index] = null;

        if (selectedSlot === index) {
            selectedSlot = -1;
        }
    }

    return true;
}


// OBJETOS EN EL SUELO

function createGroundItem(id, x, y, quantity = 1) {

    if (!ITEM_DATABASE[id]) {
        return;
    }

    const existing = groundItems.find(item =>
        item.id === id &&
        item.x === x &&
        item.y === y
    );

    if (existing) {

        existing.quantity += quantity;

        return;
    }

    groundItems.push({
        id,
        x,
        y,
        quantity
    });
}


// RECOGER OBJETOS

function collectGroundItems() {

    if (gameOver) {
        return false;
    }

    let collected = false;

    for (const item of groundItems) {

        if (
            item.x !== player.x ||
            item.y !== player.y
        ) {
            continue;
        }

        const originalQuantity = item.quantity;

        const remaining = addItem(
            item.id,
            item.quantity
        );

        const amount =
            originalQuantity - remaining;

        if (amount > 0) {

            collected = true;

            addLog(
                "Recogiste " +
                ITEM_DATABASE[item.id].name +
                " x" + amount + ".",
                "loot"
            );

            addFloatingText(
                player.x,
                player.y,
                "+" + ITEM_DATABASE[item.id].name,
                "#e1b65f"
            );
        }

        item.quantity = remaining;

        if (remaining > 0) {

            addLog(
                "No tienes suficiente espacio en la mochila."
            );
        }
    }

    groundItems = groundItems.filter(
        item => item.quantity > 0
    );

    updateInventoryHUD();

    return collected;
}


// SOLTAR OBJETOS

function dropSelectedItem() {

    if (
        gameOver ||
        !inventoryOpen ||
        selectedSlot < 0
    ) {
        return;
    }

    const item = inventory[selectedSlot];

    if (!item) {
        return;
    }

    createGroundItem(
        item.id,
        player.x,
        player.y,
        1
    );

    addLog(
        "Soltaste " +
        ITEM_DATABASE[item.id].name + ".",
        "loot"
    );

    removeItem(selectedSlot);

    closeInventory();

    endTurn();
}


// USAR CONSUMIBLES

function useInventoryItem(index) {

    if (gameOver) {
        return false;
    }

    const item = inventory[index];

    if (!item) {
        return false;
    }

    const definition = ITEM_DATABASE[item.id];

    switch (item.id) {

        // HIDROMIEL

        case "mead": {

            if (player.health >= player.maxHealth) {

                addLog(
                    "Tu salud ya está al máximo."
                );

                return false;
            }

            const previousHealth = player.health;

            player.health = Math.min(
                player.maxHealth,
                player.health + definition.healing
            );

            const recovered =
                player.health - previousHealth;

            addLog(
                "Bebiste hidromiel. +" +
                recovered + " HP.",
                "heal"
            );

            addFloatingText(
                player.x,
                player.y,
                "+" + recovered + " HP",
                "#79c995"
            );

            break;
        }

        // RUNA DIVINA

        case "rune":

            player.attack += definition.attack;

            addLog(
                "Mjölnir absorbe la runa divina. Ataque +2.",
                "equipment"
            );

            addFloatingText(
                player.x,
                player.y,
                "ATK +2",
                "#79cfff"
            );

            break;

        // MANZANA DE IDUNN

        case "apple":

            player.maxHealth += definition.health;
            player.health += definition.health;

            addLog(
                "La manzana de Iðunn aumenta tu vitalidad.",
                "heal"
            );

            addFloatingText(
                player.x,
                player.y,
                "MAX HP +15",
                "#e1b65f"
            );

            break;

        // ARMADURAS

        case "ironArmor":
        case "runeArmor":

            return equipArmor(index);

        default:

            return false;
    }

    removeItem(index);

    closeInventory();

    endTurn();

    return true;
}


// EQUIPAR ARMADURAS

function equipArmor(index) {

    const item = inventory[index];

    if (!item) {
        return false;
    }

    const definition = ITEM_DATABASE[item.id];

    if (definition.type !== "armor") {
        return false;
    }

    if (equippedArmor === item.id) {

        addLog(
            "Ya tienes equipada esta clase de armadura."
        );

        return false;
    }

    const previousArmor = equippedArmor;

    equippedArmor = item.id;

    // La armadura anterior ocupa el espacio
    // que deja libre la nueva.

    inventory[index] = previousArmor

        ? {
            id: previousArmor,
            quantity: 1
        }

        : null;

    selectedSlot = -1;

    addLog(
        "Equipaste " + definition.name +
        ". Defensa adicional +" +
        definition.defense + ".",
        "equipment"
    );

    closeInventory();

    endTurn();

    return true;
}


// CURACION RAPIDA

function quickHeal() {

    if (gameOver || inventoryOpen) {
        return;
    }

    const index = findItemSlot("mead");

    if (index === -1) {

        addLog(
            "No tienes hidromiel curativa."
        );

        return;
    }

    useInventoryItem(index);
}


// RECOMPENSAS DE ENEMIGOS

function dropEnemyLoot(enemy) {

    // Todos los Draugr entregan oro

    createGroundItem(
        "gold",
        enemy.x,
        enemy.y,
        random(4, 12) + floor
    );

    const roll = Math.random();

    if (roll < 0.30) {

        createGroundItem(
            "mead",
            enemy.x,
            enemy.y
        );

    } else if (roll < 0.40) {

        createGroundItem(
            "rune",
            enemy.x,
            enemy.y
        );

    } else if (roll < 0.45) {

        createGroundItem(
            "apple",
            enemy.x,
            enemy.y
        );
    }
}


// GENERACION DE COFRES Y OBJETOS

function spawnFloorLoot() {

    groundItems = [];
    treasureChests = [];

    const positions = [];

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            if (!isWalkable(x, y)) {
                continue;
            }

            if (distance({ x, y }, player) < 3) {
                continue;
            }

            if (x === stairs.x && y === stairs.y) {
                continue;
            }

            if (enemyAt(x, y)) {
                continue;
            }

            positions.push({ x, y });
        }
    }

    function takePosition() {

        if (positions.length === 0) {
            return null;
        }

        const index = random(
            0, positions.length - 1
        );

        return positions.splice(index, 1)[0];
    }

    // Una hidromiel garantizada por piso

    const potionPosition = takePosition();

    if (potionPosition) {

        createGroundItem(
            "mead",
            potionPosition.x,
            potionPosition.y
        );
    }

    // Entre uno y dos cofres

    const chestAmount = random(1, 2);

    for (let i = 0; i < chestAmount; i++) {

        const position = takePosition();

        if (!position) {
            break;
        }

        treasureChests.push({
            x: position.x,
            y: position.y,
            opened: false
        });
    }

    // Posibilidad de encontrar una runa

    if (Math.random() < 0.40) {

        const position = takePosition();

        if (position) {

            createGroundItem(
                "rune",
                position.x,
                position.y
            );
        }
    }
}


// ABRIR COFRES

function openChestAtPlayer() {

    const chest = treasureChests.find(chest =>
        chest.x === player.x &&
        chest.y === player.y &&
        !chest.opened
    );

    if (!chest) {
        return false;
    }

    chest.opened = true;

    addLog(
        "Has abierto un cofre del tesoro.",
        "loot"
    );

    // Oro garantizado

    createGroundItem(
        "gold",
        chest.x,
        chest.y,
        random(10, 25) + floor * 2
    );

    const roll = Math.random();

    let reward;

    if (roll < 0.40) {

        reward = "mead";

    } else if (roll < 0.65) {

        reward = "rune";

    } else if (roll < 0.80) {

        reward = "apple";

    } else if (roll < 0.95 || floor < 3) {

        reward = "ironArmor";

    } else {

        reward = "runeArmor";
    }

    createGroundItem(
        reward,
        chest.x,
        chest.y
    );

    return true;
}


// ==========================================
// GRAFICOS PIXEL ART
// ==========================================

function drawItemSprite(context, id, x, y) {

    context.save();
    context.translate(x, y);

    function pixel(px, py, w, h, color) {

        context.fillStyle = color;
        context.fillRect(px, py, w, h);
    }

    switch (id) {

        case "mead":

            // Corcho
            pixel(12, 3, 8, 5, "#986d43");

            // Cuello
            pixel(11, 8, 10, 6, "#9caebc");

            // Botella
            pixel(7, 14, 18, 13, "#3e4654");
            pixel(9, 12, 14, 16, "#a7b9c9");

            // Liquido
            pixel(10, 17, 12, 9, "#b94b48");
            pixel(10, 17, 12, 2, "#e77878");

            // Reflejo
            pixel(10, 13, 2, 10, "#e0e4eb");

            break;

        case "rune":

            pixel(9, 4, 14, 24, "#304657");
            pixel(6, 8, 20, 16, "#496477");
            pixel(9, 6, 14, 20, "#567a90");

            // Simbolo runico
            pixel(15, 9, 2, 14, "#79cfff");
            pixel(17, 9, 4, 2, "#79cfff");
            pixel(20, 11, 2, 4, "#79cfff");
            pixel(17, 15, 4, 2, "#79cfff");
            pixel(12, 18, 3, 2, "#79cfff");

            break;

        case "apple":

            pixel(8, 12, 16, 13, "#b47a25");
            pixel(6, 15, 20, 8, "#d7a83d");
            pixel(9, 10, 14, 15, "#e1b65f");
            pixel(10, 12, 5, 4, "#ffe6a0");
            pixel(14, 6, 3, 6, "#76572e");
            pixel(17, 5, 7, 4, "#79a45b");

            break;

        case "ironArmor":
        case "runeArmor": {

            const mainColor = id === "runeArmor"

                ? "#65538e"

                : "#75899c";

            const lightColor = id === "runeArmor"

                ? "#b6a0e3"

                : "#b4c5d3";

            pixel(5, 6, 8, 10, mainColor);
            pixel(19, 6, 8, 10, mainColor);
            pixel(10, 7, 12, 20, mainColor);

            pixel(6, 6, 6, 3, lightColor);
            pixel(20, 6, 6, 3, lightColor);
            pixel(12, 10, 8, 3, lightColor);
            pixel(12, 16, 8, 2, lightColor);

            pixel(10, 23, 12, 3, "#493e32");
            pixel(14, 23, 4, 3, "#e1b65f");

            if (id === "runeArmor") {

                pixel(15, 12, 2, 9, "#79cfff");
                pixel(12, 15, 8, 2, "#79cfff");
            }

            break;
        }

        case "gold":

            pixel(5, 18, 14, 8, "#8c6226");
            pixel(7, 16, 10, 8, "#d7a83d");
            pixel(15, 12, 12, 9, "#a67b28");
            pixel(17, 10, 8, 9, "#e1b65f");
            pixel(8, 17, 5, 2, "#ffe6a0");
            pixel(18, 11, 4, 2, "#ffe6a0");

            break;
    }

    context.restore();
}


// DIBUJAR COFRES

function drawTreasureChests() {

    for (const chest of treasureChests) {

        if (!explored[chest.y]?.[chest.x]) {
            continue;
        }

        const px = chest.x * TILE_SIZE;
        const py = chest.y * TILE_SIZE;

        rect(px + 4, py + 26, 24, 3, "#15171b");

        if (chest.opened) {

            rect(px + 5, py + 6, 22, 9, "#68482d");
            rect(px + 7, py + 8, 18, 5, "#17191e");

            rect(px + 5, py + 17, 22, 10, "#68482d");
            rect(px + 7, py + 18, 18, 5, "#292315");

        } else {

            rect(px + 5, py + 9, 22, 18, "#68482d");
            rect(px + 6, py + 7, 20, 8, "#986d43");
            rect(px + 5, py + 15, 22, 2, "#39291d");

            rect(px + 7, py + 8, 3, 19, "#a99567");
            rect(px + 22, py + 8, 3, 19, "#a99567");

            rect(px + 13, py + 14, 6, 7, "#e1b65f");
            rect(px + 15, py + 17, 2, 3, "#493e32");
        }
    }
}


// DIBUJAR OBJETOS DEL SUELO

function drawGroundItems() {

    const drawnPositions = new Set();

    for (const item of groundItems) {

        if (!isVisible(item.x, item.y)) {
            continue;
        }

        const key = item.x + "," + item.y;

        if (drawnPositions.has(key)) {
            continue;
        }

        drawnPositions.add(key);

        drawItemSprite(
            ctx,
            item.id,
            item.x * TILE_SIZE,
            item.y * TILE_SIZE
        );
    }
}


// ==========================================
// INTERFAZ DEL INVENTARIO
// ==========================================

function renderInventory() {

    const grid = $("inventory-grid");

    grid.innerHTML = "";

    for (let i = 0; i < INVENTORY_SIZE; i++) {

        const item = inventory[i];

        const slot = document.createElement("button");

        slot.className = "inventory-slot";
        slot.type = "button";

        if (selectedSlot === i) {
            slot.classList.add("selected");
        }

        if (item) {

            const definition = ITEM_DATABASE[item.id];

            slot.title = definition.name;

            slot.setAttribute(
                "aria-label",
                definition.name + " x" + item.quantity
            );

            const icon = document.createElement("canvas");

            icon.width = 32;
            icon.height = 32;

            const iconContext = icon.getContext("2d");

            iconContext.imageSmoothingEnabled = false;

            drawItemSprite(
                iconContext,
                item.id,
                0,
                0
            );

            slot.appendChild(icon);

            if (item.quantity > 1) {

                const quantity =
                    document.createElement("span");

                quantity.className = "item-quantity";
                quantity.textContent = item.quantity;

                slot.appendChild(quantity);
            }

        } else {

            slot.classList.add("empty");

            slot.setAttribute(
                "aria-label",
                "Espacio vacío"
            );
        }

        slot.addEventListener("click", () => {

            selectedSlot = item ? i : -1;

            renderInventory();
        });

        grid.appendChild(slot);
    }

    $("inventory-capacity").textContent =
        occupiedSlots() +
        " / " +
        INVENTORY_SIZE +
        " espacios";

    $("equipped-armor").textContent = equippedArmor

        ? ITEM_DATABASE[equippedArmor].name

        : "Sin armadura";

    $("armor-defense").textContent =
        "Defensa +" +
        (equippedArmor

            ? ITEM_DATABASE[equippedArmor].defense

            : 0);

    updateItemDetails();
}


// INFORMACION DEL OBJETO SELECCIONADO

function updateItemDetails() {

    const item = inventory[selectedSlot];

    if (!item) {

        $("item-name").textContent =
            "Selecciona un objeto";

        $("item-name").style.color = "#c8ad78";

        $("item-description").textContent =
            "Selecciona un objeto de tu mochila.";

        $("use-item").disabled = true;
        $("drop-item").disabled = true;

        return;
    }

    const definition = ITEM_DATABASE[item.id];

    $("item-name").textContent =
        definition.name;

    $("item-name").style.color =
        definition.color;

    $("item-description").textContent =
        definition.description;

    $("use-item").textContent =
        definition.type === "armor"

            ? "Equipar"

            : "Utilizar";

    $("use-item").disabled = gameOver;
    $("drop-item").disabled = gameOver;
}


// ABRIR INVENTARIO

function openInventory() {

    if (gameOver) {
        return;
    }

    inventoryOpen = true;

    $("inventory-panel").hidden = false;

    selectedSlot = -1;

    // Bloquear acciones mientras esta abierto

    for (const key of Object.keys(abilities)) {

        $("ability-" + key).disabled = true;
    }

    renderInventory();
    updateInventoryHUD();
}


// CERRAR INVENTARIO

function closeInventory() {

    inventoryOpen = false;

    $("inventory-panel").hidden = true;

    selectedSlot = -1;

    updateAbilityHUD();
    updateInventoryHUD();

    document.activeElement?.blur();
}

function toggleInventory() {

    if (inventoryOpen) {

        closeInventory();

    } else {

        openInventory();
    }
}


// ACTUALIZAR HUD

function updateInventoryHUD() {

    $("gold").textContent = gold;

    $("bag-count").textContent =
        occupiedSlots() + "/" + INVENTORY_SIZE;

    $("potion-count").textContent =
        countItem("mead");

    $("quick-heal").disabled =
        gameOver ||
        inventoryOpen ||
        countItem("mead") === 0;

    $("open-inventory").disabled = gameOver;

    if (inventoryOpen) {
        renderInventory();
    }
}


// REINICIAR INVENTARIO

function resetInventory() {

    inventory = Array(INVENTORY_SIZE).fill(null);

    groundItems = [];
    treasureChests = [];

    gold = 0;
    equippedArmor = null;
    selectedSlot = -1;
    inventoryOpen = false;

    $("inventory-panel").hidden = true;

    // Equipamiento inicial

    addItem("mead", 2);
}


// ==========================================
// INTEGRACION CON EL MOTOR VERSION 0.7
// ==========================================


// DEFENSA CON EQUIPAMIENTO

const originalEffectiveDefense = effectiveDefense;

effectiveDefense = function () {

    const armorBonus = equippedArmor

        ? ITEM_DATABASE[equippedArmor].defense

        : 0;

    return originalEffectiveDefense() + armorBonus;
};


// GENERACION DE MAZMORRAS

const originalGenerateDungeon = generateDungeon;

generateDungeon = function () {

    // Detectar una partida nueva

    if (floor === 1 && turns === 0) {

        resetInventory();
    }

    // Eliminar objetos del piso anterior

    groundItems = [];
    treasureChests = [];

    originalGenerateDungeon();

    spawnFloorLoot();

    updateHUD();
    render();
};


// RECOMPENSAS AL MATAR ENEMIGOS

const originalDamageEnemy = damageEnemy;

damageEnemy = function (enemy, damage, color) {

    const wasAlive = enemy.health > 0;

    originalDamageEnemy(
        enemy,
        damage,
        color
    );

    if (wasAlive && enemy.health <= 0) {

        dropEnemyLoot(enemy);
    }
};


// RECOLECCION AUTOMATICA

const originalMovePlayer = movePlayer;

movePlayer = function (dx, dy) {

    if (inventoryOpen || gameOver) {
        return;
    }

    const oldX = player.x;
    const oldY = player.y;
    const oldFloor = floor;

    originalMovePlayer(dx, dy);

    if (gameOver) {
        return;
    }

    if (
        oldFloor === floor &&
        (oldX !== player.x || oldY !== player.y)
    ) {

        openChestAtPlayer();

        collectGroundItems();

        updateHUD();
        render();
    }
};


// BLOQUEAR HABILIDADES CON MOCHILA ABIERTA

const originalUseAbility = useAbility;

useAbility = function (key) {

    if (inventoryOpen) {
        return;
    }

    originalUseAbility(key);
};


// DIBUJAR OBJETOS ANTES DE LA NIEBLA

const originalDrawStairs = drawStairs;

drawStairs = function () {

    originalDrawStairs();

    drawTreasureChests();

    drawGroundItems();
};


// ACTUALIZACION GENERAL

const originalUpdateHUD = updateHUD;

updateHUD = function () {

    originalUpdateHUD();

    updateInventoryHUD();

    if (inventoryOpen) {

        for (const key of Object.keys(abilities)) {

            $("ability-" + key).disabled = true;
        }
    }
};


// CERRAR MOCHILA AL MORIR

const originalPlayerDeath = playerDeath;

playerDeath = function () {

    closeInventory();

    originalPlayerDeath();
};


// ==========================================
// CONTROLES DEL INVENTARIO
// ==========================================

document.addEventListener("keydown", event => {

    if (event.repeat || gameOver) {
        return;
    }

    const key = event.key.toLowerCase();

    // Abrir o cerrar mochila

    if (key === "i") {

        event.preventDefault();
        event.stopImmediatePropagation();

        toggleInventory();

        return;
    }

    if (inventoryOpen) {

        if (key === "escape") {

            event.preventDefault();
            event.stopImmediatePropagation();

            closeInventory();

            return;
        }

        // Bloquear movimiento, espera y poderes

        const blockedKeys = [
            "w", "a", "s", "d",
            "arrowup", "arrowdown",
            "arrowleft", "arrowright",
            " ", "q", "e", "r", "h", "f"
        ];

        if (blockedKeys.includes(key)) {

            event.preventDefault();
            event.stopImmediatePropagation();
        }

        return;
    }

    // Curacion rapida

    if (key === "h") {

        event.preventDefault();
        event.stopImmediatePropagation();

        quickHeal();

        return;
    }

    // Recoger objetos de la casilla actual

    if (key === "f") {

        event.preventDefault();
        event.stopImmediatePropagation();

        const opened = openChestAtPlayer();
        const collected = collectGroundItems();

        if (opened || collected) {

            endTurn();

        } else {

            addLog(
                "No hay objetos que puedas recoger aquí."
            );
        }
    }

}, true);


// BOTONES

$("open-inventory")
    .addEventListener("click", toggleInventory);

$("close-inventory")
    .addEventListener("click", closeInventory);

$("quick-heal")
    .addEventListener("click", quickHeal);

$("use-item")
    .addEventListener("click", () => {

        if (selectedSlot >= 0) {

            useInventoryItem(selectedSlot);
        }
    });

$("drop-item")
    .addEventListener("click", dropSelectedItem);


// INICIALIZAR SISTEMA

resetInventory();

spawnFloorLoot();

updateHUD();
render();

addLog(
    "Has recibido dos hidromieles curativas.",
    "loot"
);

addLog(
    "I: Inventario | H: Curación rápida | F: Recoger."
);

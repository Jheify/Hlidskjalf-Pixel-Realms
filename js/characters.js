// HLIDSKJALF: PIXEL REALMS
// CHARACTERS.JS - SELECCION RAPIDA

let selectedGod = "thor";
let activeGod = "thor";
let gameScreen = "menu";

const DOUBLE_TAP_DELAY = 500;

let lastGodTap = null;
let lastGodTapTime = 0;

let divineEffects = {
    evasion: 0,
    protection: 0,
    regeneration: 0
};

// ==========================================
// CATALOGO DE DIOSES
// ==========================================

const GODS = {

    odin: {
        name: "Odín",
        title: "El padre de todos",
        className: "Mago estratégico",
        weapon: "Gungnir",

        health: 80,
        attack: 18,
        defense: 6,
        critical: 0.20,

        color: "#9e9ae8",

        description:
            "Señor de la sabiduría y las runas. " +
            "Domina el combate a distancia.",

        powers: {
            q: {
                name: "Ira rúnica",
                icon: "ᚱ",
                cooldown: 6,
                description: "Ataca enemigos visibles a 3 casillas."
            },
            e: {
                name: "Gungnir",
                icon: "ᛏ",
                cooldown: 8,
                description: "Lanza su lanza contra un enemigo distante."
            },
            r: {
                name: "Sabiduría divina",
                icon: "ᛟ",
                cooldown: 12,
                description: "Recupera hasta 25 HP y reduce otros enfriamientos."
            }
        }
    },

    thor: {
        name: "Thor",
        title: "Dios del trueno",
        className: "Guerrero pesado",
        weapon: "Mjölnir",

        health: 100,
        attack: 15,
        defense: 10,
        critical: 0.15,

        color: "#79cfff",

        description:
            "Protector de Midgard. Su fuerza y resistencia " +
            "lo convierten en un poderoso guerrero.",

        powers: {
            q: {
                name: "Ira del trueno",
                icon: "ϟ",
                cooldown: 6,
                description: "Inflige daño de área a enemigos cercanos."
            },
            e: {
                name: "Mjölnir",
                icon: "⚒",
                cooldown: 8,
                description: "Lanza su martillo contra un enemigo visible."
            },
            r: {
                name: "Megingjörð",
                icon: "ᛏ",
                cooldown: 12,
                description: "Aumenta temporalmente ataque y defensa."
            }
        }
    },

    loki: {
        name: "Loki",
        title: "Dios del engaño",
        className: "Asesino",
        weapon: "Dagas del engaño",

        health: 75,
        attack: 16,
        defense: 5,
        critical: 0.35,

        color: "#79c995",

        description:
            "Maestro del engaño. Utiliza veneno, " +
            "movilidad y evasión para sobrevivir.",

        powers: {
            q: {
                name: "Dagas venenosas",
                icon: "†",
                cooldown: 5,
                description: "Envenena enemigos visibles cercanos."
            },
            e: {
                name: "Paso sombrío",
                icon: "ᛉ",
                cooldown: 7,
                description: "Se teletransporta a una casilla segura cercana."
            },
            r: {
                name: "Ilusión",
                icon: "◇",
                cooldown: 12,
                description: "Obtiene un 65% de evasión temporal."
            }
        }
    },

    freyja: {
        name: "Freyja",
        title: "Señora del seiðr",
        className: "Hechicera",
        weapon: "Brísingamen",

        health: 85,
        attack: 17,
        defense: 7,
        critical: 0.15,

        color: "#e79ac9",

        description:
            "Maestra del seiðr. Combina magia ofensiva " +
            "con curación y protección divina.",

        powers: {
            q: {
                name: "Magia seiðr",
                icon: "✦",
                cooldown: 6,
                description: "Libera energía mágica contra enemigos cercanos."
            },
            e: {
                name: "Brísingamen",
                icon: "◇",
                cooldown: 9,
                description: "Recupera hasta 40 puntos de salud."
            },
            r: {
                name: "Protección divina",
                icon: "ᛉ",
                cooldown: 12,
                description: "Reduce el daño recibido a la mitad temporalmente."
            }
        }
    },

    freyr: {
        name: "Freyr",
        title: "Señor de la prosperidad",
        className: "Guerrero equilibrado",
        weapon: "Espada viviente",

        health: 95,
        attack: 14,
        defense: 9,
        critical: 0.20,

        color: "#e1b65f",

        description:
            "Señor de la fertilidad y la prosperidad. " +
            "Combina ataques múltiples y regeneración.",

        powers: {
            q: {
                name: "Espada viviente",
                icon: "†",
                cooldown: 5,
                description: "Golpea dos veces al enemigo más cercano."
            },
            e: {
                name: "Luz de Alfheim",
                icon: "☼",
                cooldown: 8,
                description: "Daña a enemigos visibles mediante energía luminosa."
            },
            r: {
                name: "Regeneración",
                icon: "ᛒ",
                cooldown: 12,
                description: "Recupera 6 HP por turno durante 5 turnos."
            }
        }
    }
};

// ==========================================
// SPRITES DE PERSONAJES
// ==========================================

function drawGodSprite(context, godId, x, y) {

    context.save();
    context.translate(x, y);

    function pixel(px, py, w, h, color) {
        context.fillStyle = color;
        context.fillRect(px, py, w, h);
    }

    pixel(5, 28, 22, 3, "#171b23");

    switch (godId) {

        case "odin":

            pixel(7, 7, 18, 21, "#393c60");
            pixel(9, 3, 15, 10, "#62678d");

            pixel(12, 9, 10, 8, "#d2b79b");
            pixel(13, 11, 3, 2, "#17191e");
            pixel(19, 11, 2, 2, "#9e9ae8");

            pixel(12, 15, 10, 8, "#c2cbd8");
            pixel(14, 22, 6, 3, "#e0e4eb");

            pixel(10, 24, 13, 3, "#a99567");
            pixel(10, 27, 5, 4, "#30333e");
            pixel(19, 27, 5, 4, "#30333e");

            pixel(27, 4, 2, 26, "#986d43");
            pixel(25, 3, 6, 6, "#b4c5d3");
            pixel(27, 0, 2, 4, "#e0e4eb");

            break;

        case "thor":

            pixel(6, 11, 9, 17, "#923c32");
            pixel(10, 3, 13, 8, "#a45a30");
            pixel(12, 8, 10, 7, "#dfb48b");
            pixel(12, 13, 10, 5, "#a45a30");

            pixel(10, 18, 14, 9, "#75899c");
            pixel(10, 23, 14, 3, "#68482d");

            pixel(11, 27, 5, 4, "#59483d");
            pixel(20, 27, 5, 4, "#59483d");

            pixel(26, 10, 3, 15, "#986d43");
            pixel(23, 6, 9, 8, "#b4c5d3");

            break;

        case "loki":

            pixel(6, 8, 20, 20, "#244d3a");
            pixel(10, 3, 13, 9, "#292b32");

            pixel(12, 9, 10, 7, "#d2b79b");
            pixel(12, 11, 3, 2, "#79c995");
            pixel(19, 11, 3, 2, "#79c995");

            pixel(10, 17, 14, 10, "#334f42");
            pixel(10, 23, 14, 3, "#a99567");

            pixel(10, 27, 5, 4, "#292b32");
            pixel(20, 27, 5, 4, "#292b32");

            pixel(3, 12, 3, 11, "#b4c5d3");
            pixel(2, 22, 6, 2, "#a99567");

            pixel(27, 12, 3, 11, "#b4c5d3");
            pixel(25, 22, 6, 2, "#a99567");

            break;

        case "freyja":

            pixel(7, 4, 19, 22, "#c39b4e");
            pixel(10, 3, 14, 8, "#e1b65f");

            pixel(12, 9, 10, 8, "#e4bea0");
            pixel(13, 11, 2, 2, "#62678d");
            pixel(19, 11, 2, 2, "#62678d");

            pixel(9, 17, 16, 11, "#77516f");
            pixel(11, 18, 12, 3, "#a77d9d");

            pixel(12, 16, 10, 2, "#e1b65f");
            pixel(15, 18, 4, 4, "#ffe6a0");

            pixel(8, 26, 18, 4, "#563c56");

            pixel(27, 10, 3, 8, "#e79ac9");
            pixel(25, 12, 7, 4, "#e79ac9");
            pixel(27, 12, 3, 4, "#ffffff");

            break;

        case "freyr":

            pixel(7, 12, 18, 16, "#4a6845");
            pixel(10, 3, 14, 8, "#a67b43");

            pixel(12, 9, 10, 8, "#dfb48b");
            pixel(12, 14, 10, 4, "#a67b43");

            pixel(10, 18, 14, 9, "#75875a");
            pixel(10, 23, 14, 3, "#c8ad78");

            pixel(10, 27, 5, 4, "#59483d");
            pixel(20, 27, 5, 4, "#59483d");

            pixel(27, 2, 3, 20, "#e1b65f");
            pixel(28, 3, 1, 16, "#ffe6a0");
            pixel(24, 20, 8, 3, "#a99567");
            pixel(27, 23, 3, 5, "#986d43");

            break;
    }

    context.restore();
}

// ==========================================
// SELECCION RAPIDA DE PERSONAJES
// ==========================================

function resetGodTap() {

    lastGodTap = null;
    lastGodTapTime = 0;
}

function selectGodCard(id) {

    if (gameScreen !== "selection") return;

    const now = performance.now();

    const doubleTap =
        lastGodTap === id &&
        now - lastGodTapTime <= DOUBLE_TAP_DELAY;

    selectedGod = id;

    if (doubleTap) {

        resetGodTap();

        startAdventure();

        return;
    }

    lastGodTap = id;
    lastGodTapTime = now;

    const cards = $("character-grid")
        .querySelectorAll(".character-card");

    cards.forEach(card => {

        const selected = card.dataset.god === id;

        card.classList.toggle("selected", selected);

        card.setAttribute(
            "aria-pressed",
            String(selected)
        );
    });

    renderCharacterDetails();
}

// ==========================================
// MENU PRINCIPAL
// ==========================================

function showMainMenu() {

    resetGodTap();

    gameScreen = "menu";

    $("main-menu").hidden = false;
    $("character-selection").hidden = true;
    $("game-container").hidden = true;

    $("menu-information").hidden = true;

    document.activeElement?.blur();
}

function showCharacterSelection() {

    resetGodTap();

    gameScreen = "selection";

    $("main-menu").hidden = true;
    $("character-selection").hidden = false;
    $("game-container").hidden = true;

    renderCharacterSelection();
}

// ==========================================
// TARJETAS DE PERSONAJES
// ==========================================

function renderCharacterSelection() {

    const grid = $("character-grid");

    grid.innerHTML = "";
    grid.style.touchAction = "manipulation";

    for (const [id, god] of Object.entries(GODS)) {

        const card = document.createElement("button");

        card.type = "button";
        card.className = "character-card";
        card.dataset.god = id;

        card.style.touchAction = "manipulation";
        card.style.userSelect = "none";
        card.style.webkitUserSelect = "none";

        card.setAttribute(
            "aria-pressed",
            String(id === selectedGod)
        );

        if (id === selectedGod) {

            card.classList.add("selected");
        }

        const sprite = document.createElement("canvas");

        sprite.width = 32;
        sprite.height = 32;

        drawGodSprite(
            sprite.getContext("2d"),
            id,
            0,
            0
        );

        const name = document.createElement("strong");

        name.textContent = god.name;
        name.style.color = god.color;

        const role = document.createElement("small");

        role.textContent = god.className;

        card.append(sprite, name, role);

        card.addEventListener("click", event => {

            event.preventDefault();

            selectGodCard(id);
        });

        grid.appendChild(card);
    }

    renderCharacterDetails();
}

// ==========================================
// DETALLES DEL PERSONAJE
// ==========================================

function renderCharacterDetails() {

    const god = GODS[selectedGod];

    const powers = Object.entries(god.powers)
        .map(([key, power]) => `

            <div class="character-power">

                <strong>
                    [${key.toUpperCase()}] ${power.name}
                </strong>

                <p>
                    ${power.description}
                    Recarga: ${power.cooldown} turnos.
                </p>

            </div>

        `).join("");

    $("character-details").innerHTML = `

        <h2 class="character-title"
            style="color:${god.color}">
            ${god.name} — ${god.title}
        </h2>

        <p class="character-weapon">
            ${god.weapon}
        </p>

        <p class="character-description">
            ${god.description}
        </p>

        <div class="character-stats">

            <div class="character-stat">
                <span>SALUD</span>
                <strong>${god.health}</strong>
            </div>

            <div class="character-stat">
                <span>ATAQUE</span>
                <strong>${god.attack}</strong>
            </div>

            <div class="character-stat">
                <span>DEFENSA</span>
                <strong>${god.defense}</strong>
            </div>

            <div class="character-stat">
                <span>CRÍTICO</span>
                <strong>${Math.round(god.critical * 100)}%</strong>
            </div>

        </div>

        <div class="character-powers">
            ${powers}
        </div>

    `;
}

// ==========================================
// INICIAR AVENTURA
// ==========================================

const baseNewGame = newGame;

function startAdventure() {

    resetGodTap();

    activeGod = selectedGod;
    gameScreen = "playing";

    $("main-menu").hidden = true;
    $("character-selection").hidden = true;
    $("game-container").hidden = false;

    baseNewGame();

    const god = GODS[activeGod];

    player.name = god.name;
    player.weapon = god.weapon;

    player.health = god.health;
    player.maxHealth = god.health;
    player.attack = god.attack;
    player.defense = god.defense;
    player.criticalChance = god.critical;

    player.strengthTurns = 0;

    divineEffects = {
        evasion: 0,
        protection: 0,
        regeneration: 0
    };

    for (const key of ["q", "e", "r"]) {

        abilities[key].name = god.powers[key].name;
        abilities[key].cooldown = god.powers[key].cooldown;
        abilities[key].readyAt = 0;

        $("name-" + key).textContent =
            god.powers[key].name;

        $("icon-" + key).textContent =
            god.powers[key].icon;

        $("ability-" + key).title =
            god.powers[key].description;
    }

    document.documentElement.style.setProperty(
        "--god-color",
        god.color
    );

    $("player-name").textContent = god.name;
    $("player-weapon").textContent = god.weapon;

    $("inventory-weapon").textContent = god.weapon;

    $("weapon-owner").textContent =
        "Artefacto de " + god.name;

    $("combat-log").innerHTML = "";

    addLog(
        god.name + " ha llegado a Midgard.",
        "level"
    );

    addLog(
        "Los nueve reinos esperan tu decisión."
    );

    updateHUD();
    render();
}

// ==========================================
// FUNCIONES DE COMBATE DIVINO
// ==========================================

function divineTargets(range) {

    return enemies.filter(enemy =>
        enemy.health > 0 &&
        isVisible(enemy.x, enemy.y) &&
        distance(player, enemy) <= range &&
        hasLineOfSight(player, enemy)
    ).sort((a, b) =>
        distance(player, a) -
        distance(player, b)
    );
}

function divineStrike(enemy, multiplier, color) {

    if (!enemy || enemy.health <= 0) {
        return;
    }

    const damage = calculateDamage(
        Math.floor(effectiveAttack() * multiplier),
        enemy.defense
    );

    addEffect("lightning", player, enemy, 400);

    addLog(
        player.name + " causa " + damage + " de daño.",
        "ability"
    );

    damageEnemy(enemy, damage, color);
}

function divineAreaAttack(range, multiplier, color) {

    const targets = divineTargets(range);

    if (targets.length === 0) {

        addLog("No hay enemigos al alcance.");

        return false;
    }

    for (const enemy of targets) {

        divineStrike(enemy, multiplier, color);
    }

    return true;
}

function divineHeal(amount) {

    if (player.health >= player.maxHealth) {

        addLog("Tu salud ya está al máximo.");

        return false;
    }

    const previous = player.health;

    player.health = Math.min(
        player.maxHealth,
        player.health + amount
    );

    const recovered = player.health - previous;

    addFloatingText(
        player.x,
        player.y,
        "+" + recovered + " HP",
        "#79c995"
    );

    addEffect("aura", player, player, 500);

    addLog(
        player.name + " recupera " + recovered + " HP.",
        "heal"
    );

    return true;
}

// ==========================================
// HABILIDADES DE ODIN
// ==========================================

function odinPower(key) {

    switch (key) {

        case "q":

            return divineAreaAttack(
                3, 1.5, GODS.odin.color
            );

        case "e": {

            const target = divineTargets(5)[0];

            if (!target) {

                addLog("Gungnir no tiene un objetivo visible.");

                return false;
            }

            divineStrike(
                target, 2.4, GODS.odin.color
            );

            return true;
        }

        case "r": {

            const canHeal =
                player.health < player.maxHealth;

            const canReduce =
                remainingCooldown("q") > 0 ||
                remainingCooldown("e") > 0;

            if (!canHeal && !canReduce) {

                addLog("No necesitas utilizar esta habilidad.");

                return false;
            }

            if (canHeal) {

                divineHeal(25);
            }

            for (const power of ["q", "e"]) {

                abilities[power].readyAt = Math.max(
                    turns,
                    abilities[power].readyAt - 3
                );
            }

            addLog(
                "La sabiduría de Odín reduce las recargas.",
                "ability"
            );

            return true;
        }
    }

    return false;
}

// ==========================================
// HABILIDADES DE LOKI
// ==========================================

function lokiPower(key) {

    switch (key) {

        case "q": {

            const targets = divineTargets(2);

            if (!targets.length) {

                addLog("No hay enemigos al alcance.");

                return false;
            }

            for (const enemy of targets) {

                divineStrike(
                    enemy, 1.2, GODS.loki.color
                );

                if (enemy.health > 0) {

                    enemy.poisonTurns = 3;

                    addLog(
                        "El Draugr ha sido envenenado.",
                        "ability"
                    );
                }
            }

            return true;
        }

        case "e": {

            const positions = [];

            for (let y = 0; y < ROWS; y++) {

                for (let x = 0; x < COLS; x++) {

                    if (!isWalkable(x, y)) continue;
                    if (!isVisible(x, y)) continue;
                    if (enemyAt(x, y)) continue;

                    const d = distance(player, { x, y });

                    if (d < 1 || d > 3) continue;

                    if (x === stairs.x && y === stairs.y) {
                        continue;
                    }

                    if (!hasLineOfSight(player, { x, y })) {
                        continue;
                    }

                    positions.push({ x, y });
                }
            }

            if (!positions.length) {

                addLog("No hay un destino seguro.");

                return false;
            }

            function safety(position) {

                const living = enemies.filter(
                    enemy => enemy.health > 0 &&
                    isVisible(enemy.x, enemy.y)
                );

                if (!living.length) {

                    return distance(player, position);
                }

                return Math.min(
                    ...living.map(enemy =>
                        distance(position, enemy)
                    )
                );
            }

            positions.sort((a, b) =>
                safety(b) - safety(a)
            );

            const target = positions[0];

            addEffect("aura", player, player, 400);

            player.x = target.x;
            player.y = target.y;

            updateVisibility();

            openChestAtPlayer();
            collectGroundItems();

            addLog(
                "Loki desaparece entre las sombras.",
                "ability"
            );

            return true;
        }

        case "r":

            divineEffects.evasion = 4;

            addLog(
                "Loki crea una ilusión. Evasión aumentada.",
                "ability"
            );

            return true;
    }

    return false;
}

// ==========================================
// HABILIDADES DE FREYJA
// ==========================================

function freyjaPower(key) {

    switch (key) {

        case "q":

            return divineAreaAttack(
                3, 1.7, GODS.freyja.color
            );

        case "e":

            return divineHeal(40);

        case "r":

            divineEffects.protection = 4;

            addEffect(
                "aura", player, player, 500
            );

            addLog(
                "Freyja invoca una protección divina.",
                "ability"
            );

            return true;
    }

    return false;
}

// ==========================================
// HABILIDADES DE FREYR
// ==========================================

function freyrPower(key) {

    switch (key) {

        case "q": {

            const target = divineTargets(2)[0];

            if (!target) {

                addLog("No hay enemigos al alcance.");

                return false;
            }

            divineStrike(
                target, 1.3, GODS.freyr.color
            );

            if (target.health > 0) {

                divineStrike(
                    target, 1.3, GODS.freyr.color
                );
            }

            return true;
        }

        case "e":

            return divineAreaAttack(
                4, 1.5, GODS.freyr.color
            );

        case "r":

            if (player.health >= player.maxHealth) {

                addLog("Tu salud ya está al máximo.");

                return false;
            }

            divineEffects.regeneration = 5;

            addLog(
                "Freyr invoca el poder de la vida.",
                "ability"
            );

            return true;
    }

    return false;
}

// ==========================================
// INTEGRACION DE HABILIDADES
// ==========================================

const thorUseAbility = useAbility;

useAbility = function (key) {

    if (
        gameScreen !== "playing" ||
        gameOver ||
        inventoryOpen ||
        !abilities[key]
    ) {
        return;
    }

    if (activeGod === "thor") {

        thorUseAbility(key);

        return;
    }

    if (remainingCooldown(key) > 0) {

        addLog(
            "Habilidad disponible en " +
            remainingCooldown(key) +
            " turnos."
        );

        return;
    }

    const powerFunctions = {
        odin: odinPower,
        loki: lokiPower,
        freyja: freyjaPower,
        freyr: freyrPower
    };

    const success = powerFunctions[activeGod](key);

    if (!success) {
        return;
    }

    abilities[key].readyAt =
        turns + 1 + abilities[key].cooldown;

    endTurn();
};

// ==========================================
// ATAQUES NORMALES
// ==========================================

playerAttack = function (enemy) {

    if (gameOver || enemy.health <= 0) {
        return;
    }

    let damage = calculateDamage(
        effectiveAttack(),
        enemy.defense
    );

    const critical =
        Math.random() < player.criticalChance;

    if (critical) {

        damage *= 2;
    }

    addLog(

        (critical ? "¡CRÍTICO! " : "") +
        player.name + " ataca con " +
        player.weapon + ": " +
        damage + " de daño.",

        critical ? "critical" : "attack"
    );

    damageEnemy(
        enemy,
        damage,
        critical ? "#ffb347" : "#ffffff"
    );

    endTurn();
};

// ==========================================
// DEFENSA Y EVASION
// ==========================================

enemyAttack = function (enemy) {

    if (gameOver || enemy.health <= 0) {
        return;
    }

    if (
        divineEffects.evasion > 0 &&
        Math.random() < 0.65
    ) {

        addLog(
            player.name + " evade el ataque.",
            "ability"
        );

        addFloatingText(
            player.x,
            player.y,
            "EVASIÓN",
            "#79c995"
        );

        return;
    }

    let damage = calculateDamage(
        enemy.attack,
        effectiveDefense()
    );

    if (divineEffects.protection > 0) {

        damage = Math.max(
            1, Math.floor(damage * 0.5)
        );
    }

    player.health = Math.max(
        0,
        player.health - damage
    );

    addLog(
        "Draugr golpea a " +
        player.name +
        ": -" + damage + " HP.",
        "damage"
    );

    addFloatingText(
        player.x,
        player.y,
        "-" + damage,
        "#ff6565"
    );

    if (player.health <= 0) {

        playerDeath();
    }
};

// ==========================================
// VENENO
// ==========================================

const baseMoveEnemies = moveEnemies;

moveEnemies = function () {

    for (const enemy of enemies) {

        if (
            enemy.health > 0 &&
            enemy.poisonTurns > 0
        ) {

            enemy.poisonTurns--;

            damageEnemy(
                enemy,
                5,
                "#79c995"
            );

            if (isVisible(enemy.x, enemy.y)) {

                addLog(
                    "El veneno causa 5 de daño.",
                    "ability"
                );
            }
        }
    }

    baseMoveEnemies();
};

// ==========================================
// EFECTOS TEMPORALES
// ==========================================

const baseUpdateBuffs = updateBuffs;

updateBuffs = function () {

    baseUpdateBuffs();

    if (gameOver) return;

    if (divineEffects.evasion > 0) {

        divineEffects.evasion--;
    }

    if (divineEffects.protection > 0) {

        divineEffects.protection--;
    }

    if (divineEffects.regeneration > 0) {

        divineEffects.regeneration--;

        if (player.health < player.maxHealth) {

            divineHeal(6);
        }
    }
};

// ==========================================
// RENDERIZADO DEL PERSONAJE
// ==========================================

const baseDrawPlayer = drawPlayer;

drawPlayer = function () {

    if (activeGod === "thor") {

        baseDrawPlayer();

        return;
    }

    const px = player.x * TILE_SIZE;
    const py = player.y * TILE_SIZE;

    if (
        divineEffects.evasion > 0 ||
        divineEffects.protection > 0 ||
        divineEffects.regeneration > 0
    ) {

        ctx.save();

        ctx.strokeStyle = GODS[activeGod].color;
        ctx.lineWidth = 2;
        ctx.shadowColor = GODS[activeGod].color;
        ctx.shadowBlur = 8;

        ctx.beginPath();

        ctx.arc(
            px + 16,
            py + 16,
            15,
            0,
            Math.PI * 2
        );

        ctx.stroke();
        ctx.restore();
    }

    drawGodSprite(
        ctx,
        activeGod,
        px,
        py
    );

    drawHealthBar(player, "#79c995");
};

// ==========================================
// ACTUALIZAR INTERFAZ
// ==========================================

const baseUpdateAbilityHUD = updateAbilityHUD;

updateAbilityHUD = function () {

    baseUpdateAbilityHUD();

    const status = $("buff-status");

    const messages = [];

    if (player.strengthTurns > 0) {

        messages.push(
            "Megingjörð: " +
            player.strengthTurns + " turnos"
        );
    }

    if (divineEffects.evasion > 0) {

        messages.push(
            "Ilusión: " +
            divineEffects.evasion + " turnos"
        );
    }

    if (divineEffects.protection > 0) {

        messages.push(
            "Protección: " +
            divineEffects.protection + " turnos"
        );
    }

    if (divineEffects.regeneration > 0) {

        messages.push(
            "Regeneración: " +
            divineEffects.regeneration + " turnos"
        );
    }

    status.hidden = messages.length === 0;
    status.textContent = messages.join(" | ");
};

// ==========================================
// MENSAJES GENERICOS
// ==========================================

const baseAddLog = addLog;

addLog = function (message, type = "") {

    if (activeGod !== "thor") {

        message = message
            .replaceAll("Thor", GODS[activeGod].name)
            .replaceAll("Mjölnir", GODS[activeGod].weapon);
    }

    baseAddLog(message, type);
};

// ==========================================
// CONTROLES DEL MENU
// ==========================================

$("start-adventure").addEventListener(
    "click",
    showCharacterSelection
);

$("back-menu").addEventListener(
    "click",
    showMainMenu
);

$("confirm-character").addEventListener(
    "click",
    startAdventure
);

$("show-controls").addEventListener("click", () => {

    const info = $("menu-information");

    info.hidden = false;

    info.textContent =
        "WASD / Flechas: mover y atacar\n" +
        "Q, E, R: habilidades divinas\n" +
        "Espacio: esperar un turno\n" +
        "I: inventario\n" +
        "H: hidromiel curativa\n" +
        "F: recoger objetos\n" +
        "Escape: cerrar inventario";
});

$("show-credits").addEventListener("click", () => {

    const info = $("menu-information");

    info.hidden = false;

    info.textContent =
        "HLIDSKJALF: PIXEL REALMS\n\n" +
        "Proyecto independiente de fantasía nórdica.\n" +
        "Desarrollado con HTML5, CSS y JavaScript.\n" +
        "Inspirado en los roguelikes clásicos " +
        "y la mitología nórdica.";
});

// ==========================================
// REEMPLAZAR BOTONES DE REINICIO
// ==========================================

function replaceButton(id, callback) {

    const original = $(id);

    const replacement = original.cloneNode(true);

    original.replaceWith(replacement);

    replacement.addEventListener(
        "click",
        callback
    );
}

replaceButton("new-game", () => {

    if (confirm("¿Abandonar esta partida?")) {

        showCharacterSelection();
    }
});

replaceButton("restart-game", () => {

    selectedGod = activeGod;

    startAdventure();
});

$("return-menu").addEventListener("click", () => {

    if (
        gameOver ||
        confirm("¿Abandonar esta partida y volver al menú?")
    ) {

        closeInventory();

        showMainMenu();
    }
});

$("death-menu").addEventListener(
    "click",
    showMainMenu
);

// ==========================================
// BLOQUEAR CONTROLES FUERA DEL JUEGO
// ==========================================

window.addEventListener("keydown", event => {

    if (gameScreen === "playing") {
        return;
    }

    const keys = [
        "w", "a", "s", "d",
        "arrowup", "arrowdown",
        "arrowleft", "arrowright",
        "q", "e", "r",
        "i", "h", "f", " "
    ];

    if (keys.includes(event.key.toLowerCase())) {

        if (
            event.key === " " &&
            event.target.tagName === "BUTTON"
        ) {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
    }

}, true);

// ==========================================
// INICIAR EN EL MENU PRINCIPAL
// ==========================================

showMainMenu();

console.log("Hlidskjalf: selección rápida integrada.");
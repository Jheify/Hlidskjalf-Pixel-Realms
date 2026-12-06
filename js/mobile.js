
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.9.3 - SMOOTH CAMERA
// ==========================================

(function () {

    "use strict";

    const CONFIG = {
        version: "1.9.3",
        movementDelay: 180,
        portraitColumns: 9,
        portraitRows: 9,
        landscapeColumns: 11,
        landscapeRows: 7,
        cameraScale: 2,
        cameraSmoothness: 14,
        frameInterval: 16,
        hudInterval: 100
    };

    const GOD_INDEX = {
        odin: 0,
        thor: 1,
        loki: 2,
        freyja: 3,
        freyr: 4
    };

    const STEPS = [
        { x: 0, y: -1 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 1, y: 0 }
    ];

    const get = id => document.getElementById(id);

    const sourceCanvas = get("game");
    const container = get("game-container");
    const stage = get("ui-stage");
    const screen = document.querySelector(".game-screen");

    if (!sourceCanvas || !container || !stage || !screen) {

        console.error(
            "v1.9.3: faltan elementos de la interfaz."
        );

        return;
    }

    let mobileMode = false;

    let route = [];
    let destination = null;
    let movementTimer = null;
    let routeGeneration = 0;

    let cameraX = 0;
    let cameraY = 0;

    let cameraTargetX = 0;
    let cameraTargetY = 0;

    let cameraColumns = 9;
    let cameraRows = 9;

    let cameraLastTime = 0;
    let cameraPreviousMap = null;
    let cameraPreviousSize = "";

    let lastPortrait = null;
    let minimapHome = null;
    let minimapNext = null;

    let lastFrame = 0;
    let lastHUDFrame = 0;

    const atlas = new Image();

    atlas.onload = function () {
        lastPortrait = null;
    };

    atlas.src = "assets/sprites.png";


    // ======================================
    // ESTADO DEL JUEGO
    // ======================================

    function inventoryIsOpen() {

        if (
            typeof inventoryOpen !== "undefined" &&
            inventoryOpen
        ) {
            return true;
        }

        const panel = get("inventory-panel");

        return Boolean(
            panel &&
            !panel.hidden &&
            getComputedStyle(panel).display !== "none"
        );
    }

    function gameIsActive() {

        const victoryPanel = get("victory-panel");

        const victoryVisible = Boolean(
            victoryPanel &&
            !victoryPanel.hidden &&
            getComputedStyle(victoryPanel).display !== "none"
        );

        return (
            typeof gameScreen !== "undefined" &&
            gameScreen === "playing" &&
            !gameOver &&
            !victoryVisible &&
            !document.hidden
        );
    }

    function canMove() {

        const stats = get("mobile-stats-panel");

        return (
            gameIsActive() &&
            !inventoryIsOpen() &&
            (!stats || stats.hidden)
        );
    }

    function knownTile(x, y) {

        return (
            x >= 0 &&
            y >= 0 &&
            x < COLS &&
            y < ROWS &&
            Boolean(explored[y]?.[x])
        );
    }

    function livingEnemyAt(x, y) {

        return enemies.find(enemy =>
            enemy.health > 0 &&
            enemy.x === x &&
            enemy.y === y
        );
    }

    function visibleEnemies() {

        return enemies.filter(enemy =>
            enemy.health > 0 &&
            isVisible(enemy.x, enemy.y)
        );
    }

    function clamp(value, min, max) {

        return Math.max(
            min,
            Math.min(max, value)
        );
    }


    // ======================================
    // CREAR CAMARA
    // ======================================

    const cameraCanvas = document.createElement("canvas");

    cameraCanvas.id = "mobile-camera";

    cameraCanvas.setAttribute(
        "aria-label",
        "Mazmorra interactiva"
    );

    const cameraContext = cameraCanvas.getContext("2d");

    screen.insertBefore(
        cameraCanvas,
        sourceCanvas.nextSibling
    );


    // ======================================
    // CAMARA ADAPTATIVA
    // ======================================

    function configureCamera() {

        const landscape =
            window.innerWidth > window.innerHeight;

        const fullscreen = Boolean(
            document.fullscreenElement ||
            document.webkitFullscreenElement
        );

        const viewportWidth =
            document.documentElement.clientWidth ||
            window.innerWidth;

        const viewportHeight = window.innerHeight;

        const availableWidth = Math.max(
            1,
            Math.min(
                viewportWidth,
                stage.clientWidth || viewportWidth
            )
        );

        const availableHeight = Math.max(
            1,
            viewportHeight -
            (landscape ? (fullscreen ? 0 : 38) : 150)
        );

        const tilePixels = landscape ? 40 : 42;

        cameraColumns = Math.min(
            COLS,
            Math.max(
                5,
                Math.floor(availableWidth / tilePixels)
            )
        );

        cameraRows = Math.min(
            ROWS,
            Math.max(
                5,
                Math.floor(availableHeight / tilePixels)
            )
        );

        const ratio =
            availableWidth / availableHeight;

        if (cameraColumns / cameraRows > ratio) {

            cameraColumns = Math.max(
                1,
                Math.min(
                    cameraColumns,
                    Math.round(cameraRows * ratio)
                )
            );

        } else {

            cameraRows = Math.max(
                1,
                Math.min(
                    cameraRows,
                    Math.round(cameraColumns / ratio)
                )
            );
        }

        if (mobileMode) {

            const displayTile = Math.min(
                availableWidth / cameraColumns,
                availableHeight / cameraRows
            );

            cameraCanvas.style.width =
                displayTile * cameraColumns + "px";

            cameraCanvas.style.height =
                displayTile * cameraRows + "px";

            cameraCanvas.style.margin = "0 auto";

            cameraCanvas.style.maxHeight = "none";
        }

        const width =
            cameraColumns *
            TILE_SIZE *
            CONFIG.cameraScale;

        const height =
            cameraRows *
            TILE_SIZE *
            CONFIG.cameraScale;

        if (
            cameraCanvas.width !== width ||
            cameraCanvas.height !== height
        ) {

            cameraCanvas.width = width;
            cameraCanvas.height = height;

            resetCamera();
        }

        cameraContext.imageSmoothingEnabled = false;
    }


    // ======================================
    // REINICIAR CAMARA
    // ======================================

    function resetCamera() {

        cameraPreviousMap = null;
        cameraPreviousSize = "";
        cameraLastTime = 0;
    }


    // ======================================
    // SEGUIMIENTO SUAVE
    // ======================================

    function updateCameraPosition() {

        const now = performance.now();

        const deltaTime = cameraLastTime
            ? Math.min(
                (now - cameraLastTime) / 1000,
                0.05
            )
            : 0;

        cameraLastTime = now;

        const maxX = Math.max(
            0,
            COLS - cameraColumns
        );

        const maxY = Math.max(
            0,
            ROWS - cameraRows
        );

        cameraTargetX = clamp(
            player.x + 0.5 - cameraColumns / 2,
            0,
            maxX
        );

        cameraTargetY = clamp(
            player.y + 0.5 - cameraRows / 2,
            0,
            maxY
        );

        const cameraSize =
            cameraColumns + "x" + cameraRows;

        if (
            cameraPreviousMap !== dungeon ||
            cameraPreviousSize !== cameraSize
        ) {

            cameraX = cameraTargetX;
            cameraY = cameraTargetY;

            cameraPreviousMap = dungeon;
            cameraPreviousSize = cameraSize;

            return;
        }

        const smooth = 1 - Math.exp(
            -CONFIG.cameraSmoothness * deltaTime
        );

        cameraX +=
            (cameraTargetX - cameraX) * smooth;

        cameraY +=
            (cameraTargetY - cameraY) * smooth;

        if (
            Math.abs(cameraTargetX - cameraX) < 0.005
        ) {

            cameraX = cameraTargetX;
        }

        if (
            Math.abs(cameraTargetY - cameraY) < 0.005
        ) {

            cameraY = cameraTargetY;
        }

        cameraX = clamp(cameraX, 0, maxX);
        cameraY = clamp(cameraY, 0, maxY);
    }


    // ======================================
    // DIBUJAR CAMARA
    // ======================================

    function drawCamera() {

        if (
            !mobileMode ||
            typeof gameScreen === "undefined" ||
            gameScreen !== "playing"
        ) {
            return;
        }

        if (
            !sourceCanvas.width ||
            !sourceCanvas.height
        ) {
            return;
        }

        updateCameraPosition();

        const sourceTileWidth =
            sourceCanvas.width / COLS;

        const sourceTileHeight =
            sourceCanvas.height / ROWS;

        cameraContext.clearRect(
            0,
            0,
            cameraCanvas.width,
            cameraCanvas.height
        );

        cameraContext.imageSmoothingEnabled = false;

        cameraContext.drawImage(
            sourceCanvas,

            cameraX * sourceTileWidth,
            cameraY * sourceTileHeight,

            cameraColumns * sourceTileWidth,
            cameraRows * sourceTileHeight,

            0,
            0,

            cameraCanvas.width,
            cameraCanvas.height
        );

        drawRoute(
            cameraContext,
            cameraCanvas.width / cameraColumns,
            cameraCanvas.height / cameraRows,
            cameraX,
            cameraY
        );
    }


    // ======================================
    // BFS - BUSQUEDA DE RUTA
    // ======================================

    function findPlayerRoute(targetX, targetY) {

        if (!knownTile(targetX, targetY)) {
            return null;
        }

        if (!isWalkable(targetX, targetY)) {
            return null;
        }

        const targetEnemy = livingEnemyAt(
            targetX,
            targetY
        );

        if (
            targetEnemy &&
            !isVisible(targetX, targetY)
        ) {
            return null;
        }

        const start = {
            x: player.x,
            y: player.y,
            path: []
        };

        const queue = [start];

        const visited = new Set([
            `${start.x},${start.y}`
        ]);

        let index = 0;

        while (index < queue.length) {

            const current = queue[index++];

            if (
                current.x === targetX &&
                current.y === targetY
            ) {
                return current.path;
            }

            for (const step of STEPS) {

                const x = current.x + step.x;
                const y = current.y + step.y;

                const key = `${x},${y}`;

                if (visited.has(key)) continue;
                if (!knownTile(x, y)) continue;
                if (!isWalkable(x, y)) continue;

                const enemy = livingEnemyAt(x, y);

                const isTarget = (
                    x === targetX &&
                    y === targetY
                );

                if (enemy && !isTarget) {
                    continue;
                }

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
                    path: [
                        ...current.path,
                        { x: x, y: y }
                    ]
                });
            }
        }

        return null;
    }


    // ======================================
    // DIBUJAR RUTA
    // ======================================

    function drawRoute(
        context,
        tileWidth,
        tileHeight,
        offsetX,
        offsetY
    ) {

        if (!route.length) return;

        context.save();

        context.fillStyle = "#8de5ac";
        context.strokeStyle = "#8de5ac";

        context.lineWidth = Math.max(
            1,
            tileWidth * 0.04
        );

        for (const tile of route) {

            const x =
                (tile.x - offsetX) * tileWidth;

            const y =
                (tile.y - offsetY) * tileHeight;

            context.globalAlpha = 0.65;

            context.beginPath();

            context.arc(
                x + tileWidth / 2,
                y + tileHeight / 2,
                tileWidth * 0.065,
                0,
                Math.PI * 2
            );

            context.fill();
        }

        if (destination) {

            context.globalAlpha = 0.9;

            context.strokeRect(
                (destination.x - offsetX) *
                tileWidth + 3,

                (destination.y - offsetY) *
                tileHeight + 3,

                tileWidth - 6,
                tileHeight - 6
            );
        }

        context.restore();
    }


    // ======================================
    // CANCELAR RUTA
    // ======================================

    function cancelRoute() {

        routeGeneration++;

        if (movementTimer !== null) {

            clearTimeout(movementTimer);

            movementTimer = null;
        }

        route = [];
        destination = null;
    }


    // ======================================
    // MOVIMIENTO AUTOMATICO
    // ======================================

    function executeRoute(generation) {

        movementTimer = null;

        if (generation !== routeGeneration) {
            return;
        }

        if (!canMove() || !route.length) {

            cancelRoute();
            return;
        }

        const next = route[0];

        const dx = next.x - player.x;
        const dy = next.y - player.y;

        if (
            Math.abs(dx) + Math.abs(dy) !== 1 ||
            !knownTile(next.x, next.y) ||
            !isWalkable(next.x, next.y)
        ) {

            cancelRoute();
            return;
        }

        const previousHealth = player.health;
        const previousFloor = floor;

        const previousX = player.x;
        const previousY = player.y;

        const previousEnemies = new Set(
            visibleEnemies()
        );

        const targetEnemy = livingEnemyAt(
            next.x,
            next.y
        );

        const finalStep = route.length === 1;

        if (targetEnemy && !finalStep) {

            cancelRoute();
            return;
        }

        if (
            targetEnemy &&
            !isVisible(next.x, next.y)
        ) {

            cancelRoute();
            return;
        }

        route.shift();

        movePlayer(dx, dy);

        if (generation !== routeGeneration) {
            return;
        }

        const newEnemy = visibleEnemies().some(
            enemy => !previousEnemies.has(enemy)
        );

        const didNotMove = (
            player.x === previousX &&
            player.y === previousY
        );

        if (
            !canMove() ||
            floor !== previousFloor ||
            player.health < previousHealth ||
            newEnemy ||
            targetEnemy ||
            didNotMove ||
            !route.length
        ) {

            cancelRoute();
            return;
        }

        movementTimer = setTimeout(
            () => executeRoute(generation),
            CONFIG.movementDelay
        );
    }


    // ======================================
    // SELECCIONAR DESTINO
    // ======================================

    function selectDestination(x, y) {

        cancelRoute();

        if (!canMove()) return;

        if (!knownTile(x, y)) {

            addLog(
                "Esa zona todavía no ha sido descubierta."
            );

            return;
        }

        if (!isWalkable(x, y)) {

            addLog(
                "No puedes caminar sobre una pared."
            );

            return;
        }

        const newRoute = findPlayerRoute(x, y);

        if (!newRoute) {

            addLog(
                "No existe una ruta accesible."
            );

            return;
        }

        if (!newRoute.length) return;

        if (
            visibleEnemies().length > 0 &&
            newRoute.length > 1
        ) {

            addLog(
                "Hay enemigos cerca. Avanza con cuidado."
            );

            return;
        }

        route = newRoute;

        destination = { x: x, y: y };

        const generation = routeGeneration;

        movementTimer = setTimeout(
            () => executeRoute(generation),
            100
        );
    }


    // ======================================
    // COORDENADAS TACTILES
    // ======================================

    function getCanvasTile(event, element, mobile) {

        const bounds =
            element.getBoundingClientRect();

        if (!bounds.width || !bounds.height) {
            return null;
        }

        const columns = mobile
            ? cameraColumns
            : COLS;

        const rows = mobile
            ? cameraRows
            : ROWS;

        const scale = Math.min(
            bounds.width / element.width,
            bounds.height / element.height
        );

        const imageWidth =
            element.width * scale;

        const imageHeight =
            element.height * scale;

        const left =
            bounds.left +
            (bounds.width - imageWidth) / 2;

        const top =
            bounds.top +
            (bounds.height - imageHeight) / 2;

        const localX = event.clientX - left;
        const localY = event.clientY - top;

        if (
            localX < 0 ||
            localY < 0 ||
            localX >= imageWidth ||
            localY >= imageHeight
        ) {
            return null;
        }

        const worldX =
            localX / imageWidth * columns +
            (mobile ? cameraX : 0);

        const worldY =
            localY / imageHeight * rows +
            (mobile ? cameraY : 0);

        return {

            x: clamp(
                Math.floor(worldX),
                0,
                COLS - 1
            ),

            y: clamp(
                Math.floor(worldY),
                0,
                ROWS - 1
            )
        };
    }


    // ======================================
    // EVENTOS DEL MAPA
    // ======================================

    function bindMapInput(element, mobile) {

        let pointerStart = null;

        element.addEventListener(
            "pointerdown",
            event => {

                if (event.button !== 0) return;

                pointerStart = {
                    x: event.clientX,
                    y: event.clientY,
                    id: event.pointerId
                };
            }
        );

        element.addEventListener(
            "pointercancel",
            () => {
                pointerStart = null;
            }
        );

        element.addEventListener(
            "pointerup",
            event => {

                if (!pointerStart) return;

                const start = pointerStart;

                pointerStart = null;

                if (start.id !== event.pointerId) {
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

                if (!canMove()) return;

                if (mobile !== mobileMode) return;

                const tile = getCanvasTile(
                    event,
                    element,
                    mobile
                );

                if (!tile) return;

                selectDestination(tile.x, tile.y);
            }
        );
    }

    bindMapInput(sourceCanvas, false);
    bindMapInput(cameraCanvas, true);


    // ======================================
    // CREAR HUD MOVIL
    // ======================================

    const header = document.createElement("section");

    header.id = "mobile-header";

    header.innerHTML = `

        <canvas
            id="mobile-portrait"
            width="64"
            height="64">
        </canvas>

        <div>

            <div
                id="mobile-player-name"
                class="mobile-player-name">
            </div>

            <div class="mobile-health-track">

                <div id="mobile-health-fill"></div>

                <span id="mobile-health-text"></span>

            </div>

            <div class="mobile-exp-track">

                <div id="mobile-exp-fill"></div>

            </div>

            <div class="mobile-meta">

                <span id="mobile-floor"></span>

                <span id="mobile-gold"></span>

            </div>

        </div>

        <button
            type="button"
            id="mobile-stats-button"
            class="mobile-button">

            ☰
            <small>Datos</small>

        </button>
    `;

    stage.prepend(header);

    const portrait = get("mobile-portrait");

    const portraitContext =
        portrait.getContext("2d");

    portraitContext.imageSmoothingEnabled = false;


    // ======================================
    // PANEL DE ESTADISTICAS
    // ======================================

    const statsPanel =
        document.createElement("section");

    statsPanel.id = "mobile-stats-panel";

    statsPanel.hidden = true;

    statsPanel.innerHTML = `

        <h3>ESTADÍSTICAS</h3>

        <div id="mobile-stats-content"></div>

        <button
            type="button"
            id="mobile-close-stats"
            class="mobile-button">

            Cerrar

        </button>
    `;

    container.appendChild(statsPanel);

    get("mobile-stats-button").addEventListener(
        "click",
        () => {

            cancelRoute();

            updateStatsPanel();

            statsPanel.hidden = false;
        }
    );

    get("mobile-close-stats").addEventListener(
        "click",
        () => {

            statsPanel.hidden = true;
        }
    );

    function readText(id, fallback = "0") {

        const element = get(id);

        return element
            ? element.textContent.trim()
            : fallback;
    }

    function updateStatsPanel() {

        const content =
            get("mobile-stats-content");

        const data = [

            ["Divinidad", player.name],
            ["Arma", player.weapon],
            ["Nivel", player.level],
            ["Salud", readText("health-text")],
            ["Experiencia", readText("experience-text")],
            ["Ataque", readText("attack")],
            ["Defensa", readText("defense")],
            ["Oro", readText("gold")],
            ["Bajas", readText("kills")],
            ["Turnos", readText("turns")],
            ["Exploración", readText("exploration-text")]
        ];

        content.replaceChildren();

        data.forEach(([label, value]) => {

            const row =
                document.createElement("div");

            row.className = "mobile-stat-row";

            const name =
                document.createElement("span");

            name.textContent = label;

            const amount =
                document.createElement("strong");

            amount.textContent = value;

            row.append(name, amount);

            content.appendChild(row);
        });
    }


    // ======================================
    // RETRATO DEL DIOS
    // ======================================

    function updatePortrait() {

        if (lastPortrait === activeGod) return;

        if (!atlas.complete || !atlas.naturalWidth) {
            return;
        }

        const column = GOD_INDEX[activeGod];

        if (column === undefined) return;

        portraitContext.clearRect(
            0,
            0,
            64,
            64
        );

        portraitContext.drawImage(
            atlas,
            column * 64,
            0,
            64,
            64,
            0,
            0,
            64,
            64
        );

        lastPortrait = activeGod;
    }


    // ======================================
    // ACTUALIZAR HUD
    // ======================================

    function updateMobileHUD() {

        if (!mobileMode || !gameIsActive()) return;

        get("mobile-player-name").textContent =
            player.name + " · NV. " + player.level;

        const health = clamp(
            player.health / player.maxHealth * 100,
            0,
            100
        );

        const experience = clamp(
            player.experience /
            Math.max(1, player.nextLevel) * 100,
            0,
            100
        );

        get("mobile-health-fill").style.width =
            health + "%";

        get("mobile-exp-fill").style.width =
            experience + "%";

        get("mobile-health-text").textContent =
            player.health + " / " +
            player.maxHealth + " HP";

        get("mobile-floor").textContent =
            "Piso " + floor + "/5";

        get("mobile-gold").textContent =
            "Oro: " + readText("gold");

        updatePortrait();

        updateAbilityButtons();
    }


    // ======================================
    // SIMULAR TECLADO
    // ======================================

    function sendKey(key) {

        if (!gameIsActive()) return;

        cancelRoute();

        document.dispatchEvent(
            new KeyboardEvent("keydown", {
                key: key,
                bubbles: true,
                cancelable: true,
                repeat: false
            })
        );
    }

    function manualMove(dx, dy) {

        cancelRoute();

        if (!canMove()) return;

        movePlayer(dx, dy);
    }

    function activateOriginalButton(id) {

        cancelRoute();

        if (!gameIsActive()) return;

        const button = get(id);

        if (button && !button.disabled) {

            button.click();
        }
    }


    // ======================================
    // CREAR BOTONES TACTILES
    // ======================================

    function makeButton(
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

        if (className.includes("mobile-action")) {

            const text =
                document.createElement("small");

            text.textContent = label;

            button.appendChild(text);
        }

        button.addEventListener(
            "click",
            event => {

                event.preventDefault();

                action();
            }
        );

        button.addEventListener(
            "contextmenu",
            event => event.preventDefault()
        );

        return button;
    }


    // ======================================
    // CRUCETA DIRECCIONAL
    // ======================================

    const controls =
        document.createElement("section");

    controls.id = "mobile-controls";

    const dpad =
        document.createElement("div");

    dpad.className = "mobile-dpad";

    const directions = [

        ["↑", "Arriba", "mobile-up", 0, -1],

        ["←", "Izquierda", "mobile-left", -1, 0],

        ["→", "Derecha", "mobile-right", 1, 0],

        ["↓", "Abajo", "mobile-down", 0, 1]
    ];

    directions.forEach(data => {

        dpad.appendChild(
            makeButton(
                data[0],
                data[1],
                data[2],
                () => manualMove(data[3], data[4])
            )
        );
    });

    dpad.appendChild(
        makeButton(
            "•",
            "Esperar turno",
            "mobile-wait",
            () => {

                if (canMove()) sendKey(" ");
            }
        )
    );

    controls.appendChild(dpad);


    // ======================================
    // HABILIDADES Y ACCIONES
    // ======================================

    const actions =
        document.createElement("div");

    actions.className = "mobile-actions";

    const abilityButtons = {};

    ["q", "e", "r"].forEach(key => {

        const button = makeButton(
            key.toUpperCase(),
            "Habilidad",
            "mobile-action",
            () => {

                if (canMove()) {

                    activateOriginalButton(
                        "ability-" + key
                    );
                }
            }
        );

        abilityButtons[key] = button;

        actions.appendChild(button);
    });

    actions.appendChild(
        makeButton(
            "▣",
            "Mochila",
            "mobile-action",
            () => activateOriginalButton(
                "open-inventory"
            )
        )
    );

    actions.appendChild(
        makeButton(
            "✚",
            "Curación",
            "mobile-action",
            () => {

                if (canMove()) {

                    activateOriginalButton(
                        "quick-heal"
                    );
                }
            }
        )
    );

    actions.appendChild(
        makeButton(
            "↓",
            "Recoger",
            "mobile-action",
            () => {

                if (canMove()) sendKey("f");
            }
        )
    );

    controls.appendChild(actions);

    screen.after(controls);


    // ======================================
    // ACTUALIZAR HABILIDADES
    // ======================================

    function updateAbilityButtons() {

        ["q", "e", "r"].forEach(key => {

            const button = abilityButtons[key];

            const original = get("ability-" + key);

            const icon =
                button.querySelector("span");

            const label =
                button.querySelector("small");

            icon.textContent = readText(
                "icon-" + key,
                key.toUpperCase()
            );

            const name = readText(
                "name-" + key,
                "Habilidad"
            );

            const cooldown = readText(
                "cooldown-" + key,
                ""
            );

            button.disabled = Boolean(
                original && original.disabled
            );

            label.textContent =
                button.disabled && cooldown
                    ? cooldown
                    : name;
        });
    }


    // ======================================
    // REGISTRO DE COMBATE
    // ======================================

    const combatMessage =
        document.createElement("div");

    combatMessage.id = "mobile-combat-message";

    controls.after(combatMessage);

    function updateCombatMessage() {

        const log = get("combat-log");

        if (!log) return;

        const entry = log.lastElementChild;

        if (entry) {

            combatMessage.textContent =
                entry.textContent;
        }
    }


    // ======================================
    // DETECTAR TIPO DE PANTALLA
    // ======================================

    function updateResponsiveMode() {

        const compact =
            window.innerWidth <= 650;

        const touchScreen = window.matchMedia(
            "(any-pointer: coarse)"
        ).matches;

        const mobileLandscape = (
            touchScreen &&
            window.innerHeight <= 600
        );

        const previousMode = mobileMode;

        mobileMode = compact || mobileLandscape;

        document.body.classList.toggle(
            "mobile-mode",
            mobileMode
        );

        const minimap = get("ui-minimap-panel");

        if (minimap) {

            if (!minimapHome) {

                minimapHome = minimap.parentNode;

                minimapNext = minimap.nextSibling;
            }

            if (mobileMode) {

                screen.appendChild(minimap);

            } else if (minimapHome) {

                if (
                    minimapNext &&
                    minimapNext.parentNode === minimapHome
                ) {

                    minimapHome.insertBefore(
                        minimap,
                        minimapNext
                    );

                } else {

                    minimapHome.appendChild(minimap);
                }
            }
        }

        if (!mobileMode) {

            statsPanel.hidden = true;
        }

        if (previousMode !== mobileMode) {

            resetCamera();
        }

        configureCamera();

        cancelRoute();

        if (gameIsActive()) {

            render();
        }
    }

    window.addEventListener(
        "resize",
        updateResponsiveMode
    );

    document.addEventListener(
        "fullscreenchange",
        () => {

            requestAnimationFrame(
                updateResponsiveMode
            );
        }
    );

    document.addEventListener(
        "webkitfullscreenchange",
        () => {

            requestAnimationFrame(
                updateResponsiveMode
            );
        }
    );


    // ======================================
    // CANCELAR RUTA CON ACCIONES MANUALES
    // ======================================

    document.addEventListener(
        "keydown",
        event => {

            const keys = [

                "w", "a", "s", "d",

                "arrowup", "arrowdown",

                "arrowleft", "arrowright",

                "q", "e", "r",

                "i", "h", "f",

                " ", "escape"
            ];

            if (
                keys.includes(
                    event.key.toLowerCase()
                )
            ) {

                cancelRoute();
            }

            if (
                event.key === "Escape" &&
                !statsPanel.hidden
            ) {

                statsPanel.hidden = true;
            }
        },
        true
    );

    document.addEventListener(
        "click",
        event => {

            const button = event.target.closest(

                "#open-inventory, " +

                "#quick-heal, " +

                "#ability-q, " +

                "#ability-e, " +

                "#ability-r, " +

                "#new-game, " +

                "#return-menu"
            );

            if (button) cancelRoute();
        },
        true
    );

    document.addEventListener(
        "visibilitychange",
        () => {

            if (document.hidden) {

                cancelRoute();

                cameraLastTime = 0;

            } else {

                resetCamera();
            }
        }
    );


    // ======================================
    // INTEGRACION CON EL MOTOR ORIGINAL
    // ======================================

    const originalRender = render;

    render = function (...args) {

        const result = originalRender.apply(
            this,
            args
        );

        if (!gameIsActive()) {

            cancelRoute();

            resetCamera();

            return result;
        }

        if (mobileMode) {

            drawCamera();

            updateMobileHUD();

            updateCombatMessage();

        } else if (route.length) {

            ctx.save();

            ctx.setTransform(
                1, 0, 0, 1, 0, 0
            );

            drawRoute(
                ctx,
                sourceCanvas.width / COLS,
                sourceCanvas.height / ROWS,
                0,
                0
            );

            ctx.restore();
        }

        return result;
    };


    // ======================================
    // BUCLE DE CAMARA
    // ======================================

    function mobileFrame(timestamp) {

        requestAnimationFrame(mobileFrame);

        if (
            timestamp - lastFrame <
            CONFIG.frameInterval
        ) {
            return;
        }

        lastFrame = timestamp;

        if (!gameIsActive()) {

            if (route.length) cancelRoute();

            cameraLastTime = 0;

            return;
        }

        if (inventoryIsOpen()) {

            if (route.length) cancelRoute();

            cameraLastTime = 0;

            return;
        }

        if (mobileMode) {

            drawCamera();

            if (
                timestamp - lastHUDFrame >=
                CONFIG.hudInterval
            ) {

                lastHUDFrame = timestamp;

                updateMobileHUD();

                updateCombatMessage();
            }
        }
    }


    // ======================================
    // ACTUALIZAR VERSION
    // ======================================

    document.querySelectorAll(".version").forEach(
        element => {

            element.textContent =
                "Versión " +
                CONFIG.version +
                " - Pixel Realms";
        }
    );


    // ======================================
    // INICIALIZAR
    // ======================================

    updateResponsiveMode();

    requestAnimationFrame(mobileFrame);

    console.log(
        "Hlidskjalf v1.9.3: Smooth Camera cargada."
    );

})();

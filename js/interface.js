
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.4 - INTERFACE SYSTEM
// ==========================================

(function () {

    "use strict";

    const UI_VERSION = "1.4";

    const MAP_CELL = 8;

    const GOD_TITLES = {

        odin: "Padre de todos",

        thor: "Dios del trueno",

        loki: "Dios del engaño",

        freyja: "Diosa de la magia",

        freyr: "Dios de la prosperidad"

    };

    const PORTRAIT_INDEX = {

        odin: 0,

        thor: 1,

        loki: 2,

        freyja: 3,

        freyr: 4

    };

    const UI_COLORS = {

        unknown: "#080b10",

        wall: "#343a46",

        floor: "#777d87",

        exploredWall: "#222630",

        exploredFloor: "#414650",

        player: "#8de5ac",

        enemy: "#d45b53",

        boss: "#c752e8",

        stairs: "#d7b56c"

    };

    let portraitCanvas = null;

    let portraitContext = null;

    let minimapCanvas = null;

    let minimapContext = null;

    let interfaceReady = false;

    let lastGod = null;

    let interfaceError = false;

    let lastMapSignature = "";

    const portraitImage = new Image();

    let portraitLoaded = false;


    // ======================================
    // CREAR ELEMENTOS
    // ======================================

    function createUIElement(

        tag,

        className,

        id

    ) {

        const element =
            document.createElement(tag);

        if (className) {

            element.className = className;

        }

        if (id) {

            element.id = id;

        }

        return element;

    }


    // ======================================
    // PANEL DEL PERSONAJE
    // ======================================

    function createPortraitPanel() {

        const panel = createUIElement(

            "section",

            "ui-panel",

            "ui-character-panel"

        );

        panel.innerHTML = `

            <h3 class="ui-panel-title">
                DIVINIDAD
            </h3>

            <div class="ui-portrait-frame">

                <canvas
                    id="ui-god-portrait"
                    width="64"
                    height="64">
                </canvas>

            </div>

            <h2 id="ui-god-name">
                Thor
            </h2>

            <p id="ui-god-title">
                Dios del trueno
            </p>

        `;

        return panel;

    }


    // ======================================
    // PANEL DEL MINIMAPA
    // ======================================

    function createMinimapPanel() {

        const panel = createUIElement(

            "section",

            "ui-panel",

            "ui-minimap-panel"

        );

        panel.innerHTML = `

            <h3 class="ui-panel-title">
                MINIMAPA
            </h3>

            <canvas id="ui-minimap"></canvas>

            <div class="ui-map-legend">

                <span>

                    <i class="
                        ui-map-dot
                        ui-dot-player">
                    </i>

                    Jugador

                </span>

                <span>

                    <i class="
                        ui-map-dot
                        ui-dot-enemy">
                    </i>

                    Enemigo

                </span>

                <span>

                    <i class="
                        ui-map-dot
                        ui-dot-stairs">
                    </i>

                    Salida

                </span>

            </div>

        `;

        return panel;

    }


    // ======================================
    // MOVER ELEMENTOS EXISTENTES
    // ======================================

    function moveUIElement(

        element,

        destination

    ) {

        if (element && destination) {

            destination.appendChild(element);

        }

    }


    // ======================================
    // CONSTRUIR INTERFAZ
    // ======================================

    function buildInterface() {

        const container =
            document.getElementById(
                "game-container"
            );

        const gameScreenElement =
            document.querySelector(
                ".game-screen"
            );

        if (

            !container ||

            !gameScreenElement

        ) {

            console.warn(

                "No se encontró el contenedor del juego."

            );

            return;

        }

        if (

            document.getElementById(
                "ui-layout"
            )

        ) {

            return;

        }

        container.classList.add("ui-v14");

        const layout = createUIElement(

            "div",

            "ui-layout",

            "ui-layout"

        );

        const sidebar = createUIElement(

            "aside",

            "ui-sidebar",

            "ui-sidebar"

        );

        const stage = createUIElement(

            "div",

            "ui-stage",

            "ui-stage"

        );

        layout.appendChild(sidebar);

        layout.appendChild(stage);

        gameScreenElement.parentNode.insertBefore(

            layout,

            gameScreenElement

        );

        // Retrato

        sidebar.appendChild(

            createPortraitPanel()

        );

        // Minimapа

        sidebar.appendChild(

            createMinimapPanel()

        );

        // Estadisticas originales

        moveUIElement(

            container.querySelector(".hud"),

            sidebar

        );

        // Elementos del escenario

        const stageSelectors = [

            "#floor-title",

            ".exploration",

            "#boss-hud",

            ".game-screen",

            ".abilities",

            "#buff-status",

            ".quick-actions",

            ".game-message"

        ];

        stageSelectors.forEach(selector => {

            const element =

                container.querySelector(selector);

            moveUIElement(element, stage);

        });

        portraitCanvas =

            document.getElementById(
                "ui-god-portrait"
            );

        portraitContext =

            portraitCanvas.getContext("2d");

        portraitContext.imageSmoothingEnabled =
            false;

        minimapCanvas =

            document.getElementById(
                "ui-minimap"
            );

        minimapCanvas.width =

            COLS * MAP_CELL;

        minimapCanvas.height =

            ROWS * MAP_CELL;

        minimapContext =

            minimapCanvas.getContext("2d");

        minimapContext.imageSmoothingEnabled =
            false;

        interfaceReady = true;

        updateVersionLabels();

        console.log(

            "Hlidskjalf v1.4: interfaz creada."

        );

    }


    // ======================================
    // ACTUALIZAR VERSION
    // ======================================

    function updateVersionLabels() {

        document.querySelectorAll(

            ".version"

        ).forEach(element => {

            element.textContent =

                "Versión " +

                UI_VERSION +

                " - Pixel Realms";

            element.classList.add(

                "ui-version-label"

            );

        });

    }


    // ======================================
    // RETRATO DEL DIOS
    // ======================================

    function updateGodPortrait() {

        if (!interfaceReady) return;

        if (lastGod === activeGod) return;

        const god = GODS[activeGod];

        if (!god) return;

        const nameElement =

            document.getElementById(
                "ui-god-name"
            );

        const titleElement =

            document.getElementById(
                "ui-god-title"
            );

        nameElement.textContent = god.name;

        titleElement.textContent =

            GOD_TITLES[activeGod] || "";

        portraitContext.clearRect(

            0, 0, 64, 64

        );

        if (portraitLoaded) {

            const column =

                PORTRAIT_INDEX[activeGod];

            if (column !== undefined) {

                portraitContext.drawImage(

                    portraitImage,

                    column * 64,

                    0,

                    64,

                    64,

                    0,

                    0,

                    64,

                    64

                );

            }

        } else {

            // Respaldo si no carga sprites.png

            portraitContext.fillStyle =
                god.color || "#c5a66e";

            portraitContext.font =
                "bold 34px Georgia";

            portraitContext.textAlign =
                "center";

            portraitContext.textBaseline =
                "middle";

            portraitContext.fillText(

                god.name.charAt(0),

                32,

                32

            );

        }

        lastGod = activeGod;

    }


    // ======================================
    // DIBUJAR CELDA DEL MINIMAPA
    // ======================================

    function mapRect(x, y, color) {

        minimapContext.fillStyle = color;

        minimapContext.fillRect(

            x * MAP_CELL,

            y * MAP_CELL,

            MAP_CELL - 1,

            MAP_CELL - 1

        );

    }


    // ======================================
    // DETECTAR CAMBIOS EN EL MAPA
    // ======================================

    function getMapSignature() {

        const parts = [

            floor,

            player.x,

            player.y,

            stairs.x,

            stairs.y

        ];

        for (let y = 0; y < ROWS; y++) {

            for (let x = 0; x < COLS; x++) {

                if (!explored[y]?.[x]) {

                    parts.push(0);

                    continue;

                }

                const walkable =

                    isWalkable(x, y);

                const visible =

                    isVisible(x, y);

                parts.push(

                    walkable

                        ? visible ? 1 : 2

                        : visible ? 3 : 4

                );

            }

        }

        enemies.forEach(enemy => {

            if (

                enemy.health > 0 &&

                isVisible(enemy.x, enemy.y)

            ) {

                parts.push(

                    enemy.x,

                    enemy.y,

                    enemy.type

                );

            }

        });

        return parts.join(",");

    }


    // ======================================
    // RENDERIZAR MINIMAPA
    // ======================================

    function drawMinimap() {

        if (!interfaceReady) return;

        if (!explored.length) return;

        const signature = getMapSignature();

        if (signature === lastMapSignature) {

            return;

        }

        lastMapSignature = signature;

        minimapContext.fillStyle =

            UI_COLORS.unknown;

        minimapContext.fillRect(

            0,

            0,

            minimapCanvas.width,

            minimapCanvas.height

        );

        // Terreno explorado

        for (let y = 0; y < ROWS; y++) {

            for (let x = 0; x < COLS; x++) {

                if (!explored[y]?.[x]) {

                    continue;

                }

                const visible =

                    isVisible(x, y);

                const walkable =

                    isWalkable(x, y);

                let color;

                if (walkable) {

                    color = visible

                        ? UI_COLORS.floor

                        : UI_COLORS.exploredFloor;

                } else {

                    color = visible

                        ? UI_COLORS.wall

                        : UI_COLORS.exploredWall;

                }

                mapRect(x, y, color);

            }

        }

        // Escaleras descubiertas

        if (

            stairs.x >= 0 &&

            stairs.y >= 0 &&

            explored[stairs.y]?.[stairs.x]

        ) {

            mapRect(

                stairs.x,

                stairs.y,

                UI_COLORS.stairs

            );

        }

        // Enemigos visibles

        enemies.forEach(enemy => {

            if (enemy.health <= 0) return;

            if (

                !isVisible(enemy.x, enemy.y)

            ) {

                return;

            }

            mapRect(

                enemy.x,

                enemy.y,

                enemy.type === "king"

                    ? UI_COLORS.boss

                    : UI_COLORS.enemy

            );

        });

        // Posicion del jugador

        mapRect(

            player.x,

            player.y,

            UI_COLORS.player

        );

        minimapContext.strokeStyle =

            "#e0ffe8";

        minimapContext.lineWidth = 1;

        minimapContext.strokeRect(

            player.x * MAP_CELL + 0.5,

            player.y * MAP_CELL + 0.5,

            MAP_CELL - 2,

            MAP_CELL - 2

        );

    }


    // ======================================
    // ACTUALIZAR INTERFAZ
    // ======================================

    function updateInterface() {

        if (

            !interfaceReady ||

            interfaceError ||

            gameScreen !== "playing"

        ) {

            return;

        }

        try {

            updateGodPortrait();

            drawMinimap();

        } catch (error) {

            interfaceError = true;

            console.error(

                "Error en interfaz v1.4:",

                error

            );

        }

    }


    // ======================================
    // CARGAR RETRATOS
    // ======================================

    portraitImage.onload = function () {

        portraitLoaded = true;

        lastGod = null;

        updateInterface();

    };

    portraitImage.onerror = function () {

        portraitLoaded = false;

        console.warn(

            "No se pudo cargar el retrato."

        );

    };

    portraitImage.src = "assets/sprites.png";


    // ======================================
    // INTEGRACION CON EL MOTOR
    // ======================================

    buildInterface();

    const previousInterfaceHUD = updateHUD;

    updateHUD = function (...args) {

        const result =

            previousInterfaceHUD.apply(

                this,

                args

            );

        updateInterface();

        return result;

    };

    const previousInterfaceRender = render;

    render = function (...args) {

        const result =

            previousInterfaceRender.apply(

                this,

                args

            );

        updateInterface();

        return result;

    };

    updateInterface();

    console.log(

        "Hlidskjalf v1.4: sistema de interfaz cargado."

    );

})();

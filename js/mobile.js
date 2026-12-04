
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.4.1 - MOBILE CONTROLS
// ==========================================

(function () {

    "use strict";

    const MOBILE_VERSION = "1.4.1";

    const MOBILE_KEYS = {

        up: "ArrowUp",

        down: "ArrowDown",

        left: "ArrowLeft",

        right: "ArrowRight",

        wait: " ",

        inventory: "i",

        heal: "h",

        pickup: "f",

        abilityQ: "q",

        abilityE: "e",

        abilityR: "r",

        lighting: "l"

    };


    // ======================================
    // CODIGOS DEL TECLADO
    // ======================================

    const KEY_CODES = {

        ArrowUp: "ArrowUp",

        ArrowDown: "ArrowDown",

        ArrowLeft: "ArrowLeft",

        ArrowRight: "ArrowRight",

        " ": "Space",

        i: "KeyI",

        h: "KeyH",

        f: "KeyF",

        q: "KeyQ",

        e: "KeyE",

        r: "KeyR",

        l: "KeyL",

        Escape: "Escape"

    };


    // ======================================
    // COMPROBAR ESTADO DEL JUEGO
    // ======================================

    function mobileGameActive() {

        return (

            typeof gameScreen !== "undefined" &&

            gameScreen === "playing" &&

            !gameOver

        );

    }


    // ======================================
    // SIMULAR TECLADO
    // ======================================

    function sendMobileKey(key) {

        if (!mobileGameActive()) {

            return;

        }

        const code = KEY_CODES[key] || key;

        const keyDown = new KeyboardEvent(

            "keydown",

            {

                key: key,

                code: code,

                bubbles: true,

                cancelable: true,

                repeat: false

            }

        );

        const keyUp = new KeyboardEvent(

            "keyup",

            {

                key: key,

                code: code,

                bubbles: true,

                cancelable: true

            }

        );

        document.dispatchEvent(keyDown);

        document.dispatchEvent(keyUp);

    }


    // ======================================
    // CREAR BOTONES
    // ======================================

    function createMobileButton(

        symbol,

        action,

        className,

        description

    ) {

        const button =

            document.createElement("button");

        button.type = "button";

        button.className =

            "mobile-button " + className;

        button.dataset.action = action;

        button.setAttribute(

            "aria-label",

            description

        );

        const icon =

            document.createElement("span");

        icon.textContent = symbol;

        button.appendChild(icon);

        if (className.includes("mobile-action")) {

            const label =

                document.createElement("small");

            label.textContent = description;

            button.appendChild(label);

        }

        return button;

    }


    // ======================================
    // EVENTOS TACTILES
    // ======================================

    function bindMobileButton(button) {

        button.addEventListener(

            "click",

            function (event) {

                event.preventDefault();

                const action =

                    button.dataset.action;

                const key = MOBILE_KEYS[action];

                if (key === undefined) return;

                if (!mobileGameActive()) return;

                sendMobileKey(key);

            }

        );

        button.addEventListener(

            "pointerdown",

            function () {

                button.classList.add("pressed");

            }

        );

        function releaseButton() {

            button.classList.remove("pressed");

        }

        button.addEventListener(

            "pointerup",

            releaseButton

        );

        button.addEventListener(

            "pointercancel",

            releaseButton

        );

        button.addEventListener(

            "pointerleave",

            releaseButton

        );

        button.addEventListener(

            "contextmenu",

            function (event) {

                event.preventDefault();

            }

        );

    }


    // ======================================
    // CREAR CRUCETA DE MOVIMIENTO
    // ======================================

    function createDpad() {

        const dpad =

            document.createElement("div");

        dpad.className = "mobile-dpad";

        const directions = [

            ["↑", "up", "mobile-up", "Arriba"],

            ["←", "left", "mobile-left", "Izquierda"],

            ["•", "wait", "mobile-wait", "Esperar"],

            ["→", "right", "mobile-right", "Derecha"],

            ["↓", "down", "mobile-down", "Abajo"]

        ];

        directions.forEach(function (data) {

            const button = createMobileButton(

                data[0],

                data[1],

                data[2],

                data[3]

            );

            bindMobileButton(button);

            dpad.appendChild(button);

        });

        return dpad;

    }


    // ======================================
    // CREAR BOTONES DE ACCION
    // ======================================

    function createMobileActions() {

        const actions =

            document.createElement("div");

        actions.className = "mobile-actions";

        const buttons = [

            ["Q", "abilityQ", "Habilidad 1"],

            ["E", "abilityE", "Habilidad 2"],

            ["R", "abilityR", "Habilidad 3"],

            ["I", "inventory", "Mochila"],

            ["H", "heal", "Curación"],

            ["F", "pickup", "Recoger"]

        ];

        buttons.forEach(function (data) {

            const button = createMobileButton(

                data[0],

                data[1],

                "mobile-action",

                data[2]

            );

            bindMobileButton(button);

            actions.appendChild(button);

        });

        return actions;

    }


    // ======================================
    // PANTALLA COMPLETA
    // ======================================

    function createFullscreenButton() {

        const root = document.documentElement;

        if (

            !root.requestFullscreen &&

            !root.webkitRequestFullscreen

        ) {

            return null;

        }

        const button =

            document.createElement("button");

        button.type = "button";

        button.className = "mobile-fullscreen";

        button.textContent = "Pantalla completa";

        button.addEventListener(

            "click",

            async function () {

                try {

                    const fullscreenElement =

                        document.fullscreenElement ||

                        document.webkitFullscreenElement;

                    if (!fullscreenElement) {

                        if (root.requestFullscreen) {

                            await root.requestFullscreen();

                        } else if (

                            root.webkitRequestFullscreen

                        ) {

                            root.webkitRequestFullscreen();

                        }

                    } else {

                        if (document.exitFullscreen) {

                            await document.exitFullscreen();

                        } else if (

                            document.webkitExitFullscreen

                        ) {

                            document.webkitExitFullscreen();

                        }

                    }

                } catch (error) {

                    console.warn(

                        "Pantalla completa no disponible.",

                        error

                    );

                }

            }

        );

        function updateFullscreenLabel() {

            button.textContent =

                document.fullscreenElement ||

                document.webkitFullscreenElement

                    ? "Salir de pantalla completa"

                    : "Pantalla completa";

        }

        document.addEventListener(

            "fullscreenchange",

            updateFullscreenLabel

        );

        document.addEventListener(

            "webkitfullscreenchange",

            updateFullscreenLabel

        );

        return button;

    }


    // ======================================
    // CONSTRUIR INTERFAZ TACTIL
    // ======================================

    function buildMobileControls() {

        if (

            document.getElementById(

                "mobile-controls"

            )

        ) {

            return;

        }

        const container =

            document.getElementById(

                "game-container"

            );

        if (!container) {

            console.warn(

                "No se encontró game-container."

            );

            return;

        }

        const stage =

            document.getElementById("ui-stage") ||

            container;

        const controls =

            document.createElement("section");

        controls.id = "mobile-controls";

        controls.className = "mobile-controls";

        const title =

            document.createElement("h3");

        title.className = "mobile-controls-title";

        title.textContent = "CONTROLES TÁCTILES";

        controls.appendChild(title);

        const layout =

            document.createElement("div");

        layout.className = "mobile-control-layout";

        layout.appendChild(createDpad());

        layout.appendChild(createMobileActions());

        controls.appendChild(layout);

        const fullscreen =

            createFullscreenButton();

        if (fullscreen) {

            controls.appendChild(fullscreen);

        }

        const log =

            stage.querySelector(".game-message");

        if (log && log.parentNode === stage) {

            stage.insertBefore(controls, log);

        } else {

            stage.appendChild(controls);

        }

    }


    // ======================================
    // TOCAR CASILLAS DEL MAPA
    // ======================================

    function enableTouchMovement() {

        const gameCanvas =

            document.getElementById("game");

        if (!gameCanvas) return;

        gameCanvas.addEventListener(

            "pointerup",

            function (event) {

                if (

                    event.pointerType !== "touch" &&

                    event.pointerType !== "pen"

                ) {

                    return;

                }

                if (!mobileGameActive()) return;

                if (

                    typeof inventoryOpen !== "undefined" &&

                    inventoryOpen

                ) {

                    return;

                }

                const bounds =

                    gameCanvas.getBoundingClientRect();

                if (

                    bounds.width <= 0 ||

                    bounds.height <= 0

                ) {

                    return;

                }

                const logicalWidth =

                    COLS * TILE_SIZE;

                const logicalHeight =

                    ROWS * TILE_SIZE;

                const logicalX =

                    (event.clientX - bounds.left) *

                    logicalWidth / bounds.width;

                const logicalY =

                    (event.clientY - bounds.top) *

                    logicalHeight / bounds.height;

                const tileX =

                    Math.floor(logicalX / TILE_SIZE);

                const tileY =

                    Math.floor(logicalY / TILE_SIZE);

                if (

                    tileX < 0 ||

                    tileY < 0 ||

                    tileX >= COLS ||

                    tileY >= ROWS

                ) {

                    return;

                }

                const dx = tileX - player.x;

                const dy = tileY - player.y;

                // Solo casillas adyacentes.
                // No permite teletransportarse.

                if (

                    Math.abs(dx) +

                    Math.abs(dy) !== 1

                ) {

                    return;

                }

                if (dx === 1) {

                    sendMobileKey("ArrowRight");

                } else if (dx === -1) {

                    sendMobileKey("ArrowLeft");

                } else if (dy === 1) {

                    sendMobileKey("ArrowDown");

                } else if (dy === -1) {

                    sendMobileKey("ArrowUp");

                }

            }

        );

    }


    // ======================================
    // ACTUALIZAR NUMERO DE VERSION
    // ======================================

    function updateMobileVersion() {

        document.querySelectorAll(".version")

            .forEach(function (element) {

                element.textContent =

                    "Versión " +

                    MOBILE_VERSION +

                    " - Pixel Realms";

            });

    }


    // ======================================
    // INICIALIZAR
    // ======================================

    buildMobileControls();

    enableTouchMovement();

    updateMobileVersion();

    console.log(

        "Hlidskjalf v1.4.1: controles móviles cargados."

    );

})();

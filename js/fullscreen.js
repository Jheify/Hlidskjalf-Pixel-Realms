
/* ==========================================
   HLIDSKJALF: PIXEL REALMS
   V1.9.1 - FULLSCREEN MODE
   ========================================== */

(function () {

    "use strict";

    const root = document.documentElement;

    function isFullscreen() {

        return Boolean(
            document.fullscreenElement ||
            document.webkitFullscreenElement
        );

    }

    const button = document.createElement("button");

    button.id = "fullscreen-toggle";
    button.type = "button";

    function updateButton() {

        const active = isFullscreen();

        button.innerHTML = active

            ? `<svg viewBox="0 0 24 24">
                <path d="M3 9h6V3 M21 9h-6V3
                         M3 15h6v6 M21 15h-6v6"/>
               </svg>`

            : `<svg viewBox="0 0 24 24">
                <path d="M9 3H3v6 M15 3h6v6
                         M3 15v6h6 M21 15v6h-6"/>
               </svg>`;

        button.title = active
            ? "Salir de pantalla completa"
            : "Pantalla completa";

        button.setAttribute(
            "aria-label",
            button.title
        );

        button.setAttribute(
            "aria-pressed",
            String(active)
        );

        document.body.classList.toggle(
            "fullscreen-active",
            active
        );

    }

    async function enterFullscreen() {

        try {

            if (root.requestFullscreen) {

                await root.requestFullscreen();

            } else if (root.webkitRequestFullscreen) {

                await root.webkitRequestFullscreen();

            } else {

                alert(
                    "Este navegador no permite " +
                    "activar pantalla completa."
                );

                return;

            }

        } catch (error) {

            console.warn(
                "No se pudo activar pantalla completa.",
                error
            );

        }

    }

    async function exitFullscreen() {

        try {

            if (document.exitFullscreen) {

                await document.exitFullscreen();

            } else if (document.webkitExitFullscreen) {

                await document.webkitExitFullscreen();

            }

        } catch (error) {

            console.warn(
                "No se pudo salir de pantalla completa.",
                error
            );

        }

    }

    async function toggleFullscreen() {

        if (isFullscreen()) {

            await exitFullscreen();

        } else {

            await enterFullscreen();

        }

        updateButton();

    }

    function resizeGame() {

        updateButton();

        requestAnimationFrame(() => {

            window.dispatchEvent(
                new Event("resize")
            );

            if (
                typeof render === "function" &&
                typeof gameScreen !== "undefined" &&
                gameScreen === "playing"
            ) {

                render();

            }

        });

    }

    button.addEventListener("click", event => {

        event.preventDefault();
        event.stopPropagation();

        toggleFullscreen();

    });

    document.addEventListener(
        "fullscreenchange",
        resizeGame
    );

    document.addEventListener(
        "webkitfullscreenchange",
        resizeGame
    );

    window.addEventListener("keydown", event => {

        if (
            event.key === "F11" &&
            !event.repeat
        ) {

            event.preventDefault();
            toggleFullscreen();

        }

    });

    window.addEventListener(
        "orientationchange",
        resizeGame
    );

    document.body.appendChild(button);

    updateButton();

    console.log(
        "Hlidskjalf: Fullscreen Mode cargado."
    );

})();

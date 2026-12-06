
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.8.0 - SOUND & ATMOSPHERE
// ==========================================

(function () {

    "use strict";

    const CONFIG = {

        enabled: true,

        masterVolume: 0.65,
        musicVolume: 0.30,
        effectsVolume: 0.70,

        musicEnabled: true,
        effectsEnabled: true

    };

    const STORAGE_KEY = "hlidskjalf-audio-v1";

    let audioContext = null;

    let masterGain = null;
    let musicGain = null;
    let effectsGain = null;

    let musicTimer = null;
    let musicStep = 0;

    let musicVoices = new Set();

    let noiseBuffer = null;

    let lastStepSound = 0;

    let lastFloor = floor;
    let lastVictory = false;
    let lastGameOver = false;

    let settingsPanel = null;


    // ======================================
    // GUARDAR CONFIGURACION
    // ======================================

    function loadSettings() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            if (!saved) return;

            for (const key of Object.keys(CONFIG)) {

                if (typeof saved[key] !==
                    typeof CONFIG[key]) {

                    continue;

                }

                CONFIG[key] =
                    typeof saved[key] === "number"

                    ? Math.max(
                        0,
                        Math.min(1, saved[key])
                    )

                    : saved[key];

            }

        } catch (error) {

            console.warn(
                "No se pudo cargar el audio.",
                error
            );

        }

    }


    function saveSettings() {

        try {

            localStorage.setItem(

                STORAGE_KEY,

                JSON.stringify(CONFIG)

            );

        } catch (error) {

            console.warn(
                "No se pudo guardar el audio."
            );

        }

    }


    loadSettings();


    // ======================================
    // INICIALIZAR WEB AUDIO API
    // ======================================

    function initializeAudio() {

        if (audioContext) return true;

        const AudioEngine =

            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioEngine) {

            return false;

        }

        try {

            audioContext = new AudioEngine();

            masterGain = audioContext.createGain();
            musicGain = audioContext.createGain();
            effectsGain = audioContext.createGain();

            musicGain.connect(masterGain);
            effectsGain.connect(masterGain);

            const compressor =
                audioContext.createDynamicsCompressor();

            masterGain.connect(compressor);

            compressor.connect(
                audioContext.destination
            );

            createNoiseBuffer();

            updateVolumes();

            return true;

        } catch (error) {

            audioContext = null;

            console.warn(
                "Audio no disponible.",
                error
            );

            return false;

        }

    }


    function updateVolumes() {

        if (!audioContext) return;

        const now = audioContext.currentTime;

        masterGain.gain.setTargetAtTime(

            CONFIG.enabled
                ? CONFIG.masterVolume
                : 0,

            now,
            0.04

        );

        musicGain.gain.setTargetAtTime(

            CONFIG.musicEnabled
                ? CONFIG.musicVolume
                : 0,

            now,
            0.08

        );

        effectsGain.gain.setTargetAtTime(

            CONFIG.effectsEnabled
                ? CONFIG.effectsVolume
                : 0,

            now,
            0.04

        );

    }


    // Los navegadores requieren una
    // interaccion antes de reproducir audio.

    async function unlockAudio() {

        if (!initializeAudio()) return;

        try {

            if (audioContext.state === "suspended") {

                await audioContext.resume();

            }

            synchronizeMusic();

        } catch (error) {

            console.warn(
                "No se pudo activar el audio."
            );

        }

    }


    document.addEventListener(
        "pointerdown",
        unlockAudio,
        { capture: true }
    );

    document.addEventListener(
        "keydown",
        unlockAudio,
        { capture: true }
    );


    // ======================================
    // GENERADOR DE RUIDO
    // ======================================

    function createNoiseBuffer() {

        const length = audioContext.sampleRate;

        noiseBuffer = audioContext.createBuffer(

            1,
            length,
            audioContext.sampleRate

        );

        const data = noiseBuffer.getChannelData(0);

        for (let i = 0; i < length; i++) {

            data[i] = Math.random() * 2 - 1;

        }

    }


    function canPlayEffects() {

        return (

            audioContext &&
            audioContext.state === "running" &&
            CONFIG.enabled &&
            CONFIG.effectsEnabled &&
            !document.hidden

        );

    }


    // ======================================
    // GENERADOR DE TONOS
    // ======================================

    function tone(

        frequency,
        duration = 0.15,
        type = "sine",
        volume = 0.15,
        endFrequency = frequency,
        delay = 0,
        music = false

    ) {

        if (!audioContext) return;

        if (audioContext.state !== "running") {

            return;

        }

        if (!music && !canPlayEffects()) {

            return;

        }

        if (music && !canPlayMusic()) {

            return;

        }

        const now =
            audioContext.currentTime + delay;

        const oscillator =
            audioContext.createOscillator();

        const gain =
            audioContext.createGain();

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(

            Math.max(20, frequency),
            now

        );

        oscillator.frequency
            .exponentialRampToValueAtTime(

                Math.max(20, endFrequency),

                now + duration

            );

        gain.gain.setValueAtTime(0.0001, now);

        gain.gain.linearRampToValueAtTime(

            volume,

            now + Math.min(0.04, duration / 3)

        );

        gain.gain.exponentialRampToValueAtTime(

            0.0001,

            now + duration

        );

        oscillator.connect(gain);

        gain.connect(

            music ? musicGain : effectsGain

        );

        if (music) {

            musicVoices.add(oscillator);

        }

        oscillator.onended = function () {

            musicVoices.delete(oscillator);

            oscillator.disconnect();
            gain.disconnect();

        };

        oscillator.start(now);
        oscillator.stop(now + duration + 0.02);

    }


    // ======================================
    // GENERADOR DE IMPACTOS Y TEXTURAS
    // ======================================

    function noise(

        duration = 0.12,
        volume = 0.15,
        frequency = 800,
        type = "lowpass",
        delay = 0

    ) {

        if (!canPlayEffects()) return;

        if (!noiseBuffer) return;

        const now =
            audioContext.currentTime + delay;

        const source =
            audioContext.createBufferSource();

        const filter =
            audioContext.createBiquadFilter();

        const gain =
            audioContext.createGain();

        source.buffer = noiseBuffer;

        filter.type = type;

        filter.frequency.setValueAtTime(
            frequency,
            now
        );

        gain.gain.setValueAtTime(
            volume,
            now
        );

        gain.gain.exponentialRampToValueAtTime(

            0.0001,
            now + duration

        );

        source.connect(filter);
        filter.connect(gain);
        gain.connect(effectsGain);

        source.onended = function () {

            source.disconnect();
            filter.disconnect();
            gain.disconnect();

        };

        source.start(now);
        source.stop(now + duration);

    }


    // ======================================
    // CATALOGO DE SONIDOS
    // ======================================

    const SOUNDS = {

        step() {

            noise(

                0.075,
                0.055,

                250 + Math.random() * 180

            );

            tone(85, 0.07, "sine", 0.035, 45);

        },


        attack() {

            noise(0.12, 0.13, 1700, "bandpass");

            tone(180, 0.12, "triangle", 0.09, 65);

        },


        critical() {

            noise(0.20, 0.18, 2300, "bandpass");

            tone(95, 0.25, "triangle", 0.14, 35);

            tone(880, 0.18, "sine", 0.08, 440);

        },


        damage() {

            noise(0.18, 0.15, 350);

            tone(110, 0.20, "triangle", 0.13, 40);

        },


        evade() {

            noise(0.15, 0.07, 2600, "highpass");

            tone(420, 0.12, "sine", 0.04, 180);

        },


        death() {

            tone(145, 0.40, "triangle", 0.12, 35);

            noise(0.30, 0.08, 500);

        },


        gold() {

            tone(1046.50, 0.12, "sine", 0.09);

            tone(
                1567.98, 0.18, "sine",
                0.07, 1567.98, 0.07
            );

        },


        item() {

            tone(523.25, 0.14, "sine", 0.08);

            tone(
                783.99, 0.20, "sine",
                0.08, 783.99, 0.09
            );

        },


        chest() {

            noise(0.30, 0.10, 450);

            tone(95, 0.22, "triangle", 0.08, 65);

            tone(
                659.25, 0.25, "sine",
                0.08, 659.25, 0.15
            );

        },


        heal() {

            [392, 523.25, 659.25, 783.99]

                .forEach((frequency, index) => {

                    tone(

                        frequency,
                        0.35,
                        "sine",
                        0.07,
                        frequency,
                        index * 0.09

                    );

                });

        },


        stairs() {

            tone(130.81, 0.85, "triangle", 0.10, 65);

            tone(
                196, 0.70, "sine",
                0.07, 98, 0.15
            );

        },


        victory() {

            [261.63, 392, 523.25, 659.25, 783.99]

                .forEach((frequency, index) => {

                    tone(

                        frequency,
                        0.65,
                        "triangle",
                        0.09,
                        frequency,
                        index * 0.17

                    );

                });

        },


        defeat() {

            [220, 174.61, 146.83, 110]

                .forEach((frequency, index) => {

                    tone(

                        frequency,
                        0.85,
                        "triangle",
                        0.10,
                        frequency,
                        index * 0.25

                    );

                });

        },


        menu() {

            tone(440, 0.08, "sine", 0.055);

        }

    };


    function playSound(name) {

        if (!canPlayEffects()) return;

        const sound = SOUNDS[name];

        if (sound) {

            sound();

        }

    }


    // ======================================
    // SONIDOS EXCLUSIVOS DE LOS DIOSES
    // ======================================

    function playDivineSound(god) {

        if (!canPlayEffects()) return;

        switch (god) {

            case "odin":

                tone(
                    220, 0.55, "sine",
                    0.10, 440
                );

                tone(
                    329.63, 0.40, "triangle",
                    0.07, 659.25, 0.10
                );

                break;


            case "thor":

                noise(0.35, 0.18, 900);

                tone(
                    85, 0.45, "sawtooth",
                    0.07, 25
                );

                noise(
                    0.12, 0.09, 3500,
                    "highpass", 0.10
                );

                break;


            case "loki":

                noise(
                    0.35, 0.09, 2200,
                    "bandpass"
                );

                tone(
                    440, 0.40, "triangle",
                    0.07, 110
                );

                break;


            case "freyja":

                [523.25, 659.25, 783.99]

                    .forEach((frequency, index) => {

                        tone(

                            frequency,
                            0.50,
                            "sine",
                            0.08,
                            frequency,
                            index * 0.10

                        );

                    });

                break;


            case "freyr":

                noise(0.35, 0.06, 600);

                tone(
                    196, 0.50, "triangle",
                    0.09, 392
                );

                tone(
                    293.66, 0.40, "sine",
                    0.07, 587.33, 0.12
                );

                break;

        }

    }


    // ======================================
    // MUSICA AMBIENTAL PROCEDURAL
    // ======================================

    const THEMES = {

        menu: {

            root: 73.42,

            notes: [
                146.83, 174.61,
                196, 220, 261.63
            ],

            interval: 2400

        },

        dungeon: {

            root: 55,

            notes: [
                110, 130.81,
                146.83, 164.81, 196
            ],

            interval: 2000

        },

        boss: {

            root: 49,

            notes: [
                98, 116.54,
                130.81, 146.83, 174.61
            ],

            interval: 1200

        }

    };


    let currentTheme = null;


    function getTheme() {

        if (gameScreen !== "playing") {

            return "menu";

        }

        return floor === 5

            ? "boss"

            : "dungeon";

    }


    function canPlayMusic() {

        return (

            audioContext &&
            audioContext.state === "running" &&
            CONFIG.enabled &&
            CONFIG.musicEnabled &&
            !document.hidden &&

            !(

                gameScreen === "playing" &&
                gameOver

            )

        );

    }


    function musicPulse() {

        if (!canPlayMusic()) {

            stopMusic();

            return;

        }

        const theme = THEMES[getTheme()];

        const duration =
            theme.interval / 1000 * 1.4;

        // Base grave y quinta musical.

        tone(

            theme.root,
            duration,
            "sine",
            0.16,
            theme.root,
            0,
            true

        );

        tone(

            theme.root * 1.5,
            duration,
            "triangle",
            0.045,
            theme.root * 1.5,
            0,
            true

        );

        // Melodia ambiental espaciada.

        const sequence = [

            0, 2, 1, 3,
            2, 4, 3, 1

        ];

        const note = theme.notes[

            sequence[musicStep % sequence.length]

        ];

        tone(

            note,
            duration * 0.75,
            "sine",
            0.065,
            note,
            0.20,
            true

        );

        // Percusion grave durante el jefe.

        if (getTheme() === "boss") {

            tone(

                65,
                0.25,
                "sine",
                0.18,
                28,
                0,
                true

            );

        }

        musicStep++;

        musicTimer = setTimeout(

            musicPulse,

            theme.interval

        );

    }


    function stopMusic() {

        if (musicTimer !== null) {

            clearTimeout(musicTimer);

            musicTimer = null;

        }

        for (const voice of musicVoices) {

            try {

                voice.stop();

            } catch (error) {

                // La voz ya termino.

            }

        }

        musicVoices.clear();

        currentTheme = null;

    }


    function synchronizeMusic() {

        if (!canPlayMusic()) {

            stopMusic();

            return;

        }

        const theme = getTheme();

        if (

            musicTimer !== null &&
            currentTheme === theme

        ) {

            return;

        }

        stopMusic();

        currentTheme = theme;

        musicStep = 0;

        musicPulse();

    }


    // ======================================
    // SONIDOS DE MOVIMIENTO
    // ======================================

    const baseMovePlayer = movePlayer;

    movePlayer = function (dx, dy, ...args) {

        const x = player.x;
        const y = player.y;

        const oldFloor = floor;

        const result = baseMovePlayer.call(

            this,
            dx,
            dy,
            ...args

        );

        if (

            oldFloor === floor &&

            (x !== player.x || y !== player.y)

        ) {

            const now = performance.now();

            if (now - lastStepSound > 90) {

                playSound("step");

                lastStepSound = now;

            }

        }

        return result;

    };


    // ======================================
    // DAÑO A ENEMIGOS
    // ======================================

    const baseDamageEnemy = damageEnemy;

    damageEnemy = function (

        enemy,
        damage,
        color,
        ...args

    ) {

        const healthBefore = enemy.health;

        const result = baseDamageEnemy.call(

            this,
            enemy,
            damage,
            color,
            ...args

        );

        if (

            healthBefore > 0 &&
            enemy.health < healthBefore

        ) {

            playSound(

                color === "#ffb347"

                    ? "critical"

                    : "attack"

            );

            if (enemy.health <= 0) {

                playSound("death");

            }

        }

        return result;

    };


    // ======================================
    // ATAQUES DE ENEMIGOS
    // ======================================

    const baseEnemyAttack = enemyAttack;

    enemyAttack = function (enemy, ...args) {

        const healthBefore = player.health;

        const result = baseEnemyAttack.call(

            this,
            enemy,
            ...args

        );

        if (player.health < healthBefore) {

            playSound("damage");

        } else if (

            !gameOver &&
            enemy &&
            enemy.health > 0 &&
            player.health === healthBefore

        ) {

            playSound("evade");

        }

        return result;

    };


    // ======================================
    // RECOGER OBJETOS
    // ======================================

    const baseCollect = collectGroundItems;

    collectGroundItems = function (...args) {

        const previousGold = gold;

        const result = baseCollect.apply(

            this,
            args

        );

        if (gold > previousGold) {

            playSound("gold");

        } else if (result) {

            playSound("item");

        }

        return result;

    };


    // ======================================
    // ABRIR COFRES
    // ======================================

    const baseOpenChest = openChestAtPlayer;

    openChestAtPlayer = function (...args) {

        const result = baseOpenChest.apply(

            this,
            args

        );

        if (result) {

            playSound("chest");

        }

        return result;

    };


    // ======================================
    // UTILIZAR OBJETOS
    // ======================================

    const baseUseItem = useInventoryItem;

    useInventoryItem = function (index, ...args) {

        const healthBefore = player.health;

        const item = inventory[index];

        const itemId = item ? item.id : null;

        const result = baseUseItem.call(

            this,
            index,
            ...args

        );

        if (result) {

            if (

                itemId === "mead" ||
                itemId === "apple" ||
                player.health > healthBefore

            ) {

                playSound("heal");

            } else {

                playSound("item");

            }

        }

        return result;

    };


    // ======================================
    // HABILIDADES DIVINAS
    // ======================================

    const baseUseAbility = useAbility;

    useAbility = function (key, ...args) {

        const ability = abilities[key];

        const previousReady = ability

            ? ability.readyAt

            : undefined;

        const god = activeGod;

        const result = baseUseAbility.call(

            this,
            key,
            ...args

        );

        if (

            ability &&
            abilities[key] &&
            abilities[key].readyAt !== previousReady

        ) {

            playDivineSound(god);

        }

        return result;

    };


    // ======================================
    // CAMBIOS DE PISO Y FIN DE PARTIDA
    // ======================================

    const baseHUD = updateHUD;

    updateHUD = function (...args) {

        const result = baseHUD.apply(

            this,
            args

        );

        if (floor !== lastFloor) {

            if (floor > lastFloor) {

                playSound("stairs");

            }

            lastFloor = floor;

        }

        if (victory && !lastVictory) {

            playSound("victory");

        } else if (

            gameOver &&
            !lastGameOver &&
            !victory

        ) {

            playSound("defeat");

        }

        lastVictory = victory;
        lastGameOver = gameOver;

        synchronizeMusic();

        return result;

    };


    // ======================================
    // CAMBIOS ENTRE MENU Y PARTIDA
    // ======================================

    const baseShowMenu = showMainMenu;

    showMainMenu = function (...args) {

        const result = baseShowMenu.apply(

            this,
            args

        );

        synchronizeMusic();

        return result;

    };


    // ======================================
    // PANEL DE CONFIGURACION
    // ======================================

    function createAudioPanel() {

        if (settingsPanel) return;

        settingsPanel =
            document.createElement("section");

        settingsPanel.id = "audio-settings";

        settingsPanel.hidden = true;

        settingsPanel.setAttribute(
            "role",
            "dialog"
        );

        settingsPanel.setAttribute(
            "aria-labelledby",
            "audio-title"
        );

        settingsPanel.innerHTML = `

            <div class="audio-header">

                <h2 id="audio-title">Sonido</h2>

                <button
                    id="close-audio"
                    type="button"
                    aria-label="Cerrar sonido">

                    X

                </button>

            </div>

            <label class="audio-option">

                <span>Activar audio</span>

                <input
                    type="checkbox"
                    data-audio="enabled">

            </label>

            <label class="audio-slider">

                <span>

                    Volumen general

                    <output
                        data-value="masterVolume">
                    </output>

                </span>

                <input
                    type="range"
                    min="0"
                    max="100"
                    data-audio="masterVolume">

            </label>

            <label class="audio-option">

                <span>Música ambiental</span>

                <input
                    type="checkbox"
                    data-audio="musicEnabled">

            </label>

            <label class="audio-slider">

                <span>

                    Volumen de música

                    <output
                        data-value="musicVolume">
                    </output>

                </span>

                <input
                    type="range"
                    min="0"
                    max="100"
                    data-audio="musicVolume">

            </label>

            <label class="audio-option">

                <span>Efectos sonoros</span>

                <input
                    type="checkbox"
                    data-audio="effectsEnabled">

            </label>

            <label class="audio-slider">

                <span>

                    Volumen de efectos

                    <output
                        data-value="effectsVolume">
                    </output>

                </span>

                <input
                    type="range"
                    min="0"
                    max="100"
                    data-audio="effectsVolume">

            </label>

            <button id="test-audio" type="button">

                Probar sonido

            </button>

            <p class="audio-help">

                Pulsa B para silenciar el juego.

            </p>

        `;

        document.body.appendChild(settingsPanel);


        settingsPanel.querySelectorAll(

            "[data-audio]"

        ).forEach(input => {

            input.addEventListener("input", () => {

                const key = input.dataset.audio;

                CONFIG[key] =

                    input.type === "checkbox"

                    ? input.checked

                    : Number(input.value) / 100;

                updateVolumes();
                saveSettings();
                refreshAudioPanel();
                synchronizeMusic();

            });

        });


        $("close-audio").addEventListener(

            "click",

            closeAudioPanel

        );


        $("test-audio").addEventListener(

            "click",

            async () => {

                await unlockAudio();

                playSound("gold");

            }

        );

        refreshAudioPanel();

    }


    function refreshAudioPanel() {

        if (!settingsPanel) return;

        settingsPanel.querySelectorAll(

            "[data-audio]"

        ).forEach(input => {

            const key = input.dataset.audio;

            if (input.type === "checkbox") {

                input.checked = CONFIG[key];

            } else {

                input.value = Math.round(

                    CONFIG[key] * 100

                );

            }

        });

        settingsPanel.querySelectorAll(

            "[data-value]"

        ).forEach(output => {

            output.textContent = Math.round(

                CONFIG[output.dataset.value] * 100

            ) + "%";

        });

        document.querySelectorAll(

            ".audio-toggle"

        ).forEach(button => {

            button.textContent = CONFIG.enabled

                ? "Sonido"

                : "Sonido desactivado";

        });

    }


    function openAudioPanel() {

        createAudioPanel();

        refreshAudioPanel();

        settingsPanel.hidden = false;

        unlockAudio();

        $("close-audio").focus();

    }


    function closeAudioPanel() {

        if (!settingsPanel) return;

        settingsPanel.hidden = true;

        document.activeElement?.blur();

    }


    // ======================================
    // BOTONES DE AUDIO
    // ======================================

    function addAudioButton(container) {

        if (!container) return;

        if (container.querySelector(".audio-toggle")) {

            return;

        }

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "audio-toggle";

        button.textContent = CONFIG.enabled

            ? "Sonido"

            : "Sonido desactivado";

        button.addEventListener(

            "click",

            openAudioPanel

        );

        container.appendChild(button);

    }


    addAudioButton(

        document.querySelector(".menu-buttons")

    );

    addAudioButton(

        document.querySelector(".game-buttons")

    );


    // ======================================
    // BLOQUEAR ACCIONES CON PANEL ABIERTO
    // ======================================

    const audioMovePlayer = movePlayer;

    movePlayer = function (...args) {

        if (

            settingsPanel &&
            !settingsPanel.hidden

        ) return;

        return audioMovePlayer.apply(this, args);

    };


    const audioUseAbility = useAbility;

    useAbility = function (...args) {

        if (

            settingsPanel &&
            !settingsPanel.hidden

        ) return;

        return audioUseAbility.apply(this, args);

    };


    const audioEndTurn = endTurn;

    endTurn = function (...args) {

        if (

            settingsPanel &&
            !settingsPanel.hidden

        ) return;

        return audioEndTurn.apply(this, args);

    };


    // ======================================
    // CONTROLES DE TECLADO
    // ======================================

    window.addEventListener(

        "keydown",

        event => {

            const key = event.key.toLowerCase();

            if (

                settingsPanel &&
                !settingsPanel.hidden

            ) {

                if (key === "escape") {

                    event.preventDefault();

                    closeAudioPanel();

                }

                // Permitir manejar los controles
                // del propio panel.

                event.stopPropagation();

                return;

            }

            if (event.repeat) return;

            if (

                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement

            ) return;

            if (key === "b") {

                CONFIG.enabled = !CONFIG.enabled;

                updateVolumes();
                saveSettings();
                refreshAudioPanel();
                synchronizeMusic();

                if (gameScreen === "playing") {

                    addLog(

                        CONFIG.enabled

                            ? "Sonido activado."

                            : "Sonido desactivado."

                    );

                }

            }

        },

        true

    );


    // ======================================
    // PAUSAR AUDIO EN SEGUNDO PLANO
    // ======================================

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopMusic();

                if (audioContext) {

                    audioContext.suspend().catch(
                        () => {}
                    );

                }

            } else if (audioContext) {

                unlockAudio();

            }

        }

    );


    // ======================================
    // INICIALIZACION
    // ======================================

    document.querySelectorAll(".version").forEach(

        label => {

            label.textContent =

                "v1.8.0 - Sound & Atmosphere";

        }

    );

    console.log(

        "Hlidskjalf v1.8.0: " +
        "sistema de audio cargado."

    );

})();

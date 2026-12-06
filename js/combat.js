
// ==========================================
// HLIDSKJALF: PIXEL REALMS
// VERSION 1.6.0 - COMBAT ANIMATIONS
// ==========================================

(function () {

    "use strict";

    const CONFIG = {

        enabled: true,

        attackDuration: 180,
        attackDistance: 9,

        hitDuration: 220,
        deathDuration: 450,

        particleDuration: 480,

        normalParticles: 5,
        criticalParticles: 14,
        healParticles: 12,

        maxParticles: 100,

        fps: 30

    };

    let attackStates = new WeakMap();
    let hitStates = new WeakMap();

    let particles = [];
    let defeatedEnemies = [];

    let previousDungeon = dungeon;
    let previousHealth = player.health;

    let lastFrame = 0;
    let shakeUntil = 0;

    let animationUntil = 0;


    // ======================================
    // ESTADO DEL JUEGO
    // ======================================

    function combatActive() {

        return (

            CONFIG.enabled &&
            gameScreen === "playing"

        );

    }


    function resetCombat() {

        attackStates = new WeakMap();
        hitStates = new WeakMap();

        particles = [];
        defeatedEnemies = [];

        shakeUntil = 0;
        animationUntil = 0;

        previousDungeon = dungeon;
        previousHealth = player.health;

    }


    function keepAnimating(duration) {

        animationUntil = Math.max(

            animationUntil,
            performance.now() + duration

        );

    }


    // ======================================
    // ANIMACION DE ATAQUE
    // ======================================

    function animateAttack(attacker, target) {

        if (!combatActive()) return;

        const dx = target.x - attacker.x;
        const dy = target.y - attacker.y;

        const length = Math.hypot(dx, dy) || 1;

        attackStates.set(attacker, {

            start: performance.now(),

            x: dx / length,
            y: dy / length

        });

        keepAnimating(CONFIG.attackDuration);

    }


    function getAttackOffset(entity) {

        const state = attackStates.get(entity);

        if (!state) {

            return { x: 0, y: 0 };

        }

        const progress =

            (performance.now() - state.start) /
            CONFIG.attackDuration;

        if (progress >= 1) {

            attackStates.delete(entity);

            return { x: 0, y: 0 };

        }

        const movement =

            Math.sin(progress * Math.PI) *
            CONFIG.attackDistance;

        return {

            x: state.x * movement,
            y: state.y * movement

        };

    }


    // ======================================
    // PARTICULAS
    // ======================================

    function createParticles(

        x,
        y,
        color,
        amount,
        healing = false

    ) {

        if (!combatActive()) return;

        const now = performance.now();

        for (let i = 0; i < amount; i++) {

            const angle = Math.random() * Math.PI * 2;
            const speed = 12 + Math.random() * 28;

            particles.push({

                tileX: x,
                tileY: y,

                x: x * TILE_SIZE + TILE_SIZE / 2,
                y: y * TILE_SIZE + TILE_SIZE / 2,

                vx: Math.cos(angle) * speed,

                vy: healing

                    ? -15 - Math.random() * 25
                    : Math.sin(angle) * speed,

                color,

                size: Math.random() < 0.3 ? 3 : 2,

                start: now,

                duration: CONFIG.particleDuration

            });

        }

        if (particles.length > CONFIG.maxParticles) {

            particles = particles.slice(
                -CONFIG.maxParticles
            );

        }

        keepAnimating(CONFIG.particleDuration);

    }


    function drawParticles() {

        const now = performance.now();

        particles = particles.filter(

            particle =>

                now - particle.start <
                particle.duration

        );

        ctx.save();

        for (const particle of particles) {

            if (!isVisible(

                particle.tileX,
                particle.tileY

            )) continue;

            const elapsed = now - particle.start;

            const progress = elapsed / particle.duration;

            const seconds = elapsed / 1000;

            ctx.globalAlpha = 1 - progress;
            ctx.fillStyle = particle.color;

            ctx.fillRect(

                Math.round(
                    particle.x + particle.vx * seconds
                ),

                Math.round(
                    particle.y + particle.vy * seconds
                ),

                particle.size,
                particle.size

            );

        }

        ctx.restore();

    }


    // ======================================
    // IMPACTO
    // ======================================

    function animateHit(entity, critical = false) {

        if (!combatActive()) return;

        hitStates.set(entity, {

            start: performance.now(),

            critical

        });

        createParticles(

            entity.x,
            entity.y,

            critical ? "#ffd166" : "#ff6565",

            critical

                ? CONFIG.criticalParticles
                : CONFIG.normalParticles

        );

        if (critical || entity === player) {

            shakeUntil = performance.now() + 130;

        }

        keepAnimating(CONFIG.hitDuration);

    }


    function getHitProgress(entity) {

        const state = hitStates.get(entity);

        if (!state) return 0;

        const elapsed =

            performance.now() - state.start;

        if (elapsed >= CONFIG.hitDuration) {

            hitStates.delete(entity);

            return 0;

        }

        return 1 - elapsed / CONFIG.hitDuration;

    }


    // ======================================
    // DIBUJAR PERSONAJES CON EFECTOS
    // ======================================

    function drawCombatEntity(entity, renderer) {

        if (!combatActive()) {

            return renderer();

        }

        const offset = getAttackOffset(entity);
        const hit = getHitProgress(entity);

        let shakeX = 0;
        let shakeY = 0;

        if (

            entity === player &&
            performance.now() < shakeUntil

        ) {

            shakeX = (Math.random() - 0.5) * 3;
            shakeY = (Math.random() - 0.5) * 3;

        }

        ctx.save();

        try {

            ctx.translate(

                offset.x + shakeX,
                offset.y + shakeY

            );

            if (hit > 0) {

                ctx.filter =

                    "brightness(" +
                    (1 + hit * 0.8) +
                    ") saturate(" +
                    (1 + hit * 0.5) +
                    ")";

            }

            return renderer();

        } finally {

            ctx.restore();

        }

    }


    // ======================================
    // ANIMACION DE MUERTE
    // ======================================

    function animateDeath(enemy) {

        if (!combatActive()) return;

        defeatedEnemies.push({

            x: enemy.x,
            y: enemy.y,

            type: enemy.type,

            start: performance.now()

        });

        createParticles(

            enemy.x,
            enemy.y,
            "#b8c4d2",
            9

        );

        keepAnimating(CONFIG.deathDuration);

    }


    function drawDefeatedEnemies() {

        const now = performance.now();

        defeatedEnemies = defeatedEnemies.filter(

            enemy =>

                now - enemy.start <
                CONFIG.deathDuration

        );

        for (const enemy of defeatedEnemies) {

            if (!isVisible(enemy.x, enemy.y)) {

                continue;

            }

            const progress =

                (now - enemy.start) /
                CONFIG.deathDuration;

            const px = enemy.x * TILE_SIZE;
            const py = enemy.y * TILE_SIZE;

            ctx.save();

            ctx.globalAlpha = 1 - progress;

            ctx.translate(

                px + TILE_SIZE / 2,
                py + TILE_SIZE / 2

            );

            ctx.rotate(progress * 0.20);

            ctx.scale(

                1 - progress * 0.15,
                1 - progress * 0.45

            );

            drawDetailedSprite(

                ctx,

                enemy.type,

                -TILE_SIZE / 2,
                -TILE_SIZE / 2,

                TILE_SIZE

            );

            ctx.restore();

        }

    }


    // ======================================
    // EFECTOS DE CURACION
    // ======================================

    function checkHealing() {

        if (player.health > previousHealth) {

            createParticles(

                player.x,
                player.y,

                "#79e6a1",

                CONFIG.healParticles,

                true

            );

        }

        previousHealth = player.health;

    }


    // ======================================
    // ATAQUES DEL JUGADOR
    // ======================================

    const basePlayerAttack = playerAttack;

    playerAttack = function (enemy, ...args) {

        if (

            enemy &&
            enemy.health > 0 &&
            !gameOver

        ) {

            animateAttack(player, enemy);

        }

        return basePlayerAttack.call(

            this,
            enemy,
            ...args

        );

    };


    // ======================================
    // ATAQUES DE LOS ENEMIGOS
    // ======================================

    const baseEnemyAttack = enemyAttack;

    enemyAttack = function (enemy, ...args) {

        const validAttack =

            enemy &&
            enemy.health > 0 &&
            !gameOver;

        const healthBefore = player.health;

        if (validAttack) {

            animateAttack(enemy, player);

        }

        const result = baseEnemyAttack.call(

            this,
            enemy,
            ...args

        );

        if (validAttack) {

            if (player.health < healthBefore) {

                animateHit(player);

            } else if (

                player.health === healthBefore &&
                !gameOver

            ) {

                // Efecto visual de evasion.

                createParticles(

                    player.x,
                    player.y,
                    "#b9d8ef",
                    6

                );

            }

        }

        previousHealth = player.health;

        return result;

    };


    // ======================================
    // DAÑO Y GOLPES CRITICOS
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

            const critical = color === "#ffb347";

            animateHit(enemy, critical);

            if (enemy.health <= 0) {

                animateDeath(enemy);

            }

        }

        return result;

    };


    // ======================================
    // DIBUJAR JUGADOR
    // ======================================

    const baseDrawPlayer = drawPlayer;

    drawPlayer = function (...args) {

        return drawCombatEntity(

            player,

            () => baseDrawPlayer.apply(this, args)

        );

    };


    // ======================================
    // DIBUJAR ENEMIGOS
    // ======================================

    const baseDrawDraugr = drawDraugr;

    drawDraugr = function (enemy, ...args) {

        return drawCombatEntity(

            enemy,

            () => baseDrawDraugr.call(

                this,
                enemy,
                ...args

            )

        );

    };


    // ======================================
    // INTEGRACION GRAFICA
    // ======================================

    const baseDrawEnemies = drawEnemies;

    drawEnemies = function (...args) {

        if (combatActive()) {

            drawDefeatedEnemies();

        }

        return baseDrawEnemies.apply(this, args);

    };


    const baseDrawEffects = drawEffects;

    drawEffects = function (...args) {

        const result = baseDrawEffects.apply(

            this,
            args

        );

        if (combatActive()) {

            drawParticles();

        }

        return result;

    };


    // ======================================
    // INTEGRACION CON EL RENDERIZADO
    // ======================================

    const baseRender = render;

    render = function (...args) {

        if (previousDungeon !== dungeon) {

            resetCombat();

        }

        if (combatActive()) {

            checkHealing();

        } else {

            previousHealth = player.health;

        }

        return baseRender.apply(this, args);

    };


    // ======================================
    // BUCLE DE ANIMACION
    // ======================================

    function combatLoop(timestamp) {

        requestAnimationFrame(combatLoop);

        if (

            !combatActive() ||
            inventoryOpen ||
            document.hidden ||
            gameOver

        ) {

            return;

        }

        if (timestamp >= animationUntil) {

            return;

        }

        const interval = 1000 / CONFIG.fps;

        if (timestamp - lastFrame < interval) {

            return;

        }

        lastFrame = timestamp;

        render();

    }


    // ======================================
    // ACTIVAR O DESACTIVAR EFECTOS
    // ======================================

    document.addEventListener("keydown", event => {

        if (

            event.repeat ||
            inventoryOpen ||
            gameScreen !== "playing"

        ) {

            return;

        }

        if (event.key.toLowerCase() === "c") {

            CONFIG.enabled = !CONFIG.enabled;

            resetCombat();

            addLog(

                CONFIG.enabled

                    ? "Animaciones de combate activadas."
                    : "Animaciones de combate desactivadas."

            );

            render();

        }

    });


    // ======================================
    // INICIALIZACION
    // ======================================

    document.querySelectorAll(".version").forEach(

        label => {

            label.textContent =

                "v1.6.0 - Combat Animations";

        }

    );

    requestAnimationFrame(combatLoop);

    console.log(

        "Hlidskjalf v1.6.0: " +
        "animaciones de combate cargadas."

    );

})();

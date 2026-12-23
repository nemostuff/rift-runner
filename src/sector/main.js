import './style.css';
import { B } from './balance.js';
import { Simulation } from './simulation.js';
import { View } from './view.js';
import { UI, preferences, save } from './ui.js';
import { loadModels } from './actors.js';
import { Sound } from './audio.js';

const canvas = document.querySelector('#world');
const prefs = preferences();
const sound = new Sound(prefs);
const sim = new Simulation();
const keys = new Set();

let view;
let pendingDash = false;
let pendingPulse = false;
let fireButtonHeld = false;
let pointer = null;
let lastAim = null;

let accumulatedSeconds = 0;
let lastFrameTime = 0;
let hasUsedControls = false;

let debug = false;
const frameDurations = [];
let lastDebug = 0;

function resetInput() {
    keys.clear();
    pendingDash = false;
    pendingPulse = false;
    fireButtonHeld = false;
    accumulatedSeconds = 0;
}

function start(countdown) {
    sound.unlock();
    sound.stop();
    resetInput();
    lastAim = null;
    pointer = null;
    hasUsedControls = false;
    sim.reset(countdown);
    view.reset();
    ui.game();
}

function menu() {
    sound.stop();
    resetInput();
    sim.reset(false);
    sim.state = 'MENU';
    view.reset();
    ui.menu();
}

function pause() {
    if (!['PLAYING', 'COUNTDOWN', 'WAVE_CLEAR', 'EVAC'].includes(sim.state)) {
        return;
    }

    sim.pause();
    sound.stop();
    resetInput();
    ui.pause();
}

function resume() {
    resetInput();
    sim.resume();
    ui.game();
}

const ui = new UI(prefs, {
    start,
    menu,
    pause,
    resume,
    sound: (k) => sound.play(k),
    config: (k) => {
        if (k === 'quality') {
            view.config();
        }

        sound.update();
    },
});

function controls() {
    pause();
    ui.controls(resume);
}

addEventListener('keydown', (e) => {
    if (!view) {
        return;
    }

    if (e.code === 'Escape') {
        if (ui.screen === 'pause') {
            resume();
        } else if (ui.screen === 'game') {
            pause();
        } else if (['settings', 'controls', 'confirm'].includes(ui.screen)) {
            ui.back();
        } else if (ui.screen === 'credits') {
            menu();
        }

        return;
    }

    if (['F3', 'F4', 'F7'].includes(e.code)) {
        e.preventDefault();

        if (e.repeat) {
            return;
        }

        debug = e.code === 'F3' ? !debug : true;
        document.querySelector('#debug').hidden = !debug;
        lastDebug = -Infinity;

        if (e.code === 'F4') {
            view.shader = !view.shader;
        } else if (e.code === 'F7') {
            view.regenerate();
        }

        return;
    }

    if (debug && e.code === 'F6') {
        e.preventDefault();

        if (!e.repeat) {
            view.sun.visible = !view.sun.visible;
        }

        return;
    }

    if (ui.screen !== 'game') {
        return;
    }

    if (e.code === 'KeyH') {
        controls();
        return;
    }

    if (e.code === 'KeyC' && !e.repeat) {
        prefs.camera = prefs.camera === 'Follow' ? 'Tactical' : 'Follow';
        save(prefs);

        return;
    }

    if (sim.state !== 'PLAYING') {
        return;
    }

    if (['Space', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
    }

    keys.add(e.code);

    if (e.code === 'Space' && !e.repeat) {
        pendingDash = true;
    }

    if (e.code === 'KeyE' && !e.repeat) {
        pendingPulse = true;
    }

    if (['Space', 'KeyE', 'KeyJ', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        hasUsedControls = true;
    }
});

addEventListener('keyup', (e) => keys.delete(e.code));

addEventListener('pointerup', () => (fireButtonHeld = false));

canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0 && sim.state === 'PLAYING') {
        fireButtonHeld = true;
        hasUsedControls = true;
        pointer = [e.clientX, e.clientY];
    }
});

canvas.addEventListener('pointermove', (e) => {
    if (sim.state === 'PLAYING') {
        pointer = [e.clientX, e.clientY];
    }
});

addEventListener('blur', () => {
    resetInput();
    pause();
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        resetInput();
        pause();
    }
});

addEventListener('resize', () => view?.resize());

function readPlayerInput() {
    if (pointer) {
        lastAim = view.aim(...pointer) || lastAim;
    }

    const down = (...codes) => (codes.some((k) => keys.has(k)) ? 1 : 0);
    const next = {
        x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
        z: down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
        fire: fireButtonHeld || keys.has('KeyJ'),
        dash: pendingDash,
        pulse: pendingPulse,
        aim: lastAim,
    };
    pendingPulse = false;
    pendingDash = false;

    return next;
}

function frame(now) {
    const raw = lastFrameTime ? (now - lastFrameTime) / 1000 : 0;
    const dt = Math.min(0.1, Math.max(0, raw));
    lastFrameTime = now;

    if (!['PAUSED', 'MENU', 'VICTORY', 'DEFEAT'].includes(sim.state)) {
        // Limit catch-up after a slow frame so input stays responsive.
        accumulatedSeconds = Math.min(accumulatedSeconds + dt, 5 * B.step);

        while (accumulatedSeconds + 1e-9 >= B.step) {
            sim.tick(B.step, readPlayerInput());
            view.fixed(B.step);
            accumulatedSeconds -= B.step;

            for (let ev of sim.events) {
                view.event(ev);
                sound.play(ev.type);
            }

            sim.events.length = 0;

            if (['DEFEAT', 'VICTORY'].includes(sim.state)) {
                resetInput();
                ui.result(sim);
                break;
            }
        }
    }

    view.draw(sim, dt);

    if (ui.screen === 'game') {
        ui.hud(sim, !hasUsedControls && sim.time < 8 && sim.state === 'PLAYING');
    }

    if (raw > 0) {
        frameDurations.push(raw);

        if (frameDurations.length > 120) {
            frameDurations.shift();
        }
    }

    if (debug && now - lastDebug > 200) {
        lastDebug = now;
        const { calls, triangles } = view.renderer.info.render;
        const enemy = sim.enemies[0];
        const enemyStatus = enemy
            ? `${enemy.type} / ${enemy.state} / ${Math.max(0, enemy.timer).toFixed(2)} s`
            : 'No active drone';
        const totalSeconds = frameDurations.reduce((sum, seconds) => sum + seconds, 0);
        const fps = Math.round(frameDurations.length / totalSeconds);
        const velocity = [sim.can.vx, sim.can.vy, sim.can.vz]
            .map((v) => v.toFixed(2))
            .join(', ');
        document.querySelector('#debug').textContent = [
            `FPS ${fps}  ·  ${calls} draws  ·  ${triangles} triangles`,
            `Particles ${view.sparks.count}/640  ·  seed ${view.seed}`,
            `Canister velocity ${velocity}`,
            enemyStatus,
            `F4 energy shader: ${view.shader ? 'ON' : 'OFF'} · F6 key light · F7 new seed`,
        ].join('\n');
    }
}

async function boot() {
    ui.page(
        'loading',
        'Loading hangar',
        'Sector 07',
        '<p id="progress">Preparing local assets…</p>',
        [],
    );

    try {
        if (!canvas.getContext('webgl2')) {
            throw Error(
                'WebGL 2 unavailable. Enable hardware acceleration in your desktop browser.',
            );
        }

        await document.fonts.load('bold 16px Barlow');
        const assets = await loadModels((n) => {
            let el = document.querySelector('#progress');

            if (el) {
                el.textContent = n + ' / 4 models loaded';
            }
        });
        view = new View(canvas, assets, prefs);
        menu();
        view.renderer.setAnimationLoop(frame);

        if (
            import.meta.env.DEV &&
            new URLSearchParams(location.search).has('inspect')
        ) {
            window.rrInspect = { sim, view, ui, start, resume, pause, menu, frame };
        }
    } catch (e) {
        console.error(e);
        ui.page('error', 'Loading failed', 'Sector 07', '<p id="failure"></p>', [
            ['Retry', boot],
        ]);
        document.querySelector('#failure').textContent = e.message;
    }
}

boot();

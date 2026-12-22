import * as T from 'three';
import { heroActor, enemyActor, fitted } from './actors.js';
import { buildArena } from './arena.js';
import {
    piece,
    plate,
    disc,
    group,
    cube,
} from './geometry.js';
import { Sparks, ring } from './effects.js';
import { B, clamp } from './balance.js';
import { integrate, impulse, prop } from './physics.js';

export class View {
    constructor(canvas, assets, prefs) {
        this.canvas = canvas;
        this.prefs = prefs;
        this.renderer = new T.WebGLRenderer({
            canvas,
            antialias: true,
            powerPreference: 'high-performance',
        });
        const r = this.renderer;
        r.outputColorSpace = T.SRGBColorSpace;
        r.toneMapping = T.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.14;
        r.shadowMap.enabled = true;
        r.shadowMap.type = T.PCFSoftShadowMap;
        const scene = (this.scene = new T.Scene());
        scene.background = new T.Color(0x171f28);
        scene.fog = new T.FogExp2(0x202c36, 0.013);
        this.cam = new T.PerspectiveCamera(44, 1, 0.06, 115);
        const hemi = new T.HemisphereLight(0xe0edf7, 0x74808a, 1.7);
        const sun = (this.sun = new T.DirectionalLight(0xffe0ac, 2.65));
        sun.position.set(-10, 18, 9);
        sun.castShadow = true;
        Object.assign(sun.shadow.camera, {
            left: -21,
            right: 21,
            top: 19,
            bottom: -19,
            near: 0.1,
            far: 54,
        });
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.normalBias = 0.025;
        sun.shadow.bias = -0.00025;
        const rim = new T.DirectionalLight(0x86bfc9, 1.1);
        rim.position.set(6, 5, -9);
        this.doorLight = new T.PointLight(0xffcb78, 36, 12);
        this.doorLight.position.set(0, 2, -10);
        scene.add(hemi, sun, rim, this.doorLight);
        this.seed = 207;
        this.arena = buildArena(scene);
        this.hero = heroActor(scene, assets.hero);
        this.assets = assets;
        this.units = new Map();
        this.free = { scout: [], sentinel: [] };

        for (const [x, z] of [
            [-12, -7],
            [13, 8],
        ]) {
            const cable = fitted(assets.cables, 0.16, 2.55);
            cable.position.x += x;
            cable.position.z += z;
            scene.add(cable);
        }

        this.sparks = new Sparks(scene);
        this.pulse = ring(scene, 0x52d4c1);
        this.pulseAge = 1;
        this.time = 0;
        this.shader = true;
        this.shake = 0;
        this.shots = Array.from({ length: 96 }, () => {
            let m = piece(scene, cube, 0x70e5d8, 0, 0, 0, 0.075, 0.075, 0.56, true);
            m.visible = false;
            m.castShadow = false;

            return m;
        });
        this.enemyBolt = new T.MeshBasicMaterial({ color: 0xff7568 });
        this.heroBolt = this.shots[0].material;
        this.can = group(scene);
        piece(this.can, disc, 0xb78952, 0, 0, 0, 0.29, 0.52, 0.29);

        for (let y of [-0.2, 0.2]) {
            piece(this.can, disc, 0x384751, 0, y, 0, 0.31, 0.055, 0.31);
        }

        this.debris = Array.from({ length: 24 }, () => {
            let m = plate(scene, 0x8a7e68, 0, 0, 0, 0.14, 0.08, 0.16);
            m.visible = false;

            return { m, p: prop(0, 0, 1), ttl: 0 };
        });
        this.debrisIndex = 0;
        this.lerpTarget = new T.Vector3();
        this.look = new T.Vector3();
        this.want = new T.Vector3();
        this.ray = new T.Raycaster();
        this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
        this.tmp = new T.Vector3();
        this.config();
        this.resize();
        this.menuCam = true;
    }

    config() {
        const high = this.prefs.quality === 'High';
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, high ? 1.5 : 1));
        const size = high ? 2048 : 1024;

        if (this.sun.shadow.mapSize.x !== size) {
            this.sun.shadow.map?.dispose();
            this.sun.shadow.map = null;
            this.sun.shadow.mapSize.set(size, size);
        }

        this.resize();
    }

    resize() {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;
        this.renderer.setSize(w, h, false);
        this.cam.aspect = w / h;
        this.cam.updateProjectionMatrix();
    }

    aim(x, y) {
        this.ray.setFromCamera(
            {
                x: (x / this.canvas.clientWidth) * 2 - 1,
                y: 1 - (y / this.canvas.clientHeight) * 2,
            },
            this.cam,
        );
        const v = this.ray.ray.intersectPlane(this.floor, this.tmp);

        return v ? { x: v.x, z: v.z } : null;
    }

    regenerate() {
        this.arena.dispose();
        this.arena = buildArena(this.scene, { seed: ++this.seed });
    }

    reset() {
        this.sparks.reset();
        this.pulseAge = 1;
        this.shake = 0;
        this.debris.forEach((d) => {
            d.ttl = 0;
            d.m.visible = false;
        });

        for (const [id, o] of this.units) {
            o.actor.root.visible = false;
            this.free[o.type].push(o.actor);
        }

        this.units.clear();
    }

    event(ev) {
        const { type, x, z } = ev;
        const scale = this.prefs.reduced || this.prefs.quality === 'Low' ? 0.5 : 1;
        const bursts = {
            hit: 10,
            death: 20,
            dash: 12,
            pulse: 44,
            hurt: 12,
            fire: 3,
        };

        if (bursts[type]) {
            this.sparks.burst(
                x,
                type === 'pulse' ? 0.16 : 0.68,
                z,
                Math.ceil(bursts[type] * scale),
                ['dash', 'pulse', 'fire'].includes(type) ? 0x59d5bf : 0xffa164,
            );
        }

        if (type === 'pulse') {
            this.pulse.position.set(x, 0.05, z);
            this.pulseAge = 0;
        }

        if (['pulse', 'hurt'].includes(type)) {
            this.shake = 0.1;
        }

        if (type === 'death') {
            for (let i = 0; i < 4; i++) {
                const d = this.debris[this.debrisIndex++ % 24];
                d.p = prop(x, z, 1);
                d.p.r = 0.065;
                d.p.y = 0.6;
                impulse(
                    d.p,
                    (Math.random() - 0.5) * 5,
                    1 + Math.random() * 3,
                    (Math.random() - 0.5) * 5,
                );
                d.ttl = 2;
                d.m.visible = true;
            }
        }
    }

    fixed(dt) {
        for (const d of this.debris) {
            if (d.ttl > 0) {
                d.ttl -= dt;
                integrate(d.p, dt);
                d.m.position.set(d.p.x, d.p.y, d.p.z);
                d.m.rotation.x += d.p.vy * 0.07;
                d.m.visible = d.ttl > 0;
            }
        }
    }

    draw(s, dt) {
        const menu = s.state === 'MENU';
        const active = !['DEFEAT', 'VICTORY', 'PAUSED'].includes(s.state);
        const step = active ? dt : 0;
        const p = s.p;
        this.time += step;
        this.hero.pose(p, s.state === 'DEFEAT' ? dt : step, menu);
        this.pulseAge += step;
        this.pulse.visible = this.shader && this.pulseAge < 0.35;
        this.pulse.scale.setScalar(B.pulseRadius * Math.min(1, this.pulseAge / 0.28));
        let u = this.pulse.material.uniforms;
        u.uTime.value = this.time;
        u.uProgress.value = Math.min(0.99, this.pulseAge / 0.35);
        u.uOpacity.value = Math.min(1, (0.35 - this.pulseAge) / 0.07);
        this.sparks.update(step);

        if (p.dash > 0 && step && Math.random() < step * 40) {
            this.sparks.burst(p.x, 0.3, p.z, this.prefs.reduced ? 2 : 4, 0x55bdae);
        }

        let living = new Set();

        for (const e of s.enemies) {
            if (e.hp <= 0) {
                continue;
            }

            living.add(e.id);
            let o = this.units.get(e.id);

            if (!o) {
                const a =
                    this.free[e.type].pop() ||
                    enemyActor(this.scene, this.assets[e.type], e.type);
                o = { actor: a, type: e.type };
                this.units.set(e.id, o);
            }

            o.actor.update(e, this.time, this.shader);
        }

        for (const [id, o] of this.units) {
            if (!living.has(id)) {
                o.actor.root.visible = false;
                this.free[o.type].push(o.actor);
                this.units.delete(id);
            }
        }

        s.bolts.forEach((b, i) => {
            const m = this.shots[i];
            m.visible = b.live;

            if (b.live) {
                m.position.set(b.x, 0.66, b.z);
                m.rotation.y = Math.atan2(b.ax, b.az);
                m.material = b.team === 'hero' ? this.heroBolt : this.enemyBolt;
            }
        });
        this.can.position.set(s.can.x, s.can.y, s.can.z);
        const exit =
            s.state === 'VICTORY' ? 1 : s.state === 'EVAC' ? 1 - s.timer / 1.5 : 0;
        this.arena.update(exit);
        this.doorLight.intensity = 36 + exit * 110;

        if (menu) {
            this.want.set(p.x + 1.15, 1.32, p.z + 3.05);
            this.lerpTarget.set(p.x - 0.91, 0.88, p.z + 0.04);
        } else {
            const tactical = this.prefs.camera === 'Tactical';
            const x = p.x * 0.71;
            const z = p.z * 0.69;
            this.want.set(x, tactical ? 22 : 15.0, z + (tactical ? 9.4 : 11.2));
            this.lerpTarget.set(x + p.ax * 0.63, 0.25, z + p.az * 0.63);
        }

        const jump = this.menuCam !== menu || this.cam.position.lengthSq() === 0;
        const a = jump ? 1 : 1 - Math.exp(-dt * 10);
        this.menuCam = menu;
        this.cam.position.lerp(this.want, a);
        this.look.lerp(this.lerpTarget, a);
        this.shake = Math.max(0, this.shake - step);

        if (this.shake && !this.prefs.reduced && active) {
            this.cam.position.x += 0.045 * Math.sin(this.time * 113);
        }

        this.cam.lookAt(this.look);
        this.renderer.render(this.scene, this.cam);
    }
}

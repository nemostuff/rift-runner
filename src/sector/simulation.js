import { B, doors, clamp } from './balance.js';
import { move, hitCircle, obstruction, waypoint } from './collision.js';
import { prop, impulse, integrate } from './physics.js';

const unit = (x, z) => {
    const d = Math.hypot(x, z) || 1;
    return [x / d, z / d];
};

const approach = (a, b, rate) => a + clamp(b - a, -rate, rate);

export class Simulation {
    constructor() {
        this.bolts = Array.from({ length: 96 }, () => ({ live: false }));
        this.reset();
        this.state = 'MENU';
    }

    reset(countdown = true) {
        this.p = {
            x: 0,
            z: 7,
            r: B.radius,
            vx: 0,
            vz: 0,
            ax: 0,
            az: -1,
            hp: B.hp,
            ifr: 0,
            dash: 0,
            dashCD: 0,
            pulseCD: 0,
            fireCD: 0,
            flash: 0,
        };
        this.time = 0;
        this.wave = 0;
        this.kills = 0;
        this.score = 0;
        this.serial = 0;
        this.enemies = [];
        this.events = [];
        this.bolts.forEach((b) => (b.live = false));
        this.can = prop(2.5, 5.3);
        this.startWave();
        this.state = countdown ? 'COUNTDOWN' : 'PLAYING';
        this.timer = countdown ? 3 : 0;
    }

    startWave() {
        this.wave++;
        this.plan = [];
        const w = B.waves[this.wave - 1];

        for (let i = 0; i < w.scout; i++) {
            this.plan.push('scout');

            if (i < w.sentinel) {
                this.plan.push('sentinel');
            }
        }

        this.spawnCD = 0;
        this.state = 'PLAYING';
    }

    get remaining() {
        return this.plan.length + this.enemies.filter((e) => e.hp > 0).length;
    }

    pause() {
        if (['PLAYING', 'COUNTDOWN', 'WAVE_CLEAR', 'EVAC'].includes(this.state)) {
            this.beforePause = this.state;
            this.state = 'PAUSED';
        }
    }

    resume() {
        if (this.state === 'PAUSED') {
            this.state = this.beforePause;
        }
    }

    event(type, x, z) {
        this.events.push({ type, x, z });
    }

    spawn() {
        for (let i = 0; i < doors.length; i++) {
            const [x, z] = doors[(this.serial * 3 + i) % doors.length];

            if (
                Math.hypot(x - this.p.x, z - this.p.z) < 6 ||
                this.enemies.some(
                    (e) => e.hp > 0 && Math.hypot(x - e.x, z - e.z) < 1.25,
                )
            ) {
                continue;
            }

            const type = this.plan.shift();
            const cfg = B[type];
            this.enemies.push({
                id: ++this.serial,
                type,
                x,
                z,
                hp: cfg.hp,
                r: cfg.radius,
                state: 'SPAWN',
                timer: B.spawnWarning,
                ax: 0,
                az: 1,
                flash: 0,
            });

            return true;
        }

        return false;
    }

    bolt(team, x, z, ax, az) {
        const b = this.bolts.find((v) => !v.live);

        if (!b) {
            return;
        }

        Object.assign(b, {
            live: true,
            team,
            x,
            z,
            ax,
            az,
            ttl: team === 'hero' ? B.boltTTL : 2.7,
        });
        this.event(team === 'hero' ? 'fire' : 'hostile', x, z);
    }

    hurt(amount) {
        let p = this.p;

        if (p.ifr > 0 || p.dash > 0 || this.state !== 'PLAYING') {
            return;
        }

        p.hp = Math.max(0, p.hp - amount);
        p.ifr = B.invulnerability;
        p.flash = 0.12;
        this.event('hurt', p.x, p.z);

        if (!p.hp) {
            this.state = 'DEFEAT';
            this.event('defeat', p.x, p.z);
        }
    }

    hit(e, dmg, ax, az) {
        if (e.hp <= 0 || e.state === 'SPAWN') {
            return;
        }

        e.hp = Math.max(0, e.hp - dmg);
        e.flash = 0.075;
        move(e, ax * 0.12, az * 0.12);
        this.event('hit', e.x, e.z);

        if (e.hp === 0) {
            e.state = 'DEAD';
            this.kills++;
            this.score += B[e.type].points;
            this.event('death', e.x, e.z);
        }
    }

    pulse() {
        let p = this.p;

        if (p.pulseCD > 0) {
            return;
        }

        p.pulseCD = B.pulseCooldown;
        this.event('pulse', p.x, p.z);

        for (const e of this.enemies) {
            const dx = e.x - p.x;
            const dz = e.z - p.z;

            if (Math.hypot(dx, dz) <= B.pulseRadius) {
                this.hit(e, B.pulseDamage, ...unit(dx, dz));
            }
        }

        this.bolts.forEach((b) => {
            if (
                b.team === 'enemy' &&
                Math.hypot(b.x - p.x, b.z - p.z) <= B.pulseRadius
            ) {
                b.live = false;
            }
        });

        if (Math.hypot(this.can.x - p.x, this.can.z - p.z) <= B.pulseRadius) {
            const [x, z] = unit(this.can.x - p.x, this.can.z - p.z);
            impulse(this.can, x * 8, 8, z * 8);
        }
    }

    tick(dt, input = {}) {
        if (['MENU', 'DEFEAT', 'VICTORY', 'PAUSED'].includes(this.state)) {
            return;
        }

        if (this.state !== 'PLAYING') {
            this.timer -= dt;

            if (this.timer <= 1e-8) {
                if (this.state === 'WAVE_CLEAR') {
                    this.startWave();
                } else if (this.state === 'EVAC') {
                    this.state = 'VICTORY';
                } else {
                    this.state = 'PLAYING';
                }
            }

            return;
        }

        const p = this.p;
        this.time += dt;

        for (const k of ['ifr', 'dashCD', 'pulseCD', 'fireCD', 'flash']) {
            p[k] = Math.max(0, p[k] - dt);
        }

        const [mx, mz] = unit(input.x || 0, input.z || 0);
        let aim = input.aim;

        if (!aim && input.fire) {
            const nearest = this.enemies
                .filter((e) => e.hp && e.state !== 'SPAWN')
                .sort(
                    (a, b) =>
                        Math.hypot(a.x - p.x, a.z - p.z) -
                        Math.hypot(b.x - p.x, b.z - p.z),
                )[0];

            if (nearest) {
                aim = nearest;
            }
        }

        if (aim && Math.hypot(aim.x - p.x, aim.z - p.z) > 0.01) {
            [p.ax, p.az] = unit(aim.x - p.x, aim.z - p.z);
        }

        if (input.dash && p.dashCD <= 1e-8) {
            p.dash = B.dashDuration;
            p.dashCD = B.dashCooldown;
            p.dx = mx || mz ? mx : p.ax;
            p.dz = mx || mz ? mz : p.az;
            this.event('dash', p.x, p.z);
        }

        if (p.dash > 0) {
            const d = (Math.min(dt, p.dash) * B.dashDistance) / B.dashDuration;
            move(p, p.dx * d, p.dz * d);
            p.dash = Math.max(0, p.dash - dt);
            p.ifr = Math.max(p.ifr, dt);
            p.vx = p.vz = 0;
        } else {
            const rate = (mx || mz ? B.acceleration : B.braking) * dt;
            p.vx = approach(p.vx, mx * B.speed, rate);
            p.vz = approach(p.vz, mz * B.speed, rate);
            move(p, p.vx * dt, p.vz * dt);
        }

        if (input.fire && p.fireCD <= 1e-8) {
            p.fireCD = B.fireInterval;
            this.bolt('hero', p.x, p.z, p.ax, p.az);
        }

        if (input.pulse) {
            this.pulse();
        }

        this.enemies = this.enemies.filter((e) => e.hp > 0);
        this.spawnCD -= dt;

        if (
            this.plan.length &&
            this.spawnCD <= 0 &&
            this.enemies.length < B.waves[this.wave - 1].cap &&
            this.spawn()
        ) {
            this.spawnCD = B.waves[this.wave - 1].interval;
        }

        for (const e of this.enemies) {
            if (this.state !== 'PLAYING') {
                break;
            }

            this.enemy(e, dt);
        }

        if (this.state !== 'PLAYING') {
            return;
        }

        for (const b of this.bolts) {
            if (!b.live) {
                continue;
            }

            const d = (b.team === 'hero' ? B.boltSpeed : 8) * dt;
            const dx = b.ax * d;
            const dz = b.az * d;
            let first = obstruction(b.x, b.z, dx, dz);
            let target = null;
            const bodies = b.team === 'hero' ? this.enemies : [p];

            for (const body of bodies) {
                if (body.hp <= 0 || body.state === 'SPAWN') {
                    continue;
                }

                const hit = hitCircle(b.x, b.z, dx, dz, body);

                if (hit < first) {
                    first = hit;
                    target = body;
                }
            }

            b.x += dx * Math.min(1, first);
            b.z += dz * Math.min(1, first);
            b.ttl -= dt;

            if (target === p) {
                this.hurt(B.hostileDamage);
            } else if (target) {
                this.hit(target, 1, b.ax, b.az);
            }

            if (
                first !== Infinity ||
                b.ttl <= 0 ||
                Math.abs(b.x) > 15 ||
                Math.abs(b.z) > 12
            ) {
                b.live = false;
            }

            if (this.state === 'DEFEAT') {
                return;
            }
        }

        const can = this.can;
        const dx = can.x - p.x;
        const dz = can.z - p.z;

        if (can.y < 0.8 && Math.hypot(dx, dz) < 0.68) {
            let [x, z] = unit(dx, dz);
            impulse(can, x * 0.5, 0.05, z * 0.5);
        }

        integrate(can, dt);

        if (!this.remaining) {
            this.bolts.forEach((b) => (b.live = false));

            if (this.wave === 3) {
                this.state = 'EVAC';
                this.timer = 1.5;
                this.event('victory', 0, -11);
            } else {
                this.state = 'WAVE_CLEAR';
                this.timer = B.intermission;
                p.hp = Math.min(B.hp, p.hp + B.heal);
                this.event('clear', 0, 0);
            }
        }
    }

    enemy(e, dt) {
        const p = this.p;
        const cfg = B[e.type];
        const dx = p.x - e.x;
        const dz = p.z - e.z;
        const dist = Math.hypot(dx, dz);
        e.timer -= dt;
        e.flash = Math.max(0, e.flash - dt);

        if (e.state === 'SPAWN' || e.state === 'RECOVER') {
            if (e.timer <= 0) {
                e.state = 'SEEK';
            }

            return;
        }

        if (e.state === 'TELEGRAPH') {
            if (e.timer <= 0) {
                e.state = 'ATTACK';
            }

            return;
        }

        if (e.state === 'ATTACK') {
            if (e.type === 'scout') {
                if (dist < 1.45) {
                    this.hurt(B.contact);
                }
            } else if (obstruction(e.x, e.z, e.ax * dist, e.az * dist) === Infinity) {
                this.bolt('enemy', e.x, e.z, e.ax, e.az);
            }

            e.state = 'RECOVER';
            e.timer = e.type === 'scout' ? 0.36 : 2;

            return;
        }

        const visible = obstruction(e.x, e.z, dx, dz) === Infinity;

        if (
            visible &&
            (e.type === 'scout' ? dist < 1.02 : dist >= 5.9 && dist <= 8.4)
        ) {
            [e.ax, e.az] = unit(dx, dz);
            e.state = 'TELEGRAPH';
            e.timer = cfg.windup;
            this.event('charge', e.x, e.z);

            return;
        }

        const dest = waypoint(e, p);
        let [vx, vz] = unit(dest.x - e.x, dest.z - e.z);

        if (e.type === 'sentinel' && visible && dist < 5.9) {
            vx = -vx;
            vz = -vz;
        }

        for (const other of this.enemies) {
            if (other === e || !other.hp) {
                continue;
            }

            const sx = e.x - other.x;
            const sz = e.z - other.z;
            const d = Math.hypot(sx, sz);
            const range = e.r + other.r + 0.32;

            if (d > 0.001 && d < range) {
                vx += (sx / d) * (range - d) * 2;
                vz += (sz / d) * (range - d) * 2;
            }
        }

        const [x, z] = unit(vx, vz);
        move(e, x * cfg.speed * dt, z * cfg.speed * dt);
        [e.ax, e.az] = unit(dx, dz);
    }
}

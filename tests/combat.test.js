import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/sector/simulation.js';
import { B, seedRandom } from '../src/sector/balance.js';
import { hitCircle, hitBox, move } from '../src/sector/collision.js';
import { integrate, impulse, prop } from '../src/sector/physics.js';
import { panel } from '../src/sector/geometry.js';

const game = () => {
    let s = new Simulation();
    s.reset(false);

    return s;
};

test('T03 diagonal movement is normalized across 30/60 render cadence', () => {
    for (let hz of [30, 60]) {
        const s = game();

        for (let f = 0; f < hz; f++) {
            for (let i = 0; i < 60 / hz; i++) {
                s.tick(B.step, { x: 1, z: -1 });
            }
        }

        assert.ok(Math.abs(Math.hypot(s.p.x, s.p.z - 7) - 5.0) < 0.25);
    }
});

test('T04 held fire yields five shots in one second', () => {
    let s = game();

    for (let i = 0; i < 60; i++) {
        s.tick(B.step, { fire: true, aim: { x: 0, z: -10 } });
    }

    assert.equal(s.events.filter((e) => e.type === 'fire').length, 5);
});

test('T05 dash stops at boundaries and cargo, grants immunity', () => {
    let s = game();
    s.p.x = 6;
    s.p.z = -1;

    for (let i = 0; i < 16; i++) {
        s.tick(B.step, { z: -1, dash: i === 0 });
    }

    assert.ok(s.p.z >= -3 + 0.92 + 0.4);
    s.p.dash = 0.15;
    s.hurt(10);
    assert.equal(s.p.hp, 100);
    let b = { x: 14, z: 0, r: 0.42 };
    move(b, 30, 0);
    assert.equal(b.x, 14.58);
});

test('T06 pulse applies three damage and removes hostile bolts only in range', () => {
    let s = game();
    s.enemies = [2, 6].map((d, i) => ({
        id: i,
        type: 'sentinel',
        hp: 4,
        state: 'SEEK',
        r: 0.65,
        x: d,
        z: 7,
    }));
    s.bolt('enemy', 2, 7, 0, 1);
    s.bolt('enemy', 8, 7, 0, 1);
    s.pulse();
    s.pulse();
    assert.deepEqual(
        s.enemies.map((e) => e.hp),
        [1, 4],
    );
    assert.deepEqual(
        s.bolts.slice(0, 2).map((e) => e.live),
        [false, true],
    );
});

test('T07 and T11 damage is gated, defeat is terminal', () => {
    let s = game();
    s.hurt(8);
    s.hurt(8);
    assert.equal(s.p.hp, 92);
    s.p.ifr = 0;
    s.hurt(200);
    s.hurt(10);
    assert.equal(s.state, 'DEFEAT');
    assert.equal(s.events.filter((e) => e.type === 'defeat').length, 1);
});

test('T08–10 schedules, telegraph, active caps, healing and exact score', () => {
    let s = game();
    let counts = [0, 0, 0];
    let types = { scout: 0, sentinel: 0 };
    let seen = new Set();
    s.p.hp = 92;

    for (let i = 0; i < 18000 && s.state !== 'VICTORY'; i++) {
        s.tick(B.step, {});
        assert.ok(s.enemies.filter((e) => e.hp > 0).length <= B.waves[s.wave - 1].cap);

        for (let e of s.enemies) {
            if (!seen.has(e.id)) {
                seen.add(e.id);
                counts[s.wave - 1]++;
                types[e.type]++;
                assert.ok(Math.hypot(e.x - s.p.x, e.z - s.p.z) >= 6);
            }

            if (e.state !== 'SPAWN') {
                s.hit(e, 8, 0, 0);
                s.hit(e, 8, 0, 0);
            }
        }
    }

    assert.deepEqual(counts, [5, 8, 11]);
    assert.deepEqual(types, { scout: 18, sentinel: 6 });
    assert.equal(s.score, 3000);
    assert.equal(s.kills, 24);
    assert.equal(s.state, 'VICTORY');
    assert.equal(s.p.hp, 100);
});

test('T12 paused state freezes even over five seconds; T13 restart x10', () => {
    let s = game();

    for (let n = 0; n < 10; n++) {
        s.tick(B.step, { fire: true, dash: true });
        s.pause();
        const snap = JSON.stringify(s);

        for (let i = 0; i < 300; i++) {
            s.tick(B.step, { fire: true });
        }

        assert.equal(JSON.stringify(s), snap);
        s.resume();
        s.reset(false);
        assert.equal(s.score + s.kills + s.p.dashCD, 0);
        assert.equal(s.p.hp, 100);
        assert.equal(s.remaining, 5);
        assert.ok(s.bolts.every((b) => !b.live));
    }
});

test('T16 segment selects earliest impact including fast bolts', () => {
    assert.equal(hitBox(0, 0, 10, 0, { x: 5, z: 0, w: 1, d: 1 }), 0.4);
    assert.equal(hitCircle(0, 0, 10, 0, { x: 8, z: 0, r: 1 }), 0.7);
});

test('T17 impulse divided by mass, floor settles', () => {
    let p = prop(0, 0);
    impulse(p, 4, 6, 0);
    assert.equal(p.vx, 2);

    for (let i = 0; i < 600; i++) {
        integrate(p, B.step);
    }

    assert.ok(p.x > 0 && p.y >= p.r && p.vx < 0.01);
});

test('T20 panel UV, bounds, normals and seeded detail', () => {
    let g = panel(3, 0.08, 2);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.max.x, 1.5);
    assert.equal(g.attributes.normal.getY(0), 1);
    assert.equal(g.attributes.position.count, g.attributes.uv.count);
    const a = seedRandom(207);
    const b = seedRandom(207);
    const c = seedRandom(208);
    assert.equal(a(), b());
    assert.notEqual(a(), c());
});

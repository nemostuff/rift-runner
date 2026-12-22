export const B = Object.freeze({
    step: 1 / 60,
    hp: 100,
    speed: 5.2,
    acceleration: 35,
    braking: 45,
    radius: 0.42,
    dashDistance: 4,
    dashDuration: 0.22,
    dashCooldown: 1.3,
    pulseRadius: 4.7,
    pulseDamage: 3,
    pulseCooldown: 6,
    fireInterval: 0.2,
    boltSpeed: 25,
    boltTTL: 1.4,
    invulnerability: 0.65,
    contact: 8,
    hostileDamage: 10,
    halfX: 15,
    halfZ: 12,
    spawnWarning: 0.8,
    intermission: 3,
    heal: 20,
    scout: { hp: 2, speed: 3, radius: 0.4, points: 100, windup: 0.25 },
    sentinel: { hp: 4, speed: 1.8, radius: 0.65, points: 200, windup: 0.6 },
    waves: [
        { scout: 5, sentinel: 0, cap: 5, interval: 0.65 },
        { scout: 6, sentinel: 2, cap: 6, interval: 0.65 },
        { scout: 7, sentinel: 4, cap: 8, interval: 0.55 },
    ],
});

export const doors = [
    [-11, -10.8],
    [0, -10.8],
    [11, -10.8],
    [-13.8, 0],
    [13.8, 0],
];

export const cargo = [
    [-6, -3],
    [6, -3],
    [-10, 6],
    [10, 6],
].map(([x, z]) => ({ x, z, w: 1.3, d: 0.92 }));

export function seedRandom(seed) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function turn(a, b, s) {
    return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * s;
}

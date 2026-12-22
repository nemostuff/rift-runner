import { clamp } from './balance.js';

export function prop(x, z, mass = 2) {
    return { x, z, y: 0.25, vx: 0, vy: 0, vz: 0, r: 0.25, mass };
}

export function impulse(p, x, y, z) {
    p.vx += x / p.mass;
    p.vy += y / p.mass;
    p.vz += z / p.mass;
}

export function integrate(p, dt) {
    p.vy -= 9.81 * dt;
    p.y += p.vy * dt;
    p.x = clamp(p.x + p.vx * dt, -14.7, 14.7);
    p.z = clamp(p.z + p.vz * dt, -11.7, 11.7);

    if (p.y <= p.r) {
        p.y = p.r;
        p.vy = Math.abs(p.vy) < 0.3 ? 0 : Math.abs(p.vy) * 0.4;
        const damp = Math.exp(-2.5 * dt);
        p.vx *= damp;
        p.vz *= damp;
    }
}

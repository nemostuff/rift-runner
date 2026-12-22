import { B, cargo, clamp } from './balance.js';

export function move(body, dx, dz) {
    const length = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(length / 0.18));

    for (let i = 0; i < steps; i++) {
        for (const [axis, delta, max] of [
            ['x', dx, B.halfX],
            ['z', dz, B.halfZ],
        ]) {
            const old = body[axis];
            body[axis] = clamp(old + delta / steps, -max + body.r, max - body.r);

            for (const box of cargo) {
                const nx = clamp(body.x, box.x - box.w, box.x + box.w);
                const nz = clamp(body.z, box.z - box.d, box.z + box.d);

                if ((body.x - nx) ** 2 + (body.z - nz) ** 2 < body.r ** 2 - 1e-8) {
                    body[axis] = old;
                    break;
                }
            }
        }
    }
}

export function hitBox(x, z, dx, dz, b, margin = 0) {
    let near = 0;
    let far = 1;

    for (const [v, d, c, r] of [
        [x, dx, b.x, b.w + margin],
        [z, dz, b.z, b.d + margin],
    ]) {
        if (Math.abs(d) < 1e-9) {
            if (Math.abs(v - c) > r) {
                return Infinity;
            }

            continue;
        }

        let a = (c - r - v) / d;
        let f = (c + r - v) / d;

        if (a > f) {
            [a, f] = [f, a];
        }

        near = Math.max(near, a);
        far = Math.min(far, f);

        if (near > far) {
            return Infinity;
        }
    }

    return near;
}

export function hitCircle(x, z, dx, dz, body) {
    const ox = x - body.x;
    const oz = z - body.z;
    const a = dx * dx + dz * dz;
    const c = ox * ox + oz * oz - body.r * body.r;

    if (c <= 0) {
        return 0;
    }

    if (!a) {
        return Infinity;
    }

    const b = ox * dx + oz * dz;
    const disc = b * b - a * c;

    if (disc < 0) {
        return Infinity;
    }

    let t = (-b - Math.sqrt(disc)) / a;

    return t >= 0 && t <= 1 ? t : Infinity;
}

export function obstruction(x, z, dx, dz, margin = 0) {
    return Math.min(...cargo.map((b) => hitBox(x, z, dx, dz, b, margin)));
}

export function waypoint(e, p) {
    const dx = p.x - e.x;
    const dz = p.z - e.z;
    let closest = Infinity;
    let block = null;

    for (const b of cargo) {
        const t = hitBox(e.x, e.z, dx, dz, b, e.r + 0.04);

        if (t < closest) {
            closest = t;
            block = b;
        }
    }

    if (!block) {
        e.corner = null;
        return p;
    }

    if (
        e.corner &&
        Math.hypot(e.corner.x - e.x, e.corner.z - e.z) > 0.24 &&
        obstruction(e.x, e.z, e.corner.x - e.x, e.corner.z - e.z, e.r) === Infinity
    ) {
        return e.corner;
    }

    let best = Infinity;
    let target = p;

    for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
            let x = block.x + a * (block.w + e.r + 0.28);
            let z = block.z + b * (block.d + e.r + 0.28);

            if (obstruction(e.x, e.z, x - e.x, z - e.z, e.r) !== Infinity) {
                continue;
            }

            let cost =
                Math.hypot(x - e.x, z - e.z) +
                Math.hypot(x - p.x, z - p.z) +
                (obstruction(x, z, p.x - x, p.z - z, e.r) < Infinity ? 2 : 0);

            if (cost < best) {
                best = cost;
                target = { x, z };
            }
        }
    }

    e.corner = target === p ? null : target;

    return target;
}

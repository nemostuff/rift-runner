import * as T from 'three';

// Indexed extruded octagon. Separate cap and side vertices preserve hard edge normals.
export function panel(w = 1, h = 0.1, d = 1, ch = 0.12) {
    const a = w / 2;
    const b = d / 2;
    const c = Math.min(ch, a * 0.66, b * 0.66);
    const edge = [
        [-a + c, -b],
        [-a, -b + c],
        [-a, b - c],
        [-a + c, b],
        [a - c, b],
        [a, b - c],
        [a, -b + c],
        [a - c, -b],
    ];
    const xyz = [];
    const uv = [];
    const indices = [];

    for (let top of [true, false]) {
        const start = xyz.length / 3;

        for (const [x, z] of edge) {
            xyz.push(x, top ? h / 2 : -h / 2, z);
            uv.push(x / w + 0.5, z / d + 0.5);
        }

        for (let i = 1; i < 7; i++) {
            indices.push(start, start + (top ? i : i + 1), start + (top ? i + 1 : i));
        }
    }

    for (let i = 0; i < 8; i++) {
        let j = (i + 1) % 8;
        let n = xyz.length / 3;

        for (let [k, y] of [
            [i, -h / 2],
            [j, -h / 2],
            [j, h / 2],
            [i, h / 2],
        ]) {
            xyz.push(edge[k][0], y, edge[k][1]);
        }

        uv.push(0, 0, 1, 0, 1, 1, 0, 1);
        indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }

    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.addGroup(0, 36, 0);
    g.addGroup(36, 48, 0);
    g.computeVertexNormals();

    return g;
}

const materials = new Map();

export function mat(c, glow = false) {
    let key = c + ':' + glow;

    if (!materials.has(key)) {
        materials.set(
            key,
            glow
                ? new T.MeshBasicMaterial({ color: c })
                : new T.MeshStandardMaterial({
                      color: c,
                      roughness: 0.66,
                      metalness: 0.23,
                  }),
        );
    }

    return materials.get(key);
}

export const cube = new T.BoxGeometry(),
    disc = new T.CylinderGeometry(1, 1, 1, 16),
    hull = panel(1, 1, 1, 0.16);

export function piece(p, g, c, x, y, z, sx = 1, sy = 1, sz = 1, glow = false) {
    const m = new T.Mesh(g, mat(c, glow));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = !glow;
    m.receiveShadow = true;
    p.add(m);

    return m;
}

export const plate = (p, c, x, y, z, w, h, d) => piece(p, hull, c, x, y, z, w, h, d);

export const box = (p, c, x, y, z, w, h, d) => piece(p, cube, c, x, y, z, w, h, d);

export const group = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);

    return g;
};

export function label(
    parent,
    text,
    x,
    y,
    z,
    w,
    h,
    flat = false,
    color = '#d8d9d0',
    bg = null,
) {
    let canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    let ctx = canvas.getContext('2d');

    if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 768, 192);
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 150px "Barlow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 384, 101, 740);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;

    const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
        }),
    );
    m.position.set(x, y, z);

    if (flat) {
        m.rotation.x = -Math.PI / 2;
    }

    parent.add(m);

    return m;
}

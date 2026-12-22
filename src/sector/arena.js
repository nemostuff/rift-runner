import { InstancedMesh } from 'three';

import { cargo, doors, seedRandom } from './balance.js';
import {
    box,
    cube,
    disc,
    group,
    label,
    panel,
    piece,
    plate,
} from './geometry.js';

// Mesh statis dengan geometri dan material yang sama bisa digambar sekaligus.
function batchStaticMeshes(parent) {
    parent.updateWorldMatrix(true, true);

    const meshesBySurface = new Map();

    for (const mesh of parent.children) {
        if (!mesh.isMesh || mesh.userData.moving || mesh.material.map) {
            continue;
        }

        const surfaceKey = mesh.geometry.uuid + mesh.material.uuid;

        if (!meshesBySurface.has(surfaceKey)) {
            meshesBySurface.set(surfaceKey, []);
        }

        meshesBySurface.get(surfaceKey).push(mesh);
    }

    for (const meshes of meshesBySurface.values()) {
        if (meshes.length < 2) {
            continue;
        }

        const [firstMesh] = meshes;
        const instances = new InstancedMesh(
            firstMesh.geometry,
            firstMesh.material,
            meshes.length,
        );

        meshes.forEach((mesh, index) => {
            mesh.updateMatrix();
            instances.setMatrixAt(index, mesh.matrix);
            parent.remove(mesh);
        });

        instances.castShadow = firstMesh.castShadow;
        instances.receiveShadow = true;
        parent.add(instances);
    }
}

export function buildArena(
    scene,
    { seed = 207, width = 30, depth = 24, spacing = 3, pillars = 8 } = {},
) {
    const root = group(scene);
    const staticArt = group(root);
    const rng = seedRandom(seed);
    const dark = 0x262d34;
    const steel = 0x55616a;
    const edge = 0x818b8b;
    const orange = 0xc18440;
    // Lantai hanggar dan panel modular.
    box(staticArt, 0x1b242a, 0, -0.31, 0, width + 1, 0.57, depth + 1);
    const floor = panel(spacing - 0.022, 0.08, spacing - 0.022, 0.1);

    for (let i = 0; i < width / spacing; i++) {
        for (let j = 0; j < depth / spacing; j++) {
            let x = -width / 2 + spacing * (i + 0.5);
            let z = -depth / 2 + spacing * (j + 0.5);
            piece(
                staticArt,
                floor,
                [0x546068, 0x515d65, 0x566169, 0x59636a][Math.floor(rng() * 4)],
                x,
                -0.04,
                z,
            );

            for (let n of [-1, 1]) {
                piece(
                    staticArt,
                    disc,
                    0x39434a,
                    x + n * 1.32,
                    0.005,
                    z + 1.32,
                    0.043,
                    0.009,
                    0.043,
                );
            }
        }
    }

    // Marka jalur dan goresan pada lantai.
    for (const x of [-14.3, 14.3, -3.5, 3.5]) {
        for (let z = -11; z < 12; z += 2.2) {
            box(
                staticArt,
                Math.abs(x) > 10 ? orange : 0x737c7d,
                x,
                0.013,
                z,
                0.074,
                0.012,
                Math.abs(x) > 10 ? 1.86 : 1.15,
            );
        }
    }

    for (const z of [-10.8, 10.8]) {
        for (let x = -13.8; x < 15; x += 1.65) {
            box(staticArt, 0x8d805f, x, 0.014, z, 1.24, 0.012, 0.08);
        }
    }

    for (let k = 0; k < 180; k++) {
        const x = (rng() - 0.5) * 29;
        const z = (rng() - 0.5) * 23;
        box(staticArt, 0x61696a, x, 0.012, z, 0.015, 0.009, 0.06 + rng() * 0.22).rotation.y =
            rng() * 0.9;
    }

    label(root, '07', -1.5, 0.025, 2.9, 4.5, 2.5, true, '#969c95');
    label(root, 'SERVICE  /  BAY', -1.5, 0.027, 4.53, 4.2, 0.42, true, '#879598');

    for (const { x, z } of cargo) {
        plate(staticArt, dark, x, 0.12, z, 2.62, 0.21, 1.85);
        plate(staticArt, 0x8b795f, x, 0.66, z, 2.53, 0.95, 1.73);
        plate(staticArt, 0xa4967a, x, 1.17, z, 2.59, 0.15, 1.81);

        for (const s of [-1, 1]) {
            box(staticArt, steel, x + s * 0.85, 0.69, z, 0.14, 1.19, 1.86);
            box(staticArt, dark, x + s * 0.85, 1.29, z, 0.22, 0.07, 0.38);
        }

        label(root, 'CARGO', x, 0.7, z + 0.87, 0.8, 0.22);
    }

    // Dinding utara, jendela, dan saluran utilitas.
    box(staticArt, dark, 0, 1.65, -12.65, 31, 3.4, 0.62);

    for (let x = -14; x <= 14; x += 2) {
        plate(staticArt, steel, x, 1.35, -12.25, 1.89, 2.53, 0.24);
        box(staticArt, 0x37434b, x, 2.91, -12.22, 1.88, 0.29, 0.3);
        box(staticArt, 0x76888a, x, 1.8, -12.09, 1.39, 0.14, 0.03);
    }

    for (let x of [-7.4, 7.4]) {
        box(staticArt, 0x101d2b, x, 2.04, -12.08, 4.1, 1.12, 0.11);

        for (let i = 0; i < 25; i++) {
            piece(
                staticArt,
                cube,
                0xbccbd6,
                x + (rng() - 0.5) * 3.9,
                1.6 + rng() * 0.92,
                -12,
                0.015 + rng() * 0.025,
                0.025,
                0.015,
                true,
            );
        }

        box(staticArt, steel, x, 2.05, -11.98, 0.13, 1.2, 0.13);
    }

    for (const side of [-1, 1]) {
        box(staticArt, dark, side * 15.25, 0.55, 0, 0.45, 1.12, 24.4);

        for (let i = 0; i < pillars; i++) {
            const z = -10.6 + i * (21.2 / (pillars - 1));
            box(staticArt, steel, side * 15.05, 1, z, 0.55, 2, 0.47);
            box(staticArt, edge, side * 15, 1.85, z, 0.64, 0.17, 0.58);
        }

        for (let y of [0.62, 1.14]) {
            box(staticArt, edge, side * 15, y, 0, 0.1, 0.1, 23.9);
        }
    }

    for (let y of [3.38, 3.64]) {
        box(staticArt, edge, 0, y, -12.24, 30, 0.14, 0.14);
    }

    for (let x of [-13, -8, -3, 3, 8, 13]) {
        box(staticArt, dark, x, 3.67, -12.06, 1.8, 0.28, 0.46);
        piece(staticArt, cube, 0xffdfa4, x, 3.57, -11.88, 1.45, 0.085, 0.15, true);
    }

    const evacuationDoorPanels = [];

    for (const [x, z] of doors) {
        const side = Math.abs(x) > 13;
        const gate = group(root, x, 0, side ? z : -11.91);
        gate.rotation.y = side ? (-Math.sign(x) * Math.PI) / 2 : 0;
        box(gate, dark, 0, 1.44, 0, 3.22, 2.91, 0.48);

        for (let s of [-1, 1]) {
            box(gate, steel, s * 1.5, 1.53, 0.15, 0.29, 3.05, 0.59);
            let leaf = plate(gate, 0x657178, s * 0.66, 1.27, 0.28, 1.27, 2.49, 0.18);

            // Daun pintu evakuasi harus tetap bisa bergerak sendiri.
            if (x === 0) {
                evacuationDoorPanels.push(leaf);
                leaf.userData.moving = true;
            }

            for (let k = 0; k < 3; k++) {
                box(gate, orange, s * 1.5, 0.45 + k * 0.49, 0.46, 0.25, 0.16, 0.06);
            }
        }

        box(gate, steel, 0, 2.94, 0.15, 3.41, 0.29, 0.66);
        piece(gate, cube, 0xf6b667, 0, 2.83, 0.5, 0.83, 0.11, 0.06, true);
        batchStaticMeshes(gate);

        for (let k = 0; k < 8; k++) {
            const warningStripe = box(
                staticArt,
                orange,
                x + (side ? 0 : (k - 3.5) * 0.35),
                0.019,
                side ? z + (k - 3.5) * 0.35 : -10.94,
                0.16,
                0.015,
                0.61,
            );
            warningStripe.rotation.y = (side ? Math.PI / 2 : 0) + 0.55;
        }
    }

    label(
        root,
        'EVAC   /   07',
        0,
        3.45,
        -11.8,
        3.5,
        0.43,
        false,
        '#f4d992',
        '#273039',
    );

    for (let x of [-13.3, 12.8]) {
        plate(staticArt, dark, x, 0.55, -8.6, 1.18, 1.1, 0.9);
        let top = box(staticArt, steel, x, 1.14, -8.52, 1.31, 0.21, 0.98);
        top.rotation.x = 0.24;
        let display = piece(staticArt, cube, 0x609d91, x, 1.24, -8.55, 0.92, 0.06, 0.46, true);
        display.rotation.x = 0.24;
    }

    for (let z of [-7.5, 7.5]) {
        for (let x of [-15.7, 15.7]) {
            box(staticArt, steel, x, 1.05, z, 1.08, 2.1, 2.76);

            for (let i = 0; i < 6; i++) {
                box(
                    staticArt,
                    dark,
                    x - Math.sign(x) * 0.55,
                    0.44 + i * 0.23,
                    z,
                    0.14,
                    0.09,
                    2.13,
                );
            }
        }
    }

    box(staticArt, dark, 0, 0.16, 12.3, 30, 0.32, 0.54);
    batchStaticMeshes(staticArt);

    return {
        root,
        update(evac) {
            if (evacuationDoorPanels.length === 2) {
                evacuationDoorPanels[0].position.x = -0.66 - evac * 1.23;
                evacuationDoorPanels[1].position.x = 0.66 + evac * 1.23;
            }
        },
        dispose() {
            root.removeFromParent();
            root.traverse((m) => {
                if (m.isInstancedMesh) {
                    m.dispose();
                }

                if (m.material?.map) {
                    m.material.map.dispose();
                    m.material.dispose();
                }
            });
            floor.dispose();
        },
    };
}

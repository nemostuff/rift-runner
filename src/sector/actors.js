import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import {
    box,
    plate,
    piece,
    disc,
    group,
    label,
    cube,
} from './geometry.js';
import { ring } from './effects.js';
import { turn, B } from './balance.js';

export async function loadModels(progress) {
    const loader = new GLTFLoader();
    let count = 0;

    return Object.fromEntries(
        await Promise.all(
            Object.entries({
                hero: 'R07',
                scout: 'scout',
                sentinel: 'sentinel',
                cables: 'cables',
            }).map(async ([key, file]) => {
                const url = './assets/models/' + file + '.glb';

                try {
                    let asset = await loader.loadAsync(url);
                    progress(++count);

                    return [key, asset];
                } catch (e) {
                    throw Error(url + ' — ' + e.message);
                }
            }),
        ),
    );
}

export function fitted(src, height, span) {
    const m = clone(src.scene);
    const idle = src.animations.find((c) => c.name === 'Idle');

    if (idle) {
        const preview = new T.AnimationMixer(m);
        preview.clipAction(idle).play();
        preview.update(0.001);
    }

    m.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(m, true);
    const size = b.getSize(new T.Vector3());
    const c = b.getCenter(new T.Vector3());
    let s = span ? span / Math.max(size.x, size.z) : height / size.y;
    m.scale.multiplyScalar(s);
    m.position.set(-c.x * s, -b.min.y * s, -c.z * s);
    m.traverse((v) => {
        if (v.isMesh) {
            v.castShadow = v.receiveShadow = true;
            v.material = v.material.clone();
        }
    });

    return m;
}

export function heroActor(scene, src) {
    const root = group(scene);
    const body = group(root);
    const model = fitted(src, 1.65);
    body.add(model);
    const mixer = new T.AnimationMixer(model);
    const clips = new Map(src.animations.map((c) => [c.name, mixer.clipAction(c)]));
    let current;
    let spin = 0;
    model.traverse((m) => {
        if (!m.isMesh) {
            return;
        }

        let mat = m.material;
        mat.roughness = 0.62;
        mat.metalness = 0.18;
        const names = (m.name + ' ' + m.parent.name).toLowerCase();

        if (names.includes('shoulderr')) {
            mat.color.set(0xd98b38);
        } else if (mat.name === 'Main') {
            mat.color.set(0xd8d9d0);
        } else if (mat.name === 'Grey') {
            mat.color.set(0x465159);
        } else {
            mat.color.set(0x173c40);
            mat.emissive.set(0x256f67);
        }
    });

    const palm = model.getObjectByName('Palm2R') || model.getObjectByName('Palm1R');

    if (!palm) {
        throw Error('R07.glb: socket Palm2R hilang');
    }

    const gun = group(scene);
    plate(gun, 0x27343a, 0, 0, 0.17, 0.18, 0.17, 0.5);
    plate(gun, 0xb6bdb6, 0, 0.08, 0.21, 0.195, 0.08, 0.29);
    box(gun, 0xcb8950, 0, 0.02, 0.01, 0.19, 0.12, 0.09);
    piece(gun, cube, 0x54cdbd, 0, 0.035, 0.42, 0.11, 0.08, 0.055, true);

    const flash = piece(gun, disc, 0xc9ffda, 0, 0.04, 0.54, 0.075, 0.24, 0.075, true);

    flash.rotation.x = Math.PI / 2;
    plate(body, 0x414b50, 0, 0.98, -0.27, 0.42, 0.53, 0.18);
    label(body, '07', 0, 1.13, 0.27, 0.24, 0.13, false, '#354147');

    function pose(p, dt, menu = false) {
        root.position.set(p.x, 0, p.z);
        const moving = Math.hypot(p.vx, p.vz) > 0.2;
        const a = menu ? 0.3 : Math.atan2(p.ax, p.az);
        const clip = p.hp <= 0 ? 'Death' : moving ? 'Running' : 'Idle';

        if (clip !== current) {
            let next = clips.get(clip);

            if (clip === 'Death') {
                next.setLoop(T.LoopOnce, 1);
                next.clampWhenFinished = true;
            }

            next.reset().fadeIn(0.15).play();
            clips.get(current)?.fadeOut(0.15);
            current = clip;
        }

        mixer.update(dt);
        spin = turn(
            spin,
            moving ? Math.atan2(p.vx, p.vz) : a,
            menu ? 1 : 1 - Math.exp(-dt * 12),
        );
        body.rotation.y = spin;
        body.rotation.x = p.dash > 0 ? 0.16 : 0;
        root.updateMatrixWorld(true);
        palm.getWorldPosition(gun.position);
        gun.rotation.y = a;
        let kick = Math.max(0, p.fireCD - 0.13) * 0.8;
        gun.position.x -= Math.sin(a) * kick;
        gun.position.z -= Math.cos(a) * kick;
        flash.visible = p.fireCD > 0.14 && !menu;
        gun.visible = p.hp > 0;
    }

    return { root, body, gun, pose };
}

export function enemyActor(scene, src, type) {
    const root = group(scene);
    const shell = group(root);
    const model = fitted(src, 1, type === 'scout' ? 1.08 : 1.5);
    shell.add(model);
    model.traverse((m) => {
        if (m.isMesh) {
            m.material.color.lerp(
                new T.Color(type === 'scout' ? 0x956454 : 0x4a515d),
                0.42,
            );
            m.material.roughness = 0.62;
        }
    });

    const y = type === 'scout' ? 0.2 : 0.55;
    plate(shell, 0x2e3036, 0, y, 0.32, 0.44, 0.16, 0.19);
    piece(shell, cube, 0xf46a56, 0, y, 0.424, 0.28, 0.065, 0.032, true);

    if (type === 'sentinel') {
        plate(shell, 0x394049, 0, 0.65, 0.03, 0.7, 0.32, 0.68);
        piece(shell, disc, 0x313b43, 0, 0.68, 0.49, 0.108, 0.64, 0.108).rotation.x =
            Math.PI / 2;
        piece(shell, cube, 0xf06f59, 0, 0.68, 0.81, 0.12, 0.08, 0.06, true);
    }

    const tele = ring(root, 0xf18955);
    const hp = group(root, 0, 1.25, 0);
    box(hp, 0x26282b, 0, 0, 0, 0.82, 0.08, 0.07);

    let fill = box(hp, 0xe58470, 0, 0.008, 0.045, 0.77, 0.05, 0.03);

    function update(e, t, shader) {
        root.visible = true;
        root.position.set(e.x, 0, e.z);
        shell.rotation.y = Math.atan2(e.ax, e.az);
        shell.position.y =
            type === 'scout' ? 0.39 + 0.07 * Math.sin(t * 4 + e.id) : 0.035;
        shell.visible = e.state !== 'SPAWN' || e.timer < 0.28;
        model.traverse((m) => {
            if (m.isMesh) {
                m.material.emissive?.setHex(e.flash > 0 ? 0xd77e59 : 0);
            }
        });

        tele.visible = shader && ['SPAWN', 'TELEGRAPH'].includes(e.state);
        tele.position.y = 0.035;
        tele.scale.setScalar(e.state === 'SPAWN' ? 0.94 : 1.24);
        const u = tele.material.uniforms;

        u.uTime.value = t;
        u.uProgress.value =
            1 -
            Math.max(0, e.timer) /
                (e.state === 'SPAWN' ? B.spawnWarning : B[type].windup);
        hp.visible = e.hp < B[type].hp;
        hp.rotation.x = -0.85;
        fill.scale.x = (0.77 * e.hp) / B[type].hp;
    }

    return { root, update };
}

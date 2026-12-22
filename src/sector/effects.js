import * as T from 'three';
import vert from './shaders/energyField.vert.glsl?raw';
import frag from './shaders/energyField.frag.glsl?raw';
import sparkVertexShader from './shaders/spark.vert.glsl?raw';
import sparkFragmentShader from './shaders/spark.frag.glsl?raw';

const plane = new T.PlaneGeometry(2, 2, 8, 8);

export function ring(parent, color) {
    const uniforms = {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uColor: { value: new T.Color(color) },
        uOpacity: { value: 1 },
    };
    let m = new T.Mesh(
        plane,
        new T.ShaderMaterial({
            uniforms,
            vertexShader: vert,
            fragmentShader: frag,
            transparent: true,
            depthWrite: false,
        }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    parent.add(m);

    return m;
}

export class Sparks {
    constructor(scene, cap = 640) {
        this.capacity = cap;
        this.pos = new Float32Array(cap * 3);
        this.vel = new Float32Array(cap * 3);
        this.rgb = new Float32Array(cap * 3);
        this.life = new Float32Array(cap);
        this.total = new Float32Array(cap);
        this.size = new Float32Array(cap);
        this.next = 0;
        this.count = 0;
        this.g = new T.BufferGeometry();

        for (const [name, a, n] of [
            ['position', this.pos, 3],
            ['color', this.rgb, 3],
            ['size', this.size, 1],
        ]) {
            this.g.setAttribute(
                name,
                new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage),
            );
        }

        const m = new T.ShaderMaterial({
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            vertexShader: sparkVertexShader,
            fragmentShader: sparkFragmentShader,
        });
        this.points = new T.Points(this.g, m);
        this.points.frustumCulled = false;
        scene.add(this.points);
    }

    burst(x, y, z, n, col) {
        const c = new T.Color(col);

        for (let j = 0; j < n; j++) {
            let i = this.next++ % this.capacity;
            let k = i * 3;
            this.pos.set([x, y, z], k);
            this.vel.set(
                [
                    (Math.random() - 0.5) * 7,
                    0.5 + Math.random() * 4,
                    (Math.random() - 0.5) * 7,
                ],
                k,
            );
            this.rgb.set([c.r, c.g, c.b], k);
            this.total[i] = this.life[i] = 0.17 + Math.random() * 0.59;
        }

        this.g.attributes.color.needsUpdate = true;
    }

    update(dt) {
        let count = 0;

        for (let i = 0; i < this.capacity; i++) {
            if (this.life[i] <= 0) {
                this.size[i] = 0;
                continue;
            }

            count++;
            let k = i * 3;
            this.life[i] = Math.max(0, this.life[i] - dt);
            this.size[i] = (0.14 * this.life[i]) / this.total[i];
            this.vel[k + 1] -= 7 * dt;

            for (let j = 0; j < 3; j++) {
                this.pos[k + j] += this.vel[k + j] * dt;
                this.vel[k + j] *= Math.exp(-1.5 * dt);
            }
        }

        this.count = count;
        this.g.attributes.position.needsUpdate =
            this.g.attributes.size.needsUpdate = true;
    }

    reset() {
        this.life.fill(0);
        this.size.fill(0);
        this.count = 0;
        this.g.attributes.size.needsUpdate = true;
    }
}

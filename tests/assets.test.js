import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

test('T21 manifest files, notices, exact content hashes', () => {
    const list = JSON.parse(
        fs.readFileSync('public/assets/manifest.json', 'utf8').replace(/^\uFEFF/, ''),
    );
    assert.ok(list.length >= 14);

    for (let v of list) {
        let f = fs.readFileSync('public/assets/' + v.filename);
        assert.equal(createHash('sha256').update(f).digest('hex'), v.sha256);
        assert.ok(fs.existsSync('public/assets/' + v.license_file));

        if (v.filename.endsWith('.glb')) {
            assert.equal(f.subarray(0, 4).toString(), 'glTF');
        }
    }
});

test('R-07 idle bounds normalize to 1.65 m, right palm socket exists', async () => {
    const bytes = fs.readFileSync('public/assets/models/R07.glb');
    const src = await new GLTFLoader().parseAsync(
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
        '',
    );
    let m = src.scene;
    let mixer = new T.AnimationMixer(m);
    mixer.clipAction(src.animations.find((c) => c.name === 'Idle')).play();
    mixer.update(0.001);
    m.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(m, true);
    m.scale.setScalar(1.65 / (b.max.y - b.min.y));
    m.updateMatrixWorld(true);
    let h = new T.Box3().setFromObject(m, true).getSize(new T.Vector3()).y;
    assert.ok(Math.abs(h - 1.65) < 0.002);
    assert.ok(m.getObjectByName('Palm2R'));
    assert.ok(src.animations.some((a) => a.name === 'Running'));
});

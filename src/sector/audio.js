const tones = {
    fire: [820, 200, 0.09, 'square'],
    hostile: [390, 90, 0.22, 'sawtooth'],
    hit: [290, 74, 0.1, 'triangle'],
    charge: [180, 530, 0.25, 'sine'],
    death: [125, 32, 0.32, 'sawtooth'],
    dash: [230, 740, 0.16, 'triangle'],
    pulse: [490, 48, 0.45, 'sine'],
    hurt: [190, 62, 0.17, 'square'],
    clear: [430, 820, 0.45, 'sine'],
    victory: [440, 1046, 0.9, 'triangle'],
    defeat: [310, 73, 0.75, 'triangle'],
    click: [530, 850, 0.05, 'sine'],
    hover: [390, 450, 0.035, 'sine'],
};

export class Sound {
    constructor(prefs) {
        this.prefs = prefs;
        this.active = new Set();
        this.buffers = new Map();
    }

    async unlock() {
        try {
            if (!this.ctx) {
                this.ctx = new AudioContext();
                this.gain = this.ctx.createGain();
                let limit = this.ctx.createDynamicsCompressor();
                this.gain.connect(limit).connect(this.ctx.destination);
                this.update();
                this.loadSamples();
            }

            await this.ctx.resume();
        } catch {}
    }

    async loadSamples() {
        const names = {
            fire: 'laserSmall_000',
            hostile: 'laserLarge_000',
            hit: 'impactMetal_000',
            death: 'explosionCrunch_000',
            dash: 'thrusterFire_000',
            pulse: 'forceField_000',
            click: 'click_001',
            clear: 'confirmation_001',
        };
        await Promise.all(
            Object.entries(names).map(async ([key, file]) => {
                try {
                    let r = await fetch('./assets/audio/' + file + '.ogg');

                    if (r.ok) {
                        this.buffers.set(
                            key,
                            await this.ctx.decodeAudioData(await r.arrayBuffer()),
                        );
                    }
                } catch {}
            }),
        );
    }

    update() {
        if (this.ctx) {
            this.gain.gain.setTargetAtTime(
                this.prefs.master * this.prefs.sfx,
                this.ctx.currentTime,
                0.025,
            );
        }
    }

    stop() {
        for (const s of this.active) {
            try {
                s.stop();
            } catch {}
        }

        this.active.clear();
    }

    play(name) {
        if (
            !this.ctx ||
            this.ctx.state !== 'running' ||
            this.active.size >= 8 ||
            !tones[name]
        ) {
            return;
        }

        let c = this.ctx;
        let t = c.currentTime;
        let g = c.createGain();
        let [a, b, d, type] = tones[name];
        let s;
        const sample = this.buffers.get(name);

        if (sample) {
            s = c.createBufferSource();
            s.buffer = sample;
            s.playbackRate.value = 0.95 + Math.random() * 0.1;
            d = Math.min(sample.duration, 0.8);
            g.gain.value = 0.24;
        } else {
            s = c.createOscillator();
            s.type = type;
            s.frequency.setValueAtTime(a * (0.95 + Math.random() * 0.1), t);
            s.frequency.exponentialRampToValueAtTime(b, t + d);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(
                type === 'square' ? 0.055 : 0.12,
                t + 0.008,
            );
            g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        }

        this.active.add(s);
        s.connect(g).connect(this.gain);
        s.start(t);
        s.stop(t + d + 0.015);
        s.onended = () => {
            this.active.delete(s);
            s.disconnect();
            g.disconnect();
        };
    }
}

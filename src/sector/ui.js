const $ = (s) => document.querySelector(s);

const controls = [
    ['WASD / arrows', 'Move'],
    ['Mouse', 'Aim'],
    ['Hold LMB / J', 'Fire energy bolts'],
    ['Space', 'Dash · 1.3 s recharge'],
    ['E', 'Pulse · 6 s recharge'],
    ['C', 'Switch camera'],
    ['Esc / H', 'Pause / controls'],
];

export const defaults = {
    quality: 'High',
    camera: 'Follow',
    master: 0.65,
    sfx: 0.7,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};

export function preferences() {
    let p = { ...defaults };

    try {
        let o = JSON.parse(localStorage.getItem('rift.sector07') || '{}');

        for (let k of ['master', 'sfx']) {
            if (Number.isFinite(o[k])) {
                p[k] = Math.min(1, Math.max(0, o[k]));
            }
        }

        if (['High', 'Low'].includes(o.quality)) {
            p.quality = o.quality;
        }

        if (['Follow', 'Tactical'].includes(o.camera)) {
            p.camera = o.camera;
        }

        if (typeof o.reduced === 'boolean') {
            p.reduced = o.reduced;
        }
    } catch {}

    return p;
}

export function save(p) {
    try {
        localStorage.setItem('rift.sector07', JSON.stringify(p));
    } catch {}
}

export class UI {
    constructor(prefs, handlers) {
        this.prefs = prefs;
        this.h = handlers;
        this.overlay = $('#overlay');
        $('#pause').onclick = () => handlers.pause();
        this.previous = {};
        this.overlay.addEventListener('pointerover', (e) => {
            if (e.target.matches('button')) {
                handlers.sound('hover');
            }
        });
        this.overlay.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') {
                return;
            }

            const els = [...this.overlay.querySelectorAll('button,select,input')];

            if (!els.length) {
                return;
            }

            const i = els.indexOf(document.activeElement);

            if (e.shiftKey && i <= 0) {
                e.preventDefault();
                els.at(-1).focus();
            } else if (!e.shiftKey && i === els.length - 1) {
                e.preventDefault();
                els[0].focus();
            }
        });
    }

    page(key, title, sub, body, buttons, modal = true) {
        this.screen = key;
        const o = this.overlay;
        o.classList.toggle('modal', modal);
        o.replaceChildren();
        let el = document.createElement('section');
        el.className = 'panel';
        const heading = modal ? 'h2' : 'h1';
        el.innerHTML = `
            <span class="eyebrow">${sub}</span>
            <${heading}>${title}</${heading}>
            ${body}
            <div class="actions"></div>
        `;
        o.append(el);
        buttons.forEach(([text, act], i) => {
            let b = document.createElement('button');
            b.textContent = text;

            if (!i) {
                b.className = 'primary';
            }

            b.onclick = () => {
                this.h.sound('click');
                act();
            };
            el.lastElementChild.append(b);
        });
        el.querySelector('button')?.focus({ preventScroll: true });
        document.body.classList.remove('combat');
        $('#hud').hidden = true;
    }

    menu() {
        this.page(
            'menu',
            'RIFT RUNNER',
            'Sector 07',
            '<p>Clear three security waves and reopen the evacuation bay before R-07 goes offline.</p>' +
                (innerWidth < 800 || matchMedia('(pointer:coarse)').matches
                    ? '<small>Requires a keyboard and mouse.</small>'
                    : ''),
            [
                ['Play', () => this.h.start(true)],
                ['Controls', () => this.controls(() => this.menu())],
                ['Settings', () => this.settings(() => this.menu())],
                [
                    'Credits',
                    () =>
                        this.page(
                            'credits',
                            'Credits',
                            'Sector 07',
                            `
                                <p>
                                    RobotExpressive by Quaternius, adapted by Don McCurdy.
                                    Space Kit and Modular Space Kit by Kenney. Models licensed CC0.
                                    Barlow Condensed licensed SIL OFL.
                                </p>
                                <p>Original gameplay, arena and effects built with Three.js.</p>
                            `,
                            [['Back', () => this.menu()]],
                        ),
                ],
            ],
            false,
        );
    }

    game() {
        this.screen = 'game';
        this.overlay.replaceChildren();
        $('#hud').hidden = false;
        document.body.classList.add('combat');
    }

    pause() {
        this.page('pause', 'Paused', 'Sector 07', '', [
            ['Resume', () => this.h.resume()],
            [
                'Restart',
                () => this.confirm('Restart this run?', () => this.h.start(false)),
            ],
            ['Controls', () => this.controls(() => this.pause())],
            ['Settings', () => this.settings(() => this.pause())],
            ['Main menu', () => this.confirm('Leave this run?', () => this.h.menu())],
        ]);
    }

    confirm(title, act) {
        this.back = () => this.pause();
        this.page('confirm', title, 'Sector 07', '', [
            ['Keep playing', () => this.h.resume()],
            ['Confirm', act],
        ]);
    }

    controls(back) {
        this.back = back;
        this.page(
            'controls',
            'Controls',
            'Field manual',
            '<dl>' +
                controls
                    .map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>')
                    .join('') +
                '</dl>',
            [['Back', back]],
        );
    }

    settings(back) {
        this.back = back;
        this.page(
            'settings',
            'Settings',
            'Sector 07',
            `
                <label>Graphics
                    <select data-k="quality"><option>High</option><option>Low</option></select>
                </label>
                <label>Camera
                    <select data-k="camera"><option>Follow</option><option>Tactical</option></select>
                </label>
                <label>Master volume
                    <span>
                        <input type="range" data-k="master" min="0" max="1" step=".05">
                        <output></output>
                    </span>
                </label>
                <label>Effects volume
                    <span>
                        <input type="range" data-k="sfx" min="0" max="1" step=".05">
                        <output></output>
                    </span>
                </label>
                <label>Reduced motion <input type="checkbox" data-k="reduced"></label>
            `,
            [['Back', back]],
        );

        for (let el of this.overlay.querySelectorAll('[data-k]')) {
            let k = el.dataset.k;

            if (el.type === 'checkbox') {
                el.checked = this.prefs[k];
            } else {
                el.value = this.prefs[k];
            }

            const value = () => {
                if (el.type === 'range') {
                    el.nextElementSibling.textContent =
                        Math.round(el.value * 100) + '%';
                }
            };
            value();
            el.oninput = () => {
                this.prefs[k] =
                    el.type === 'range'
                        ? Number(el.value)
                        : el.type === 'checkbox'
                          ? el.checked
                          : el.value;
                value();
                save(this.prefs);
                this.h.config(k);
            };
        }
    }

    result(s) {
        const win = s.state === 'VICTORY';
        this.page(
            'result',
            win ? 'Sector cleared' : 'Unit offline',
            'Sector 07',
            '<p>' +
                (win
                    ? 'Evacuation gate open. R-07 is clear to leave.'
                    : 'Security drones disabled R-07.') +
                '</p><dl><dt>Score</dt><dd>' +
                s.score +
                '</dd><dt>Wave reached</dt><dd>' +
                s.wave +
                ' / 3</dd><dt>Drones destroyed</dt><dd>' +
                s.kills +
                ' / 24</dd><dt>Active time</dt><dd>' +
                Math.floor(s.time / 60) +
                ':' +
                String(Math.floor(s.time % 60)).padStart(2, '0') +
                '</dd></dl>',
            [
                ['Retry', () => this.h.start(false)],
                ['Main menu', () => this.h.menu()],
            ],
        );
    }

    hud(s, hint) {
        let p = s.p;
        const values = {
            hp: p.hp,
            wave: 'WAVE ' + s.wave + ' / 3',
            left: s.remaining + ' remaining',
            score: String(s.score).padStart(4, '0'),
            skills:
                'SPACE   Dash  ' +
                (p.dashCD > 0 ? p.dashCD.toFixed(1) + ' s' : 'Ready') +
                '     /     E   Pulse  ' +
                (p.pulseCD > 0 ? p.pulseCD.toFixed(1) + ' s' : 'Ready'),
            banner:
                s.state === 'COUNTDOWN'
                    ? Math.max(1, Math.ceil(s.timer))
                    : s.state === 'WAVE_CLEAR'
                      ? 'Wave clear · +20 HP'
                      : s.state === 'EVAC'
                        ? 'Evacuation open'
                        : '',
            hint: hint
                ? 'WASD move · Mouse aim · Click fire · Space dash · E pulse'
                : '',
        };

        for (let [k, v] of Object.entries(values)) {
            if (this.previous[k] !== v) {
                $('#' + k).textContent = v;
                this.previous[k] = v;
            }
        }

        $('#meter').value = p.hp;
    }
}

// Tiny shared sound effects for the mini games. Silent when the sound toggle is off.
import { getStore } from './storage.js';

let ctx = null;
let noiseBuffer = null;

function audio() {
    if (!getStore('soundOn', true)) return null;
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!ctx) ctx = new Ctx();
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    } catch {
        return null;
    }
}

function noise(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const length = Math.floor(ac.sampleRate * 0.25);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buffer;
    return buffer;
}

export function sfxTone(freq, { dur = 0.14, type = 'sine', gain = 0.06, when = 0, slideTo = null } = {}) {
    const ac = audio();
    if (!ac) return;
    try {
        const t0 = ac.currentTime + Math.max(0, when);
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g).connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
    } catch {
        // sound is a nice-to-have
    }
}

export function sfxNotes(freqs, opts = {}) {
    const gap = opts.gap ?? 0.08;
    freqs.forEach((freq, index) => sfxTone(freq, { ...opts, when: (opts.when || 0) + index * gap }));
}

// A satisfying bubble-wrap pop: tiny snap + hollow pitch-dropping "pock" + soft thump.
// Pitch is jittered per pop so rapid popping sounds natural instead of like one beep.
export function sfxPop(strength = 1) {
    const ac = audio();
    if (!ac) return;
    try {
        const t0 = ac.currentTime + 0.001;
        const pitch = 0.86 + Math.random() * 0.34;
        const level = Math.min(1.2, Math.max(0.6, strength));

        // 1. snap — a very short band-passed noise click
        const snap = ac.createBufferSource();
        snap.buffer = noise(ac);
        const snapFilter = ac.createBiquadFilter();
        snapFilter.type = 'bandpass';
        snapFilter.frequency.setValueAtTime(2500 * pitch, t0);
        snapFilter.Q.setValueAtTime(1.1, t0);
        const snapGain = ac.createGain();
        snapGain.gain.setValueAtTime(0.0001, t0);
        snapGain.gain.exponentialRampToValueAtTime(0.12 * level, t0 + 0.004);
        snapGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.034);
        snap.connect(snapFilter).connect(snapGain).connect(ac.destination);
        snap.start(t0, Math.random() * 0.12, 0.06);

        // 2. hollow body — fast downward chirp, the actual "pop"
        const body = ac.createOscillator();
        body.type = 'sine';
        body.frequency.setValueAtTime(940 * pitch, t0);
        body.frequency.exponentialRampToValueAtTime(235 * pitch, t0 + 0.075);
        const bodyGain = ac.createGain();
        bodyGain.gain.setValueAtTime(0.0001, t0);
        bodyGain.gain.exponentialRampToValueAtTime(0.16 * level, t0 + 0.006);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);
        body.connect(bodyGain).connect(ac.destination);
        body.start(t0);
        body.stop(t0 + 0.1);

        // 3. soft low thump for weight
        const thump = ac.createOscillator();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(205 * pitch, t0);
        thump.frequency.exponentialRampToValueAtTime(92 * pitch, t0 + 0.05);
        const thumpGain = ac.createGain();
        thumpGain.gain.setValueAtTime(0.0001, t0);
        thumpGain.gain.exponentialRampToValueAtTime(0.08 * level, t0 + 0.008);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        thump.connect(thumpGain).connect(ac.destination);
        thump.start(t0);
        thump.stop(t0 + 0.08);
    } catch {
        // sound is a nice-to-have
    }
}

// Little sparkle when a secret note pops out of a bubble.
export function sfxPrize() {
    sfxTone(1318, { dur: 0.14, gain: 0.04, when: 0.07 });
    sfxTone(1760, { dur: 0.2, gain: 0.035, when: 0.14 });
}

// Soft glass wind-chime note: a few decaying partials with a long gentle tail.
export function sfxChime(freq, { gain = 0.06, dur = 1.8, when = 0 } = {}) {
    const ac = audio();
    if (!ac) return;
    try {
        const t0 = ac.currentTime + Math.max(0, when);
        const partials = [
            { ratio: 1, amp: 1, decay: 1 },
            { ratio: 2.01, amp: 0.4, decay: 0.62 },
            { ratio: 2.99, amp: 0.16, decay: 0.42 },
            { ratio: 4.18, amp: 0.07, decay: 0.3 },
        ];
        partials.forEach((p) => {
            const osc = ac.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq * p.ratio, t0);
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * p.amp), t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * p.decay);
            osc.connect(g).connect(ac.destination);
            osc.start(t0);
            osc.stop(t0 + dur * p.decay + 0.05);
        });
    } catch {
        // sound is a nice-to-have
    }
}

// Tiny kitty "mew": two soft upward/downward sine chirps with a little sparkle harmonic.
export function sfxMew() {
    sfxTone(760, { dur: 0.12, type: 'sine', gain: 0.055, slideTo: 1080 });
    sfxTone(1380, { dur: 0.09, type: 'triangle', gain: 0.014, when: 0.03, slideTo: 1560 });
    sfxTone(1020, { dur: 0.17, type: 'sine', gain: 0.045, when: 0.13, slideTo: 760 });
}

// Continuous kitty purr: a low triangle rumble + soft low-passed breath noise, both
// amplitude-modulated by a ~25 Hz "purr" LFO. `setPurr(level)` eases the volume with how
// happily she's being petted; `stopPurr()` fades it out. Silent when sound is off.
let purr = null;

export function setPurr(level) {
    const amount = Math.max(0, Math.min(1, level));
    if (amount <= 0.02) {
        if (purr) stopPurr();
        return;
    }
    if (!getStore('soundOn', true)) {
        if (purr) stopPurr();
        return;
    }
    const ac = audio();
    if (!ac) {
        if (purr) stopPurr();
        return;
    }
    try {
        const now = ac.currentTime;
        if (!purr) {
            const osc = ac.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(54, now);
            const oscGain = ac.createGain();
            oscGain.gain.setValueAtTime(0.75, now);
            const noiseSrc = ac.createBufferSource();
            noiseSrc.buffer = noise(ac);
            noiseSrc.loop = true;
            const noiseGain = ac.createGain();
            noiseGain.gain.setValueAtTime(0.8, now);
            const lp = ac.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(190, now);
            lp.Q.setValueAtTime(0.7, now);
            const am = ac.createGain();
            am.gain.setValueAtTime(0.55, now);
            const lfo = ac.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(25, now);
            const lfoDepth = ac.createGain();
            lfoDepth.gain.setValueAtTime(0.4, now);
            lfo.connect(lfoDepth).connect(am.gain);
            const master = ac.createGain();
            master.gain.setValueAtTime(0.0001, now);
            osc.connect(oscGain).connect(lp);
            noiseSrc.connect(noiseGain).connect(lp);
            lp.connect(am).connect(master).connect(ac.destination);
            osc.start(now);
            noiseSrc.start(now);
            lfo.start(now);
            purr = { ac, osc, noiseSrc, lfo, master, level: 0 };
        }
        purr.master.gain.setTargetAtTime(Math.max(0.0001, amount * 0.12), now, 0.09);
        purr.lfo.frequency.setTargetAtTime(24 + 6 * amount, now, 0.14);
        purr.osc.frequency.setTargetAtTime(52 + 10 * amount, now, 0.16);
        purr.level = amount;
    } catch {
        purr = null;
    }
}

export function stopPurr() {
    if (!purr) return;
    const old = purr;
    purr = null;
    try {
        const now = old.ac.currentTime;
        old.master.gain.cancelScheduledValues(now);
        old.master.gain.setTargetAtTime(0.0001, now, 0.06);
        setTimeout(() => {
            try { old.osc.stop(); } catch { /* already stopped */ }
            try { old.noiseSrc.stop(); } catch { /* already stopped */ }
            try { old.lfo.stop(); } catch { /* already stopped */ }
        }, 480);
    } catch {
        // already gone
    }
}

// Wet, rubbery squish for the slime: low elastic "blup" + downward-swept noise slurp.
export function sfxSquelch(strength = 1) {
    const ac = audio();
    if (!ac) return;
    try {
        const t0 = ac.currentTime + 0.001;
        const level = Math.min(1.2, Math.max(0.5, strength));
        const base = 135 + Math.random() * 55;

        const body = ac.createOscillator();
        body.type = 'sine';
        body.frequency.setValueAtTime(base * 2.7, t0);
        body.frequency.exponentialRampToValueAtTime(base, t0 + 0.16);
        const bodyGain = ac.createGain();
        bodyGain.gain.setValueAtTime(0.0001, t0);
        bodyGain.gain.exponentialRampToValueAtTime(0.11 * level, t0 + 0.02);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
        body.connect(bodyGain).connect(ac.destination);
        body.start(t0);
        body.stop(t0 + 0.28);

        const slurp = ac.createBufferSource();
        slurp.buffer = noise(ac);
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(2.2, t0);
        filter.frequency.setValueAtTime(1500 + Math.random() * 600, t0);
        filter.frequency.exponentialRampToValueAtTime(320, t0 + 0.2);
        const slurpGain = ac.createGain();
        slurpGain.gain.setValueAtTime(0.0001, t0);
        slurpGain.gain.exponentialRampToValueAtTime(0.075 * level, t0 + 0.025);
        slurpGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        slurp.connect(filter).connect(slurpGain).connect(ac.destination);
        slurp.start(t0, Math.random() * 0.08, 0.24);
    } catch {
        // sound is a nice-to-have
    }
}

let ctx = null;
let source = null;
let gain = null;

export function isRainPlaying() {
    return Boolean(ctx);
}

export function startRain() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    ctx = new AudioCtx();
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;

    for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.4;
    }

    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1300;
    filter.Q.value = 0.4;

    gain = ctx.createGain();
    gain.gain.value = 0.075;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    return true;
}

export function stopRain() {
    if (source) {
        try { source.stop(); } catch {}
        source.disconnect();
        source = null;
    }
    if (gain) {
        gain.disconnect();
        gain = null;
    }
    if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
    }
}

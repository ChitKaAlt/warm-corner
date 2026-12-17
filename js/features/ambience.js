import { $ } from '../utils.js';
import { getStore, setStore } from '../lib/storage.js';
import { istParts, el, toast, vibrate, randomPick } from '../lib/ui.js';
import { hugGifs } from '../data/content.js';
import { startHugHearts } from './hug.js';

function applyTheme() {
    const { hour } = istParts();
    const night = hour >= 19 || hour < 5;
    $('app')?.classList.toggle('night', night);
}

function startAmbient() {
    const layer = $('ambient-layer');
    if (!layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    setInterval(() => {
        const particle = el('div', 'ambient-particle', Math.random() > 0.4 ? '♡' : '✦');
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDuration = `${8 + Math.random() * 5}s`;
        particle.style.fontSize = `${0.7 + Math.random() * 0.9}rem`;
        particle.style.opacity = String(0.25 + Math.random() * 0.3);
        layer.appendChild(particle);
        setTimeout(() => particle.remove(), 14000);
    }, 1100);
}

function chime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        [660, 880].forEach((frequency, index) => {
            const oscillator = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = ctx.currentTime + index * 0.12;
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
            oscillator.connect(gain).connect(ctx.destination);
            oscillator.start(start);
            oscillator.stop(start + 0.3);
        });
        setTimeout(() => ctx.close(), 700);
    } catch {
        // sound is a nice-to-have
    }
}

function initSoundToggle() {
    const button = $('sound-toggle');
    if (!button) return;
    let on = getStore('soundOn', true);

    const sync = () => {
        button.textContent = on ? '🔊' : '🔇';
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'turn sound off' : 'turn sound on');
    };
    sync();

    button.addEventListener('click', () => {
        on = !on;
        setStore('soundOn', on);
        sync();
        vibrate(on ? [6, 28, 8] : 5);
        if (on) chime();
    });
}

function initHugHold() {
    const heart = $('hug-main-heart');
    const ring = $('hug-hold-ring');
    const label = $('hug-hold-label');
    if (!heart || !ring || !label) return;

    const resetLabel = 'hold the heart for a bigger hug ♡';
    let timer = null;
    let progress = 0;

    const stop = (reset = true) => {
        if (timer) clearInterval(timer);
        timer = null;
        heart.classList.remove('holding');
        if (reset) {
            progress = 0;
            ring.style.setProperty('--hold', '0%');
            label.textContent = resetLabel;
        }
    };

    const start = () => {
        if (timer) return;
        progress = 0;
        heart.classList.add('holding');
        timer = setInterval(() => {
            progress = Math.min(100, progress + 4);
            ring.style.setProperty('--hold', `${progress}%`);
            label.textContent = progress < 100 ? 'keep holding ♡' : 'the biggest hug ♡';
            if (progress >= 100) {
                stop(false);
                startHugHearts();
                toast('biggest hug sent ♡');
                vibrate(25);
                const message = $('hug-message');
                if (message) message.innerHTML = 'okay that is a LOT of hugs<br />♡';
                setTimeout(() => { label.textContent = resetLabel; ring.style.setProperty('--hold', '0%'); }, 2200);
            }
        }, 60);
    };

    heart.addEventListener('pointerdown', start);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => heart.addEventListener(type, () => stop()));
}

function initHugGifs() {
    const button = $('hug-gif-btn');
    const again = $('hug-gif-again');
    const wrap = $('hug-gif-wrap');
    const image = $('hug-gif');
    if (!button || !again || !wrap || !image) return;

    const show = () => {
        const picked = randomPick(hugGifs, 'lastHugGif', { getStore, setStore });
        if (!picked) return;
        image.src = picked.item;
        wrap.hidden = false;
        vibrate(8);
    };

    button.addEventListener('click', show);
    again.addEventListener('click', show);
}

export function setupAtmosphere() {
    applyTheme();
    setInterval(applyTheme, 5 * 60 * 1000);
    startAmbient();
    initSoundToggle();
    initHugHold();
    initHugGifs();
}

import { $ } from '../utils.js';

const GLOWS = ['#FFE3B8', '#FFF0A8', '#D6F2B8', '#FFD9A0'];

export function setupFireflies() {
    const layer = $('room-fireflies');
    if (!layer || layer.childElementCount) return;

    const count = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : 16;

    for (let i = 0; i < count; i += 1) {
        const firefly = document.createElement('span');
        firefly.className = 'firefly';
        firefly.style.left = `${7 + Math.random() * 86}%`;
        firefly.style.top = `${14 + Math.random() * 74}%`;

        const size = 2.5 + Math.random() * 3.5;
        firefly.style.width = `${size}px`;
        firefly.style.height = `${size}px`;
        firefly.style.setProperty('--glow', GLOWS[i % GLOWS.length]);
        firefly.style.setProperty('--dx', `${-18 + Math.random() * 36}px`);
        firefly.style.setProperty('--dy', `${-26 + Math.random() * 30}px`);
        firefly.style.setProperty('--dur', `${6 + Math.random() * 8}s`);
        firefly.style.setProperty('--flicker', `${1.8 + Math.random() * 2.6}s`);
        firefly.style.animationDelay = `${-Math.random() * 10}s`;

        layer.appendChild(firefly);
    }
}

import { $ } from '../utils.js';

const GLOWS = ['#FFE3B8', '#FFF0A8', '#D6F2B8', '#FFD9A0', '#C9A9E8', '#A8D4EF'];

export function setupFireflies() {
    const layer = $('room-fireflies');
    if (!layer || layer.childElementCount) return;

    const count = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 18;

    for (let i = 0; i < count; i += 1) {
        const firefly = document.createElement('span');
        firefly.className = 'firefly';
        firefly.style.left = `${6 + Math.random() * 88}%`;
        firefly.style.top = `${12 + Math.random() * 78}%`;

        const size = 1.6 + Math.random() * 5.6;
        firefly.style.width = `${size}px`;
        firefly.style.height = `${size}px`;
        firefly.style.setProperty('--glow', GLOWS[i % GLOWS.length]);
        firefly.style.setProperty('--dx', `${-22 + Math.random() * 44}px`);
        firefly.style.setProperty('--dy', `${-30 + Math.random() * 36}px`);
        firefly.style.setProperty('--dur', `${5 + Math.random() * 10}s`);
        firefly.style.setProperty('--flicker', `${1.4 + Math.random() * 3.2}s`);
        firefly.style.setProperty('--halo', `${5 + Math.random() * 11}px`);
        firefly.style.setProperty('--min', `${0.08 + Math.random() * 0.16}`);
        firefly.style.setProperty('--max', `${0.7 + Math.random() * 0.3}`);
        firefly.style.animationDelay = `${-Math.random() * 12}s`;

        layer.appendChild(firefly);
    }
}

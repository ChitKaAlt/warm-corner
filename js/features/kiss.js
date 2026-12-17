import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, vibrate, randomPick } from '../lib/ui.js';
import { kissGifs } from '../data/content.js';

export function setupKiss() {
    const countNode = $('kiss-count');
    const stage = $('kiss-stage');
    const main = $('kiss-main');
    if (!countNode || !stage || !main) return;

    let count = getStore('kissCount', 0);
    const render = () => {
        countNode.textContent = `you have ${count} ${count === 1 ? 'kiss' : 'kisses'} waiting ♡`;
    };

    const send = () => {
        count += 1;
        setStore('kissCount', count);
        render();
        vibrate(10);

        main.classList.remove('pop');
        void main.offsetWidth;
        main.classList.add('pop');

        for (let i = 0; i < 3; i += 1) {
            const particle = el('span', 'kiss-particle', i === 1 ? '♡' : '💋');
            particle.style.left = `${42 + Math.random() * 16}%`;
            particle.style.animationDelay = `${i * 0.12}s`;
            particle.style.fontSize = `${0.9 + Math.random() * 1.1}rem`;
            stage.appendChild(particle);
            setTimeout(() => particle.remove(), 1700);
        }
    };

    const gifButton = $('kiss-gif-btn');
    const gifAgain = $('kiss-gif-again');
    const gifWrap = $('kiss-gif-wrap');
    const gifImage = $('kiss-gif');
    const showGif = () => {
        const picked = randomPick(kissGifs, 'lastKissGif', { getStore, setStore });
        if (!picked || !gifImage || !gifWrap) return;
        gifImage.src = picked.item;
        gifWrap.hidden = false;
        vibrate(8);
    };
    gifButton?.addEventListener('click', showGif);
    gifAgain?.addEventListener('click', showGif);

    $('btn-kiss')?.addEventListener('click', () => { vibrate(8); render(); showScreen('kiss'); });
    $('kiss-btn')?.addEventListener('click', send);
    $('kiss-back-btn')?.addEventListener('click', () => showScreen('home'));
    render();
}
